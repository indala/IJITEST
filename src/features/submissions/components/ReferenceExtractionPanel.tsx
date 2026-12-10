"use client";

import { useCallback, useEffect, useState } from "react";
import { FileSearch, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
    extractAcceptedSubmissionReferences,
    extractSubmissionVersionReferences,
    getSubmissionVersionReferences,
    reviewSubmissionReference,
} from "@/actions/references";
import type { ReferenceExtractionRun, SubmissionReference } from "@/db/types";

interface ReferenceExtractionPanelProps {
    submissionId: number;
    versionId: number;
    mode?: "review" | "publishing";
}

type ReferenceEdit = {
    title: string;
    authorsText: string;
    year: string;
    journalOrConference: string;
    publisher: string;
    volume: string;
    issue: string;
    pages: string;
    doi: string;
    isbn: string;
    issn: string;
    url: string;
};

function toReferenceEdit(reference: SubmissionReference): ReferenceEdit {
    return {
        title: reference.title || "",
        authorsText: (reference.authors || []).map((author) => author.fullName).join("; "),
        year: reference.year?.toString() || "",
        journalOrConference: reference.journalOrConference || "",
        publisher: reference.publisher || "",
        volume: reference.volume || "",
        issue: reference.issue || "",
        pages: reference.pages || "",
        doi: reference.doi || "",
        isbn: reference.isbn || "",
        issn: reference.issn || "",
        url: reference.url || "",
    };
}

function toReferenceEdits(references: SubmissionReference[]): Record<number, ReferenceEdit> {
    return Object.fromEntries(references.map((reference) => [reference.id, toReferenceEdit(reference)]));
}

