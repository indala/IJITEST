'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { CheckCircle, X, Download, RefreshCw, UserCheck } from 'lucide-react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter
} from "@/components/ui/dialog";
import type { Submission, Version, SubmissionStatus, SafeUserWithProfile } from '@/db/types';
import type { ReviewAssignment } from '@/features/reviews';

export interface GroupedReview {
    submissionId: Submission['id'];
    paperId: Submission['paperId'];
    title: Version['title'];
    submissionStatus: SubmissionStatus;
    assignments: ReviewAssignment[];
}

interface GroupedReviewCardProps {
    group: GroupedReview;
    staffReviewers?: SafeUserWithProfile[];
    onAccept: (submissionId: Submission['id']) => void;
    onReject: (submissionId: Submission['id']) => void;
    onRevision: (submissionId: Submission['id'], concatenatedComments: string) => Promise<void>;
    onRevoke: (assignmentId: number, reason: string) => Promise<void>;
    onReplace?: (input: { submissionId: number; outgoingAssignmentId: number; incomingReviewerId: string; reason: string }) => Promise<boolean>;
}

export const GroupedReviewCard = React.memo(({
    group,
    staffReviewers = [],
    onAccept,
    onReject,
    onRevision,
    onRevoke,
    onReplace,
}: GroupedReviewCardProps) => {
    const completedAssignments = useMemo(() => {
        return group.assignments.filter(a => a.status === 'completed' && a.commentsToAuthor);
    }, [group.assignments]);

    const [selectedComments, setSelectedComments] = useState<Record<number, boolean>>({});
    const [revisionDialogOpen, setRevisionDialogOpen] = useState(false);
    const [revisionText, setRevisionText] = useState('');
    const [isSubmittingRevision, setIsSubmittingRevision] = useState(false);
    const [replaceTarget, setReplaceTarget] = useState<ReviewAssignment | null>(null);
    const [incomingReviewerId, setIncomingReviewerId] = useState('');
    const [replaceReason, setReplaceReason] = useState('');
    const [isReplacing, setIsReplacing] = useState(false);
    const [revokeTarget, setRevokeTarget] = useState<ReviewAssignment | null>(null);
    const [revokeReason, setRevokeReason] = useState('');
    const [isRevoking, setIsRevoking] = useState(false);

    const handleToggleComment = (assignmentId: number) => {
        setSelectedComments(prev => ({
            ...prev,
            [assignmentId]: !prev[assignmentId]
        }));
    };

    const getConcatenatedComments = useCallback(() => {
        return completedAssignments
            .filter(a => selectedComments[a.id])
            .map(a => `[Reviewer ${a.reviewerName}]:\n${a.commentsToAuthor}`)
            .join('\n\n');
    }, [completedAssignments, selectedComments]);

    const handleOpenRevisionDialog = () => {
        const text = getConcatenatedComments();
        setRevisionText(text);
        setRevisionDialogOpen(true);
    };

    const handleConfirmRevision = async () => {
        setIsSubmittingRevision(true);
        try {
            await onRevision(group.submissionId, revisionText);
            setRevisionDialogOpen(false);
        } finally {
            setIsSubmittingRevision(false);
        }
    };

    const totalReviews = group.assignments.filter(a => !['declined', 'revoked', 'expired'].includes(a.status)).length;
    const completedReviews = group.assignments.filter(a => a.status === 'completed').length;

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'accepted': return 'bg-emerald-600 text-white';
            case 'published': return 'bg-emerald-600 text-white';
            case 'rejected': return 'bg-rose-600 text-white';
            case 'underReview': return 'bg-amber-600 text-white';
            case 'revisionRequested': return 'bg-blue-600 text-white';
            default: return 'bg-primary text-white';
        }
    };

    return (
        <Card className="border-border/70 shadow-2xs hover:shadow-sm transition-all group overflow-hidden bg-card rounded-xl py-0 gap-0">
            <CardContent className="p-4 sm:p-5 space-y-4">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 pb-3 border-b border-border/60">
                    <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                            <Badge className={`h-5 px-2 text-badge font-semibold rounded-md border-none capitalize ${getStatusColor(group.submissionStatus)}`}>
                                {group.submissionStatus.replace(/([A-Z])/g, ' $1').toLowerCase()}
                            </Badge>
                            <span className="font-mono font-semibold text-meta bg-muted px-2 py-0.5 rounded border border-border/60 text-muted-foreground">
                                {group.paperId}
                            </span>
                        </div>
                        <h3 className="font-semibold text-foreground leading-snug group-hover:text-primary transition-colors">
                            {group.title}
                        </h3>
                    </div>
                    <div className="flex flex-col items-start md:items-end shrink-0 gap-1">
                        <div className="text-caption font-medium text-muted-foreground">Review Progress</div>
                        <div className="text-body-sm font-bold text-primary">
                            {completedReviews} of {totalReviews} complete
                        </div>
                        <Progress
                            value={totalReviews > 0 ? Math.min(100, (completedReviews / totalReviews) * 100) : 0}
                            className="w-32 h-1.5 bg-muted"
                        />
                    </div>
                </div>

                {/* Reviewers List */}
                <div className="space-y-2.5">
                    <h4 className="text-label font-semibold text-muted-foreground uppercase tracking-wider">
                        Assigned Reviewers
                    </h4>
                    <div className="grid gap-2.5">
                        {group.assignments.map((assignment) => {
                            const isCompleted = assignment.status === 'completed';
                            return (
                                <div 
                                    key={assignment.id} 
                                    className={`p-3 sm:p-3.5 rounded-lg border transition-all ${
                                        isCompleted 
                                            ? 'bg-muted/15 border-border/60 hover:bg-muted/25' 
                                            : 'bg-amber-500/5 border-amber-500/15'
                                    }`}
                                >
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                        <div className="space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="text-body-sm font-semibold text-foreground">{assignment.reviewerName || 'Assigned Reviewer'}</span>
                                                <Badge variant="outline" className="h-5 text-badge font-medium rounded border-border/60">
                                                    Round {assignment.reviewRound || 1}
                                                </Badge>
                                                <Badge className={`h-5 text-badge font-semibold capitalize border-none rounded ${
                                                    isCompleted ? 'bg-emerald-600 text-white' : ['revoked', 'expired', 'declined'].includes(assignment.status) ? 'bg-muted text-muted-foreground' : 'bg-amber-500 text-white'
                                                }`}>
                                                    {assignment.status}
                                                </Badge>
                                            </div>
                                            <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-caption text-muted-foreground">
                                                <span>Assigned: {assignment.assignedAt ? new Date(assignment.assignedAt).toLocaleDateString('en-US') : 'N/A'}</span>
                                                <span>Deadline: {assignment.deadline ? new Date(assignment.deadline).toLocaleDateString('en-US') : 'N/A'}</span>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2">
                                            {onReplace && assignment.status !== 'revoked' && (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    className="h-7 px-2.5 text-xs"
                                                    onClick={() => {
                                                        setReplaceTarget(assignment);
                                                        setIncomingReviewerId('');
                                                        setReplaceReason('');
                                                    }}
                                                >
                                                    <UserCheck className="w-3 h-3 mr-1" /> Replace
                                                </Button>
                                            )}
                                            {!isCompleted && ['assigned', 'accepted'].includes(assignment.status) && (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    className="h-7 px-2.5 text-xs border-destructive/30 text-destructive hover:bg-destructive/5"
                                                    onClick={() => {
                                                        setRevokeTarget(assignment);
                                                        setRevokeReason('');
                                                    }}
                                                >
                                                    <X className="w-3 h-3 mr-1" /> Revoke
                                                </Button>
                                            )}
                                            {isCompleted && (
                                                <>
                                                    <Badge variant="outline" className={`h-6 text-badge font-semibold capitalize rounded border-none ${
                                                        assignment.decision === 'accept' 
                                                            ? 'bg-emerald-500/10 text-emerald-700' 
                                                            : assignment.decision === 'reject' 
                                                            ? 'bg-rose-500/10 text-rose-700' 
                                                            : 'bg-amber-500/10 text-amber-700'
                                                    }`}>
                                                        {assignment.decision?.replace(/([A-Z])/g, ' $1').toLowerCase() || 'Completed'}
                                                    </Badge>
                                                    {assignment.feedbackFilePath && (
                                                        <Button asChild variant="ghost" size="sm" className="h-7 gap-1 font-semibold text-emerald-600 hover:text-emerald-700 hover:bg-emerald-500/5 rounded-md">
                                                            <a href={assignment.feedbackFilePath} download>
                                                                <Download className="w-3.5 h-3.5" /> File
                                                            </a>
                                                        </Button>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    {/* Comments selection with Checkbox */}
                                    {isCompleted && assignment.commentsToAuthor && (
                                        <div className="mt-4 flex gap-3 items-start p-3 bg-card border border-border/30 rounded-lg group/comment">
                                            <input
                                                title="Select comments"
                                                type="checkbox"
                                                id={`check-${assignment.id}`}
                                                checked={!!selectedComments[assignment.id]}
                                                onChange={() => handleToggleComment(assignment.id)}
                                                className="mt-1 w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer accent-primary shrink-0"
                                            />
                                            <label 
                                                htmlFor={`check-${assignment.id}`} 
                                                className="text-foreground/80 leading-relaxed italic cursor-pointer select-none flex-1 group-hover/comment:text-foreground transition-colors"
                                            >
                                                &quot;{assignment.commentsToAuthor}&quot;
                                            </label>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Group Actions */}
                {!['accepted', 'rejected', 'published', 'paid'].includes(group.submissionStatus) && (
                    <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-4 border-t border-border/50">
                        <Button
                            onClick={() => onAccept(group.submissionId)}
                            className="w-full sm:w-auto h-9 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg transition-all shadow-sm cursor-pointer"
                        >
                            <CheckCircle className="w-4 h-4 mr-2" /> Accept Manuscript
                        </Button>
                        <Button
                            onClick={handleOpenRevisionDialog}
                            disabled={completedReviews === 0}
                            className="w-full sm:w-auto h-9 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-all shadow-sm cursor-pointer"
                        >
                            <RefreshCw className="w-4 h-4 mr-2" /> Request Revision
                        </Button>
                        <Button
                            variant="outline"
                            onClick={() => onReject(group.submissionId)}
                            className="w-full sm:w-auto h-9 px-4 font-semibold border-rose-500/20 text-rose-600 bg-rose-500/5 hover:bg-rose-500/10 rounded-lg transition-all cursor-pointer"
                        >
                            <X className="w-4 h-4 mr-2" /> Reject
                        </Button>
                    </div>
                )}

                {/* Revision Request Dialog */}
                <Dialog open={revisionDialogOpen} onOpenChange={setRevisionDialogOpen}>
                    <DialogContent className="sm:max-w-2xl rounded-xl p-6 bg-card border-border shadow-2xl">
                        <DialogHeader>
                            <DialogTitle className="font-bold text-primary tracking-tight">Request Revision</DialogTitle>
                            <DialogDescription className="text-caption text-muted-foreground">
                                Technical feedback for paper: <span className="text-foreground">{group.paperId}</span>
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-4 pt-2">
                            {group.assignments.some(a => a.feedbackFilePath) && (
                                <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2.5 text-xs">
                                    <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                                    <span className="font-medium text-emerald-800">
                                        Reviewer annotated PDF comments file(s) will be automatically attached to the author&apos;s email and available on their dashboard.
                                    </span>
                                </div>
                            )}

                            <div className="space-y-1.5">
                                <label className="form-label-brand font-bold text-muted-foreground uppercase tracking-wider">
                                    Concatenated Comments to Author
                                </label>
                                <Textarea
                                    rows={8}
                                    value={revisionText}
                                    onChange={(e) => setRevisionText(e.target.value)}
                                    className="w-full bg-muted/30 border-border/50 rounded-lg p-3 text-body-sm text-foreground resize-none focus:ring-2 focus:ring-primary"
                                    placeholder="Enter comments to author..."
                                />
                            </div>
                        </div>

                        <DialogFooter className="pt-4 border-t border-border/50 flex gap-2">
                            <Button 
                                variant="outline" 
                                onClick={() => setRevisionDialogOpen(false)}
                                className="h-11 font-bold rounded-lg cursor-pointer"
                            >
                                Cancel
                            </Button>
                            <Button 
                                onClick={handleConfirmRevision} 
                                disabled={isSubmittingRevision || !revisionText.trim()} 
                                className="h-9 bg-primary text-white font-semibold rounded-lg px-4 cursor-pointer"
                            >
                                {isSubmittingRevision ? 'Sending...' : 'Send Revision Request'}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                {/* Controlled Reviewer Replacement Dialog */}
                <Dialog open={Boolean(replaceTarget)} onOpenChange={(open) => { if (!open) setReplaceTarget(null); }}>
                    <DialogContent className="sm:max-w-lg rounded-xl p-6 bg-card border-border shadow-2xl">
                        <DialogHeader>
                            <DialogTitle className="font-bold text-primary tracking-tight">Replace Reviewer</DialogTitle>
                            <DialogDescription className="text-caption text-muted-foreground">
                                Replace <span className="text-foreground font-medium">{replaceTarget?.reviewerName || "reviewer"}</span> for Round {replaceTarget?.reviewRound || 1}. The outgoing assignment and review history remain preserved.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 pt-2">
                            <div className="space-y-1.5">
                                <label className="form-label-brand font-bold text-muted-foreground uppercase tracking-wider">
                                    Replacement Reviewer
                                </label>
                                <Select value={incomingReviewerId} onValueChange={setIncomingReviewerId}>
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Select an active reviewer..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {staffReviewers.map((reviewer) => (
                                            <SelectItem key={reviewer.id} value={reviewer.id}>
                                                {reviewer.name || reviewer.email} ({reviewer.email})
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <label className="form-label-brand font-bold text-muted-foreground uppercase tracking-wider">
                                    Replacement Reason (Required)
                                </label>
                                <Textarea
                                    rows={3}
                                    value={replaceReason}
                                    onChange={(e) => setReplaceReason(e.target.value)}
                                    placeholder="Explain why this reviewer is being replaced (5-500 characters)..."
                                    className="text-body-sm"
                                />
                            </div>
                        </div>
                        <DialogFooter className="pt-4 border-t border-border/50 flex gap-2">
                            <Button variant="outline" onClick={() => setReplaceTarget(null)} disabled={isReplacing}>
                                Cancel
                            </Button>
                            <Button
                                disabled={isReplacing || !incomingReviewerId || replaceReason.trim().length < 5}
                                onClick={async () => {
                                    if (!replaceTarget || !onReplace) return;
                                    setIsReplacing(true);
                                    try {
                                        const ok = await onReplace({
                                            submissionId: group.submissionId,
                                            outgoingAssignmentId: replaceTarget.id,
                                            incomingReviewerId,
                                            reason: replaceReason,
                                        });
                                        if (ok) setReplaceTarget(null);
                                    } finally {
                                        setIsReplacing(false);
                                    }
                                }}
                            >
                                {isReplacing ? "Replacing..." : "Confirm Replacement"}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                {/* Revoke Assignment Dialog */}
                <Dialog open={Boolean(revokeTarget)} onOpenChange={(open) => { if (!open) setRevokeTarget(null); }}>
                    <DialogContent className="sm:max-w-md rounded-xl p-5 bg-card border-border shadow-2xl">
                        <DialogHeader>
                            <DialogTitle className="font-bold text-destructive tracking-tight">Revoke Assignment</DialogTitle>
                            <DialogDescription className="text-caption text-muted-foreground">
                                Provide a reason for revoking <span className="text-foreground font-medium">{revokeTarget?.reviewerName || "this reviewer"}</span>&apos;s access to <span className="font-mono text-foreground">{group.paperId}</span>.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-2 pt-1">
                            <label className="form-label-brand font-semibold text-muted-foreground">
                                Reason
                            </label>
                            <Textarea
                                rows={3}
                                value={revokeReason}
                                onChange={(e) => setRevokeReason(e.target.value)}
                                placeholder="Enter reason for revoking this assignment..."
                                className="text-body-sm"
                            />
                        </div>
                        <DialogFooter className="pt-3 border-t border-border/50 flex gap-2">
                            <Button variant="outline" onClick={() => setRevokeTarget(null)} disabled={isRevoking}>
                                Cancel
                            </Button>
                            <Button
                                variant="destructive"
                                disabled={isRevoking || !revokeReason.trim()}
                                onClick={async () => {
                                    if (!revokeTarget) return;
                                    setIsRevoking(true);
                                    try {
                                        await onRevoke(revokeTarget.id, revokeReason.trim());
                                        setRevokeTarget(null);
                                    } finally {
                                        setIsRevoking(false);
                                    }
                                }}
                            >
                                {isRevoking ? "Revoking..." : "Confirm Revoke"}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </CardContent>
        </Card>
    );
});

GroupedReviewCard.displayName = "GroupedReviewCard";
