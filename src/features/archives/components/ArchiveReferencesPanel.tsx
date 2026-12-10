"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { BookOpen, ExternalLink, Loader2, RefreshCw, ShieldAlert } from "lucide-react";
import { extractPublishedArchiveReferences } from "@/actions/references";
import type { ReferenceExtractionRun, SubmissionReference } from "@/db/types";

interface ArchiveReferencesPanelProps {
    submissionId: number;
    initialRun: ReferenceExtractionRun | null;
    initialReferences: SubmissionReference[];
    canManageReferences: boolean;
    paperTitle: string;
    paperDoi: string;
}

function runStatusLabel(run: ReferenceExtractionRun | null): string {
    if (!run) return "Not extracted yet";
    if (run.status === "completed") return "Extraction complete";
    if (run.status === "completed_with_warnings") return "Extracted with warnings";
    if (run.status === "scanned_no_text") return "PDF has no extractable text";
    if (run.status === "pending") return "Extraction in progress";
    return "Extraction failed";
}

export function ArchiveReferencesPanel({
    submissionId,
    initialRun,
    initialReferences,
    canManageReferences,
    paperTitle,
    paperDoi,
}: ArchiveReferencesPanelProps) {
    const [run, setRun] = useState(initialRun);
    const [references, setReferences] = useState(initialReferences);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();

    const handleExtract = () => {
        setErrorMessage(null);
        startTransition(async () => {
            try {
                const result = await extractPublishedArchiveReferences(submissionId);
                if (!result.success || !result.data) {
                    const msg = result.success ? "Reference extraction returned no result." : result.error;
                    setErrorMessage(msg);
                    toast.error(msg);
                    return;
                }
                setRun(result.data.run);
                setReferences(result.data.references);
                toast.success(`Saved ${result.data.references.length} reference candidate(s).`);
            } catch (error) {
                const msg = error instanceof Error && error.message
                    ? `Reference extraction failed: ${error.message}`
                    : "Reference extraction request failed. Refresh the page and try again.";
                setErrorMessage(msg);
                toast.error(msg);
            }
        });
    };

    const completed = run?.status === "completed" || run?.status === "completed_with_warnings";

    return (
        <section id="references" className="bg-card p-5 sm:p-7 rounded-2xl border border-border/70 shadow-2xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-3 border-b border-border/50">
                <div>
                    <h2 className="flex items-center gap-2 m-0 text-lg font-bold text-foreground">
                        <BookOpen className="w-4 h-4 text-primary" /> References
                    </h2>
                    <p className="text-caption text-muted-foreground m-0 mt-1">
                        {canManageReferences
                            ? "Bibliography extracted from the published PDF. Entries are not independently verified."
                            : "References cited in the published article."}
                    </p>
                </div>
                {canManageReferences && (
                    <div className="flex flex-wrap items-center gap-2">
                        <a href={`https://scholar.google.com/scholar?q=${encodeURIComponent(paperTitle)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-[11px] font-semibold text-muted-foreground hover:text-primary">
                            Google Scholar <ExternalLink className="h-3 w-3" />
                        </a>
                        <a href={`https://search.crossref.org/search/works?q=${encodeURIComponent(paperDoi || paperTitle)}&from_ui=yes`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-[11px] font-semibold text-muted-foreground hover:text-primary">
                            Crossref <ExternalLink className="h-3 w-3" />
                        </a>
                        <a href={`https://www.semanticscholar.org/search?q=${encodeURIComponent(paperTitle)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-[11px] font-semibold text-muted-foreground hover:text-primary">
                            Semantic Scholar <ExternalLink className="h-3 w-3" />
                        </a>
                    </div>
                )}
                {canManageReferences && (
                    <button
                        type="button"
                        onClick={handleExtract}
                        disabled={isPending}
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs font-bold text-primary hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {isPending
                            ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            : <RefreshCw className="h-3.5 w-3.5" />}
                        {isPending ? "Extracting…" : run ? "Re-extract bibliography" : "Extract bibliography"}
                    </button>
                )}
            </div>

            {canManageReferences && run && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">{runStatusLabel(run)}</span>
                    <span>{run.referenceCount} candidate(s)</span>
                    <span>Parser: {run.parserName}</span>
                    {run.completedAt && <span>Updated {new Date(run.completedAt).toLocaleDateString()}</span>}
                </div>
            )}

            {canManageReferences && (errorMessage || (run?.status === "failed" && run.errorMessage)) && (
                <div className="rounded-lg border border-rose-300/70 bg-rose-50/80 p-3 text-xs text-rose-900">
                    <div className="mb-1 flex items-center gap-2 font-semibold">
                        <ShieldAlert className="h-3.5 w-3.5" /> Extraction error
                    </div>
                    <p className="m-0">{errorMessage || run?.errorMessage}</p>
                </div>
            )}

            {canManageReferences && run?.warnings && run.warnings.length > 0 && (
                <div className="rounded-lg border border-amber-300/60 bg-amber-50/70 p-3 text-xs text-amber-900">
                    <div className="mb-1 flex items-center gap-2 font-semibold">
                        <ShieldAlert className="h-3.5 w-3.5" /> Extraction notes
                    </div>
                    <ul className="list-disc space-y-1 pl-5">
                        {run.warnings.map((warning, index) => <li key={index}>{warning}</li>)}
                    </ul>
                </div>
            )}

            {references.length > 0 ? (
                <ol className="list-decimal space-y-3 pl-6 text-sm leading-7 marker:font-semibold marker:text-muted-foreground">
                    {references.map((reference) => (
                        <li key={reference.id} className="pl-1">
                            <p className="m-0 whitespace-pre-wrap text-foreground">{reference.rawText}</p>
                            {canManageReferences && (
                                <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                                    <span className="rounded bg-muted px-2 py-0.5">{reference.verificationStatus === "confirmed" ? "Editorially verified" : reference.verificationStatus === "uncertain" ? "Editorially uncertain" : reference.verificationStatus === "unmatched" ? "Unmatched" : "Unverified extraction"}</span>
                                    {reference.sourceLocation && <span>{reference.sourceLocation}</span>}
                                    {reference.doi && (
                                        <a
                                            className="text-primary hover:underline"
                                            href={`https://doi.org/${encodeURI(reference.doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").replace(/^doi:/i, "").trim())}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            DOI
                                        </a>
                                    )}
                                    {(() => {
                                        const query = [reference.title, reference.rawText].find((v) => v && v.trim()) ?? "";
                                        if (!query.trim()) return null;
                                        const compactQuery = query.replace(/\s+/g, " ").trim().slice(0, 180);
                                        return (
                                            <>
                                                <a
                                                    className="text-primary hover:underline"
                                                    href={`https://scholar.google.com/scholar?q=${encodeURIComponent(compactQuery)}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                >
                                                    Google Scholar
                                                </a>
                                                <a
                                                    className="text-primary hover:underline"
                                                    href={`https://www.semanticscholar.org/search?q=${encodeURIComponent(compactQuery)}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                >
                                                    Semantic Scholar
                                                </a>
                                            </>
                                        );
                                    })()}
                                </div>
                            )}
                        </li>
                    ))}
                </ol>
            ) : (
                <div className="rounded-xl border border-dashed border-border p-5 text-center">
                    <p className="m-0 text-sm font-semibold text-foreground">
                        {canManageReferences
                            ? (completed ? "No bibliography entries were detected." : run?.status === "scanned_no_text" ? "This PDF has no extractable text." : run?.status === "failed" ? "The last extraction attempt failed." : "No references have been stored for this article yet.")
                            : "No references are available for this article yet."}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        {canManageReferences
                            ? "An editor or administrator can extract candidates from the published PDF."
                            : "The bibliography will appear here after editorial processing."}
                    </p>
                </div>
            )}

            {canManageReferences && (
                <p className="m-0 border-t border-border/50 pt-3 text-[11px] leading-5 text-muted-foreground">
                    Automated extraction can miss entries or split citations incorrectly. IJITEST does not treat these candidates as verified references until an editor checks them against the published article.
                </p>
            )}
        </section>
    );
}
