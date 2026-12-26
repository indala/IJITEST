"use server";
import "server-only"

import { db } from "@/lib/db";
import {
    submissions,
    volumesIssues,
    publications,
    submissionVersions,
    submissionAuthors
} from "@/db/schema";
import {
    type Issue,
    type PaperWithPublication
} from "@/db/types";
import {
    type ActionResponse,
    actionSuccess,
    actionError,
    serverError
} from "@/lib/action-response";
import { eq, and, ne, sql, desc, inArray, asc } from "drizzle-orm";
import { revalidatePath, updateTag, cacheLife, cacheTag } from "next/cache";
import { purgeCacheTags, purgePublicationRoutes } from "@/lib/cache-invalidation";
import { getSettingsData } from "./settings";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { cacheLogger } from "@/lib/cache-logger";
import { sendEmail, emailTemplates } from "@/lib/mail";
import {
    downloadFileFromStorage,
    triggerPdfBranding,
    getRelativePath,
} from "@/lib/fs-utils";
import { getStorageServiceClient, type IssueBookMetadata } from "@/lib/storage-service-client";
import { isValidDoi, normalizeDoi, normalizeDoiPrefix } from "@/lib/doi-config";
import { getSubmissionById } from "./submissions";
import { getPaperById } from "./archives";
import { invalidateAuthorActionsCount } from "./notifications";
import { createNotification } from "@/lib/notification-service";
import { logSubmissionEvent } from "@/lib/event-log";
import { isCrossrefWorkForDoi } from "@/lib/crossref-status";
import { tryAutoDepositToZenodo } from "./doi-registration";
import { getServerSession } from "@/lib/auth";
import { headers } from "next/headers";
import { checkRateLimit } from "@/lib/rate-limit";
import { submitToIndexNow } from "@/lib/indexnow";
import { isBot } from "@/lib/bot-detector";
import {
    listIssuesWithPaperCounts,
    listPapersByIssue,
} from "@/features/publications/server/publication.repository";
import type { SubmissionUI } from "@/db/contracts";

function formatPublicationDate(d: Date | string | null | undefined): string | null {
    if (!d) return null;
    try {
        const dateObj = typeof d === 'string' ? new Date(d) : d;
        if (isNaN(dateObj.getTime())) return null;
        return new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).format(dateObj);
    } catch {
        return null;
    }
}

function extractFirstAuthor(submission: SubmissionUI): string | null {
    if (submission.authors && submission.authors.length > 0) {
        const sorted = [...submission.authors].sort((a, b) => a.orderIndex - b.orderIndex);
        return sorted[0]?.name?.trim() || submission.authorName || null;
    }
    return submission.authorName || null;
}

function extractRunningTitle(title: string | null | undefined): string | null {
    if (!title) return null;
    const clean = title.trim();
    return clean.length > 80 ? `${clean.slice(0, 77)}...` : clean;
}


/**
 * Create a new volume/issue
 */
export async function createVolumeIssue(formData: FormData): Promise<ActionResponse> {
    const session = await getServerSession();
    if (!session?.user || session.user.role !== 'admin') {
        return actionError("Unauthorized");
    }

    const volume = parseInt(formData.get('volume') as string);
    const issue = parseInt(formData.get('issue') as string);
    const year = parseInt(formData.get('year') as string);
    const monthRange = formData.get('monthRange') as string;

    if (isNaN(volume) || isNaN(issue) || isNaN(year)) {
        return actionError("Volume, Issue, and Year must be valid numbers");
    }

    try {
        // 1. Check for duplicates
        const existing = await db.select().from(volumesIssues).where(and(
            eq(volumesIssues.volumeNumber, volume),
            eq(volumesIssues.issueNumber, issue),
            eq(volumesIssues.year, year)
        )).limit(1);

        if (existing.length > 0) {
            return actionError("Volume/Issue already exists for this year.");
        }

        await db.insert(volumesIssues).values({
            volumeNumber: volume,
            issueNumber: issue,
            year: year,
            monthRange: monthRange,
            status: 'open'
        });
        revalidatePath('/admin/publications');
        cacheLogger.invalidation(CACHE_TAGS.PUBLICATIONS, "createVolumeIssue");
        updateTag(CACHE_TAGS.PUBLICATIONS);
        updateTag(CACHE_TAGS.ARCHIVES);
        updateTag(CACHE_TAGS.LATEST_ISSUE);
        return actionSuccess();
    } catch (error) {
        console.error("Create Publication Error:", error);
        return serverError(error, "create publication");
    }
}

/**
 * Fetch all volumes and issues with paper counts (Admin / Editor panel)
 */
export async function getVolumesIssues(): Promise<ActionResponse<(Issue & { paperCount: number })[]>> {
    try {
        const session = await getServerSession();
        if (!session?.user || !['admin', 'editor'].includes(session.user.role)) {
            return actionError("Unauthorized");
        }

        const data = await listIssuesWithPaperCounts();
        return actionSuccess(data);
    } catch (error) {
        console.error("Fetch Volumes/Issues Error:", error);
        return serverError<(Issue & { paperCount: number })[]>(error, "fetch issues");
    }
}

/**
 * Get the latest published issue
 */
export async function getLatestPublishedIssue(): Promise<ActionResponse<Issue>> {
    'use cache'
    cacheLife('archive')
    cacheTag(CACHE_TAGS.PUBLICATIONS, CACHE_TAGS.LATEST_ISSUE)

    try {
        cacheLogger.miss(CACHE_TAGS.PUBLICATIONS, "getLatestPublishedIssue");
        const rows = await db.select()
            .from(volumesIssues)
            .where(eq(volumesIssues.status, 'published'))
            .orderBy(desc(volumesIssues.year), desc(volumesIssues.volumeNumber), desc(volumesIssues.issueNumber))
            .limit(1);
        if (!rows[0]) return actionError<Issue>("No published issues found");
        return actionSuccess(rows[0]);
    } catch (error) {
        cacheLogger.error(CACHE_TAGS.PUBLICATIONS, error);
        return serverError<Issue>(error, "fetch issue");
    }
}

/**
 * Get the highest endPage across all publications in a volume.
 */
async function getVolumeLastPage(volumeNumber: number, excludeSubmissionId?: number): Promise<number> {
    const conditions = [eq(volumesIssues.volumeNumber, volumeNumber)];
    if (excludeSubmissionId !== undefined) {
        conditions.push(ne(publications.submissionId, excludeSubmissionId));
    }

    const [maxPageRow] = await db
        .select({
            lastPage: sql<number>`MAX(${publications.endPage})`
        })
        .from(publications)
        .innerJoin(volumesIssues, eq(publications.issueId, volumesIssues.id))
        .where(and(...conditions));

    return maxPageRow?.lastPage || 0;
}

/**
 * Calculate the next start and end page for a manuscript based on its volume's continuous pagination
 */
