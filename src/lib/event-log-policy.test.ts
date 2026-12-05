import assert from "node:assert/strict";
import test from "node:test";
import { filterSubmissionEventsForCaller } from "./event-log-policy";
import type { SubmissionEventWithActor } from "@/db/types";

const SAMPLE_EVENTS: SubmissionEventWithActor[] = [
    {
        id: 1,
        submissionId: 10,
        eventType: "submission_created",
        userId: "author-1",
        description: "Submitted manuscript",
        metadata: { paperId: "IJITEST-2026-001" },
        createdAt: new Date("2026-01-01T00:00:00Z"),
        actor: {
            id: "author-1",
            fullName: "Dr. Author",
            role: "author",
            photoUrl: null,
        },
    },
    {
        id: 2,
        submissionId: 10,
        eventType: "reviewer_assigned",
        userId: "editor-1",
        description: "Assigned reviewer Jane Doe",
        metadata: { reviewerId: "rev-secret-1", comments: "Internal note" },
        createdAt: new Date("2026-01-02T00:00:00Z"),
        actor: {
            id: "editor-1",
            fullName: "Chief Editor",
            role: "editor",
            photoUrl: null,
        },
    },
    {
        id: 3,
        submissionId: 10,
        eventType: "revision_requested",
        userId: "editor-1",
        description: "Minor revisions requested",
        metadata: { comments: "Internal editor note", paperId: "IJITEST-2026-001" },
        createdAt: new Date("2026-01-03T00:00:00Z"),
        actor: {
            id: "editor-1",
            fullName: "Chief Editor",
            role: "editor",
            photoUrl: null,
        },
    },
];

test("staff callers receive full event history and actor details", () => {
    const res = filterSubmissionEventsForCaller(SAMPLE_EVENTS, "staff");
    assert.equal(res.length, 3);
    assert.equal(res[1]?.eventType, "reviewer_assigned");
    assert.equal(res[1]?.actor?.fullName, "Chief Editor");
    assert.equal(res[1]?.metadata?.reviewerId, "rev-secret-1");
});

test("author callers cannot see internal reviewer events or sensitive metadata", () => {
    const res = filterSubmissionEventsForCaller(SAMPLE_EVENTS, "author");
    assert.equal(res.length, 2);
    assert.equal(res.some((e) => e.eventType === "reviewer_assigned"), false);
    assert.equal(res[1]?.eventType, "revision_requested");
    assert.equal(res[1]?.actor, null);
    assert.equal(res[1]?.userId, null);
    assert.equal(res[1]?.metadata?.comments, undefined);
    assert.equal(res[1]?.metadata?.paperId, "IJITEST-2026-001");
    assert.equal(res[1]?.description, "Revision requested by the editorial office.");
    assert.equal(res[1]?.description.includes("Internal editor note"), false);
});
