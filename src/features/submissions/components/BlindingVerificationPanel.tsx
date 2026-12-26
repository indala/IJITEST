"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, FileCheck2, FileWarning, Loader2, RefreshCw, ShieldCheck, Upload } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { getSubmissionBlindingFiles, uploadBlindedManuscript, verifySubmissionFileBlinding, type BlindingReviewFile } from "@/actions/blinding";
import { autoSyncBlindedManuscriptToReviewerPdf } from "@/actions/submissions";
import type { BlindingChecklist } from "@/db/schema";

const emptyChecklist = (): BlindingChecklist => ({
    fileMetadataReviewed: false,
    authorIdentifiersRemoved: false,
    commentsAndTrackedChangesReviewed: false,
    visibleContentReviewed: false,
    supplementaryMaterialReviewed: false,
});

const checklistLabels: { key: keyof BlindingChecklist; label: string }[] = [
    { key: "fileMetadataReviewed", label: "Document metadata and properties inspected" },
    { key: "authorIdentifiersRemoved", label: "Author names, affiliations, ORCIDs, and identifying acknowledgements removed" },
    { key: "commentsAndTrackedChangesReviewed", label: "Comments, tracked changes, hidden text, and revision history inspected" },
    { key: "visibleContentReviewed", label: "Visible content, headers, footers, figures, and file names checked for identity clues" },
    { key: "supplementaryMaterialReviewed", label: "Supplementary material checked for identifying information" },
];

const fileTypeLabels: Record<BlindingReviewFile["fileType"], string> = {
    blindedManuscript: "Blinded source manuscript",
    reviewerPdf: "Reviewer PDF",
    supplementary: "Supplementary file",
};

function isChecklistComplete(file: BlindingReviewFile, checklist: BlindingChecklist): boolean {
    const required = checklistLabels.filter((item) => item.key !== "supplementaryMaterialReviewed" || file.fileType === "supplementary");
    return required.every((item) => checklist[item.key]);
}