export async function getIssueNextPages(
    issueId: number,
    submissionId?: number
): Promise<ActionResponse<{ startPage: number; endPage: number; pageCount: number; previousEndPage: number }>> {
    try {
        const session = await getServerSession();
        if (!session?.user || !["admin", "editor"].includes(session.user.role)) {
            return actionError("Unauthorized");
        }

        const [issue] = await db
            .select({ volumeNumber: volumesIssues.volumeNumber })
            .from(volumesIssues)
            .where(eq(volumesIssues.id, issueId));

        if (!issue) {
            return actionError("Target publication cycle not found.");
        }

        const previousEndPage = await getVolumeLastPage(issue.volumeNumber, submissionId);
        const startPage = previousEndPage + 1;
        let pageCount = 1;

        if (submissionId) {
            const subRes = await getSubmissionById(submissionId);
            if (subRes.success && subRes.data) {
                const latestPdf = subRes.data.allFiles.find(f => f.fileType === 'pdfVersion') ||
                                  subRes.data.allFiles.find(f => f.fileType === 'mainManuscript');
                if (latestPdf?.fileUrl) {
                    try {
                        const pdfBytes = await downloadFileFromStorage(latestPdf.fileUrl);
                        const { PDFDocument } = await import('pdf-lib');
                        const pdfDoc = await PDFDocument.load(pdfBytes);
                        pageCount = Math.max(1, pdfDoc.getPageCount());
                    } catch (err) {
                        console.error("Failed to read PDF for page count preview:", err);
                    }
                }
            }
        }

        const endPage = startPage + pageCount - 1;
        return actionSuccess({
            startPage,
            endPage,
            pageCount,
            previousEndPage
        });
    } catch (error) {
        console.error("Failed to calculate issue pages:", error);
        return actionError("Failed to calculate issue pages");
    }
}

/**
 * Assign a paper to an issue, brand its PDF, and update its status appropriately
 */
