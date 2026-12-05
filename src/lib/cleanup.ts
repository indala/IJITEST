import "server-only";

/**
 * Destructive retention cleanup is intentionally disabled.
 * The former implementation could delete an author's account and unrelated
 * submissions while processing one stale submission. Re-enable only after a
 * reviewed per-record retention policy and storage/database consistency plan.
 */
export async function cleanupInactiveAuthors(): Promise<{ deletedCount: number; disabled: true }> {
    return { deletedCount: 0, disabled: true };
}