export function ReferenceExtractionPanel({
    submissionId,
    versionId,
    mode = "review",
}: ReferenceExtractionPanelProps) {
    const [run, setRun] = useState<ReferenceExtractionRun | null>(null);
    const [references, setReferences] = useState<SubmissionReference[]>([]);
    const [edits, setEdits] = useState<Record<number, ReferenceEdit>>({});
    const [loading, setLoading] = useState(true);
    const [extracting, setExtracting] = useState(false);
    const [savingReferenceId, setSavingReferenceId] = useState<number | null>(null);

    const applyResult = useCallback((nextRun: ReferenceExtractionRun | null, nextReferences: SubmissionReference[]) => {
        setRun(nextRun);
        setReferences(nextReferences);
        setEdits(toReferenceEdits(nextReferences));
    }, []);

    const refresh = useCallback(async () => {
        const result = await getSubmissionVersionReferences(submissionId, versionId);
        if (result.success === false) {
            toast.error(result.error);
            return;
        }
        if (!result.data) {
            toast.error("No extraction result was returned.");
            return;
        }
        applyResult(result.data.run, result.data.references);
    }, [applyResult, submissionId, versionId]);

    useEffect(() => {
        let active = true;
        void getSubmissionVersionReferences(submissionId, versionId).then((result) => {
            if (!active) return;
            if (result.success === false) {
                toast.error(result.error);
                return;
            }
            if (!result.data) {
                toast.error("No extraction result was returned.");
                return;
            }
            applyResult(result.data.run, result.data.references);
        }).finally(() => {
            if (active) setLoading(false);
        });
        return () => { active = false; };
    }, [applyResult, submissionId, versionId]);

    const handleExtract = async () => {
        setExtracting(true);
        try {
            const result = mode === "publishing"
                ? await extractAcceptedSubmissionReferences(submissionId)
                : await extractSubmissionVersionReferences(submissionId, versionId);
            if (result.success === false) {
                toast.error(result.error);
                return;
            }
            if (!result.data) {
                toast.error("No extraction result was returned.");
                return;
            }
            applyResult(result.data.run, result.data.references);
            toast.success(`Extracted ${result.data.references.length} reference candidate(s).`);
        } catch {
            toast.error("Reference extraction failed.");
        } finally {
            setExtracting(false);
        }
    };

    const updateEdit = (referenceId: number, field: keyof ReferenceEdit, value: string) => {
        setEdits((previous) => ({
            ...previous,
            [referenceId]: {
                ...(previous[referenceId] || toReferenceEdit(references.find((reference) => reference.id === referenceId)!)),
                [field]: value,
            },
        }));
    };

    const handleReview = async (
        reference: SubmissionReference,
        verificationStatus: "confirmed" | "uncertain" | "unmatched" | "excluded",
    ) => {
        const edit = edits[reference.id] || toReferenceEdit(reference);
        const year = edit.year.trim() ? Number(edit.year) : null;
        if (year !== null && (!Number.isInteger(year) || year < 1000 || year > 2100)) {
            toast.error("Enter a valid reference year between 1000 and 2100.");
            return;
        }

        setSavingReferenceId(reference.id);
        try {
            const result = await reviewSubmissionReference({
                submissionId,
                referenceId: reference.id,
                verificationStatus,
                title: edit.title,
                authorsText: edit.authorsText,
                year,
                journalOrConference: edit.journalOrConference,
                publisher: edit.publisher,
                volume: edit.volume,
                issue: edit.issue,
                pages: edit.pages,
                doi: edit.doi,
                isbn: edit.isbn,
                issn: edit.issn,
                url: edit.url,
            });
            if (result.success === false) {
                toast.error(result.error);
                return;
            }
            if (!result.data) {
                toast.error("The reference review was not returned.");
                return;
            }
            setReferences((previous) => previous.map((item) => item.id === reference.id ? result.data! : item));
            setEdits((previous) => ({ ...previous, [reference.id]: toReferenceEdit(result.data!) }));
            toast.success(result.message || "Reference review saved.");
        } catch {
            toast.error("Unable to save reference review.");
        } finally {
            setSavingReferenceId(null);
        }
    };

    return (
        <Card className="border-border/60 shadow-sm">
            <CardHeader className="p-4 sm:p-5 border-b border-border/50">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <FileSearch className="w-4 h-4 text-primary" />
                            <h3 className="font-semibold text-sm">{mode === "publishing" ? "Accepted-manuscript reference candidates" : "Review-stage reference candidates"}</h3>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {mode === "publishing"
                                ? "Extracted from the accepted manuscript using private GROBID. Candidates remain unverified until editorial review."
                                : "Extracted from the hash-verified reviewer PDF. Candidates remain separate from the bibliography in the reviewer PDF."}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        {run && <Badge variant="outline">{run.parserName} · {run.status}</Badge>}
                        <Button type="button" size="sm" variant="outline" onClick={() => void refresh()} disabled={loading || extracting || savingReferenceId !== null}>
                            <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Refresh
                        </Button>
                        <Button type="button" size="sm" onClick={() => void handleExtract()} disabled={extracting || loading || savingReferenceId !== null}>
                            {extracting ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <FileSearch className="w-3.5 h-3.5 mr-1.5" />}
                            {mode === "publishing" ? "Extract with GROBID" : "Extract"}
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="p-4 sm:p-5 space-y-3">
                {loading ? (
                    <p className="text-sm text-muted-foreground">Loading extraction results...</p>
                ) : run === null ? (
                    <p className="text-sm text-muted-foreground">No reference extraction has been run for this manuscript version.</p>
                ) : (
                    <>
                        {run.warnings && run.warnings.length > 0 && (
                            <ul className="list-disc pl-5 space-y-1 text-xs text-amber-700">
                                {run.warnings.map((warning, index) => <li key={index}>{warning}</li>)}
                            </ul>
                        )}
                        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                            <Badge variant="outline">{references.length} candidates</Badge>
                            <Badge variant="outline">{run.pageCount} pages</Badge>
                            <Badge variant="outline">Source file #{run.sourceFileId ?? "unknown"}</Badge>
                            {run.completedAt && <span>Processed {new Date(run.completedAt).toLocaleString()}</span>}
                        </div>
                        {references.length === 0 ? (
                            <p className="text-sm text-muted-foreground">No candidates were detected. Inspect the bibliography in the {mode === "publishing" ? "accepted manuscript" : "reviewer PDF"} manually.</p>
                        ) : references.map((reference) => {
                            const edit = edits[reference.id] || toReferenceEdit(reference);
                            const busy = savingReferenceId === reference.id;
                            return (
                                <article key={reference.id} className="rounded-lg border border-border/60 p-3 space-y-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="text-xs font-semibold">Candidate {reference.sequenceNumber}</span>
                                        <div className="flex items-center gap-2">
                                            <Badge variant="outline">{reference.verificationStatus}</Badge>
                                            <Badge variant="outline">{Math.round(reference.confidence * 100)}% {mode === "publishing" ? "parser" : "heuristic"} confidence</Badge>
                                        </div>
                                    </div>
                                    <div className="rounded-md bg-muted/30 p-3 space-y-1">
                                        <p className="text-[11px] font-semibold text-muted-foreground uppercase">Extracted raw text · {reference.sourceLocation || "Page unknown"}</p>
                                        <p className="text-sm leading-relaxed whitespace-pre-wrap">{reference.rawText}</p>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                        <Input value={edit.title} onChange={(event) => updateEdit(reference.id, "title", event.target.value)} placeholder="Reference title" />
                                        <Input value={edit.authorsText} onChange={(event) => updateEdit(reference.id, "authorsText", event.target.value)} placeholder="Authors (separate names with semicolons)" />
                                        <Input value={edit.year} onChange={(event) => updateEdit(reference.id, "year", event.target.value)} placeholder="Year" inputMode="numeric" />
                                        <Input value={edit.journalOrConference} onChange={(event) => updateEdit(reference.id, "journalOrConference", event.target.value)} placeholder="Journal / conference" />
                                        <Input value={edit.publisher} onChange={(event) => updateEdit(reference.id, "publisher", event.target.value)} placeholder="Publisher" />
                                        <Input value={edit.volume} onChange={(event) => updateEdit(reference.id, "volume", event.target.value)} placeholder="Volume" />
                                        <Input value={edit.issue} onChange={(event) => updateEdit(reference.id, "issue", event.target.value)} placeholder="Issue" />
                                        <Input value={edit.pages} onChange={(event) => updateEdit(reference.id, "pages", event.target.value)} placeholder="Pages" />
                                        <Input value={edit.doi} onChange={(event) => updateEdit(reference.id, "doi", event.target.value)} placeholder="DOI" />
                                        <Input value={edit.isbn} onChange={(event) => updateEdit(reference.id, "isbn", event.target.value)} placeholder="ISBN" />
                                        <Input value={edit.issn} onChange={(event) => updateEdit(reference.id, "issn", event.target.value)} placeholder="ISSN" />
                                        <Input value={edit.url} onChange={(event) => updateEdit(reference.id, "url", event.target.value)} placeholder="URL" />
                                    </div>
                                    {reference.warnings && reference.warnings.length > 0 && (
                                        <p className="text-xs text-amber-700">{reference.warnings.join(" · ")}</p>
                                    )}
                                    <div className="flex flex-wrap justify-end gap-2">
                                        <Button type="button" size="sm" variant="outline" disabled={busy || savingReferenceId !== null} onClick={() => void handleReview(reference, "uncertain")}>Uncertain</Button>
                                        <Button type="button" size="sm" variant="outline" disabled={busy || savingReferenceId !== null} onClick={() => void handleReview(reference, "unmatched")}>Unmatched</Button>
                                        <Button type="button" size="sm" variant="outline" disabled title="Enable after migration 0017 is applied to the development database">Exclude (migration pending)</Button>
                                        <Button type="button" size="sm" disabled={busy || savingReferenceId !== null} onClick={() => void handleReview(reference, "confirmed")}>
                                            {busy ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : null}
                                            Confirm corrected reference
                                        </Button>
                                    </div>
                                </article>
                            );
                        })}
                        <p className="text-xs text-muted-foreground border-t border-border/50 pt-3">
                            Confirmation records editorial verification for this extraction run only. A new extraction run does not overwrite prior corrections; approved production references must be frozen in a separate publishing snapshot.
                        </p>
                    </>
                )}
            </CardContent>
        </Card>
    );
}