export async function assignPaperToIssue(
    submissionId: number,
    issueId: number,
    startPage?: number,
    endPage?: number,
    customDoi?: string | null,
    doiProviderInput?: 'none' | 'crossref' | 'zenodo' | 'custom'
): Promise<ActionResponse> {
    try {
        const session = await getServerSession();
        if (!session?.user || session.user.role !== 'admin') {
            return actionError("Unauthorized");
        }

        // 1. Fetch Composite Submission Details OUTSIDE transaction
        const subRes = await getSubmissionById(submissionId);
        if (!subRes.success) return actionError(subRes.error);
        if (!subRes.data) return actionError("Submission not found");
        const submission = subRes.data;

        // 2. Enforce status gate — only accepted/published papers can be assigned
        if (submission.status !== 'accepted' && submission.status !== 'published') {
            return actionError("Manuscript must be officially 'Accepted' before issue assignment.");
        }

        // 3. Resolve PDF & Issue details OUTSIDE transaction
        const latestPdf = submission.allFiles.find(f => f.fileType === 'pdfVersion') ||
                          submission.allFiles.find(f => f.fileType === 'mainManuscript');
        if (!latestPdf?.fileUrl) {
            return actionError("No valid manuscript file found for publication packaging.");
        }

        const [issue] = await db.select().from(volumesIssues).where(eq(volumesIssues.id, issueId));
        if (!issue) {
            return actionError("Target publication cycle not found.");
        }

        const isIssuePublished = issue.status === 'published';
        const settings = await getSettingsData();

        // 4. Auto-Page Numbering Logic (continuous across the volume, outside transaction)
        let finalStartPage = startPage;
        let finalEndPage = endPage;

        if (finalStartPage === undefined || finalEndPage === undefined) {
            const lastPage = await getVolumeLastPage(issue.volumeNumber, submissionId);
            if (finalStartPage === undefined) finalStartPage = lastPage + 1;
            const startNum = finalStartPage as number;
            if (finalEndPage === undefined) {
                try {
                    const pdfBytes = await downloadFileFromStorage(latestPdf.fileUrl);
                    const { PDFDocument } = await import('pdf-lib');
                    const pdfDoc = await PDFDocument.load(pdfBytes);
                    finalEndPage = startNum + pdfDoc.getPageCount() - 1;
                } catch (pdfErr) {
                    console.error("Failed to read PDF for page count:", pdfErr);
                    finalEndPage = startNum;
                }
            }
        }
        const confirmedStartPage = finalStartPage as number;
        const confirmedEndPage = finalEndPage as number;

        // 5. Selective DOI Resolution Logic
        const doiPrefix = normalizeDoiPrefix(settings['doiPrefix']);
        let resolvedDoi: string | null = null;
        if (customDoi !== undefined) {
            // Admin explicitly provided or cleared DOI
            resolvedDoi = customDoi && customDoi.trim().length > 0 ? normalizeDoi(customDoi, doiProviderInput) : null;
        } else {
            // DOI assignment is always explicit. Never generate a DOI automatically.
            resolvedDoi = null;
        }

        if (resolvedDoi && doiProviderInput === 'crossref') {
            if (!isValidDoi(resolvedDoi)) {
                return actionError("Enter a valid DOI, for example 10.68139/ijitest.2026.001.");
            }
            if (!resolvedDoi.toLowerCase().startsWith(`${doiPrefix.toLowerCase()}/`)) {
                return actionError(`Crossref DOI must use the journal prefix ${doiPrefix}.`);
            }
            const existingDoi = await db.select({ id: publications.id, submissionId: publications.submissionId })
                .from(publications)
                .where(eq(publications.doi, resolvedDoi))
                .limit(1);
            if (existingDoi[0] && existingDoi[0].submissionId !== submissionId) {
                return actionError("That DOI is already assigned to another publication.");
            }
        }

        let resolvedProvider: 'none' | 'crossref' | 'zenodo' | 'custom' = doiProviderInput || 'none';
        if (doiProviderInput) {
            resolvedProvider = doiProviderInput;
        } else if (resolvedDoi) {
            if (resolvedDoi.startsWith(doiPrefix)) {
                resolvedProvider = 'crossref';
            } else if (resolvedDoi.toLowerCase().includes('zenodo')) {
                resolvedProvider = 'zenodo';
            } else {
                resolvedProvider = 'custom';
            }
        } else {
            resolvedProvider = 'none';
        }

        if (resolvedProvider === 'none' || !resolvedDoi) {
            resolvedProvider = 'none';
            resolvedDoi = null;
        }

        const existingPublicationRows = await db.select({
            doi: publications.doi,
            doiProvider: publications.doiProvider,
            doiRegistrationStatus: publications.doiRegistrationStatus,
            doiRegistrationBatchId: publications.doiRegistrationBatchId,
        })
            .from(publications)
            .where(eq(publications.submissionId, submissionId))
            .limit(1);
        const existingPublication = existingPublicationRows[0];
        const isExistingCrossrefDepositPending =
            existingPublication?.doiProvider === 'crossref' &&
            existingPublication.doiRegistrationStatus === 'pending';
        if (
            isExistingCrossrefDepositPending &&
            (
                existingPublication.doi?.toLowerCase() !== resolvedDoi?.toLowerCase() ||
                resolvedProvider !== existingPublication.doiProvider
            )
        ) {
            return actionError("The current Crossref DOI has a deposit pending. Wait for its status to resolve before changing the DOI or provider.");
        }

        // 6. Commit assignment inside a row-locked transaction BEFORE branding PDF
        //    so a concurrent Crossref deposit cannot race with PDF generation.
        const brandedFileName = `${submission.paperId}-published.pdf`;
        const brandedRelativePath = `/api/files/published/${brandedFileName}`;
        const cleanInput = latestPdf.fileUrl;
        const publishedDate = isIssuePublished ? new Date() : null;
        const targetStatus = isIssuePublished ? 'published' : 'accepted';

        const assignmentSaved = await db.transaction(async (tx) => {
            const [currentPublication] = await tx.select({
                doi: publications.doi,
                doiProvider: publications.doiProvider,
                doiRegistrationStatus: publications.doiRegistrationStatus,
                doiRegistrationBatchId: publications.doiRegistrationBatchId,
            })
                .from(publications)
                .where(eq(publications.submissionId, submissionId))
                .for("update");
            const currentCrossrefDepositPending =
                currentPublication?.doiProvider === 'crossref' &&
                currentPublication.doiRegistrationStatus === 'pending';
            if (
                currentCrossrefDepositPending &&
                (
                    currentPublication.doi?.toLowerCase() !== resolvedDoi?.toLowerCase() ||
                    resolvedProvider !== currentPublication.doiProvider
                )
            ) {
                return false;
            }

            await tx.insert(publications).values({
                submissionId,
                issueId,
                finalPdfUrl: brandedRelativePath,
                startPage: confirmedStartPage,
                endPage: confirmedEndPage,
                doi: resolvedDoi,
                doiProvider: resolvedProvider,
                doiRegistrationStatus: currentCrossrefDepositPending ? 'pending' : 'none',
                doiRegistrationBatchId: currentCrossrefDepositPending
                    ? currentPublication.doiRegistrationBatchId
                    : null,
                publishedAt: publishedDate
            }).onDuplicateKeyUpdate({
                set: {
                    issueId,
                    finalPdfUrl: brandedRelativePath,
                    startPage: confirmedStartPage,
                    endPage: confirmedEndPage,
                    doi: resolvedDoi,
                    doiProvider: resolvedProvider,
                    doiRegistrationStatus: currentCrossrefDepositPending ? 'pending' : 'none',
                    doiRegistrationBatchId: currentCrossrefDepositPending
                        ? currentPublication.doiRegistrationBatchId
                        : null,
                    publishedAt: publishedDate
                }
            });

            await tx.update(submissions)
                .set({ status: targetStatus, issueId })
                .where(eq(submissions.id, submissionId));
            return true;
        });
        if (!assignmentSaved) {
            return actionError("The current Crossref DOI has a deposit pending. Wait for its status to resolve before changing the DOI or provider.");
        }

        // 7. Generate Branded PDF after DB lock & claim succeed
        try {
            await triggerPdfBranding(cleanInput, brandedRelativePath, {
                journalName: settings['journalName'] || "International Journal of Innovative Trends in Engineering Science and Technology",
                journalShortName: settings['journalShortName'] || "IJITEST",
                volume: issue.volumeNumber,
                issue: issue.issueNumber,
                year: issue.year,
                monthRange: issue.monthRange || "",
                issn: settings['issnNumber'] || "3139-6887",
                website: settings['journalWebsite'] || "https://ijitest.org",
                paperId: submission.paperId,
                startPage: confirmedStartPage,
                endPage: confirmedEndPage,
                doi: resolvedDoi,
                license: "Creative Commons Attribution 4.0 International (CC BY 4.0)",
                receivedDate: formatPublicationDate(submission.submittedAt),
                acceptedDate: formatPublicationDate(submission.decisionAt),
                firstAuthor: extractFirstAuthor(submission),
                runningTitle: extractRunningTitle(submission.title),
            });
        } catch (brandingError) {
            console.error("Assign Paper post-commit PDF branding failed:", {
                submissionId,
                paperId: submission.paperId,
                issueId,
                brandedRelativePath,
                error: brandingError,
            });
            await logSubmissionEvent({
                submissionId,
                eventType: 'comment_added',
                userId: session.user.id,
                description: `Paper assigned to Volume ${issue.volumeNumber}, Issue ${issue.issueNumber}, but branded PDF generation failed and requires retry.`,
                metadata: {
                    action: 'branding_failed',
                    issueId,
                    volume: issue.volumeNumber,
                    issue: issue.issueNumber,
                    brandedRelativePath,
                },
            }).catch((logErr) => console.error("Failed to log branding failure event:", logErr));

            purgeCacheTags(
                CACHE_TAGS.SUBMISSION(submissionId),
                CACHE_TAGS.SUBMISSIONS,
                CACHE_TAGS.PUBLICATIONS,
                CACHE_TAGS.ARCHIVES,
                CACHE_TAGS.LATEST_ISSUE,
                CACHE_TAGS.PUBLIC_DATA,
                CACHE_TAGS.PAPER(submission.paperId),
            );
            revalidatePath(`/admin/submissions/${submissionId}`);
            revalidatePath(`/editor/submissions/${submissionId}`);
            revalidatePath('/admin/publications');
            return actionError("Paper assignment was saved, but branded PDF generation failed. Please re-run assignment to regenerate the branded PDF.");
        }

        // 7. Notifications & Search Engine indexing (only if issue is already published)
        if (isIssuePublished) {
            const template = await emailTemplates.manuscriptPublished(
                submission.authorName,
                submission.title,
                submission.paperId,
                issue.volumeNumber,
                issue.issueNumber,
                issue.year
            );
            sendEmail({ to: submission.authorEmail, subject: template.subject, html: template.html })
                .catch(e => console.error("Publication email failed:", e));

            try {
                await createNotification({
                    userId: submission.correspondingAuthorId,
                    createdByUserId: session.user.id,
                    type: "paper_published",
                    priority: "high",
                    message: `Congratulations! Your manuscript ${submission.paperId} has been successfully published in Vol ${issue.volumeNumber}, Issue ${issue.issueNumber}.`,
                    actionLink: `/article/${submission.paperId}`,
                    metadata: { submissionId, paperId: submission.paperId }
                });
            } catch (e) {
                console.error("In-app publication notification failed:", e);
            }

            const baseUrl = (process.env['NEXT_PUBLIC_APP_URL'] || 'https://ijitest.org').replace(/\/$/, '');
            const paperUrl = `${baseUrl}/current-issue/volume${issue.volumeNumber}/issue${issue.issueNumber}/${submission.paperId}`;
            submitToIndexNow([paperUrl])
                .catch((e: unknown) => console.error("IndexNow submission failed:", e));

            await logSubmissionEvent({
                submissionId,
                eventType: 'paper_published',
                userId: session.user.id,
                description: `Paper published in Volume ${issue.volumeNumber}, Issue ${issue.issueNumber} (pp. ${confirmedStartPage}-${confirmedEndPage})${resolvedDoi ? ` with DOI: ${resolvedDoi}` : ''}.`,
                metadata: {
                    volume: issue.volumeNumber,
                    issue: issue.issueNumber,
                    pages: `${confirmedStartPage}-${confirmedEndPage}`,
                    ...(resolvedDoi ? { doi: resolvedDoi } : {}),
                }
            });
        } else {
            try {
                await createNotification({
                    userId: submission.correspondingAuthorId,
                    createdByUserId: session.user.id,
                    type: "paper_accepted",
                    priority: "medium",
                    message: `Your manuscript ${submission.paperId} has been assigned to Volume ${issue.volumeNumber}, Issue ${issue.issueNumber} and scheduled for publication.`,
                    actionLink: `/author/submissions/${submissionId}`,
                    metadata: { submissionId, paperId: submission.paperId }
                });
            } catch (e) {
                console.error("In-app publication notification failed:", e);
            }

            await logSubmissionEvent({
                submissionId,
                eventType: 'paper_scheduled',
                userId: session.user.id,
                description: `Manuscript assigned to Volume ${issue.volumeNumber}, Issue ${issue.issueNumber} (scheduled for issue release).`,
                metadata: {
                    volume: issue.volumeNumber,
                    issue: issue.issueNumber,
                    pages: `${confirmedStartPage}-${confirmedEndPage}`,
                }
            });
        }

        if (submission.correspondingAuthorId) {
            await invalidateAuthorActionsCount(submission.correspondingAuthorId);
        }
        revalidatePath(`/admin/submissions/${submissionId}`);
        revalidatePath(`/editor/submissions/${submissionId}`);
        revalidatePath('/admin/submissions');
        revalidatePath('/editor/submissions');
        revalidatePath('/admin/publications');
        if (issue.status === 'published') {
            purgePublicationRoutes(issue.volumeNumber, issue.issueNumber, submission?.paperId);
        }

        const tagsToPurge: string[] = [
            CACHE_TAGS.SUBMISSION(submissionId),
            CACHE_TAGS.SUBMISSIONS,
            CACHE_TAGS.PUBLICATIONS,
            CACHE_TAGS.ARCHIVES,
            CACHE_TAGS.LATEST_ISSUE,
            CACHE_TAGS.PUBLIC_DATA,
        ];
        if (submission?.paperId) {
            tagsToPurge.push(CACHE_TAGS.PAPER(submission.paperId));
        }
        purgeCacheTags(...tagsToPurge);
        return actionSuccess();
    } catch (error) {
        console.error("Assign Paper Error:", error);
        return serverError(error, "assign paper to issue");
    }
}