function formatBytes(bytes: number | null): string {
    if (bytes === null || bytes <= 0) return "Size unavailable";
    return bytes >= 1024 * 1024
        ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.ceil(bytes / 1024)} KB`;
}

export function BlindingVerificationPanel({ submissionId }: { submissionId: number }) {
    const [files, setFiles] = useState<BlindingReviewFile[]>([]);
    const [checklists, setChecklists] = useState<Record<number, BlindingChecklist>>({});
    const [notes, setNotes] = useState<Record<number, string>>({});
    const [loading, setLoading] = useState(true);
    const [busyFileId, setBusyFileId] = useState<number | null>(null);
    const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
    const [isUploadingBlinded, setIsUploadingBlinded] = useState(false);
    const blindedInputRef = useRef<HTMLInputElement | null>(null);

    const refresh = useCallback(async () => {
        const result = await getSubmissionBlindingFiles(submissionId);
        if (result.success === false) {
            toast.error(result.error || "Unable to load blinding verification files");
            return;
        }
        const resultFiles = result.data ?? [];
        setFiles(resultFiles);
        setChecklists(
            Object.fromEntries(resultFiles.map((file) => [file.fileId, file.checklist ?? emptyChecklist()]))
        );
        setNotes(
            Object.fromEntries(resultFiles.map((file) => [file.fileId, file.notes ?? ""]))
        );
    }, [submissionId]);

    useEffect(() => {
        let active = true;
        void getSubmissionBlindingFiles(submissionId).then((result) => {
            if (!active) return;
            if (result.success === false) {
                toast.error(result.error || "Unable to load blinding verification files");
                return;
            }
            const resultFiles = result.data ?? [];
            setFiles(resultFiles);
            setChecklists(Object.fromEntries(resultFiles.map((file) => [file.fileId, file.checklist || emptyChecklist()])));
            setNotes(Object.fromEntries(resultFiles.filter((file) => file.notes).map((file) => [file.fileId, file.notes || ""])));
        }).finally(() => {
            if (active) setLoading(false);
        });
        return () => { active = false; };
    }, [submissionId]);

    const reviewerPdfExists = useMemo(() => files.some((file) => file.fileType === "reviewerPdf"), [files]);
    const blindedExists = useMemo(() => files.some((file) => file.fileType === "blindedManuscript"), [files]);
    const verifiedCount = files.filter((file) => file.status === "verified").length;

    const handleUploadBlinded = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;
        if (!file.name.toLowerCase().endsWith(".docx")) {
            toast.error("Only .docx files are accepted for the blinded manuscript.");
            return;
        }
        setIsUploadingBlinded(true);
        try {
            const formData = new FormData();
            formData.append("blindedManuscript", file);
            const result = await uploadBlindedManuscript(submissionId, formData);
            if (!result.success) {
                toast.error(result.error || "Unable to upload blinded manuscript");
                return;
            }
            toast.success(result.message || "Blinded manuscript uploaded.");
            await refresh();
        } catch {
            toast.error("Unable to upload blinded manuscript");
        } finally {
            setIsUploadingBlinded(false);
        }
    };

    const updateChecklist = (fileId: number, key: keyof BlindingChecklist, checked: boolean) => {
        setChecklists((previous) => ({
            ...previous,
            [fileId]: { ...(previous[fileId] || emptyChecklist()), [key]: checked },
        }));
    };

    const handleVerify = async (file: BlindingReviewFile, status: "verified" | "rejected") => {
        const checklist = checklists[file.fileId] || emptyChecklist();
        const note = notes[file.fileId] || "";
        if (status === "verified" && !isChecklistComplete(file, checklist)) {
            toast.error("Complete every applicable checklist item before verification.");
            return;
        }
        if (status === "rejected" && note.trim().length < 5) {
            toast.error("Add a short reason before rejecting this file.");
            return;
        }
        setBusyFileId(file.fileId);
        try {
            const result = await verifySubmissionFileBlinding(file.fileId, status, checklist, note);
            if (!result.success) {
                toast.error(result.error || "Unable to save blinding review");
                return;
            }
            toast.success(result.message || "Blinding review saved");
            await refresh();
        } catch {
            toast.error("Unable to save blinding review");
        } finally {
            setBusyFileId(null);
        }
    };

    const handleGenerateReviewerPdf = async () => {
        setIsGeneratingPdf(true);
        try {
            const result = await autoSyncBlindedManuscriptToReviewerPdf(submissionId);
            if (!result.success) {
                toast.error(result.error || "Unable to generate reviewer PDF");
                return;
            }
            toast.success("Reviewer PDF generated. It must be verified separately before assignment.");
            await refresh();
        } catch {
            toast.error("Unable to generate reviewer PDF");
        } finally {
            setIsGeneratingPdf(false);
        }
    };

    return (
        <Card className="border-primary/15 shadow-sm overflow-hidden">
            <CardHeader className="p-4 sm:p-5 bg-primary/5 border-b border-border/50">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <ShieldCheck className="w-4 h-4 text-primary" />
                            <h3 className="font-semibold text-sm">Double-blind file verification</h3>
                        </div>
                        <p className="text-xs text-muted-foreground">Every reviewer-visible file needs an individual editorial sign-off. Replacing a file resets its verification.</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Badge variant="outline">{verifiedCount}/{files.length} verified</Badge>
                        <Button type="button" size="sm" variant="outline" onClick={() => void refresh()} disabled={loading || busyFileId !== null}>
                            <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Refresh
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="p-4 sm:p-5 space-y-4">
                {loading ? (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin" /> Loading files...</div>
                ) : files.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No blinded manuscript, reviewer PDF, or supplementary files are attached to the latest version.</p>
                ) : (
                    files.map((file) => {
                        const checklist = checklists[file.fileId] || emptyChecklist();
                        const requiredItems = checklistLabels.filter((item) => item.key !== "supplementaryMaterialReviewed" || file.fileType === "supplementary");
                        const complete = isChecklistComplete(file, checklist);
                        return (
                            <div key={file.fileId} className="rounded-xl border border-border/60 p-3.5 sm:p-4 space-y-3">
                                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                                    <div className="min-w-0 space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-semibold text-sm">{fileTypeLabels[file.fileType]}</span>
                                            <Badge variant={file.status === "verified" ? "default" : "outline"} className={file.status === "rejected" ? "border-destructive/40 text-destructive" : ""}>
                                                {file.status}
                                            </Badge>
                                        </div>
                                        <p className="text-xs text-muted-foreground break-all">{file.originalName || file.fileUrl.split("/").pop()} • {formatBytes(file.fileSize)}</p>
                                        {file.checkedByName && file.checkedAt && (
                                            <p className="text-[11px] text-muted-foreground">Last checked by {file.checkedByName} • {new Date(file.checkedAt).toLocaleString()}</p>
                                        )}
                                    </div>
                                    <Button asChild type="button" size="sm" variant="outline" className="shrink-0">
                                        <a href={file.fileUrl} target="_blank" rel="noreferrer">Open file</a>
                                    </Button>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {requiredItems.map((item) => (
                                        <label key={item.key} className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                                            <input
                                                type="checkbox"
                                                checked={checklist[item.key]}
                                                onChange={(event) => updateChecklist(file.fileId, item.key, event.target.checked)}
                                                className="mt-0.5 h-4 w-4 rounded border-border accent-primary"
                                            />
                                            <span>{item.label}</span>
                                        </label>
                                    ))}
                                </div>

                                <Textarea
                                    rows={2}
                                    value={notes[file.fileId] || ""}
                                    onChange={(event) => setNotes((previous) => ({ ...previous, [file.fileId]: event.target.value }))}
                                    placeholder={file.status === "rejected" ? "Explain what must be corrected before review..." : "Optional verification notes..."}
                                    className="text-xs"
                                />

                                {file.status === "rejected" && file.notes && (
                                    <div className="flex items-start gap-2 text-xs text-destructive"><FileWarning className="w-4 h-4 shrink-0" /> Previous rejection: {file.notes}</div>
                                )}

                                <div className="flex flex-wrap justify-end gap-2">
                                    <Button type="button" size="sm" variant="outline" disabled={busyFileId !== null} onClick={() => void handleVerify(file, "rejected")}>
                                        <FileWarning className="w-3.5 h-3.5 mr-1.5" /> Reject
                                    </Button>
                                    <Button type="button" size="sm" disabled={!complete || busyFileId !== null} onClick={() => void handleVerify(file, "verified")}>
                                        {busyFileId === file.fileId ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />}
                                        Verify for reviewer access
                                    </Button>
                                </div>
                            </div>
                        );
                    })
                )}

                {blindedExists && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-dashed border-primary/30 p-3.5">
                        <div className="text-xs text-muted-foreground">
                            {reviewerPdfExists
                                ? "Regenerate the reviewer PDF from the current blinded source if the source file changed. Regenerating requires re-verification."
                                : "Generate a separate reviewer PDF from the blinded source. The generated PDF must then be verified as a separate file."}
                        </div>
                        <Button type="button" size="sm" variant="outline" disabled={isGeneratingPdf} onClick={() => void handleGenerateReviewerPdf()}>
                            {isGeneratingPdf ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <FileCheck2 className="w-3.5 h-3.5 mr-1.5" />}
                            {reviewerPdfExists ? "Regenerate reviewer PDF" : "Generate reviewer PDF"}
                        </Button>
                    </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-dashed border-border/70 bg-muted/20 p-3.5">
                    <div className="text-xs text-muted-foreground">
                        {blindedExists
                            ? "Replace the anonymized blinded manuscript (.docx) if updates or additional redactions are needed. Replacing resets verification."
                            : "Upload an anonymized blinded manuscript (.docx) with author names, affiliations, and identifying details removed."}
                    </div>
                    <input
                        ref={blindedInputRef}
                        type="file"
                        accept=".docx"
                        className="sr-only"
                        onChange={(event) => void handleUploadBlinded(event)}
                        disabled={isUploadingBlinded}
                    />
                    <Button
                        type="button"
                        size="sm"
                        variant={blindedExists ? "outline" : "default"}
                        disabled={isUploadingBlinded}
                        onClick={() => blindedInputRef.current?.click()}
                        className="shrink-0"
                    >
                        {isUploadingBlinded ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Upload className="w-3.5 h-3.5 mr-1.5" />}
                        {blindedExists ? "Replace blinded .docx" : "Upload blinded .docx"}
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}
