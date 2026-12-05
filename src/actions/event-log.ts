"use server";
import "server-only";

import { db } from "@/lib/db";
import { submissionEventLog, submissions, users, userProfiles } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { type SubmissionEventWithActor } from "@/db/types";
import {
    type ActionResponse,
    actionError,
    actionSuccess,
    serverError,
} from "@/lib/action-response";
import { getServerSession } from "@/lib/auth";
import { filterSubmissionEventsForCaller } from "@/lib/event-log";

/**
 * Fetch chronological submission event history with role-based access control.
 * - Anonymous callers and unrelated reviewers/authors are rejected.
 * - Staff (admin/editor) receive full event history.
 * - Corresponding authors receive sanitized author-visible milestone events only.
 */
export async function getSubmissionEvents(
    submissionId: number,
): Promise<ActionResponse<SubmissionEventWithActor[]>> {
    try {
        if (!Number.isInteger(submissionId) || submissionId <= 0) {
            return actionError("Invalid submission ID.");
        }

        const session = await getServerSession();
        if (!session?.user) {
            return actionError("Unauthorized");
        }

        const [submission] = await db
            .select({
                id: submissions.id,
                correspondingAuthorId: submissions.correspondingAuthorId,
            })
            .from(submissions)
            .where(eq(submissions.id, submissionId))
            .limit(1);

        if (!submission) {
            return actionError("Submission not found.");
        }

        const isStaff = session.user.role === "admin" || session.user.role === "editor";
        const isOwner = submission.correspondingAuthorId === session.user.id;

        if (!isStaff && !isOwner) {
            return actionError("You do not have permission to view this submission's history.");
        }

        const rows = await db
            .select({
                event: submissionEventLog,
                user: users,
                profile: userProfiles,
            })
            .from(submissionEventLog)
            .where(eq(submissionEventLog.submissionId, submissionId))
            .leftJoin(users, eq(submissionEventLog.userId, users.id))
            .leftJoin(userProfiles, eq(users.id, userProfiles.userId))
            .orderBy(asc(submissionEventLog.createdAt));

        const fullEvents: SubmissionEventWithActor[] = rows.map(({ event, user, profile }) => ({
            ...event,
            actor: user
                ? {
                      id: user.id,
                      fullName: profile?.fullName || user.email,
                      role: user.role,
                      photoUrl: profile?.photoUrl || null,
                  }
                : null,
        }));

        const filtered = filterSubmissionEventsForCaller(
            fullEvents,
            isStaff ? "staff" : "author",
        );

        return actionSuccess(filtered);
    } catch (error) {
        console.error("Get submission events error:", error);
        return serverError(error, "fetch submission event history");
    }
}