/**
 * Publish an entire issue and transition all assigned papers to published
 */
export async function publishIssue(id: number): Promise<ActionResponse> {
    try {
        const session = await getServerSession();
        if (!session?.user || session.user.role !== 'admin') {
            return actionError("Unauthorized");
        }

        // 1. Fetch the previous latest published issue before publishing the new one
        const prevLatestIssueRows = await db.select()
            .from(volumesIssues)
            .where(eq(volumesIssues.status, 'published'))
            .orderBy(desc(volumesIssues.year), desc(volumesIssues.volumeNumber), desc(volumesIssues.issueNumber))
            .limit(1);
        const prevLatestIssue = prevLatestIssueRows[0];

        const issueRows = await db.select().from(volumesIssues).where(eq(volumesIssues.id, id)).limit(1);
        const issue = issueRows[0];
        if (!issue) return actionError("Issue not found");

        // 2. Fetch papers for the newly published issue
        const issuePapers = await db.select({
            id: submissions.id,
            paperId: submissions.paperId,
            authorId: submissions.correspondingAuthorId
        })
            .from(submissions)
            .where(eq(submissions.issueId, id));

        // 3. Publish the issue and update all assigned papers
        await db.transaction(async (tx) => {
            await tx.update(volumesIssues)
                .set({ status: 'published' })
                .where(eq(volumesIssues.id, id));

            await tx.update(submissions)
                .set({ status: 'published' })
                .where(eq(submissions.issueId, id));

            await tx.update(publications)
                .set({ publishedAt: new Date() })
                .where(eq(publications.issueId, id));
        });

        const baseUrl = (process.env['NEXT_PUBLIC_APP_URL'] || 'https://ijitest.org').replace(/\/$/, '');
        const urlsToSubmit: string[] = [];

        // 4. Send email & in-app notifications and collect URLs for newly published papers
        if (issuePapers.length > 0) {
            const notificationTasks = issuePapers.map(async (paper) => {
                urlsToSubmit.push(`${baseUrl}/current-issue/volume${issue.volumeNumber}/issue${issue.issueNumber}/${paper.paperId}`);

                try {
                    const subRes = await getSubmissionById(paper.id);
                    if (subRes.success && subRes.data) {
                        const sub = subRes.data;
                        const template = await emailTemplates.manuscriptPublished(
                            sub.authorName,
                            sub.title,
                            sub.paperId,
                            issue.volumeNumber,
                            issue.issueNumber,
                            issue.year
                        );
                        sendEmail({ to: sub.authorEmail, subject: template.subject, html: template.html })
                            .catch(e => console.error(`Publication email failed for ${paper.paperId}:`, e));

                        await createNotification({
                            userId: sub.correspondingAuthorId,
                            createdByUserId: session.user.id,
                            type: "paper_published",
                            priority: "high",
                            message: `Congratulations! Your manuscript ${sub.paperId} has been successfully published in Vol ${issue.volumeNumber}, Issue ${issue.issueNumber}.`,
                            actionLink: `/article/${sub.paperId}`,
                            metadata: { submissionId: sub.id, paperId: sub.paperId }
                        });
                    }
                } catch (e) {
                    console.error(`Failed to notify for paper ${paper.id}:`, e);
                }
            });

            await Promise.allSettled(notificationTasks);
        }

        // 5. Fetch papers for the previous latest issue (which are now archived)
        if (prevLatestIssue && prevLatestIssue.id !== id) {
            const prevIssuePapers = await db.select({
                paperId: submissions.paperId
            })
                .from(submissions)
                .where(eq(submissions.issueId, prevLatestIssue.id));

            if (prevIssuePapers.length > 0) {
                prevIssuePapers.forEach(paper => {
                    urlsToSubmit.push(`${baseUrl}/archives/volume${prevLatestIssue.volumeNumber}/issue${prevLatestIssue.issueNumber}/${paper.paperId}`);
                });
            }
        }

        // 6. Submit all updated URLs to IndexNow (Bing, Yandex, Naver)
        if (urlsToSubmit.length > 0) {
            submitToIndexNow(urlsToSubmit)
                .catch((e: unknown) => console.error("IndexNow batch submission failed:", e));
        }

        purgePublicationRoutes(issue.volumeNumber, issue.issueNumber);
        if (prevLatestIssue) {
            purgePublicationRoutes(prevLatestIssue.volumeNumber, prevLatestIssue.issueNumber);
        }

        const tagsToPurge: string[] = [
            CACHE_TAGS.SUBMISSIONS,
            CACHE_TAGS.PUBLICATIONS,
            CACHE_TAGS.ARCHIVES,
            CACHE_TAGS.LATEST_ISSUE,
            CACHE_TAGS.PUBLIC_DATA,
        ];
        issuePapers.forEach(paper => {
            if (paper?.id) tagsToPurge.push(CACHE_TAGS.SUBMISSION(paper.id));
            if (paper?.paperId) tagsToPurge.push(CACHE_TAGS.PAPER(paper.paperId));
        });
        purgeCacheTags(...tagsToPurge);
        return actionSuccess();
    } catch (error) {
        console.error("Publish Issue Error:", error);
        return serverError(error, "publish issue");
    }
}

