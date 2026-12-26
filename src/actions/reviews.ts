"use server";
import "server-only"

import { db } from "@/lib/db";
import { sql, eq, and, desc, inArray, count } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { invalidateReviewerAssignmentsCount, invalidateSubmittedSubmissionsCount, invalidateAuthorActionsCount } from "./notifications";
import { createNotification } from "@/lib/notification-service";
import { sendEmail, emailTemplates } from "@/lib/mail";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { purgeCacheTags } from "@/lib/cache-invalidation";
import { 
    reviewAssignments,
    reviews,
    submissions,
    submissionVersions,
    submissionFiles,
    submissionFileBlindingChecks,
    submissionAuthors,
    users,
    userProfiles,
    userInvitations,
} from "@/db/schema";
import { logSubmissionEvent } from "@/lib/event-log";
import { canAssignReviewerWithVerifiedFiles, canReviewerAccessAssignment } from "@/lib/payment-policy";
import {
    canReplaceReviewerAssignmentStatus,
    canReplaceReviewerRole,
    resolveOutgoingAssignmentStatusAfterReplacement,
    validateReviewerReplacementInput,
} from "@/lib/reviewer-continuity";
import { submissionEventLog } from "@/db/schema";

import crypto from "crypto";
import { getServerSession } from "@/lib/auth";
import { getAuthorizedSession } from "@/lib/auth/guards";
import {
    uploadFileToStorage,
} from "@/lib/fs-utils";

import { type ActiveReview, type UnassignedPaper, type ReviewerPerformanceMetrics } from "@/db/types";
import { type ActionResponse, serverError } from "@/lib/action-response";
import {
    listActiveReviews,
    listUnassignedPapers,
} from "@/features/reviews/server/review.repository";

/**
 * Assign a reviewer to a submission.
 * Enforces a strict limit of 6 reviewers per submission.
 */
