'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import {
    User as UserIcon, CheckCircle, Clock,
    Download, FileText, Eye, X, Star
} from 'lucide-react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { ReviewAssignment } from '@/features/reviews';
import type { User } from '@/db/types';
import { rateReview } from '@/actions/reviews';
import { toast } from 'sonner';
import { SubmitReviewDialog } from './SubmitReviewDialog';

interface ReviewItemCardProps {
    item: ReviewAssignment;
    user: { role?: User['role'] } | null | undefined;
    isInternalStaff: boolean;
    onAccept: (item: ReviewAssignment) => void;
    onReject: (item: ReviewAssignment) => void;
    onFeedbackSubmit: (item: ReviewAssignment, formData: FormData) => Promise<void>;
}

const DECISION_LABELS: Record<string, string> = {
    accept: 'Accept',
    minorRevision: 'Minor Revision',
    majorRevision: 'Major Revision',
    reject: 'Reject',
};

export const ReviewItemCard = React.memo(({
    item,
    user,
    isInternalStaff,
    onAccept,
    onReject,
    onFeedbackSubmit
}: ReviewItemCardProps) => {
    const [currentRating, setCurrentRating] = useState<number | null | undefined>(item.editorRating);
    const [isRatingPending, startRatingTransition] = useTransition();

    const handleRate = (stars: number) => {
        const previousRating = currentRating;
        setCurrentRating(stars);
        startRatingTransition(async () => {
            const res = await rateReview(item.id, stars);
            if (res.success) {
                toast.success(`Reviewer rated ${stars} stars`);
            } else {
                setCurrentRating(previousRating);
                toast.error(res.error || "Failed to save rating");
            }
        });
    };

    const isReviewer = user?.role === 'reviewer';

    return (
        <Card className="border-border/70 shadow-2xs hover:shadow-sm transition-all overflow-hidden bg-card rounded-xl py-0 gap-0">
            <CardContent className="p-4 sm:p-5">
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 sm:gap-5">
                    <div className="flex-1 space-y-2.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <Badge className={`h-5 px-2 text-badge font-semibold border-none rounded-md capitalize ${item.status === 'completed' ? 'bg-emerald-600 text-white' : 'bg-primary text-white'}`}>
                                {item.status.replace('_', ' ')}
                            </Badge>
                            <span className="font-mono font-semibold text-meta bg-muted px-2 py-0.5 rounded border border-border/60 text-muted-foreground">
                                {item.paperId}
                            </span>
                            <Badge variant="outline" className="h-5 px-2 text-badge font-medium border-border/60">
                                Round {item.reviewRound || 1}
                            </Badge>
                            {item.status === 'completed' && item.decision && (
                                <Badge
                                    variant="outline"
                                    className={`h-5 px-2 text-badge font-semibold border-none rounded-md ${
                                        item.decision === 'accept'
                                            ? 'bg-emerald-500/10 text-emerald-700'
                                            : item.decision === 'reject'
                                                ? 'bg-rose-500/10 text-rose-700'
                                                : 'bg-amber-500/10 text-amber-700'
                                    }`}
                                >
                                    Recommendation: {DECISION_LABELS[item.decision] || item.decision}
                                </Badge>
                            )}
                        </div>

                        <h3 className="font-semibold text-foreground hover:text-primary transition-colors leading-snug">
                            {item.title}
                        </h3>

                        <div className="flex flex-wrap gap-3 sm:gap-5 items-center text-caption">
                            <div className="flex items-center gap-1.5 font-medium text-muted-foreground">
                                <UserIcon className="w-3.5 h-3.5 text-primary" />
                                <span>{item.reviewerName || 'Assigned Reviewer'}</span>
                            </div>
                            <div className="flex items-center gap-1.5 font-medium text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-md border border-amber-200/70">
                                <Clock className="w-3.5 h-3.5" />
                                <span>Due: {item.deadline ? new Date(item.deadline).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}</span>
                            </div>
                        </div>

                        {isReviewer && item.status === 'assigned' && (
                            <p className="text-caption text-muted-foreground">
                                Check your email invitation link to accept or decline this assignment.
                            </p>
                        )}

                        {item.commentsToAuthor && (
                            <div className="mt-2 p-3 bg-muted/30 rounded-lg border-l-4 border-l-primary text-caption text-foreground leading-relaxed">
                                &quot;{item.commentsToAuthor}&quot;
                            </div>
                        )}

                        {item.status === 'completed' && (isInternalStaff || currentRating) && (
                            <div className="flex flex-wrap items-center gap-2.5 pt-2.5 border-t border-border/50">
                                <span className="text-caption font-medium text-muted-foreground">Editor Rating:</span>
                                <div className="flex items-center gap-0.5">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <button
                                            key={star}
                                            type="button"
                                            disabled={!isInternalStaff || isRatingPending}
                                            onClick={() => handleRate(star)}
                                            className={`transition-transform p-0.5 ${isInternalStaff ? 'cursor-pointer hover:scale-125' : 'cursor-default'}`}
                                            title={`Rate reviewer ${star} star${star > 1 ? 's' : ''}`}
                                        >
                                            <Star
                                                className={`w-4 h-4 transition-colors ${
                                                    (currentRating ?? 0) >= star
                                                        ? 'fill-amber-400 text-amber-400'
                                                        : 'text-muted-foreground/30 hover:text-amber-400'
                                                }`}
                                            />
                                        </button>
                                    ))}
                                </div>
                                {currentRating ? (
                                    <span className="text-badge font-semibold text-amber-600 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                                        {currentRating} / 5 Stars
                                    </span>
                                ) : isInternalStaff ? (
                                    <span className="text-caption text-muted-foreground italic">
                                        Click a star to rate reviewer performance
                                    </span>
                                ) : null}
                            </div>
                        )}
                    </div>

                    <div className="shrink-0 flex flex-col gap-2 xl:w-56 border-t xl:border-t-0 pt-3.5 xl:pt-0 border-border/60">
                        {item.manuscriptPath && (
                            <Button asChild variant="outline" className="w-full h-9 gap-2 font-semibold rounded-lg cursor-pointer">
                                <a href={item.manuscriptPath} className="flex items-center justify-center w-full" download>
                                    <Download className="w-4 h-4" /> Download PDF
                                </a>
                            </Button>
                        )}
                        {item.feedbackFilePath && isInternalStaff && (
                            <Button asChild variant="outline" className="w-full h-9 gap-2 font-semibold rounded-lg border-emerald-600 text-emerald-600 bg-emerald-50 hover:bg-emerald-100 cursor-pointer">
                                <a href={item.feedbackFilePath} className="flex items-center justify-center w-full" download>
                                    <FileText className="w-4 h-4" /> View Review PDF
                                </a>
                            </Button>
                        )}
                        {isReviewer && item.status === 'accepted' && (
                            <Button asChild variant="outline" className="w-full h-9 gap-2 font-semibold rounded-lg border-primary/20 text-primary cursor-pointer">
                                <Link href={`/reviewer/submissions/${item.submissionId}`}>
                                    <Eye className="w-3.5 h-3.5" /> Read Manuscript
                                </Link>
                            </Button>
                        )}

                        {item.status === 'accepted' && isReviewer && (
                            <SubmitReviewDialog
                                assignmentId={item.id}
                                paperId={item.paperId}
                                onSubmit={(formData) => onFeedbackSubmit(item, formData)}
                            />
                        )}

                        {item.status === 'completed' && isInternalStaff && !['accepted', 'rejected', 'published', 'paid'].includes(item.submissionStatus) && (
                            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border/50">
                                <Button
                                    onClick={() => onAccept(item)}
                                    size="sm"
                                    className="h-9 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg"
                                >
                                    <CheckCircle className="w-3.5 h-3.5 mr-1" /> Accept
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => onReject(item)}
                                    className="h-9 font-semibold border-rose-500/20 text-rose-600 bg-rose-500/5 hover:bg-rose-500/10 rounded-lg"
                                >
                                    <X className="w-3.5 h-3.5 mr-1" /> Reject
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
});

ReviewItemCard.displayName = "ReviewItemCard";