/**
 * Get papers assigned to a specific issue
 */
export async function getPapersByIssueId(issueId: number): Promise<ActionResponse<PaperWithPublication[]>> {
    try {
        const session = await getServerSession();
        if (!session?.user || session.user.role !== 'admin') {
            return actionError("Unauthorized");
        }

        // Return structured data for the issue listing
        const data = await listPapersByIssue(issueId);

        return actionSuccess(data);
    } catch (error) {
        console.error("Get Papers By Issue Error:", error);
        return serverError<PaperWithPublication[]>(error, "fetch papers for issue");
    }
}

/**
 * Unassign a paper from an issue
 */
export async function unassignPaperFromIssue(submissionId: number): Promise<ActionResponse> {
    try {
        const session = await getServerSession();
        if (!session?.user || session.user.role !== 'admin') {
            return actionError("Unauthorized");
        }

        const subRows = await db.select({
            id: submissions.id,
            paperId: submissions.paperId
        }).from(submissions).where(eq(submissions.id, submissionId)).limit(1);
        const sub = subRows[0];

        await db.transaction(async (tx) => {
            await tx.delete(publications).where(eq(publications.submissionId, submissionId));
            await tx.update(submissions)
                .set({ issueId: null, status: 'accepted' })
                .where(eq(submissions.id, submissionId));
        });

        revalidatePath('/admin/publications');
        revalidatePath('/admin/submissions');
        revalidatePath('/', 'page');
        revalidatePath('/archives', 'layout');
        revalidatePath('/current-issue', 'layout');
        cacheLogger.invalidation(CACHE_TAGS.PUBLICATIONS, `unassignPaperFromIssue ${submissionId}`);
        updateTag(CACHE_TAGS.SUBMISSION(submissionId));
        if (sub?.paperId) {
            updateTag(CACHE_TAGS.PAPER(sub.paperId));
        }
        updateTag(CACHE_TAGS.SUBMISSIONS);
        updateTag(CACHE_TAGS.PUBLICATIONS);
        updateTag(CACHE_TAGS.ARCHIVES);
        updateTag(CACHE_TAGS.LATEST_ISSUE);
        updateTag(CACHE_TAGS.PUBLIC_DATA);
        return actionSuccess();
    } catch (error) {
        return serverError(error, "unassign paper from issue");
    }
}

/**
 * Update an existing volume/issue
 */
export async function updateVolumeIssue(id: number, formData: FormData): Promise<ActionResponse> {
    try {
        const session = await getServerSession();
        if (!session?.user || session.user.role !== 'admin') {
            return actionError("Unauthorized");
        }

        const volume = parseInt(formData.get('volume') as string);
        const issue = parseInt(formData.get('issue') as string);
        const year = parseInt(formData.get('year') as string);
        const monthRange = formData.get('monthRange') as string;

        if (isNaN(volume) || isNaN(issue) || isNaN(year)) {
            return actionError("Volume, Issue, and Year must be valid numbers");
        }

        await db.update(volumesIssues)
            .set({
                volumeNumber: volume,
                issueNumber: issue,
                year: year,
                monthRange: monthRange
            })
            .where(eq(volumesIssues.id, id));

        revalidatePath('/admin/publications');
        revalidatePath('/', 'page');
        revalidatePath('/archives', 'layout');
        revalidatePath('/current-issue', 'layout');
        revalidatePath(`/archives/volume${volume}`, 'page');
        revalidatePath(`/archives/volume${volume}/issue${issue}`, 'page');
        cacheLogger.invalidation(CACHE_TAGS.PUBLICATIONS, `updateVolumeIssue ${id}`);
        updateTag(CACHE_TAGS.PUBLICATIONS);
        updateTag(CACHE_TAGS.ARCHIVES);
        updateTag(CACHE_TAGS.LATEST_ISSUE);
        updateTag(CACHE_TAGS.PUBLIC_DATA);
        return actionSuccess();
    } catch (error) {
        console.error("Update Publication Error:", error);
        return serverError(error, "update publication");
    }
}

/**
 * Delete a volume/issue (unassigns papers first)
 */
export async function deleteVolumeIssue(id: number): Promise<ActionResponse> {
    try {
        const session = await getServerSession();
        if (!session?.user || session.user.role !== 'admin') {
            return actionError("Unauthorized: Admin access required.");
        }

        const papers = await db.select({
            id: submissions.id,
            paperId: submissions.paperId
        }).from(submissions).where(eq(submissions.issueId, id));

        await db.transaction(async (tx) => {
            // 1. Unassign all papers
            await tx.delete(publications).where(eq(publications.issueId, id));
            await tx.update(submissions)
                .set({ issueId: null, status: 'accepted' })
                .where(eq(submissions.issueId, id));

            // 2. Delete issue
            await tx.delete(volumesIssues).where(eq(volumesIssues.id, id));
        });

        papers.forEach(paper => {
            if (paper?.id) updateTag(CACHE_TAGS.SUBMISSION(paper.id));
            if (paper?.paperId) updateTag(CACHE_TAGS.PAPER(paper.paperId));
        });

        revalidatePath('/admin/publications');
        revalidatePath('/admin/submissions');
        revalidatePath('/', 'page');
        revalidatePath('/archives', 'layout');
        revalidatePath('/current-issue', 'layout');
        cacheLogger.invalidation(CACHE_TAGS.PUBLICATIONS, `deleteVolumeIssue ${id}`);
        updateTag(CACHE_TAGS.SUBMISSIONS);
        updateTag(CACHE_TAGS.PUBLICATIONS);
        updateTag(CACHE_TAGS.ARCHIVES);
        updateTag(CACHE_TAGS.LATEST_ISSUE);
        updateTag(CACHE_TAGS.PUBLIC_DATA);

        return actionSuccess();
    } catch (error) {
        return serverError(error, "delete publication");
    }
}