export async function assignReviewer(formData: FormData): Promise<ActionResponse> {
    const session = await getAuthorizedSession();
    if (!session?.user || !['admin', 'editor'].includes(session.user.role)) {
        return { success: false, error: "Unauthorized: Admin or Editor access required." };
    }

    const submissionId = parseInt(formData.get('submissionId') as string);
    const reviewerId = formData.get('reviewerId') as string;
    const deadline = formData.get('deadline') as string;
    const assignedBy = session.user.id;
    const pdfFile = formData.get('pdfFile') as File;

    try {
        const txResult = await db.transaction(async (tx) => {
            // 1. Max 6 reviewers check (Total assignments for this submission)
            const [totalAssignments] = await tx.select({ value: count() })
                .from(reviewAssignments)
                .where(and(
                    eq(reviewAssignments.submissionId, submissionId),
                    inArray(reviewAssignments.status, ['assigned', 'accepted', 'completed']),
                ));

            if ((totalAssignments?.value || 0) >= 6) {
                return { success: false, error: "Maximum of 6 reviewers have already been assigned to this submission." };
            }

            // The target must be an active reviewer account, not an arbitrary user ID.
            const [reviewerAccount] = await tx.select({
                role: users.role,
                isActive: users.isActive,
            })
                .from(users)
                .where(eq(users.id, reviewerId))
                .limit(1);
            if (!reviewerAccount || reviewerAccount.role !== 'reviewer' || !reviewerAccount.isActive) {
                return { success: false, error: "Select an active reviewer account." };
            }

            // 2. Conflict of interest check (Check reviewer institute against ALL co-authors)
            const [reviewerProfile] = await tx.select({ institute: userProfiles.institute })
                .from(userProfiles)
                .where(eq(userProfiles.userId, reviewerId))
                .limit(1);

            const authors = await tx.select({
                name: submissionAuthors.name,
                institution: submissionAuthors.institution
            })
                .from(submissionAuthors)
                .where(eq(submissionAuthors.submissionId, submissionId));

            if (reviewerProfile?.institute && reviewerProfile.institute.trim() !== '') {
                const reviewerInst = reviewerProfile.institute.trim().toLowerCase();
                const conflict = authors.find(a => a.institution && a.institution.trim().toLowerCase() === reviewerInst);
                if (conflict) {
                    return {
                        success: false,
                        error: `Conflict of Interest Detected: Reviewer belongs to the same institution ("${reviewerProfile.institute}") as author ${conflict.name}.`
                    };
                }
            }

            // 3. Version & Round Check
            const latestVersions = await tx.select()
                .from(submissionVersions)
                .where(eq(submissionVersions.submissionId, submissionId))
                .orderBy(desc(submissionVersions.versionNumber))
                .limit(1);

            if (!latestVersions.length) return { success: false, error: "Submission version not found." };
            const version = latestVersions[0];
            if (!version) return { success: false, error: "Submission version not found." };

            const currentRound = version.versionNumber || 1;

            // 4. Duplicate check in the current round
            const existing = await tx.select()
                .from(reviewAssignments)
                .where(and(
                    eq(reviewAssignments.submissionId, submissionId),
                    eq(reviewAssignments.reviewerId, reviewerId),
                    eq(reviewAssignments.reviewRound, currentRound)
                ));

            if (existing.length > 0) {
                return { success: false, error: `This reviewer is already assigned to Round ${currentRound} of this submission.` };
            }

            // 5. Require an existing reviewer-only PDF (never fall back to mainManuscript or mutate unverified files).
            const [blindedManuscript] = await tx.select()
                .from(submissionFiles)
                .where(and(
                    eq(submissionFiles.versionId, version.id),
                    eq(submissionFiles.fileType, 'blindedManuscript')
                ))
                .limit(1);

            if (!blindedManuscript) {
                return { success: false, error: "A blinded manuscript is required before assigning a reviewer. Upload the anonymized manuscript first." };
            }

            if (pdfFile && pdfFile.size > 0) {
                return {
                    success: false,
                    error: "Upload or generate and verify the reviewer PDF in the submission's Double-blind file verification panel before assigning a reviewer.",
                };
            }

            const [existingReviewerPdf] = await tx.select()
                .from(submissionFiles)
                .where(and(
                    eq(submissionFiles.versionId, version.id),
                    eq(submissionFiles.fileType, 'reviewerPdf')
                ))
                .limit(1);

            if (!existingReviewerPdf) {
                return {
                    success: false,
                    error: "Generate and verify the reviewer PDF in the submission's Double-blind file verification panel before assigning a reviewer.",
                };
            }

            // 6. Record Assignment — all reviewers assigned together share the same review round
            // Every reviewer-visible file must have a current hash-bound editorial verification.
            const reviewerFiles = await tx.select({
                id: submissionFiles.id,
                fileType: submissionFiles.fileType,
                fileUrl: submissionFiles.fileUrl,
                fileSize: submissionFiles.fileSize,
                check: submissionFileBlindingChecks,
            })
                .from(submissionFiles)
                .leftJoin(submissionFileBlindingChecks, eq(submissionFileBlindingChecks.submissionFileId, submissionFiles.id))
                .where(and(
                    eq(submissionFiles.versionId, version.id),
                    inArray(submissionFiles.fileType, ['blindedManuscript', 'reviewerPdf', 'supplementary']),
                ));

            if (!canAssignReviewerWithVerifiedFiles(reviewerFiles, blindedManuscript.id)) {
                const names = reviewerFiles
                    .filter((file) => !file.check || file.check.status !== 'verified' || !file.check.fileSha256
                        || file.check.fileUrlSnapshot !== file.fileUrl || file.check.fileSizeSnapshot !== file.fileSize
                        || (file.fileType === 'reviewerPdf' && file.check.sourceFileId !== blindedManuscript.id))
                    .map((file) => file.fileType).join(', ');
                return {
                    success: false,
                    error: `Reviewer assignment blocked. Editorial blinding verification is required for: ${names || "the blinded source and reviewer PDF"}. Verify each file in the submission detail first.`,
                };
            }

            const invitationToken = crypto.randomBytes(32).toString('hex');
            const invitationExpires = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000); // 14 days

            await tx.insert(reviewAssignments).values({
                submissionId,
                reviewerId,
                versionId: version.id,
                assignedBy,
                reviewRound: currentRound,
                status: 'assigned',
                deadline: new Date(deadline),
                assignedAt: new Date(),
                invitationToken,
                invitationTokenExpiresAt: invitationExpires,
            });

            // 7. Update Submission Status
            await tx.update(submissions)
                .set({ status: 'underReview', updatedAt: new Date() })
                .where(eq(submissions.id, submissionId));

            // 8. Fetch notification data (no email inside transaction)
            const [staff] = await tx.select({
                email: users.email,
                name: userProfiles.fullName,
                isVerified: users.isEmailVerified,
                hasPassword: sql<boolean>`${users.passwordHash} IS NOT NULL`
            })
                .from(users)
                .leftJoin(userProfiles, eq(users.id, userProfiles.userId))
                .where(eq(users.id, reviewerId))
                .limit(1);

            let setupUrl: string | undefined = undefined;
            if (staff && (!staff.isVerified || !staff.hasPassword)) {
                const invitationToken = crypto.randomBytes(32).toString('hex');
                const expires = new Date();
                expires.setHours(expires.getHours() + 168); // 7 days

                await tx.insert(userInvitations).values({
                    email: staff.email,
                    role: 'reviewer',
                    token: invitationToken,
                    expiresAt: expires,
                }).onDuplicateKeyUpdate({
                    set: { token: invitationToken, expiresAt: expires }
                });

                const baseUrl = process.env['NEXT_PUBLIC_APP_URL'] || 'http://localhost:3000';
                setupUrl = `${baseUrl}/auth/setup-password?token=${invitationToken}`;
            }

            const [paper] = await tx.select({ paperId: submissions.paperId, title: submissionVersions.title })
                .from(submissions)
                .innerJoin(submissionVersions, eq(submissions.id, submissionVersions.submissionId))
                .where(eq(submissions.id, submissionId))
                .orderBy(desc(submissionVersions.versionNumber))
                .limit(1);

            return { success: true, staff, paper, setupUrl, invitationToken };
        });

        if (!txResult.success) {
            return { success: false, error: txResult.error || "Failed to assign reviewer." };
        }

        // 9. Send email & in-app notification AFTER transaction commits (fire-and-forget)
        if (txResult.staff?.email && txResult.paper) {
            const template = await emailTemplates.reviewAssignment(
                txResult.staff.name || "Reviewer",
                txResult.paper.title,
                deadline,
                txResult.paper.paperId,
                txResult.setupUrl,
                txResult.invitationToken
            );
            sendEmail({ to: txResult.staff.email, subject: template.subject, html: template.html })
                .catch(e => console.error("Reviewer assignment email failed:", e));
        }

        if (txResult.paper) {
            await createNotification({
                userId: reviewerId,
                createdByUserId: assignedBy,
                type: "review_assigned",
                priority: "high",
                message: `You have been assigned to review manuscript ${txResult.paper.paperId}: "${txResult.paper.title}"`,
                actionLink: `/reviewer/reviews`,
                metadata: { submissionId, paperId: txResult.paper.paperId }
            });

            await logSubmissionEvent({
                submissionId,
                eventType: 'reviewer_invited',
                userId: session.user.id,
                description: `Reviewer invited: ${txResult.staff?.name || txResult.staff?.email || 'Reviewer'} (Deadline: ${deadline}).`,
                metadata: {
                    reviewerId,
                    deadline,
                }
            });
        }

        await invalidateReviewerAssignmentsCount(reviewerId);
        await invalidateSubmittedSubmissionsCount();
        updateTag(CACHE_TAGS.SUBMISSION(submissionId));
        updateTag(CACHE_TAGS.SUBMISSIONS);
        revalidatePath('/admin/reviews');
        return { success: true };
    } catch (error) {
        console.error("Assign Reviewer Error:", error);
        return serverError(error, "assign reviewer");
    }
}

