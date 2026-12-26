'use client';

import { useState, useEffect, useMemo, useCallback, Suspense, startTransition, useTransition } from 'react';
import { ShieldAlert } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { useSearchParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { Badge } from "@/components/ui/badge";
import { useActiveReviews, useUnassignedPapers, reviewKeys, reviewQueryOptions } from '@/features/reviews';
import type { ReviewAssignment } from '@/features/reviews';
import { useAssignableReviewers } from '@/features/users';
import { type UserRole } from "@/db/types";
import { isUserRole } from "@/lib/auth-role";
import { decideSubmission, autoSyncBlindedManuscriptToReviewerPdf, requestResubmissionWithComments } from '@/actions/submissions';
import { useQueryClient, useQuery } from '@tanstack/react-query';
import { assignReviewer, replaceReviewerAssignment, revokeReviewerAssignment, submitReview } from '@/actions/reviews';

import { ReviewItemCard } from './ReviewItemCard';
import { GroupedReviewCard, type GroupedReview } from './GroupedReviewCard';
import { AssignReviewerDialog } from './AssignReviewerDialog';
import { ReviewsFilterBar } from './ReviewsFilterBar';

export type ReviewsRegistryRole = Extract<UserRole, 'admin' | 'editor' | 'reviewer'>;

export function ReviewsRegistry({ role }: { role: ReviewsRegistryRole }) {
    const { data: session } = authClient.useSession();
    const searchParams = useSearchParams();
    const sessionUser = session?.user && isUserRole(session.user.role)
        ? { ...session.user, role: session.user.role }
        : undefined;
    const reviewerId = role === 'reviewer' ? sessionUser?.id : undefined;
    const assignIdFromUrl = searchParams.get('assign');

    const isInternalStaff = role === 'admin' || role === 'editor';

    const { data: reviews = [], isLoading: loadingReviews, refetch: refetchReviews } = useActiveReviews(reviewerId);
    const { data: unassigned = [], isLoading: loadingUnassigned } = useUnassignedPapers(isInternalStaff);
    const { data: staff = [], isLoading: loadingStaff } = useAssignableReviewers(isInternalStaff);
    const { data: reviewerMetrics } = useQuery(reviewQueryOptions.metrics(isInternalStaff));
    const sortedStaff = useMemo(() => {
        return [...staff].sort((a, b) => {
            const aTime = a.lastActiveAt ? new Date(a.lastActiveAt).getTime() : 0;
            const bTime = b.lastActiveAt ? new Date(b.lastActiveAt).getTime() : 0;
            return bTime - aTime;
        });
    }, [staff]);
    const router = useRouter();
    const queryClient = useQueryClient();

    const [isAssigning, startAssign] = useTransition();

    const loading = loadingReviews || (isInternalStaff && (loadingUnassigned || loadingStaff));

    const [showAssignModal, setShowAssignModal] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [selectedSubmissionId, setSelectedSubmissionId] = useState<string>(assignIdFromUrl || "");
    const [isConverting, setIsConverting] = useState(false);

    const handleAutoConvert = async () => {
        if (!selectedSubmissionId) return;
        setIsConverting(true);
        const tid = toast.loading("Converting archive...");
        try {
            const res = await autoSyncBlindedManuscriptToReviewerPdf(parseInt(selectedSubmissionId));
            if (res.success) {
                toast.success("Manuscript synchronized", { id: tid });
                queryClient.invalidateQueries({ queryKey: reviewKeys.unassignedPapers() });
                router.refresh();
            } else {
                toast.error(res.error || "Conversion failed", { id: tid });
            }
        } catch {
            toast.error("Failed to connect to conversion service", { id: tid });
        } finally {
            setIsConverting(false);
        }
    };

    useEffect(() => {
        const assignId = searchParams.get('assign');
        if (assignId) {
            startTransition(() => {
                setShowAssignModal(true);
                setSelectedSubmissionId(assignId);
            });
        }
    }, [searchParams]);

    const handleAccept = useCallback((item: ReviewAssignment) => {
        toast('Authorize acceptance for this manuscript?', {
            action: {
                label: 'Confirm Accept',
                onClick: async () => {
                    const res = await decideSubmission(item.submissionId, 'accepted');
                    if (res.success) {
                        toast.success('Accepted');
                        queryClient.invalidateQueries({ queryKey: reviewKeys.notifications() });
                        refetchReviews();
                    } else toast.error(res.error);
                }
            },
            cancel: {
                label: 'Cancel',
                onClick: () => {}
            }
        });
    }, [refetchReviews, queryClient]);

    const handleReject = useCallback((item: ReviewAssignment) => {
        toast('Commit final rejection?', {
            action: {
                label: 'Confirm Reject',
                onClick: async () => {
                    const res = await decideSubmission(item.submissionId, 'rejected');
                    if (res.success) {
                        toast.success('Rejected');
                        queryClient.invalidateQueries({ queryKey: reviewKeys.notifications() });
                        refetchReviews();
                    } else toast.error(res.error);
                }
            },
            cancel: {
                label: 'Cancel',
                onClick: () => {}
            }
        });
    }, [refetchReviews, queryClient]);

    const handleFeedbackSubmit = useCallback(async (item: ReviewAssignment, formData: FormData) => {
        const toastId = toast.loading('Submitting...');
        try {
            const result = await submitReview(item.id, formData);
            if (result.success) {
                toast.success('Feedback committed', { id: toastId });
                queryClient.invalidateQueries({ queryKey: reviewKeys.notifications() });
                await refetchReviews();
            } else {
                toast.error(result.error, { id: toastId });
            }
        } catch {
            toast.error('Failed to submit findings', { id: toastId });
        }
    }, [refetchReviews, queryClient]);

    const handleAcceptGroup = useCallback((submissionId: number) => {
        toast('Authorize acceptance for this manuscript?', {
            action: {
                label: 'Confirm Accept',
                onClick: async () => {
                    const res = await decideSubmission(submissionId, 'accepted');
                    if (res.success) {
                        toast.success('Accepted');
                        queryClient.invalidateQueries({ queryKey: reviewKeys.notifications() });
                        refetchReviews();
                    } else toast.error(res.error);
                }
            },
            cancel: {
                label: 'Cancel',
                onClick: () => {}
            }
        });
    }, [refetchReviews, queryClient]);

    const handleRejectGroup = useCallback((submissionId: number) => {
        toast('Commit final rejection?', {
            action: {
                label: 'Confirm Reject',
                onClick: async () => {
                    const res = await decideSubmission(submissionId, 'rejected');
                    if (res.success) {
                        toast.success('Rejected');
                        queryClient.invalidateQueries({ queryKey: reviewKeys.notifications() });
                        refetchReviews();
                    } else toast.error(res.error);
                }
            },
            cancel: {
                label: 'Cancel',
                onClick: () => {}
            }
        });
    }, [refetchReviews, queryClient]);

    const handleRevisionGroup = useCallback(async (submissionId: number, comments: string) => {
        const toastId = toast.loading('Submitting revision request...');
        try {
            const res = await requestResubmissionWithComments(submissionId, comments);
            if (res.success) {
                toast.success('Revision request committed', { id: toastId });
                queryClient.invalidateQueries({ queryKey: reviewKeys.notifications() });
                refetchReviews();
            } else {
                toast.error(res.error, { id: toastId });
            }
        } catch {
            toast.error('Failed to submit revision request', { id: toastId });
        }
    }, [refetchReviews, queryClient]);

    const handleRevoke = useCallback(async (assignmentId: number, reason: string) => {
        const toastId = toast.loading("Revoking reviewer access...");
        try {
            const result = await revokeReviewerAssignment(assignmentId, reason);
            if (result.success) {
                toast.success("Reviewer access revoked", { id: toastId });
                await queryClient.invalidateQueries({ queryKey: reviewKeys.all });
                await refetchReviews();
            } else {
                toast.error(result.error || "Unable to revoke assignment", { id: toastId });
            }
        } catch {
            toast.error("Unable to revoke reviewer assignment", { id: toastId });
        }
    }, [queryClient, refetchReviews]);

    const handleReplace = useCallback(async (input: {
        submissionId: number;
        outgoingAssignmentId: number;
        incomingReviewerId: string;
        reason: string;
    }) => {
        const toastId = toast.loading("Replacing reviewer...");
        try {
            const result = await replaceReviewerAssignment(input);
            if (result.success) {
                toast.success(result.message || "Reviewer replaced", { id: toastId });
                await queryClient.invalidateQueries({ queryKey: reviewKeys.all });
                await refetchReviews();
                return true;
            }
            toast.error(result.error || "Unable to replace reviewer", { id: toastId });
            return false;
        } catch {
            toast.error("Unable to replace reviewer", { id: toastId });
            return false;
        }
    }, [queryClient, refetchReviews]);

    const handleAssign = useCallback((formData: FormData) => {
        startAssign(async () => {
            const res = await assignReviewer(formData);
            if (res.success) {
                toast.success('Reviewer assigned');
                setShowAssignModal(false);
                queryClient.invalidateQueries({ queryKey: reviewKeys.all });
                queryClient.invalidateQueries({ queryKey: reviewKeys.unassignedPapers() });
                queryClient.invalidateQueries({ queryKey: reviewKeys.notifications() });
            } else {
                toast.error(res.error);
            }
        });
    }, [queryClient]);

    const filteredReviews = useMemo(() => {
        return reviews.filter(r => {
            const matchesSearch =
                r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (r.reviewerName || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
                r.paperId.toLowerCase().includes(searchQuery.toLowerCase());

            const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
            return matchesSearch && matchesStatus;
        });
    }, [reviews, searchQuery, statusFilter]);

    const groupedReviews = useMemo(() => {
        if (!isInternalStaff) return [];
        const groupsMap = new Map<number, GroupedReview>();
        for (const r of filteredReviews) {
            if (!groupsMap.has(r.submissionId)) {
                groupsMap.set(r.submissionId, {
                    submissionId: r.submissionId,
                    paperId: r.paperId,
                    title: r.title,
                    submissionStatus: r.submissionStatus,
                    assignments: []
                });
            }
            groupsMap.get(r.submissionId)!.assignments.push(r);
        }
        return Array.from(groupsMap.values());
    }, [filteredReviews, isInternalStaff]);

    if (loading) {
        return (
            <div className="p-32 text-center space-y-6">
                <div className="w-14 h-14 border-[3px] border-primary/20 border-t-primary rounded-full animate-spin mx-auto" />
                <p className="font-semibold text-muted-foreground text-caption animate-pulse">Loading reviews...</p>
            </div>
        );
    }

    return (
        <section className="space-y-4">
            {/* Header Section */}
            <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-border/70 pb-3 sm:pb-4">
                <div className="space-y-1">
                    <h1 className="panel-title font-bold text-primary">
                        {role === 'reviewer' ? 'Reviews' : 'Manage Reviews'}
                    </h1>
                    <p className="panel-subtitle text-body-sm text-muted-foreground max-w-2xl leading-relaxed">
                        {role === 'reviewer'
                            ? 'Technical evaluation portal for manuscript review workflows.'
                            : 'Global administration of editorial integrity and peer-review lifecycle.'}
                    </p>
                </div>
                {isInternalStaff && (
                    <AssignReviewerDialog
                        role={role === 'editor' ? 'editor' : 'admin'}
                        open={showAssignModal}
                        onOpenChange={setShowAssignModal}
                        unassigned={unassigned}
                        sortedStaff={sortedStaff}
                        metrics={reviewerMetrics}
                        selectedSubmissionId={selectedSubmissionId}
                        onSelectedSubmissionIdChange={setSelectedSubmissionId}
                        onAutoConvert={handleAutoConvert}
                        isConverting={isConverting}
                        onAssign={handleAssign}
                        isAssigning={isAssigning}
                    />
                )}
            </header>

            {/* Filters */}
            <ReviewsFilterBar
                searchQuery={searchQuery}
                onSearchQueryChange={setSearchQuery}
                statusFilter={statusFilter}
                onStatusFilterChange={setStatusFilter}
            />

            {/* List */}
            <div className="space-y-4">
                <div className="flex items-center gap-2 px-1">
                    <h2 className="text-label text-muted-foreground uppercase">Registry Queue</h2>
                    <Badge variant="outline" className="badge-brand font-medium h-5 px-2 rounded-md">
                        {isInternalStaff ? groupedReviews.length : filteredReviews.length}
                    </Badge>
                </div>

                <div className="grid grid-cols-1 gap-4">
                    {isInternalStaff ? (
                        groupedReviews.map((group) => (
                            <GroupedReviewCard
                                key={group.submissionId}
                                group={group}
                                staffReviewers={sortedStaff}
                                onAccept={handleAcceptGroup}
                                onReject={handleRejectGroup}
                                onRevision={handleRevisionGroup}
                                onRevoke={handleRevoke}
                                onReplace={handleReplace}
                            />
                        ))
                    ) : (
                        filteredReviews.map((item) => (
                            <ReviewItemCard
                                key={item.id}
                                item={item}
                                user={sessionUser}
                                isInternalStaff={isInternalStaff}
                                onAccept={handleAccept}
                                onReject={handleReject}
                                onFeedbackSubmit={handleFeedbackSubmit}
                            />
                        ))
                    )}

                    {((isInternalStaff && groupedReviews.length === 0) || (!isInternalStaff && filteredReviews.length === 0)) && (
                        <div className="py-24 text-center bg-card border border-dashed border-border/70 rounded-2xl space-y-4">
                            <ShieldAlert className="w-12 h-12 text-muted-foreground/30 mx-auto" />
                            <p className="text-body-sm text-muted-foreground">No matching evaluations found</p>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}

export default function ReviewsRegistrySuspense(props: { role: ReviewsRegistryRole }) {
    return (
        <Suspense fallback={<div className="p-20 text-center text-label font-bold text-primary/20 tracking-widest animate-pulse">SYNCHRONIZING INTERFACE...</div>}>
            <ReviewsRegistry {...props} />
        </Suspense>
    );
}