/**
 * Increment view count for a published paper (COUNTER Compliant)
 */
export async function incrementPaperViews(submissionId: number): Promise<ActionResponse> {
    try {
        const headerList = await headers();
        const userAgent = headerList.get("user-agent") || "";
        if (isBot(userAgent)) {
            // COUNTER standard: silently ignore automated spiders and bots
            return actionSuccess();
        }

        const ip = headerList.get("x-forwarded-for") || "127.0.0.1";
        const limit = await checkRateLimit({
            key: `pub:views:${ip}:${submissionId}`,
            max: 5,
            windowMs: 60 * 1000
        });
        if (!limit.allowed) {
            return actionError("Too many view requests");
        }

        const pubRows = await db.select({ id: publications.id })
            .from(publications)
            .where(eq(publications.submissionId, submissionId))
            .limit(1);

        const pub = pubRows[0];
        if (!pub) {
            return actionError("Publication not found");
        }

        const pubId = pub.id;

        await db.update(publications)
            .set({ views: sql`views + 1` })
            .where(eq(publications.submissionId, submissionId));

        // COUNTER R5: Atomic UPSERT for Total Item Investigations
        await db.execute(sql`
            INSERT INTO usage_stats (publication_id, year, month, metric_type, metric_count)
            VALUES (${pubId}, YEAR(CURRENT_DATE), MONTH(CURRENT_DATE), 'total_item_investigations', 1)
            ON DUPLICATE KEY UPDATE metric_count = metric_count + 1
        `);

        // COUNTER R5: Check 24-hour unique investigation window
        const uniqueLimit = await checkRateLimit({
            key: `pub:uniq_view:${ip}:${submissionId}`,
            max: 1,
            windowMs: 24 * 60 * 60 * 1000
        });
        if (uniqueLimit.allowed) {
            await db.execute(sql`
                INSERT INTO usage_stats (publication_id, year, month, metric_type, metric_count)
                VALUES (${pubId}, YEAR(CURRENT_DATE), MONTH(CURRENT_DATE), 'unique_item_investigations', 1)
                ON DUPLICATE KEY UPDATE metric_count = metric_count + 1
            `);
        }

        return actionSuccess();
    } catch (error) {
        console.error("Increment Views Error:", error);
        return actionError("Failed to increment views");
    }
}

/**
 * Increment download count for a published paper (COUNTER Compliant)
 */
export async function incrementPaperDownloads(submissionId: number): Promise<ActionResponse> {
    try {
        const headerList = await headers();
        const userAgent = headerList.get("user-agent") || "";
        if (isBot(userAgent)) {
            // COUNTER standard: silently ignore automated spiders and bots
            return actionSuccess();
        }

        const ip = headerList.get("x-forwarded-for") || "127.0.0.1";
        const limit = await checkRateLimit({
            key: `pub:downloads:${ip}:${submissionId}`,
            max: 5,
            windowMs: 60 * 1000
        });
        if (!limit.allowed) {
            return actionError("Too many download requests");
        }

        const pubRows = await db.select({ id: publications.id })
            .from(publications)
            .where(eq(publications.submissionId, submissionId))
            .limit(1);

        const pub = pubRows[0];
        if (!pub) {
            return actionError("Publication not found");
        }

        const pubId = pub.id;

        await db.update(publications)
            .set({ downloads: sql`downloads + 1` })
            .where(eq(publications.submissionId, submissionId));

        // COUNTER R5: Atomic UPSERT for Total Item Requests
        await db.execute(sql`
            INSERT INTO usage_stats (publication_id, year, month, metric_type, metric_count)
            VALUES (${pubId}, YEAR(CURRENT_DATE), MONTH(CURRENT_DATE), 'total_item_requests', 1)
            ON DUPLICATE KEY UPDATE metric_count = metric_count + 1
        `);

        // COUNTER R5: Check 24-hour unique request window
        const uniqueLimit = await checkRateLimit({
            key: `pub:uniq_dl:${ip}:${submissionId}`,
            max: 1,
            windowMs: 24 * 60 * 60 * 1000
        });
        if (uniqueLimit.allowed) {
            await db.execute(sql`
                INSERT INTO usage_stats (publication_id, year, month, metric_type, metric_count)
                VALUES (${pubId}, YEAR(CURRENT_DATE), MONTH(CURRENT_DATE), 'unique_item_requests', 1)
                ON DUPLICATE KEY UPDATE metric_count = metric_count + 1
            `);
        }

        return actionSuccess();
    } catch (error) {
        console.error("Increment Downloads Error:", error);
        return actionError("Failed to increment downloads");
    }
}

/**
 * Re-runs the PDF branding for an already published paper using the latest settings.
 */
export async function rebrandPaperPdf(submissionId: number): Promise<ActionResponse> {
    try {
        const session = await getServerSession();
        if (!session?.user || session.user.role !== 'admin') {
            return actionError("Unauthorized");
        }

        // 1. Fetch Publication & Issue Details
        const pubRows = await db.select({
            pub: publications,
            sub: submissions,
            issue: volumesIssues
        })
            .from(publications)
            .innerJoin(submissions, eq(publications.submissionId, submissions.id))
            .innerJoin(volumesIssues, eq(publications.issueId, volumesIssues.id))
            .where(eq(publications.submissionId, submissionId))
            .limit(1);

        const row = pubRows[0];
        if (!row) return actionError("Publication not found or not published yet.");
        const { pub, sub, issue } = row;

        // 2. Fetch Latest Versions of this submission to get the original unbranded pdf
        const subRes = await getSubmissionById(submissionId);
        if (!subRes.success) return actionError(subRes.error);
        if (!subRes.data) return actionError("Submission details not found");
        const submission = subRes.data;

        const latestPdf = submission.allFiles.find(f => f.fileType === 'pdfVersion');
        if (!latestPdf) {
            return actionError("Original styled PDF is missing from the submission version records.");
        }

        const settings = await getSettingsData();
        const cleanInput = latestPdf.fileUrl;
        const brandedRelativePath = pub.finalPdfUrl; // Reuse the existing published URL path

        // 3. Trigger branding again on NestJS backend
        await triggerPdfBranding(cleanInput, brandedRelativePath, {
            journalName: settings['journalName'] || "International Journal of Innovative Trends in Engineering Science and Technology",
            journalShortName: settings['journalShortName'] || "IJITEST",
            volume: issue.volumeNumber,
            issue: issue.issueNumber,
            year: issue.year,
            monthRange: issue.monthRange || "",
            issn: settings['issnNumber'] || "3139-6887",
            website: settings['journalWebsite'] || "https://ijitest.org",
            paperId: sub.paperId,
            startPage: pub.startPage,
            endPage: pub.endPage,
            doi: pub.doi,
            license: "Creative Commons Attribution 4.0 International (CC BY 4.0)",
            receivedDate: formatPublicationDate(submission.submittedAt),
            acceptedDate: formatPublicationDate(submission.decisionAt),
            firstAuthor: extractFirstAuthor(submission),
            runningTitle: extractRunningTitle(submission.title),
        });

        await db.update(submissions).set({ updatedAt: new Date() }).where(eq(submissions.id, submissionId));

        revalidatePath(`/admin/submissions/${submissionId}`);
        revalidatePath(`/editor/submissions/${submissionId}`);
        revalidatePath('/admin/submissions');
        revalidatePath('/editor/submissions');
        cacheLogger.invalidation(CACHE_TAGS.SUBMISSION(submissionId), `rebrandPaperPdf ${submissionId}`);
        
        const tagsToPurge = [
            CACHE_TAGS.SUBMISSION(submissionId),
            CACHE_TAGS.PUBLICATIONS,
            CACHE_TAGS.ARCHIVES,
            CACHE_TAGS.LATEST_ISSUE,
        ];
        if (sub.paperId) {
            tagsToPurge.push(CACHE_TAGS.PAPER(sub.paperId));
        }
        purgeCacheTags(...tagsToPurge);

        return actionSuccess();
    } catch (error) {
        console.error("Re-brand Paper Error:", error);
        return serverError(error, "re-brand paper");
    }
}