/**
 * Reviewer submits a completed review decision and comments.
 */
export async function submitReview(assignmentId: number, formData: FormData): Promise<ActionResponse> {
    const session = await getServerSession();
    if (!session?.user || session.user.role !== 'reviewer') {
        return { success: false, error: "Unauthorized: Reviewer access required." };
    }

    const decision = formData.get('decision') as "accept" | "reject" | "minorRevision" | "majorRevision";
    const commentsToAuthor = formData.get('commentsToAuthor') as string;
    const commentsToEditor = formData.get('commentsToEditor') as string;
    const score = formData.get('score') ? parseInt(formData.get('score') as string) : null;
    const confidence = formData.get('confidence') ? parseInt(formData.get('confidence') as string) : null;
    const feedbackFile = formData.get('feedbackFile') as File | null;

    const rubricRaw = formData.get('rubricData') as string | null;
    let rubricData: {
        originality: number;
        methodology: number;
        clarity: number;
        literatureReview: number;
        remarks?: string;
    } | null = null;

    if (rubricRaw) {
        try {
            rubricData = JSON.parse(rubricRaw);
        } catch {}
    } else {
        const orig = parseInt(formData.get('rubricOriginality') as string);
        const meth = parseInt(formData.get('rubricMethodology') as string);
        const clar = parseInt(formData.get('rubricClarity') as string);
        const lit = parseInt(formData.get('rubricLiteratureReview') as string);
        const rem = formData.get('rubricRemarks') as string | null;
        if (!isNaN(orig) && !isNaN(meth) && !isNaN(clar) && !isNaN(lit)) {
            rubricData = {
                originality: orig,
                methodology: meth,
                clarity: clar,
                literatureReview: lit,
                ...(rem ? { remarks: rem } : {})
            };
        }
    }

    try {
        const [preflightAssignment] = await db.select({
            reviewerId: reviewAssignments.reviewerId,
            status: reviewAssignments.status,
            deadline: reviewAssignments.deadline,
        })
            .from(reviewAssignments)
            .where(eq(reviewAssignments.id, assignmentId))
            .limit(1);
        if (!preflightAssignment || preflightAssignment.reviewerId !== session.user.id) {
            return { success: false, error: "Unauthorized: This assignment does not belong to you." };
        }
        if (preflightAssignment.status === 'completed') {
            return { success: false, error: "This review has already been submitted." };
        }
        if (!canReviewerAccessAssignment(preflightAssignment.status, preflightAssignment.deadline)) {
            return { success: false, error: preflightAssignment.status === 'accepted'
                ? "The review deadline has expired. Contact the editorial office if an extension is required."
                : "This assignment is not active. Accept the invitation before submitting a review." };
        }

        let fileUrl: string | null = null;
        if (feedbackFile && feedbackFile.size > 0) {
            const bytes = await feedbackFile.arrayBuffer();
            const buffer = Buffer.from(bytes);
            const fileName = `feedback_${Date.now()}_${feedbackFile.name.replaceAll(' ', '_')}`;
            const relativeFeedbackPath = `submissions/${fileName}`;
            await uploadFileToStorage(relativeFeedbackPath, buffer, feedbackFile.name);
            fileUrl = `/api/files/${relativeFeedbackPath}`;
        }

        const result = await db.transaction(async (tx) => {
            // 1. Get Assignment Details
            const rows = await tx.select({
                submissionId: reviewAssignments.submissionId,
                versionId: reviewAssignments.versionId,
                assignmentStatus: reviewAssignments.status,
                deadline: reviewAssignments.deadline,
                paperId: submissions.paperId,
                title: submissionVersions.title,
                authorEmail: users.email,
                authorName: userProfiles.fullName,
                reviewerId: reviewAssignments.reviewerId,
                correspondingAuthorId: submissions.correspondingAuthorId
            })
                .from(reviewAssignments)
                .innerJoin(submissions, eq(reviewAssignments.submissionId, submissions.id))
                .innerJoin(submissionVersions, eq(reviewAssignments.versionId, submissionVersions.id))
                .innerJoin(users, eq(submissions.correspondingAuthorId, users.id))
                .leftJoin(userProfiles, eq(users.id, userProfiles.userId))
                .where(eq(reviewAssignments.id, assignmentId))
                .limit(1);

            if (!rows.length) throw new Error("Review assignment not found.");
            const info = rows[0];
            if (!info) throw new Error("Review assignment not found.");

            // Verify this reviewer owns the assignment
            if (info.reviewerId !== session.user.id) {
                throw new Error("Unauthorized: This assignment does not belong to you.");
            }

            // A reviewer may submit only while the invitation is accepted and the deadline is active.
            if (info.assignmentStatus === 'completed') {
                throw new Error("This review has already been submitted.");
            }
            if (!canReviewerAccessAssignment(info.assignmentStatus, info.deadline)) {
                throw new Error(info.assignmentStatus === 'accepted'
                    ? "The review deadline has expired. Contact the editorial office if an extension is required."
                    : "This assignment is not active. Accept the invitation before submitting a review.");
            }

            // 2. Insert/Update Review
            await tx.insert(reviews).values({
                assignmentId,
                decision,
                score,
                confidence,
                rubricData,
                commentsToAuthor,
                commentsToEditor,
                submittedAt: new Date()
            }).onDuplicateKeyUpdate({
                set: {
                    decision,
                    score,
                    confidence,
                    rubricData,
                    commentsToAuthor,
                    commentsToEditor,
                    submittedAt: new Date()
                }
            });

            // 3. Update Assignment Status
            await tx.update(reviewAssignments)
                .set({ status: 'completed', respondedAt: new Date() })
                .where(eq(reviewAssignments.id, assignmentId));

            // 4. Handle Feedback File if exists
            if (fileUrl) {
                await tx.insert(submissionFiles).values({
                    versionId: info.versionId,
                    fileType: 'feedback',
                    fileUrl,
                    originalName: feedbackFile?.name || 'feedback.pdf',
                    fileSize: feedbackFile?.size || 0
                });
            }

            return { success: true, info };
        });

        // 6. Asynchronous Notifications (Outside Transaction)
        if (result.success && result.info) {
            const { info } = result;
            const admins = await db.select({ id: users.id, email: users.email }).from(users).where(inArray(users.role, ['admin', 'editor']));
            
            const decisionLabels: Record<string, string> = {
                accept: 'Accept',
                reject: 'Reject',
                minorRevision: 'Minor Revision',
                majorRevision: 'Major Revision'
            };
            const label = decisionLabels[decision] || decision;

            const staffAlert = await emailTemplates.reviewCompleted(
                "Editor",
                session.user.name || "Reviewer",
                info.title,
                info.paperId,
                label,
                info.submissionId
            );

            await Promise.allSettled(admins.map(async (a) => {
                // In-app Notification
                await createNotification({
                    userId: a.id,
                    createdByUserId: session.user.id,
                    type: "review_completed",
                    priority: "medium",
                    message: `Review completed for ${info.paperId}: recommendation of '${label}' by Reviewer`,
                    actionLink: `/admin/submissions/${info.submissionId}`,
                    metadata: { submissionId: info.submissionId, paperId: info.paperId }
                });

                // Email
                return sendEmail({
                    to: a.email,
                    subject: staffAlert.subject,
                    html: staffAlert.html
                });
            }));
            await logSubmissionEvent({
                submissionId: result.info.submissionId,
                eventType: 'review_submitted',
                userId: session.user.id,
                description: `Peer review evaluation submitted (${label}, Score: ${score}/10).`,
                metadata: {
                    decision,
                    score,
                    confidence,
                }
            });
        }

        await invalidateReviewerAssignmentsCount(result.info.reviewerId);
        if (result.info.correspondingAuthorId) {
            await invalidateAuthorActionsCount(result.info.correspondingAuthorId);
        }
        updateTag(CACHE_TAGS.SUBMISSION(result.info.submissionId));
        updateTag(CACHE_TAGS.SUBMISSIONS);
        revalidatePath('/admin/reviews');
        revalidatePath('/reviewer/reviews');
        return { success: true };

    } catch (error) {
        console.error("Submit Review Error:", error);
        return serverError(error, "submit review");
    }
}

