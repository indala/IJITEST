export interface SubmissionSessionIdentity {
    id: string;
    email: string;
}

export interface ExistingAuthorIdentity {
    id: string;
    email: string;
    isActive: boolean;
    isEmailVerified: boolean;
}

/**
 * Existing author records may only be reused by the authenticated, verified
 * account that owns the exact email address supplied with the submission.
 */
export function canReuseExistingAuthorAccount(
    session: SubmissionSessionIdentity | null,
    existingUser: ExistingAuthorIdentity,
    submittedEmail: string,
): boolean {
    const cleanSubmittedEmail = submittedEmail.trim().toLowerCase();
    return Boolean(
        session &&
        session.id === existingUser.id &&
        session.email.trim().toLowerCase() === cleanSubmittedEmail &&
        existingUser.email.trim().toLowerCase() === cleanSubmittedEmail &&
        existingUser.isActive &&
        existingUser.isEmailVerified
    );
}