/**
 * Update, assign, or remove the DOI of a specific publication.
 * Re-brands the published PDF if it exists so the header/footer reflects the new DOI.
 */
export async function updatePublicationDoi(
    submissionId: number, 
    doi: string | null,
    provider?: 'none' | 'crossref' | 'zenodo' | 'custom'
): Promise<ActionResponse<{ doi: string | null; provider: 'none' | 'crossref' | 'zenodo' | 'custom' }>> {
    try {
        const session = await getServerSession();
        if (!session?.user || !['admin', 'editor'].includes(session.user.role)) {
            return actionError("Unauthorized");
        }

        const cleanDoi = doi && doi.trim().length > 0 ? normalizeDoi(doi, provider) : null;

        // 1. Fetch Publication & Submission Details
        const pubRows = await db.select({
            pub: publications,
            sub: submissions,
            issue: volumesIssues
        })
            .from(publications)
            .innerJoin(submissions, eq(publications.submissionId, submissions.id))
            .innerJoin(volumesIssues, eq(publications.issueId, volumesIssues.id))
            .where(eq(publications.submissionId, submissionId))
            .limit(1);

        const row = pubRows[0];
        if (!row) {
            return actionError("Publication not found for this submission.");
        }
        const { pub, sub, issue } = row;

        const settings = await getSettingsData();
        const doiPrefix = normalizeDoiPrefix(settings['doiPrefix']);

        let resolvedProvider: 'none' | 'crossref' | 'zenodo' | 'custom' = provider || 'none';
        let finalDoi: string | null = cleanDoi;

        if (resolvedProvider === 'none' || !finalDoi) {
            resolvedProvider = 'none';
            finalDoi = null;
        } else if (!provider && finalDoi) {
            if (finalDoi.toLowerCase().includes('zenodo')) {
                resolvedProvider = 'zenodo';
            } else if (finalDoi.startsWith(doiPrefix)) {
                resolvedProvider = 'crossref';
            } else {
                resolvedProvider = 'custom';
            }
        }

        let isAlreadyLiveOnCrossref = false;

        if (resolvedProvider === 'crossref' && finalDoi) {
            if (!isValidDoi(finalDoi)) {
                return actionError("Enter a valid Crossref DOI, for example 10.68139/ijitest.2026.001.");
            }
            if (!finalDoi.toLowerCase().startsWith(`${doiPrefix.toLowerCase()}/`)) {
                return actionError(`Crossref DOI must use the journal prefix ${doiPrefix}.`);
            }
            const depositorEmail = process.env["CROSSREF_DEPOSITOR_EMAIL"] || "editor@ijitest.org";
            const crossrefUrl = new URL(`https://api.crossref.org/works/${encodeURIComponent(finalDoi)}`);
            crossrefUrl.searchParams.set("mailto", depositorEmail);
            try {
                const crossrefResponse = await fetch(crossrefUrl, {
                    headers: { Accept: "application/json" },
                    signal: AbortSignal.timeout(15_000),
                });
                if (crossrefResponse.ok) {
                    const crossrefRecord: unknown = await crossrefResponse.json();
                    const paperResult = sub.paperId ? await getPaperById(sub.paperId) : null;
                    if (paperResult?.success && paperResult.data) {
                        isAlreadyLiveOnCrossref = isCrossrefWorkForDoi(crossrefRecord, finalDoi, paperResult.data.title);
                    }
                }
            } catch (error) {
                console.warn("Crossref DOI check skipped or timed out:", error);
            }
        }

        if (finalDoi && finalDoi !== pub.doi) {
            const existingDoi = await db.select({ id: publications.id, submissionId: publications.submissionId })
                .from(publications)
                .where(eq(publications.doi, finalDoi))
                .limit(1);
            if (existingDoi[0] && existingDoi[0].submissionId !== submissionId) {
                return actionError("That DOI is already assigned to another publication.");
            }
        }

        // 2. Update DOI & Provider in database with row lock guarding pending Crossref deposits
        const updated = await db.transaction(async (tx) => {
            const [lockedPub] = await tx.select({
                doi: publications.doi,
                doiProvider: publications.doiProvider,
                doiRegistrationStatus: publications.doiRegistrationStatus,
                doiRegistrationBatchId: publications.doiRegistrationBatchId,
            })
                .from(publications)
                .where(eq(publications.submissionId, submissionId))
                .for("update");

            if (!lockedPub) {
                return { ok: false as const, error: "Publication not found for this submission." };
            }

            if (
                lockedPub.doiProvider === 'crossref' &&
                lockedPub.doiRegistrationStatus === 'pending' &&
                (lockedPub.doi?.toLowerCase() !== finalDoi?.toLowerCase() || resolvedProvider !== lockedPub.doiProvider)
            ) {
                return {
                    ok: false as const,
                    error: "The current Crossref DOI has a deposit pending. Wait for its status to resolve before changing the DOI or provider.",
                };
            }

            const lockedDoiChanged = lockedPub.doi !== finalDoi;
            const lockedRegStatus = resolvedProvider === 'crossref'
                ? (isAlreadyLiveOnCrossref
                    ? 'registered'
                    : (lockedDoiChanged ? 'none' : lockedPub.doiRegistrationStatus))
                : (resolvedProvider === 'none' ? 'none' : lockedPub.doiRegistrationStatus);

            await tx.update(publications)
                .set({
                    doi: finalDoi,
                    doiProvider: resolvedProvider,
                    ...(resolvedProvider === 'zenodo' && finalDoi ? {
                        zenodoDoi: finalDoi,
                        zenodoStatus: 'published' as const,
                    } : {}),
                    doiRegistrationStatus: lockedRegStatus,
                    doiRegistrationBatchId: lockedDoiChanged ? null : lockedPub.doiRegistrationBatchId,
                })
                .where(eq(publications.submissionId, submissionId));

            return { ok: true as const, regStatus: lockedRegStatus };
        });

        if (!updated.ok) {
            return actionError(updated.error);
        }

        // 3. If a published PDF exists, re-brand it with the updated DOI
        const subRes = await getSubmissionById(submissionId);
        if (subRes.success && subRes.data) {
            const latestPdf = subRes.data.allFiles.find(f => f.fileType === 'pdfVersion');
            if (latestPdf && pub.finalPdfUrl) {
                const settings = await getSettingsData();
                try {
                    await triggerPdfBranding(latestPdf.fileUrl, pub.finalPdfUrl, {
                        journalName: settings['journalName'] || "International Journal of Innovative Trends in Engineering Science and Technology",
                        journalShortName: settings['journalShortName'] || "IJITEST",
                        volume: issue.volumeNumber,
                        issue: issue.issueNumber,
                        year: issue.year,
                        monthRange: issue.monthRange || "",
                        issn: settings['issnNumber'] || "3139-6887",
                        website: settings['journalWebsite'] || "https://ijitest.org",
                        paperId: sub.paperId,
                        startPage: pub.startPage,
                        endPage: pub.endPage,
                        doi: finalDoi,
                        license: "Creative Commons Attribution 4.0 International (CC BY 4.0)",
                        receivedDate: formatPublicationDate(subRes.data.submittedAt),
                        acceptedDate: formatPublicationDate(subRes.data.decisionAt),
                        firstAuthor: extractFirstAuthor(subRes.data),
                        runningTitle: extractRunningTitle(subRes.data.title),
                    });
                } catch (brandErr) {
                    console.error("Failed to re-brand PDF during DOI update:", brandErr);
                }
            }
        }

        await logSubmissionEvent({
            submissionId,
            eventType: 'doi_assigned',
            userId: session.user.id,
            description: finalDoi ? `Official DOI assigned / updated: ${finalDoi}` : 'DOI removed from paper.',
            metadata: finalDoi ? { doi: finalDoi } : {}
        });

        if (resolvedProvider === 'crossref' && updated.regStatus === 'registered') {
            await tryAutoDepositToZenodo(submissionId);
        }

        purgePublicationRoutes(issue.volumeNumber, issue.issueNumber, sub.paperId);
        revalidatePath(`/admin/submissions/${submissionId}`);
        revalidatePath(`/editor/submissions/${submissionId}`);

        const tagsToPurge = [
            CACHE_TAGS.SUBMISSION(submissionId),
            CACHE_TAGS.PUBLICATIONS,
            CACHE_TAGS.ARCHIVES,
            CACHE_TAGS.LATEST_ISSUE,
        ];
        if (sub.paperId) {
            tagsToPurge.push(CACHE_TAGS.PAPER(sub.paperId));
        }
        purgeCacheTags(...tagsToPurge);

        return actionSuccess({ doi: finalDoi, provider: resolvedProvider });
    } catch (error) {
        console.error("Update Publication DOI Error:", error);
        return serverError(error, "update publication DOI");
    }
}