/**
 * Fetch all review assignments with joined submission data.
 */
export async function getActiveReviews(reviewerId?: string): Promise<ActionResponse<ActiveReview[]>> {
    try {
        const session = await getServerSession();
        if (!session?.user) return { success: false, error: "Authentication required." };

        if (session.user.role === 'reviewer') {
            if (reviewerId && reviewerId !== session.user.id) {
                return { success: false, error: "Unauthorized" };
            }
            return { success: true, data: await listActiveReviews(session.user.id) };
        }
        if (!['admin', 'editor'].includes(session.user.role)) {
            return { success: false, error: "Unauthorized" };
        }
        return { success: true, data: await listActiveReviews(reviewerId) };
    } catch (error) {
        console.error("Get Reviews Error:", error);
        return serverError(error, "fetch review assignments");
    }
}

/**
 * Get papers that are ready to be assigned to reviewers.
 */
export async function getUnassignedAcceptedPapers(): Promise<ActionResponse<UnassignedPaper[]>> {
    try {
        const session = await getServerSession();
        if (!session?.user || !['admin', 'editor'].includes(session.user.role)) {
            return { success: false, error: "Unauthorized" };
        }
        return { success: true, data: await listUnassignedPapers() };
    } catch (error) {
        console.error("Get Unassigned Error:", error);
        return serverError(error, "fetch review details");
    }
}

