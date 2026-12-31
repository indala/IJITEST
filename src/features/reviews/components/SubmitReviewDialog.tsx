'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { FileUp, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { submitReview } from '@/actions/reviews';
import { toast } from 'sonner';

interface SubmitReviewDialogProps {
    assignmentId: number;
    paperId: string;
    triggerLabel?: string;
    triggerClassName?: string;
    onSubmit?: (formData: FormData) => Promise<void>;
    onSuccess?: () => void;
}

export function SubmitReviewDialog({
    assignmentId,
    paperId,
    triggerLabel = 'Submit Review',
    triggerClassName,
    onSubmit,
    onSuccess,
}: SubmitReviewDialogProps) {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [feedbackFile, setFeedbackFile] = useState<File | null>(null);
    const [isPending, startTransition] = useTransition();

    const handleFormSubmit = (formData: FormData) => {
        startTransition(async () => {
            if (onSubmit) {
                await onSubmit(formData);
                setOpen(false);
                setFeedbackFile(null);
                onSuccess?.();
                return;
            }

            const toastId = toast.loading('Submitting review...');
            try {
                const result = await submitReview(assignmentId, formData);
                if (result.success) {
                    toast.success('Review submitted successfully', { id: toastId });
                    setOpen(false);
                    setFeedbackFile(null);
                    onSuccess?.();
                    router.refresh();
                } else {
                    toast.error(result.error || 'Failed to submit review', { id: toastId });
                }
            } catch {
                toast.error('Failed to submit review', { id: toastId });
            }
        });
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
                setOpen(nextOpen);
                if (!nextOpen) setFeedbackFile(null);
            }}
        >
            <DialogTrigger asChild>
                <Button
                    className={
                        triggerClassName ??
                        'w-full h-9 gap-2 font-semibold rounded-lg bg-primary text-white transition-all cursor-pointer'
                    }
                >
                    <FileUp className="w-4 h-4" /> {triggerLabel}
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-3xl max-h-[90dvh] overflow-y-auto rounded-xl p-4 sm:p-6 bg-card border-border shadow-2xl">
                <DialogHeader className="space-y-1">
                    <DialogTitle className="font-bold text-primary tracking-tight">
                        Submit Peer Review
                    </DialogTitle>
                    <DialogDescription className="text-caption text-muted-foreground">
                        Peer review for manuscript: <span className="font-mono text-foreground">{paperId}</span>
                    </DialogDescription>
                </DialogHeader>

                <form action={handleFormSubmit} className="space-y-4 pt-2">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-3.5">
                            <div className="space-y-1.5">
                                <label className="form-label-brand font-medium text-muted-foreground">
                                    Recommendation
                                </label>
                                <Select name="decision" required>
                                    <SelectTrigger className="h-10 bg-muted/30 border-border/50 rounded-lg px-3">
                                        <SelectValue placeholder="Select recommendation..." />
                                    </SelectTrigger>
                                    <SelectContent className="rounded-xl border-border bg-card">
                                        <SelectItem value="accept">Accept</SelectItem>
                                        <SelectItem value="minorRevision">Minor Revision</SelectItem>
                                        <SelectItem value="majorRevision">Major Revision</SelectItem>
                                        <SelectItem value="reject">Reject</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2.5 p-3 bg-muted/20 rounded-xl border border-border/60">
                                <p className="text-label font-semibold uppercase tracking-wider text-muted-foreground">
                                    Evaluation Rubric (1–5)
                                </p>
                                <div className="grid grid-cols-2 gap-2.5">
                                    <div className="space-y-1">
                                        <label className="form-label-brand font-medium text-muted-foreground">
                                            Originality &amp; Novelty
                                        </label>
                                        <Select name="rubricOriginality" defaultValue="4">
                                            <SelectTrigger className="h-9 bg-background border-border/50">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {[5, 4, 3, 2, 1].map((n) => (
                                                    <SelectItem key={n} value={String(n)}>
                                                        {n} - {n === 5 ? 'Exceptional' : n === 4 ? 'Good' : n === 3 ? 'Average' : n === 2 ? 'Weak' : 'Poor'}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="form-label-brand font-medium text-muted-foreground">
                                            Methodology
                                        </label>
                                        <Select name="rubricMethodology" defaultValue="4">
                                            <SelectTrigger className="h-9 bg-background border-border/50">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {[5, 4, 3, 2, 1].map((n) => (
                                                    <SelectItem key={n} value={String(n)}>
                                                        {n} - {n === 5 ? 'Rigorous' : n === 4 ? 'Sound' : n === 3 ? 'Adequate' : n === 2 ? 'Flawed' : 'Invalid'}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="form-label-brand font-medium text-muted-foreground">
                                            Clarity &amp; Organization
                                        </label>
                                        <Select name="rubricClarity" defaultValue="4">
                                            <SelectTrigger className="h-9 bg-background border-border/50">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {[5, 4, 3, 2, 1].map((n) => (
                                                    <SelectItem key={n} value={String(n)}>
                                                        {n} - {n === 5 ? 'Excellent' : n === 4 ? 'Clear' : n === 3 ? 'Understandable' : n === 2 ? 'Poor' : 'Unclear'}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="form-label-brand font-medium text-muted-foreground">
                                            Literature Review
                                        </label>
                                        <Select name="rubricLiteratureReview" defaultValue="4">
                                            <SelectTrigger className="h-9 bg-background border-border/50">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {[5, 4, 3, 2, 1].map((n) => (
                                                    <SelectItem key={n} value={String(n)}>
                                                        {n} - {n === 5 ? 'Comprehensive' : n === 4 ? 'Good' : n === 3 ? 'Moderate' : n === 2 ? 'Sparse' : 'Missing'}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <label htmlFor={`review-${assignmentId}-score`} className="form-label-brand font-medium text-muted-foreground">
                                        Overall Score (1–10)
                                    </label>
                                    <Input
                                        id={`review-${assignmentId}-score`}
                                        name="score"
                                        type="number"
                                        min="1"
                                        max="10"
                                        required
                                        defaultValue="8"
                                        className="h-9 bg-muted/30 border-border/50 rounded-lg px-3 text-body-sm"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label htmlFor={`review-${assignmentId}-confidence`} className="form-label-brand font-medium text-muted-foreground">
                                        Confidence (1–5)
                                    </label>
                                    <Input
                                        id={`review-${assignmentId}-confidence`}
                                        name="confidence"
                                        type="number"
                                        min="1"
                                        max="5"
                                        required
                                        defaultValue="4"
                                        className="h-9 bg-muted/30 border-border/50 rounded-lg px-3 text-body-sm"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label htmlFor={`review-${assignmentId}-editor-notes`} className="form-label-brand font-medium text-muted-foreground">
                                    Confidential Comments to Editor
                                </label>
                                <Textarea
                                    id={`review-${assignmentId}-editor-notes`}
                                    name="commentsToEditor"
                                    rows={3}
                                    className="w-full bg-primary/5 border border-border/40 rounded-lg p-3 text-body-sm text-foreground resize-none"
                                    placeholder="Private notes visible only to editors..."
                                />
                            </div>
                        </div>

                        <div className="space-y-3.5">
                            <div className="space-y-1.5">
                                <label htmlFor={`review-${assignmentId}-author-notes`} className="form-label-brand font-medium text-muted-foreground">
                                    Comments to Author
                                </label>
                                <Textarea
                                    id={`review-${assignmentId}-author-notes`}
                                    name="commentsToAuthor"
                                    required
                                    rows={7}
                                    className="w-full bg-muted/30 border-border/50 rounded-lg p-3 text-body-sm text-foreground resize-none"
                                    placeholder="Provide constructive feedback for the authors..."
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label htmlFor={`review-${assignmentId}-feedback-file`} className="form-label-brand font-medium text-muted-foreground">
                                    Annotated Review Report (PDF, optional)
                                </label>
                                <div
                                    className={`relative group border-2 border-dashed ${
                                        feedbackFile ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-border bg-muted/20'
                                    } rounded-lg p-4 transition-all hover:bg-muted/30 hover:border-primary/50 focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2`}
                                >
                                    <input
                                        id={`review-${assignmentId}-feedback-file`}
                                        title="Upload review PDF report"
                                        name="feedbackFile"
                                        type="file"
                                        accept=".pdf"
                                        onChange={(e) => setFeedbackFile(e.target.files?.[0] || null)}
                                        className="absolute inset-0 opacity-0 cursor-pointer z-10"
                                    />
                                    <div className="flex items-center justify-center pointer-events-none space-x-2.5 text-caption">
                                        {feedbackFile ? (
                                            <>
                                                <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                                                <p className="font-medium text-emerald-600 truncate max-w-[180px]">
                                                    {feedbackFile.name}
                                                </p>
                                            </>
                                        ) : (
                                            <>
                                                <FileUp className="w-4 h-4 text-primary/50 group-hover:scale-110 transition-all shrink-0" />
                                                <p className="font-medium text-primary/70">Upload PDF report</p>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <DialogFooter className="pt-3 border-t border-border/50">
                        <Button
                            type="submit"
                            disabled={isPending}
                            className="w-full h-9 bg-primary text-white font-semibold rounded-lg transition-all cursor-pointer"
                        >
                            {isPending ? 'Submitting...' : 'Submit Review'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