/**
 * GENERATE COMPLETE ISSUE FULL-BOOK PDF
 * Concatenates all published papers in an issue with an official Table of Contents.
 */
export async function generateCompleteIssueBook(issueId: number): Promise<ActionResponse<{ fullBookPdfUrl: string; totalPages: number }>> {
    try {
        const session = await getServerSession();
        if (!session?.user || (session.user.role !== 'admin' && session.user.role !== 'editor')) {
            return actionError("Unauthorized: Admin or Editor access required.");
        }

        const issueRows = await db.select().from(volumesIssues).where(eq(volumesIssues.id, issueId)).limit(1);
        const issue = issueRows[0];
        if (!issue) return actionError("Issue not found");

        // Fetch all publications in this issue
        const pubRows = await db.select({
            publication: publications,
            submission: submissions,
        })
        .from(publications)
        .innerJoin(submissions, and(
            eq(publications.submissionId, submissions.id),
            eq(submissions.status, 'published')
        ))
        .where(eq(publications.issueId, issueId))
        .orderBy(asc(publications.startPage), asc(submissions.paperId));

        if (!pubRows.length) {
            return actionError("No published articles found in this issue to compile.");
        }

        const subIds = pubRows.map(p => p.submission.id);
        const authorsList = await db.select().from(submissionAuthors)
            .where(inArray(submissionAuthors.submissionId, subIds))
            .orderBy(submissionAuthors.orderIndex);

        const versionsList = await db.select().from(submissionVersions)
            .where(inArray(submissionVersions.submissionId, subIds))
            .orderBy(desc(submissionVersions.versionNumber));

        const articlesPayload = pubRows.map(p => {
            const authors = authorsList
                .filter(a => a.submissionId === p.submission.id)
                .map(a => a.name);

            const version = versionsList.find(v => v.submissionId === p.submission.id);

            const article: IssueBookMetadata['articles'][number] = {
                paperId: p.submission.paperId,
                title: version?.title || "Untitled Paper",
                authors: authors.length > 0 ? authors : ["Contributing Author"],
                pdfPath: getRelativePath(p.publication.finalPdfUrl),
            };

            if (p.publication.startPage !== null) {
                article.startPage = p.publication.startPage;
            }
            if (p.publication.endPage !== null) {
                article.endPage = p.publication.endPage;
            }
            if (p.publication.doi !== null) {
                article.doi = p.publication.doi;
            }

            return article;
        });

        const outputPath = `issues/volume-${issue.volumeNumber}-issue-${issue.issueNumber}-fullbook.pdf`;
        const settings = await getSettingsData();

        const issueBookMetadata: IssueBookMetadata = {
            journalName: settings['journalName'] || "International Journal of Innovative Trends in Engineering Science and Technology",
            journalShortName: settings['journalShortName'] || "IJITEST",
            volume: issue.volumeNumber,
            issue: issue.issueNumber,
            year: issue.year,
            monthRange: issue.monthRange || "",
            issn: settings['issnNumber'] || "3139-6887",
            website: settings['journalWebsite'] || "https://ijitest.org",
            articles: articlesPayload,
        };

        const result = await getStorageServiceClient().generateIssueBook(
            outputPath,
            issueBookMetadata,
        );

        // Update database with generated full book PDF path
        await db.update(volumesIssues)
            .set({ fullBookPdfUrl: outputPath })
            .where(eq(volumesIssues.id, issueId));

        updateTag(CACHE_TAGS.PUBLICATIONS);
        updateTag(CACHE_TAGS.ARCHIVES);
        revalidatePath('/archives');
        revalidatePath(`/archives/volume${issue.volumeNumber}/issue${issue.issueNumber}`);
        revalidatePath('/admin/publications');

        return actionSuccess({ fullBookPdfUrl: outputPath, totalPages: result.totalPages });
    } catch (error) {
        console.error("Generate Complete Issue Book Error:", error);
        return serverError(error, "generate complete issue book");
    }
}