/**
 * Respond to a review invitation using a secure one-click token
 */
export async function respondToReviewInvitation(
    token: string,
    action: 'accept' | 'decline',
    declineReason?: string
): Promise<ActionResponse<{ paperId: string; title: string; deadline: string | null }>> {
    try {
        const rows = await db.select({
            id: reviewAssignments.id,
            status: reviewAssignments.status,
            expiresAt: reviewAssignments.invitationTokenExpiresAt,
            submissionId: reviewAssignments.submissionId,
            deadline: reviewAssignments.deadline,
            paperId: submissions.paperId,
            title: submissionVersions.title,
            reviewerId: reviewAssignments.reviewerId,
            reviewerName: userProfiles.fullName,
            reviewerEmail: users.email
        })
            .from(reviewAssignments)
            .innerJoin(submissions, eq(reviewAssignments.submissionId, submissions.id))
            .innerJoin(submissionVersions, eq(reviewAssignments.versionId, submissionVersions.id))
            .innerJoin(users, eq(reviewAssignments.reviewerId, users.id))
            .leftJoin(userProfiles, eq(users.id, userProfiles.userId))
            .where(eq(reviewAssignments.invitationToken, token))
            .limit(1);

        const assignment = rows[0];
        if (!assignment) {
            return { success: false, error: "Invalid or expired review invitation token." };
        }

        if (assignment.status !== 'assigned') {
            return { success: false, error: "This invitation has already been answered or is no longer active." };
        }

        const now = new Date();
        const invitationExpired = Boolean(assignment.expiresAt && now > new Date(assignment.expiresAt));
        const deadlineExpired = !canReviewerAccessAssignment("accepted", assignment.deadline, now);
        if (invitationExpired || deadlineExpired) {
            await db.update(reviewAssignments)
                .set({ status: 'expired', respondedAt: now, invitationToken: null, invitationTokenExpiresAt: null })
                .where(and(eq(reviewAssignments.id, assignment.id), eq(reviewAssignments.status, 'assigned')));
            await invalidateReviewerAssignmentsCount(assignment.reviewerId);
            purgeCacheTags(CACHE_TAGS.SUBMISSION(assignment.submissionId), CACHE_TAGS.SUBMISSIONS);
            await logSubmissionEvent({
                submissionId: assignment.submissionId,
                eventType: 'reviewer_invitation_expired',
                userId: assignment.reviewerId,
                description: 'Reviewer invitation expired before acceptance.',
                metadata: { reviewerId: assignment.reviewerId },
            });
            return { success: false, error: "This review invitation has expired. Please contact the editorial office." };
        }

        const newStatus = action === 'accept' ? 'accepted' : 'declined';
        const updateResult = await db.update(reviewAssignments)
            .set({
                status: newStatus,
                respondedAt: now,
                invitationToken: null,
                invitationTokenExpiresAt: null,
                declineReason: action === 'decline' ? (declineReason || 'Declined by reviewer') : null
            })
            .where(and(eq(reviewAssignments.id, assignment.id), eq(reviewAssignments.status, 'assigned')));
        if (updateResult[0].affectedRows === 0) {
            return { success: false, error: "This invitation has already been answered or is no longer active." };
        }

        await invalidateReviewerAssignmentsCount(assignment.reviewerId);
        await logSubmissionEvent({
            submissionId: assignment.submissionId,
            eventType: action === 'accept' ? 'reviewer_accepted' : 'reviewer_declined',
            userId: assignment.reviewerId,
            description: action === 'accept'
                ? `Reviewer ${assignment.reviewerName || assignment.reviewerEmail} accepted the invitation.`
                : `Reviewer ${assignment.reviewerName || assignment.reviewerEmail} declined the invitation${declineReason ? `: "${declineReason}"` : '.'}`,
            metadata: {
                reviewerId: assignment.reviewerId,
                declineReason: action === 'decline' ? declineReason : undefined,
            }
        });

        await invalidateReviewerAssignmentsCount(assignment.reviewerId);
        updateTag(CACHE_TAGS.SUBMISSION(assignment.submissionId));
        updateTag(CACHE_TAGS.SUBMISSIONS);
        revalidatePath('/admin/reviews');
        revalidatePath('/editor/reviews');
        revalidatePath('/reviewer');
        revalidatePath('/reviewer/reviews');
        revalidatePath(`/reviewer/submissions/${assignment.submissionId}`);

        return {
            success: true,
            data: {
                paperId: assignment.paperId,
                title: assignment.title,
                deadline: assignment.deadline ? String(assignment.deadline) : null
            }
        };
    } catch (error) {
        return serverError(error, "respond to review invitation");
    }
}

/**
 * Rate a completed review assignment (1-5 stars) and add confidential feedback.
 */
export async function rateReview(
    assignmentId: number,
    rating: number,
    remarks?: string
): Promise<ActionResponse> {
    try {
        const session = await getServerSession();
        if (!session?.user || !['admin', 'editor'].includes(session.user.role)) {
            return { success: false, error: "Unauthorized: Editor or Admin role required." };
        }

        if (rating < 1 || rating > 5) {
            return { success: false, error: "Rating must be between 1 and 5 stars." };
        }

        const assignment = await db.select()
            .from(reviewAssignments)
            .where(eq(reviewAssignments.id, assignmentId))
            .limit(1);

        if (!assignment.length || !assignment[0]) {
            return { success: false, error: "Review assignment not found." };
        }

        await db.update(reviews)
            .set({
                editorRating: rating,
                editorRatingRemarks: remarks || null,
                ratedAt: new Date()
            })
            .where(eq(reviews.assignmentId, assignmentId));

        purgeCacheTags(CACHE_TAGS.SUBMISSION(assignment[0].submissionId), CACHE_TAGS.SUBMISSIONS);
        revalidatePath('/admin/reviews');
        revalidatePath('/editor/reviews');
        return { success: true };
    } catch (error) {
        console.error("Rate Review Error:", error);
        return serverError(error, "rate review");
    }
}

