"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Database, Loader2 } from "lucide-react";
import { backfillPublishedArchiveReferencesBatch } from "@/actions/references";

export function ArchiveReferenceBackfill() {
    const [remaining, setRemaining] = useState<number | null>(null);
    const [outcomes, setOutcomes] = useState<Array<{ paperId: string; status: "completed" | "failed"; message: string }>>([]);
    const [isPending, startTransition] = useTransition();

    const processNextBatch = () => {
        startTransition(async () => {
            const result = await backfillPublishedArchiveReferencesBatch(3);
            if (!result.success || !result.data) {
                toast.error(result.success ? "Backfill returned no result." : result.error);
                return;
            }
            const data = result.data;
            setRemaining(data.remaining);
            setOutcomes((current) => [...current, ...data.outcomes]);
            if (data.processed === 0 && data.remaining === 0) {
                toast.success("All eligible archive PDFs have been processed.");
            } else {
                toast.success(`Processed ${data.processed} paper(s). ${data.remaining} remain.`);
            }
        });
    };

    return (
        <section className="rounded-2xl border border-primary/20 bg-card p-4 shadow-2xs space-y-3">
            <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-primary" />
                <h3 className="m-0 text-sm font-bold text-foreground">Legacy bibliography backfill</h3>
            </div>
            <p className="m-0 text-xs leading-5 text-muted-foreground">
                Extract references from published PDFs that do not yet have a completed extraction. Work is processed in batches of three; failed or scanned-only PDFs remain visible for editorial follow-up.
            </p>
            <button
                type="button"
                onClick={processNextBatch}
                disabled={isPending || remaining === 0}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
                {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Database className="h-3.5 w-3.5" />}
                {isPending ? "Processing batch…" : remaining === null ? "Start bibliography backfill" : remaining === 0 ? "Backfill complete" : "Process next batch"}
            </button>
            {remaining !== null && <p className="m-0 text-xs text-muted-foreground">Estimated eligible papers remaining: {remaining}</p>}
            {outcomes.length > 0 && (
                <ul className="max-h-48 space-y-2 overflow-y-auto border-t border-border/60 pt-3 text-xs">
                    {outcomes.map((item, index) => (
                        <li key={`${item.paperId}-${index}`} className="flex flex-col gap-0.5">
                            <span className={item.status === "completed" ? "font-semibold text-foreground" : "font-semibold text-destructive"}>{item.paperId} · {item.status}</span>
                            <span className="text-muted-foreground">{item.message}</span>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
