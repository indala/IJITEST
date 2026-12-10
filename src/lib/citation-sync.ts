import "server-only";

import { and, eq, isNotNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { publications, submissions } from "@/db/schema";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { purgeCacheTags } from "@/lib/cache-invalidation";

const CITATION_LOOKUP_TIMEOUT_MS = 12_000;
const CITATION_BATCH_SIZE = 5;
const DEFAULT_MAX_PAPERS_PER_RUN = 50;

export interface CitationSyncItemResult {
    submissionId: number;
    paperId: string | null;
    doi: string;
    previousCitations: number;
    citations: number;
    crossrefCount: number | null;
    openAlexCount: number | null;
    updated: boolean;
}

export interface CitationSyncSummary {
    checked: number;
    updated: number;
    errors: number;
    results: CitationSyncItemResult[];
}

function parseNonNegativeInt(value: unknown): number | null {
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
        return null;
    }
    return Math.floor(value);
}

export async function fetchCrossrefCitationCount(
    doi: string,
    mailto: string,
): Promise<number | null> {
    try {
        const url = new URL(`https://api.crossref.org/works/${encodeURIComponent(doi)}`);
        url.searchParams.set("mailto", mailto);

        const response = await fetch(url, {
            headers: { Accept: "application/json" },
            signal: AbortSignal.timeout(CITATION_LOOKUP_TIMEOUT_MS),
        });
        if (!response.ok) return null;

        const data = (await response.json()) as {
            message?: { ["is-referenced-by-count"]?: unknown };
        };
        return parseNonNegativeInt(data?.message?.["is-referenced-by-count"]);
    } catch {
        return null;
    }
}

export async function fetchOpenAlexCitationCount(
    doi: string,
    apiKey?: string,
    mailto?: string,
): Promise<number | null> {
    try {
        const cleanDoi = doi.trim().replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "");
        const url = new URL(`https://api.openalex.org/works/https://doi.org/${encodeURIComponent(cleanDoi)}`);
        url.searchParams.set("select", "id,doi,cited_by_count");
        if (apiKey?.trim()) {
            url.searchParams.set("api_key", apiKey.trim());
        }
        if (mailto?.trim()) {
            url.searchParams.set("mailto", mailto.trim());
        }

        const response = await fetch(url, {
            headers: { Accept: "application/json" },
            signal: AbortSignal.timeout(CITATION_LOOKUP_TIMEOUT_MS),
        });
        if (!response.ok) return null;

        const data = (await response.json()) as { cited_by_count?: unknown };
        return parseNonNegativeInt(data?.cited_by_count);
    } catch {
        return null;
    }
}

export async function syncPublicationCitations(options?: {
    limit?: number;
    submissionId?: number;
}): Promise<CitationSyncSummary> {
    const limit = Math.max(1, Math.min(options?.limit ?? DEFAULT_MAX_PAPERS_PER_RUN, 200));
    const mailto = process.env["CROSSREF_DEPOSITOR_EMAIL"] || "editor@ijitest.org";
    const openAlexApiKey = process.env["OPENALEX_API_KEY"];

    const conditions = [isNotNull(publications.doi)];
    if (options?.submissionId !== undefined) {
        conditions.push(eq(publications.submissionId, options.submissionId));
    } else {
        conditions.push(eq(submissions.status, "published"));
    }

    const targets = await db
        .select({
            publicationId: publications.id,
            submissionId: publications.submissionId,
            paperId: submissions.paperId,
            doi: publications.doi,
            citations: publications.citations,
        })
        .from(publications)
        .innerJoin(submissions, eq(publications.submissionId, submissions.id))
        .where(and(...conditions))
        .limit(limit);

    const summary: CitationSyncSummary = {
        checked: targets.length,
        updated: 0,
        errors: 0,
        results: [],
    };

    const tagsToPurge = new Set<string>();

    for (let offset = 0; offset < targets.length; offset += CITATION_BATCH_SIZE) {
        const batch = targets.slice(offset, offset + CITATION_BATCH_SIZE);
        const batchItems = await Promise.all(
            batch.map(async (item): Promise<CitationSyncItemResult | null> => {
                const doi = item.doi?.trim();
                if (!doi) return null;

                const [crossrefCount, openAlexCount] = await Promise.all([
                    fetchCrossrefCitationCount(doi, mailto),
                    fetchOpenAlexCitationCount(doi, openAlexApiKey, mailto),
                ]);

                if (crossrefCount === null && openAlexCount === null) {
                    summary.errors += 1;
                    return {
                        submissionId: item.submissionId,
                        paperId: item.paperId,
                        doi,
                        previousCitations: item.citations,
                        citations: item.citations,
                        crossrefCount: null,
                        openAlexCount: null,
                        updated: false,
                    };
                }

                const fetchedMax = Math.max(crossrefCount ?? 0, openAlexCount ?? 0);
                const nextCitations = Math.max(item.citations, fetchedMax);
                const changed = nextCitations !== item.citations;

                if (changed) {
                    await db
                        .update(publications)
                        .set({ citations: nextCitations })
                        .where(eq(publications.id, item.publicationId));

                    summary.updated += 1;
                    tagsToPurge.add(CACHE_TAGS.SUBMISSION(item.submissionId));
                    if (item.paperId) {
                        tagsToPurge.add(CACHE_TAGS.PAPER(item.paperId));
                    }
                }

                return {
                    submissionId: item.submissionId,
                    paperId: item.paperId,
                    doi,
                    previousCitations: item.citations,
                    citations: nextCitations,
                    crossrefCount,
                    openAlexCount,
                    updated: changed,
                };
            }),
        );

        for (const entry of batchItems) {
            if (entry) summary.results.push(entry);
        }
    }

    if (summary.updated > 0) {
        tagsToPurge.add(CACHE_TAGS.PUBLICATIONS);
        tagsToPurge.add(CACHE_TAGS.ARCHIVES);
        tagsToPurge.add(CACHE_TAGS.LATEST_ISSUE);
        purgeCacheTags(...tagsToPurge);
    }

    return summary;
}