/**
 * Aggregate reviewer performance statistics (completed count, average rating, turnaround time).
 */
export async function getReviewerMetrics(): Promise<ActionResponse<Record<string, ReviewerPerformanceMetrics>>> {
    try {
        const session = await getServerSession();
        if (!session?.user) return { success: false, error: "Authentication required." };

        if (!['admin', 'editor', 'reviewer'].includes(session.user.role)) {
            return { success: false, error: "Unauthorized" };
        }

        const metricsQuery = db.select({
            reviewerId: reviewAssignments.reviewerId,
            completedCount: sql<number>`COUNT(CASE WHEN ${reviewAssignments.status} = 'completed' THEN 1 END)`,
            avgRating: sql<number | null>`AVG(${reviews.editorRating})`,
            avgDays: sql<number | null>`AVG(DATEDIFF(${reviews.submittedAt}, ${reviewAssignments.assignedAt}))`
        })
            .from(reviewAssignments)
            .leftJoin(reviews, eq(reviewAssignments.id, reviews.assignmentId))
            .$dynamic();
        const rows = await (session.user.role === 'reviewer'
            ? metricsQuery.where(eq(reviewAssignments.reviewerId, session.user.id)).groupBy(reviewAssignments.reviewerId)
            : metricsQuery.groupBy(reviewAssignments.reviewerId));

        const metricsMap: Record<string, ReviewerPerformanceMetrics> = {};
        for (const row of rows) {
            metricsMap[row.reviewerId] = {
                userId: row.reviewerId,
                completedReviewsCount: Number(row.completedCount) || 0,
                averageRating: row.avgRating !== null ? Number(Number(row.avgRating).toFixed(1)) : null,
                averageTurnaroundDays: row.avgDays !== null ? Math.round(Number(row.avgDays)) : null
            };
        }

        return { success: true, data: metricsMap };
    } catch (error) {
        console.error("Get Reviewer Metrics Error:", error);
        return serverError(error, "fetch reviewer metrics");
    }
}


/** Revoke an outstanding reviewer invitation or accepted assignment. */
export async function revokeReviewerAssignment(
    assignmentId: number,
    reason: string,
): Promise<ActionResponse> {
    const session = await getServerSession();
    if (!session?.user || !['admin', 'editor'].includes(session.user.role)) {
        return { success: false, error: "Unauthorized: Admin or Editor access required." };
    }
    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
        return { success: false, error: "Invalid reviewer assignment." };
    }
    if (typeof reason !== "string") {
        return { success: false, error: "A revocation reason is required." };
    }
    const cleanReason = reason.trim();
    if (cleanReason.length < 5 || cleanReason.length > 500) {
        return { success: false, error: "Provide a revocation reason between 5 and 500 characters." };
    }

    try {
        const result = await db.transaction(async (tx) => {
            const [assignment] = await tx.select({
                id: reviewAssignments.id,
                submissionId: reviewAssignments.submissionId,
                reviewerId: reviewAssignments.reviewerId,
                status: reviewAssignments.status,
                reviewRound: reviewAssignments.reviewRound,
            })
                .from(reviewAssignments)
                .where(eq(reviewAssignments.id, assignmentId))
                .for("update")
                .limit(1);

            if (!assignment) return { error: "Reviewer assignment not found." } as const;
            if (!['assigned', 'accepted'].includes(assignment.status)) {
                return { error: "Only an outstanding invitation or accepted assignment can be revoked." } as const;
            }

            await tx.update(reviewAssignments)
                .set({
                    status: 'revoked',
                    respondedAt: new Date(),
                    invitationToken: null,
                    invitationTokenExpiresAt: null,
                })
                .where(and(eq(reviewAssignments.id, assignmentId), inArray(reviewAssignments.status, ['assigned', 'accepted'])));

            return { assignment } as const;
        });

        if ('error' in result) return { success: false, error: result.error };

        await logSubmissionEvent({
            submissionId: result.assignment.submissionId,
            eventType: 'reviewer_revoked',
            userId: session.user.id,
            description: `Reviewer assignment revoked (round ${result.assignment.reviewRound}). Reason: ${cleanReason}`,
            metadata: {
                reviewerId: result.assignment.reviewerId,
                reviewRound: result.assignment.reviewRound,
                reason: cleanReason,
            },
        });
        await invalidateReviewerAssignmentsCount(result.assignment.reviewerId);
        updateTag(CACHE_TAGS.SUBMISSION(result.assignment.submissionId));
        updateTag(CACHE_TAGS.SUBMISSIONS);
        revalidatePath('/admin/reviews');
        revalidatePath('/editor/reviews');
        revalidatePath('/reviewer');
        revalidatePath('/reviewer/reviews');
        revalidatePath(`/reviewer/submissions/${result.assignment.submissionId}`);
        return { success: true, message: "Reviewer assignment revoked." };
    } catch (error) {
        console.error("Revoke Reviewer Assignment Error:", error);
        return serverError(error, "revoke reviewer assignment");
    }
}

/**
 * Explicitly replace a reviewer assignment with another active reviewer,
 * preserving the outgoing assignment/review history and recording an auditable reason.
 */
export async function replaceReviewerAssignment(input: {
    submissionId: number;
    outgoingAssignmentId: number;
    incomingReviewerId: string;
    reason: string;
    deadline?: string;
}): Promise<ActionResponse<{ outgoingAssignmentId: number; incomingAssignmentId: number; reviewRound: number }>> {
    const session = await getAuthorizedSession();
    if (!session?.user || !canReplaceReviewerRole(session.user.role)) {
        return { success: false, error: "Unauthorized: Admin or Editor access required." };
    }

    const validation = validateReviewerReplacementInput(input);
    if (!validation.valid) {
        return { success: false, error: validation.error };
    }

    const { submissionId, outgoingAssignmentId } = input;
    const { incomingReviewerId, reason: cleanReason } = validation;

    const now = new Date();
    const defaultDeadline = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    let parsedDeadline = defaultDeadline;
    if (input.deadline && input.deadline.trim()) {
        const candidate = new Date(input.deadline);
        if (Number.isNaN(candidate.getTime())) {
            return { success: false, error: "Invalid replacement deadline date." };
        }
        parsedDeadline = candidate;
    }
    const deadlineStr = parsedDeadline.toISOString().slice(0, 10);

    try {
        const txResult = await db.transaction(async (tx) => {
            const [outgoing] = await tx.select({
                id: reviewAssignments.id,
                submissionId: reviewAssignments.submissionId,
                reviewerId: reviewAssignments.reviewerId,
                versionId: reviewAssignments.versionId,
                reviewRound: reviewAssignments.reviewRound,
                status: reviewAssignments.status,
            })
                .from(reviewAssignments)
                .where(eq(reviewAssignments.id, outgoingAssignmentId))
                .for("update")
                .limit(1);

            if (!outgoing || outgoing.submissionId !== submissionId) {
                return { error: "Outgoing reviewer assignment not found for this submission." } as const;
            }
            if (!canReplaceReviewerAssignmentStatus(outgoing.status)) {
                return { error: "This reviewer assignment has already been revoked or replaced." } as const;
            }
            if (outgoing.reviewerId === incomingReviewerId) {
                return { error: "Select a different reviewer to replace the outgoing reviewer." } as const;
            }

            // Guard against concurrent/repeated replacement of the same assignment (including declined/expired/completed).
            const existingReplacementLogs = await tx.select({
                id: submissionEventLog.id,
                metadata: submissionEventLog.metadata,
            })
                .from(submissionEventLog)
                .where(and(
                    eq(submissionEventLog.submissionId, submissionId),
                    eq(submissionEventLog.eventType, "reviewer_replaced"),
                ))
                .for("update");

            if (existingReplacementLogs.some((entry) => entry.metadata?.['outgoingAssignmentId'] === outgoing.id)) {
                return { error: "This reviewer assignment has already been replaced." } as const;
            }

            const [incomingAccount] = await tx.select({
                id: users.id,
                role: users.role,
                isActive: users.isActive,
                email: users.email,
                name: userProfiles.fullName,
            })
                .from(users)
                .leftJoin(userProfiles, eq(users.id, userProfiles.userId))
                .where(eq(users.id, incomingReviewerId))
                .limit(1);

            if (!incomingAccount || incomingAccount.role !== "reviewer" || !incomingAccount.isActive) {
                return { error: "Select an active reviewer account as the replacement." } as const;
            }

            // Conflict of interest check against all co-authors.
            const [reviewerProfile] = await tx.select({ institute: userProfiles.institute })
                .from(userProfiles)
                .where(eq(userProfiles.userId, incomingReviewerId))
                .limit(1);
            const authors = await tx.select({
                name: submissionAuthors.name,
                institution: submissionAuthors.institution,
            })
                .from(submissionAuthors)
                .where(eq(submissionAuthors.submissionId, submissionId));

            if (reviewerProfile?.institute && reviewerProfile.institute.trim() !== "") {
                const reviewerInst = reviewerProfile.institute.trim().toLowerCase();
                const conflict = authors.find((a) => a.institution && a.institution.trim().toLowerCase() === reviewerInst);
                if (conflict) {
                    return {
                        error: `Conflict of Interest Detected: Replacement reviewer belongs to the same institution ("${reviewerProfile.institute}") as author ${conflict.name}.`,
                    } as const;
                }
            }

            // Prevent duplicate assignment for the incoming reviewer in the same round/version.
            const [duplicate] = await tx.select({ id: reviewAssignments.id })
                .from(reviewAssignments)
                .where(and(
                    eq(reviewAssignments.submissionId, submissionId),
                    eq(reviewAssignments.reviewerId, incomingReviewerId),
                    eq(reviewAssignments.versionId, outgoing.versionId),
                    eq(reviewAssignments.reviewRound, outgoing.reviewRound),
                ))
                .limit(1);

            if (duplicate) {
                return { error: `The replacement reviewer is already assigned to Round ${outgoing.reviewRound} of this submission.` } as const;
            }

            // Enforce Gate D per-file blinding verification before inviting the incoming reviewer.
            const [blindedManuscript] = await tx.select({ id: submissionFiles.id })
                .from(submissionFiles)
                .where(and(
                    eq(submissionFiles.versionId, outgoing.versionId),
                    eq(submissionFiles.fileType, "blindedManuscript"),
                ))
                .limit(1);
            if (!blindedManuscript) {
                return { error: "A blinded manuscript is required before assigning a replacement reviewer." } as const;
            }

            const reviewerFiles = await tx.select({
                id: submissionFiles.id,
                fileType: submissionFiles.fileType,
                fileUrl: submissionFiles.fileUrl,
                fileSize: submissionFiles.fileSize,
                check: submissionFileBlindingChecks,
            })
                .from(submissionFiles)
                .leftJoin(submissionFileBlindingChecks, eq(submissionFileBlindingChecks.submissionFileId, submissionFiles.id))
                .where(and(
                    eq(submissionFiles.versionId, outgoing.versionId),
                    inArray(submissionFiles.fileType, ["blindedManuscript", "reviewerPdf", "supplementary"]),
                ));

            if (!canAssignReviewerWithVerifiedFiles(reviewerFiles, blindedManuscript.id)) {
                return {
                    error: "Reviewer replacement blocked. Verify all double-blind review files for this version first.",
                } as const;
            }

            const nextOutgoingStatus = resolveOutgoingAssignmentStatusAfterReplacement(outgoing.status);
            if (nextOutgoingStatus === "revoked") {
                await tx.update(reviewAssignments)
                    .set({
                        status: "revoked",
                        respondedAt: now,
                        invitationToken: null,
                        invitationTokenExpiresAt: null,
                    })
                    .where(and(
                        eq(reviewAssignments.id, outgoing.id),
                        inArray(reviewAssignments.status, ["assigned", "accepted"]),
                    ));
            }

            const invitationToken = crypto.randomBytes(32).toString("hex");
            const invitationExpires = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

            const [inserted] = await tx.insert(reviewAssignments).values({
                submissionId,
                reviewerId: incomingReviewerId,
                versionId: outgoing.versionId,
                assignedBy: session.user.id,
                reviewRound: outgoing.reviewRound,
                status: "assigned",
                deadline: parsedDeadline,
                assignedAt: now,
                invitationToken,
                invitationTokenExpiresAt: invitationExpires,
            });
            const incomingAssignmentId = inserted.insertId;

            const [paper] = await tx.select({
                paperId: submissions.paperId,
                title: submissionVersions.title,
            })
                .from(submissions)
                .innerJoin(submissionVersions, eq(submissionVersions.id, outgoing.versionId))
                .where(eq(submissions.id, submissionId))
                .limit(1);

            await tx.insert(submissionEventLog).values({
                submissionId,
                eventType: "reviewer_replaced",
                userId: session.user.id,
                description: `Reviewer replaced for Round ${outgoing.reviewRound}. Reason: ${cleanReason}`,
                metadata: {
                    reviewRound: outgoing.reviewRound,
                    outgoingAssignmentId: outgoing.id,
                    incomingAssignmentId,
                    outgoingReviewerId: outgoing.reviewerId,
                    incomingReviewerId,
                    replacedBy: session.user.id,
                    replacedAt: now.toISOString(),
                    reason: cleanReason,
                },
            });

            return {
                outgoing,
                incomingAssignmentId,
                incomingAccount,
                invitationToken,
                paper,
            } as const;
        });

        if ("error" in txResult) {
            return { success: false, error: txResult.error };
        }

        if (txResult.incomingAccount.email && txResult.paper) {
            const template = await emailTemplates.reviewAssignment(
                txResult.incomingAccount.name || "Reviewer",
                txResult.paper.title,
                deadlineStr,
                txResult.paper.paperId,
                undefined,
                txResult.invitationToken,
            );
            sendEmail({ to: txResult.incomingAccount.email, subject: template.subject, html: template.html })
                .catch((e) => console.error("Replacement reviewer email failed:", e));
        }

        if (txResult.paper) {
            await createNotification({
                userId: incomingReviewerId,
                createdByUserId: session.user.id,
                type: "review_assigned",
                priority: "high",
                message: `You have been assigned to review manuscript ${txResult.paper.paperId}: "${txResult.paper.title}"`,
                actionLink: "/reviewer/reviews",
                metadata: {
                    submissionId,
                    paperId: txResult.paper.paperId,
                    reviewAssignmentId: txResult.incomingAssignmentId,
                },
            });
        }

        await invalidateReviewerAssignmentsCount(txResult.outgoing.reviewerId);
        await invalidateReviewerAssignmentsCount(incomingReviewerId);
        updateTag(CACHE_TAGS.SUBMISSION(submissionId));
        updateTag(CACHE_TAGS.SUBMISSIONS);
        revalidatePath("/admin/reviews");
        revalidatePath("/editor/reviews");
        revalidatePath(`/admin/submissions/${submissionId}`);
        revalidatePath(`/editor/submissions/${submissionId}`);

        return {
            success: true,
            message: "Reviewer replaced and audit trail recorded.",
            data: {
                outgoingAssignmentId: txResult.outgoing.id,
                incomingAssignmentId: txResult.incomingAssignmentId,
                reviewRound: txResult.outgoing.reviewRound,
            },
        };
    } catch (error) {
        console.error("Replace Reviewer Assignment Error:", error);
        return serverError(error, "replace reviewer assignment");
    }
}
