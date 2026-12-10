import { 
  mysqlTable, int, mysqlEnum, varchar, timestamp, 
  text, index, uniqueIndex, unique, decimal, date, boolean, bigint,
  primaryKey, json, double
} from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";

// 👤 1. USERS (AUTH LAYER) - Updated to UUID
export const users = mysqlTable("users", {
    id: varchar("id", { length: 36 }).primaryKey().notNull().$defaultFn(() => crypto.randomUUID()),
    email: varchar("email", { length: 255 }).notNull().unique(),
    name: varchar("name", { length: 255 }).notNull().default("User"),
    image: varchar("image", { length: 500 }),
    passwordHash: varchar("password_hash", { length: 255 }),
    role: mysqlEnum("role", ['admin', 'editor', 'reviewer', 'author']).default('author').notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    isEmailVerified: boolean("is_email_verified").default(false).notNull(),
    emailVerifiedAt: timestamp("email_verified_at"),
    hasSeenPromotion: boolean("has_seen_promotion").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
    deletedAt: timestamp("deleted_at"),
    lastActiveAt: timestamp("last_active_at"),
}, (table) => [
    index("role_idx").on(table.role),
]);

export const authSessions = mysqlTable("auth_sessions", {
    id: varchar("id", { length: 36 }).primaryKey().notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    token: varchar("token", { length: 255 }).notNull().unique(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
    ipAddress: varchar("ip_address", { length: 255 }),
    userAgent: text("user_agent"),
    userId: varchar("user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: "cascade" }),
}, (table) => [
    index("auth_sessions_user_id_idx").on(table.userId),
]);

export const authAccounts = mysqlTable("auth_accounts", {
    id: varchar("id", { length: 36 }).primaryKey().notNull(),
    accountId: varchar("account_id", { length: 255 }).notNull(),
    providerId: varchar("provider_id", { length: 255 }).notNull(),
    userId: varchar("user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (table) => [
    uniqueIndex("auth_accounts_provider_account_unique").on(table.providerId, table.accountId),
    index("auth_accounts_user_id_idx").on(table.userId),
]);

export const authVerifications = mysqlTable("auth_verifications", {
    id: varchar("id", { length: 36 }).primaryKey().notNull(),
    identifier: varchar("identifier", { length: 255 }).notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
}, (table) => [
    index("auth_verifications_identifier_idx").on(table.identifier),
]);

export const usersRelations = relations(users, ({ one, many }) => ({
    profile: one(userProfiles, {
        fields: [users.id],
        references: [userProfiles.userId],
    }),
    submissions: many(submissions),
    invitations: many(userInvitations),
    assignedSubmissions: many(submissionEditors),
    reviewAssignments: many(reviewAssignments),
    receivedNotifications: many(notifications, { relationName: "recipient" }),
    createdNotifications: many(notifications, { relationName: "creator" }),
    activityLogs: many(activityLogs),
    pushSubscriptions: many(pushSubscriptions),
    reviewerSuggestions: many(reviewerSuggestions),
    submissionEventLogs: many(submissionEventLog),
}));

// 👥 2. USER PROFILES
export const userProfiles = mysqlTable("user_profiles", {
    id: int("id").primaryKey().autoincrement().notNull(),
    userId: varchar("user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: "cascade" }).unique(),
    fullName: varchar("full_name", { length: 255 }).notNull(),
    designation: varchar("designation", { length: 255 }),
    institute: varchar("institute", { length: 255 }),
    phone: varchar("phone", { length: 20 }),
    orcidId: varchar("orcid_id", { length: 50 }),
    nationality: varchar("nationality", { length: 100 }).default('India'),
    bio: text("bio"),
    photoUrl: varchar("photo_url", { length: 500 }),
    institutionProfile: varchar("institution_profile", { length: 500 }),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
});

export const userProfilesRelations = relations(userProfiles, ({ one }) => ({
    user: one(users, {
        fields: [userProfiles.userId],
        references: [users.id],
    }),
}));

// 🎟️ 3. USER INVITATIONS
export const userInvitations = mysqlTable("user_invitations", {
    id: int("id").primaryKey().autoincrement().notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    role: mysqlEnum("role", ['editor', 'reviewer', 'author']).notNull(),
    token: varchar("token", { length: 255 }).notNull().unique(),
    expiresAt: timestamp("expires_at").notNull(),
    invitedBy: varchar("invited_by", { length: 36 }).references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
});

export const userInvitationsRelations = relations(userInvitations, ({ one }) => ({
    inviter: one(users, {
        fields: [userInvitations.invitedBy],
        references: [users.id],
    }),
}));

// 📑 3.5 SECTIONS (OJS Parity - Journal Sections Classification)
export const sections = mysqlTable("sections", {
    id: int("id").primaryKey().autoincrement().notNull(),
    title: varchar("title", { length: 255 }).notNull(),
    abbrev: varchar("abbrev", { length: 50 }).notNull(),
    policy: text("policy"),
    identifyType: varchar("identify_type", { length: 255 }),
    wordCount: int("word_count"),
    metaIndexed: boolean("meta_indexed").default(true).notNull(),
    metaReviewed: boolean("meta_reviewed").default(true).notNull(),
    abstractsNotRequired: boolean("abstracts_not_required").default(false).notNull(),
    hideTitle: boolean("hide_title").default(false).notNull(),
    hideAuthor: boolean("hide_author").default(false).notNull(),
    editorRestricted: boolean("editor_restricted").default(false).notNull(),
    isInactive: boolean("is_inactive").default(false).notNull(),
    sequence: int("sequence").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
});

export const sectionsRelations = relations(sections, ({ many }) => ({
    submissions: many(submissions),
}));

// 📄 4. SUBMISSIONS (CORE ENTITY)
export const submissions = mysqlTable("submissions", {
    id: int("id").primaryKey().autoincrement().notNull(),
    paperId: varchar("paper_id", { length: 100 }).notNull().unique(),
    slug: varchar("slug", { length: 255 }).unique(),
    sectionId: int("section_id").references(() => sections.id, { onDelete: "set null" }),
    
    // Status Flow
    status: mysqlEnum("status", [
        'submitted', 'editorAssigned', 'underReview', 
        'revisionRequested', 'accepted', 'rejected',
        // Deprecated legacy value. New workflows must use payments.status instead.
        'paymentPending', 'published', 'retracted', 'corrigendum'
    ]).default('submitted').notNull(),
    
    finalDecision: mysqlEnum("final_decision", ['accept', 'reject', 'withdrawn']),
    decisionAt: timestamp("decision_at"),
    decisionBy: varchar("decision_by", { length: 36 }).references(() => users.id, { onDelete: "set null" }),

    // 5.3 Galley Proofing Lifecycle (OJS Parity)
    galleyStatus: mysqlEnum("galley_status", ['notRequested', 'pendingApproval', 'approved', 'correctionsRequested']).default('notRequested').notNull(),
    galleyApprovedAt: timestamp("galley_approved_at"),
    galleyCorrectionsNote: text("galley_corrections_note"),

    // 6.3 Retraction, Corrigendum & Errata Governance
    retractionReason: text("retraction_reason"),
    retractionNoticeUrl: varchar("retraction_notice_url", { length: 500 }),
    retractedAt: timestamp("retracted_at"),

    correspondingAuthorId: varchar("corresponding_author_id", { length: 36 }).notNull().references(() => users.id, { onDelete: "cascade" }),
    issueId: int("issue_id").references(() => volumesIssues.id),
    submittedAt: timestamp("submitted_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
    deletedAt: timestamp("deleted_at"), // Standardized soft-delete
}, (table) => [
    index("status_idx").on(table.status),
    index("author_idx").on(table.correspondingAuthorId),
    index("section_idx").on(table.sectionId),
]);

export const submissionsRelations = relations(submissions, ({ one, many }) => ({
    correspondingAuthor: one(users, {
        fields: [submissions.correspondingAuthorId],
        references: [users.id],
    }),
    decisionEditor: one(users, {
        fields: [submissions.decisionBy],
        references: [users.id],
    }),
    issue: one(volumesIssues, {
        fields: [submissions.issueId],
        references: [volumesIssues.id],
    }),
    section: one(sections, {
        fields: [submissions.sectionId],
        references: [sections.id],
    }),
    versions: many(submissionVersions),
    authors: many(submissionAuthors),
    assignedEditors: many(submissionEditors),
    reviewAssignments: many(reviewAssignments),
    reviewerSuggestions: many(reviewerSuggestions),
    eventLogs: many(submissionEventLog),
    payment: one(payments, {
        fields: [submissions.id],
        references: [payments.submissionId],
    }),
    publication: one(publications, {
        fields: [submissions.id],
        references: [publications.submissionId],
    }),
}));

// 🔁 5. SUBMISSION VERSIONS (Holds the Content)
export const submissionVersions = mysqlTable("submission_versions", {
    id: int("id").primaryKey().autoincrement().notNull(),
    submissionId: int("submission_id").notNull().references(() => submissions.id, { onDelete: "cascade" }),
    versionNumber: int("version_number").default(1).notNull(),
    
    // Title and Metadata stay here to track history
    title: text("title").notNull(),
    abstract: text("abstract"),
    keywords: text("keywords"),
    subjectArea: varchar("subject_area", { length: 255 }),
    
    // 4.4 Plagiarism & Similarity Report Tracking
    similarityPercentage: int("similarity_percentage"),
    similarityReportUrl: varchar("similarity_report_url", { length: 500 }),

    // 4.5 Conflict of Interest & Ethics Declarations
    competingInterests: text("competing_interests"),
    fundingStatement: text("funding_statement"),
    ethicalApproval: text("ethical_approval"),
    dataAvailability: text("data_availability"),

    changelog: text("changelog"), // Author's notes on changes
    rebuttalLetter: text("rebuttal_letter"), // Point-by-point response to reviewers for revisions
    createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
    unique("submission_version_unique").on(table.submissionId, table.versionNumber),
]);

export const submissionVersionsRelations = relations(submissionVersions, ({ one, many }) => ({
    submission: one(submissions, {
        fields: [submissionVersions.submissionId],
        references: [submissions.id],
    }),
    files: many(submissionFiles),
    reviewAssignments: many(reviewAssignments),
    referenceExtractionRuns: many(referenceExtractionRuns),
    references: many(submissionReferences),
}));

// 📂 6. SUBMISSION FILES
export const submissionFiles = mysqlTable("submission_files", {
    id: int("id").primaryKey().autoincrement().notNull(),
    versionId: int("version_id").notNull().references(() => submissionVersions.id, { onDelete: "cascade" }),
    fileType: mysqlEnum("file_type", [
        'mainManuscript', 
        'blindedManuscript', 
        'titlePage', 
        'rebuttalLetter', 
        'pdfVersion', 
        'copyrightForm', 
        'supplementary', 
        'feedback', 
        'paymentProof',
        'reviewerPdf'
    ]).notNull(),
    fileUrl: varchar("file_url", { length: 500 }).notNull(),
    originalName: varchar("original_name", { length: 255 }),
    fileSize: int("file_size"),
    contentSha256: varchar("content_sha256", { length: 64 }),
    createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
    index("file_version_idx").on(table.versionId),
]);

export const submissionFilesRelations = relations(submissionFiles, ({ one }) => ({
    version: one(submissionVersions, {
        fields: [submissionFiles.versionId],
        references: [submissionVersions.id],
    }),
}));


export type BlindingChecklist = {
    fileMetadataReviewed: boolean;
    authorIdentifiersRemoved: boolean;
    commentsAndTrackedChangesReviewed: boolean;
    visibleContentReviewed: boolean;
    supplementaryMaterialReviewed: boolean;
};

/** A hash-bound editorial sign-off for one immutable submission file row. */
export const submissionFileBlindingChecks = mysqlTable("submission_file_blinding_checks", {
    id: int("id").primaryKey().autoincrement().notNull(),
    submissionFileId: int("submission_file_id").notNull().references(() => submissionFiles.id, { onDelete: "cascade" }),
    versionId: int("version_id").notNull().references(() => submissionVersions.id, { onDelete: "cascade" }),
    sourceFileId: int("source_file_id").references(() => submissionFiles.id, { onDelete: "set null" }),
    fileUrlSnapshot: varchar("file_url_snapshot", { length: 500 }).notNull(),
    fileSizeSnapshot: int("file_size_snapshot"),
    fileSha256: varchar("file_sha256", { length: 64 }).notNull(),
    status: mysqlEnum("status", ['verified', 'rejected']).notNull(),
    checklist: json("checklist").$type<BlindingChecklist>().notNull(),
    notes: text("notes"),
    checkedBy: varchar("checked_by", { length: 36 }).references(() => users.id, { onDelete: "set null" }),
    checkedAt: timestamp("checked_at").defaultNow().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (table) => [
    uniqueIndex("submission_file_blinding_file_unique").on(table.submissionFileId),
    index("submission_file_blinding_version_idx").on(table.versionId),
    index("submission_file_blinding_status_idx").on(table.status),
]);

// 👥 7. SUBMISSION AUTHORS (Co-Authors)
export const submissionAuthors = mysqlTable("submission_authors", {
    id: int("id").primaryKey().autoincrement().notNull(),
    submissionId: int("submission_id").notNull().references(() => submissions.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 255 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    phone: varchar("phone", { length: 20 }),
    designation: varchar("designation", { length: 255 }),
    institution: varchar("institution", { length: 500 }),
    orcidId: varchar("orcid_id", { length: 50 }),
    creditRoles: json("credit_roles").$type<string[]>(),
    isCorresponding: boolean("is_corresponding").default(false).notNull(),
    orderIndex: int("order_index").default(0).notNull(),
}, (table) => [
    index("sub_author_idx").on(table.submissionId),
    index("author_order_idx").on(table.submissionId, table.orderIndex),
]);

export const submissionAuthorsRelations = relations(submissionAuthors, ({ one }) => ({
    submission: one(submissions, {
        fields: [submissionAuthors.submissionId],
        references: [submissions.id],
    }),
}));

// 🎖️ 8. SUBMISSION EDITORS (Many-to-Many Assignment)
export const submissionEditors = mysqlTable("submission_editors", {
    submissionId: int("submission_id").notNull().references(() => submissions.id, { onDelete: "cascade" }),
    editorId: varchar("editor_id", { length: 36 }).notNull().references(() => users.id),
    assignedAt: timestamp("assigned_at").defaultNow(),
}, (table) => [
    primaryKey({ columns: [table.submissionId, table.editorId] }),
]);

export const submissionEditorsRelations = relations(submissionEditors, ({ one }) => ({
    submission: one(submissions, {
        fields: [submissionEditors.submissionId],
        references: [submissions.id],
    }),
    editor: one(users, {
        fields: [submissionEditors.editorId],
        references: [users.id],
    }),
}));

// 👥 8.5 REVIEWER SUGGESTIONS (Author Preferred & Opposed Reviewers - OJS Parity)
export const reviewerSuggestions = mysqlTable("reviewer_suggestions", {
    id: int("id").primaryKey().autoincrement().notNull(),
    submissionId: int("submission_id").notNull().references(() => submissions.id, { onDelete: "cascade" }),
    type: mysqlEnum("type", ['suggested', 'opposed']).notNull(),
    givenName: varchar("given_name", { length: 150 }).notNull(),
    familyName: varchar("family_name", { length: 150 }),
    email: varchar("email", { length: 255 }).notNull(),
    orcidId: varchar("orcid_id", { length: 50 }),
    affiliation: varchar("affiliation", { length: 500 }),
    suggestionReason: text("suggestion_reason"),
    approvedAt: timestamp("approved_at"),
    mappedReviewerId: varchar("mapped_reviewer_id", { length: 36 }).references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
    index("suggestion_sub_idx").on(table.submissionId),
    index("suggestion_type_idx").on(table.type),
]);

export const reviewerSuggestionsRelations = relations(reviewerSuggestions, ({ one }) => ({
    submission: one(submissions, {
        fields: [reviewerSuggestions.submissionId],
        references: [submissions.id],
    }),
    mappedReviewer: one(users, {
        fields: [reviewerSuggestions.mappedReviewerId],
        references: [users.id],
    }),
}));

// 📜 8.6 SUBMISSION EVENT LOG (Typed Editorial Audit Trail - OJS Parity)
export const SUBMISSION_EVENT_TYPES = [
    'submission_created',
    'editor_assigned',
    'reviewer_invited',
    'reviewer_accepted',
    'reviewer_declined',
    'reviewer_revoked',
    'reviewer_replaced',
    'reviewers_carried_forward',
    'reviewer_invitation_expired',
    'blinding_file_verified',
    'blinding_file_rejected',
    'reviewer_assigned',
    'review_submitted',
    'revision_requested',
    'revision_submitted',
    'decision_recorded',
    'galley_requested',
    'galley_approved',
    'galley_corrections_requested',
    'galley_proof_requested',
    'galley_proof_responded',
    'copyright_uploaded',
    'paper_scheduled',
    'paper_accepted',
    'paper_rejected',
    'paper_published',
    'doi_assigned',
    'doi_deposit_submitted',
    'doi_registered',
    'doi_registration_failed',
    'zenodo_deposited',
    'zenodo_published',
    'zenodo_failed',
    'paper_retracted',
    'retraction_issued',
    'corrigendum_issued',
    'payment_verified',
    'comment_added'
] as const;

export type SubmissionEventType = typeof SUBMISSION_EVENT_TYPES[number];

export interface SubmissionEventMetadata {
    recordUrl?: string;
    zenodoDoi?: string;
    doi?: string;
    depositId?: string | number;
    batchId?: string;
    comments?: string;
    reviewerId?: string;
    decision?: string;
    previousStatus?: string;
    newStatus?: string;
    fileId?: number;
    fileName?: string;
    submissionId?: number;
    paperId?: string;
    [key: string]: unknown;
}

export const submissionEventLog = mysqlTable("submission_event_log", {
    id: int("id").primaryKey().autoincrement().notNull(),
    submissionId: int("submission_id").notNull().references(() => submissions.id, { onDelete: "cascade" }),
    eventType: varchar("event_type", { length: 100 }).$type<SubmissionEventType>().notNull(),
    userId: varchar("user_id", { length: 36 }).references(() => users.id, { onDelete: "set null" }),
    description: text("description").notNull(),
    metadata: json("metadata").$type<SubmissionEventMetadata>(),
    createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
    index("event_sub_idx").on(table.submissionId),
    index("event_type_idx").on(table.eventType),
    index("event_created_idx").on(table.createdAt),
]);

export const submissionEventLogRelations = relations(submissionEventLog, ({ one }) => ({
    submission: one(submissions, {
        fields: [submissionEventLog.submissionId],
        references: [submissions.id],
    }),
    user: one(users, {
        fields: [submissionEventLog.userId],
        references: [users.id],
    }),
}));

// 🧪 9. REVIEW ASSIGNMENTS
export const reviewAssignments = mysqlTable("review_assignments", {
    id: int("id").primaryKey().autoincrement().notNull(),
    submissionId: int("submission_id").notNull().references(() => submissions.id, { onDelete: "cascade" }),
    reviewerId: varchar("reviewer_id", { length: 36 }).notNull().references(() => users.id, { onDelete: "cascade" }),
    versionId: int("version_id").notNull().references(() => submissionVersions.id, { onDelete: "cascade" }),
    assignedBy: varchar("assigned_by", { length: 36 }).notNull().references(() => users.id, { onDelete: "cascade" }),
    reviewRound: int("review_round").default(1).notNull(),
    status: mysqlEnum("status", ['assigned', 'accepted', 'declined', 'completed', 'revoked', 'expired']).default('assigned').notNull(),
    deadline: date("deadline"),
    assignedAt: timestamp("assigned_at").defaultNow(),
    respondedAt: timestamp("responded_at"),
    lastReminderSentAt: timestamp("last_reminder_sent_at"),
    reminderCount: int("reminder_count").default(0).notNull(),
    deliveryLeaseToken: varchar("delivery_lease_token", { length: 36 }),
    invitationToken: varchar("invitation_token", { length: 64 }),
    invitationTokenExpiresAt: timestamp("invitation_token_expires_at"),
    declineReason: text("decline_reason"),
}, (table) => [
    unique("unique_assignment").on(table.submissionId, table.reviewerId, table.versionId, table.reviewRound),
]);

export const reviewAssignmentsRelations = relations(reviewAssignments, ({ one }) => ({
    submission: one(submissions, {
        fields: [reviewAssignments.submissionId],
        references: [submissions.id],
    }),
    reviewer: one(users, {
        fields: [reviewAssignments.reviewerId],
        references: [users.id],
    }),
    version: one(submissionVersions, {
        fields: [reviewAssignments.versionId],
        references: [submissionVersions.id],
    }),
    assigner: one(users, {
        fields: [reviewAssignments.assignedBy],
        references: [users.id],
    }),
    review: one(reviews, {
        fields: [reviewAssignments.id],
        references: [reviews.assignmentId],
    }),
}));

// 📝 10. REVIEWS (Detailed Feedback)
export const reviews = mysqlTable("reviews", {
    id: int("id").primaryKey().autoincrement().notNull(),
    assignmentId: int("assignment_id").notNull().references(() => reviewAssignments.id, { onDelete: "cascade" }).unique(),
    decision: mysqlEnum("decision", ['accept', 'minorRevision', 'majorRevision', 'reject']).notNull(),
    score: int("score"),
    confidence: int("confidence"),
    rubricData: json("rubric_data").$type<{
        originality: number;
        methodology: number;
        clarity: number;
        literatureReview: number;
        remarks?: string;
    }>(),
    editorRating: int("editor_rating"), // 1 to 5 stars assigned by Editor
    editorRatingRemarks: text("editor_rating_remarks"),
    ratedAt: timestamp("rated_at"),
    commentsToAuthor: text("comments_to_author"),
    commentsToEditor: text("comments_to_editor"),
    createdAt: timestamp("created_at").defaultNow(),
    submittedAt: timestamp("submitted_at"),
});

export const reviewsRelations = relations(reviews, ({ one }) => ({
    assignment: one(reviewAssignments, {
        fields: [reviews.assignmentId],
        references: [reviewAssignments.id],
    }),
}));

// 💰 11. PAYMENTS
export const payments = mysqlTable("payments", {
    id: int("id").primaryKey().autoincrement().notNull(),
    submissionId: int("submission_id").notNull().references(() => submissions.id, { onDelete: "cascade" }).unique(),
    amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
    currency: varchar("currency", { length: 10 }).default('INR').notNull(),
    status: mysqlEnum("status", ['pending', 'paid', 'verified', 'failed', 'waived']).default('pending').notNull(),
    provider: varchar("provider", { length: 50 }),
    transactionId: varchar("transaction_id", { length: 255 }).unique(),
    invoiceNumber: varchar("invoice_number", { length: 100 }),
    paidAt: timestamp("paid_at"),
    createdAt: timestamp("created_at").defaultNow(),
});

export const paymentsRelations = relations(payments, ({ one }) => ({
    submission: one(submissions, {
        fields: [payments.submissionId],
        references: [submissions.id],
    }),
}));

// 📚 12. VOLUMES & ISSUES
export const volumesIssues = mysqlTable("volumes_issues", {
    id: int("id").primaryKey().autoincrement().notNull(),
    volumeNumber: int("volume_number").notNull(),
    issueNumber: int("issue_number").notNull(),
    year: int("year").notNull(),
    title: varchar("title", { length: 255 }),
    description: text("description"),
    monthRange: varchar("month_range", { length: 100 }),
    fullBookPdfUrl: varchar("full_book_pdf_url", { length: 500 }),
    coverImageUrl: varchar("cover_image_url", { length: 500 }),
    coverImageAltText: varchar("cover_image_alt_text", { length: 255 }),
    datePublished: timestamp("date_published"),
    status: mysqlEnum("status", ['open', 'published']).default('open').notNull(),
    createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
    unique("vol_issue_year").on(table.volumeNumber, table.issueNumber, table.year),
]);

export const volumesIssuesRelations = relations(volumesIssues, ({ many }) => ({
    submissions: many(submissions),
    publications: many(publications),
}));

// 📰 13. PUBLICATIONS
export const publications = mysqlTable("publications", {
    id: int("id").primaryKey().autoincrement().notNull(),
    submissionId: int("submission_id").notNull().references(() => submissions.id).unique(),
    issueId: int("issue_id").notNull().references(() => volumesIssues.id),
    finalPdfUrl: varchar("final_pdf_url", { length: 500 }).notNull(),
    startPage: int("start_page"),
    endPage: int("end_page"),
    doi: varchar("doi", { length: 100 }).unique(),
    doiProvider: mysqlEnum("doi_provider", ['none', 'crossref', 'zenodo', 'custom']).default('none').notNull(),
    doiRegistrationStatus: mysqlEnum("doi_reg_status", ['none', 'pending', 'registered', 'failed']).default('none').notNull(),
    doiRegistrationBatchId: varchar("doi_reg_batch_id", { length: 100 }),
    // Zenodo — stored separately so the Crossref DOI is never overwritten
    zenodoDoi: varchar("zenodo_doi", { length: 100 }),
    zenodoRecordId: varchar("zenodo_record_id", { length: 50 }),
    zenodoStatus: mysqlEnum("zenodo_status", ['none', 'pending', 'published', 'failed']).default('none').notNull(),
    zenodoRecordUrl: varchar("zenodo_record_url", { length: 500 }),
    // Rights & Licensing
    licenseUrl: varchar("license_url", { length: 500 }),
    copyrightHolder: varchar("copyright_holder", { length: 255 }),
    copyrightYear: int("copyright_year"),
    approvedProductionVersionId: int("approved_production_version_id"),
    publishedAt: timestamp("published_at").defaultNow(),
    views: int("views").default(0).notNull(),
    downloads: int("downloads").default(0).notNull(),
    citations: int("citations").default(0).notNull(),
});

export const publicationsRelations = relations(publications, ({ one }) => ({
    submission: one(submissions, {
        fields: [publications.submissionId],
        references: [submissions.id],
    }),
    issue: one(volumesIssues, {
        fields: [publications.issueId],
        references: [volumesIssues.id],
    }),
}));

// 📩 14. APPLICATIONS (Reviewer/Editor Applicants)
export const applications = mysqlTable("applications", {
    id: int("id").primaryKey().autoincrement().notNull(),
    type: mysqlEnum("type", ['reviewer', 'editor']).notNull(),
    fullName: varchar("full_name", { length: 255 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    designation: varchar("designation", { length: 255 }).notNull(),
    institute: varchar("institute", { length: 255 }).notNull(),
    cvUrl: varchar("cv_url", { length: 500 }),
    photoUrl: varchar("photo_url", { length: 500 }),
    status: mysqlEnum("status", ['pending', 'approved', 'rejected']).default('pending').notNull(),
    nationality: varchar("nationality", { length: 100 }),
    reviewedBy: varchar("reviewed_by", { length: 36 }).references(() => users.id),
    reviewedAt: timestamp("reviewed_at"),
    createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
    unique("app_email_type_unique").on(table.email, table.type),
]);

export const masterInterests = mysqlTable("master_interests", {
    id: int("id").primaryKey().autoincrement().notNull(),
    name: varchar("name", { length: 255 }).notNull().unique(),
    createdAt: timestamp("created_at").defaultNow(),
});

export const applicationInterests = mysqlTable("application_interests", {
    id: int("id").primaryKey().autoincrement().notNull(),
    applicationId: int("application_id").notNull().references(() => applications.id, { onDelete: "cascade" }),
    interestId: int("interest_id").notNull().references(() => masterInterests.id, { onDelete: "cascade" }),
});

export const applicationsRelations = relations(applications, ({ one, many }) => ({
    reviewer: one(users, {
        fields: [applications.reviewedBy],
        references: [users.id],
    }),
    interests: many(applicationInterests),
}));

export const applicationInterestsRelations = relations(applicationInterests, ({ one }) => ({
    application: one(applications, {
        fields: [applicationInterests.applicationId],
        references: [applications.id],
    }),
    interest: one(masterInterests, {
        fields: [applicationInterests.interestId],
        references: [masterInterests.id],
    }),
}));

export const masterInterestsRelations = relations(masterInterests, ({ many }) => ({
    applications: many(applicationInterests),
}));

// 📬 15. CONTACT & UX
export const contactMessages = mysqlTable("contact_messages", {
    id: int("id").primaryKey().autoincrement().notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    subject: varchar("subject", { length: 255 }),
    message: text("message").notNull(),
    status: mysqlEnum("status", ['pending', 'resolved', 'archived']).default('pending').notNull(),
    createdAt: timestamp("created_at").defaultNow(),
});

export const notificationTypes = [
  "submission_created",
  "review_assigned",
  "review_completed",
  "revision_requested",
  "paper_accepted",
  "paper_rejected",
  "payment_pending",
  "payment_verified",
  "payment_waived",
  "chat_message",
  "paper_published",
  "review_reminder",
  "review_escalation",
] as const;

export type NotificationType = typeof notificationTypes[number];

export const notifications = mysqlTable("notifications", {
    id: int("id").primaryKey().autoincrement().notNull(),
    userId: varchar("user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: "cascade" }),
    createdByUserId: varchar("created_by_user_id", { length: 36 }).references(() => users.id, { onDelete: "set null" }),
    type: varchar("type", { length: 50 }).$type<NotificationType>().notNull(), 
    priority: varchar("priority", { length: 10 }).$type<"low" | "medium" | "high">().default("medium").notNull(),
    message: text("message").notNull(),
    actionLink: varchar("action_link", { length: 255 }),
    metadata: json("metadata").$type<{ submissionId?: number; paperId?: string; reviewAssignmentId?: number; paymentId?: number }>(),
    isRead: boolean("is_read").default(false),
    createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
    index("notif_user_idx").on(table.userId, table.isRead),
]);

export const notificationsRelations = relations(notifications, ({ one }) => ({
    user: one(users, {
        fields: [notifications.userId],
        references: [users.id],
        relationName: "recipient"
    }),
    creator: one(users, {
        fields: [notifications.createdByUserId],
        references: [users.id],
        relationName: "creator"
    }),
}));

// 📜 16. SYSTEM AUDIT
export const activityLogs = mysqlTable("activity_logs", {
    id: int("id").primaryKey().autoincrement().notNull(),
    entityType: varchar("entity_type", { length: 50 }).notNull(),
    entityId: varchar("entity_id", { length: 255 }).notNull(), // Supports both auto-increment IDs and UUID strings
    action: varchar("action", { length: 100 }).notNull(),
    performedBy: varchar("performed_by", { length: 36 }).references(() => users.id),
    metadata: text("metadata"),
    createdAt: timestamp("created_at").defaultNow(),
});

export const activityLogsRelations = relations(activityLogs, ({ one }) => ({
    performer: one(users, {
        fields: [activityLogs.performedBy],
        references: [users.id],
    }),
}));

export const sequences = mysqlTable("sequences", {
    sequenceKey: varchar("sequence_key", { length: 100 }).primaryKey().notNull(),
    currentValue: int("current_value").notNull().default(0),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
});

export const journalSettings = mysqlTable("journal_settings", {
    id: int("id").primaryKey().notNull().default(1),
    journalName: varchar("journal_name", { length: 255 }).notNull(),
    journalShortName: varchar("journal_short_name", { length: 50 }).notNull(),
    publisherName: varchar("publisher_name", { length: 255 }).notNull(),
    issnNumber: varchar("issn_number", { length: 20 }).notNull(),
    apcInr: varchar("apc_inr", { length: 20 }).notNull().default("2500"),
    apcUsd: varchar("apc_usd", { length: 20 }).notNull().default("50"),
    supportEmail: varchar("support_email", { length: 255 }).notNull(),
    supportPhone: varchar("support_phone", { length: 50 }).notNull(),
    officeAddress: text("office_address").notNull(),
    journalWebsite: varchar("journal_website", { length: 255 }).notNull(),
    apcDescription: text("apc_description").notNull(),
    templateUrl: varchar("template_url", { length: 500 }).notNull(),
    copyrightUrl: varchar("copyright_url", { length: 500 }).notNull(),
    isPromotionActive: boolean("is_promotion_active").notNull().default(false),
    publicationFrequency: varchar("publication_frequency", { length: 100 }).notNull(),
    startingYear: varchar("starting_year", { length: 10 }).notNull(),
    publicationFormat: varchar("publication_format", { length: 50 }).notNull().default("Online"),
    journalLanguage: varchar("journal_language", { length: 50 }).notNull().default("English"),
    journalSubject: varchar("journal_subject", { length: 255 }).notNull(),
    udyamRegistration: varchar("udyam_registration", { length: 100 }).notNull(),
    doiPrefix: varchar("doi_prefix", { length: 50 }).notNull().default("10.68139"),
    sushiPlatformId: varchar("sushi_platform_id", { length: 50 }).notNull().default("ijitest"),
    sushiCustomerId: varchar("sushi_customer_id", { length: 50 }).notNull().default("0"),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
});

export const rateLimits = mysqlTable("rate_limits", {
    key: varchar("key", { length: 255 }).primaryKey().notNull(),
    count: int("count").default(0).notNull(),
    resetAt: bigint("reset_at", { mode: "number" }).notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
}, (table) => [
    index("rate_limits_reset_at_idx").on(table.resetAt),
]);

export const chatMessages = mysqlTable("chat_messages", {
    id: int("id").primaryKey().autoincrement().notNull(),
    senderId: varchar("sender_id", { length: 36 }).notNull().references(() => users.id, { onDelete: "cascade" }),
    receiverId: varchar("receiver_id", { length: 36 }).notNull().references(() => users.id, { onDelete: "cascade" }),
    submissionId: int("submission_id").references(() => submissions.id, { onDelete: "cascade" }),
    messageText: text("message_text").notNull(),
    isRead: boolean("is_read").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
    index("sender_idx").on(table.senderId),
    index("receiver_idx").on(table.receiverId),
    index("submission_chat_idx").on(table.submissionId),
]);

export const chatMessagesRelations = relations(chatMessages, ({ one }) => ({
    sender: one(users, {
        fields: [chatMessages.senderId],
        references: [users.id],
    }),
    receiver: one(users, {
        fields: [chatMessages.receiverId],
        references: [users.id],
    }),
    submission: one(submissions, {
        fields: [chatMessages.submissionId],
        references: [submissions.id],
    }),
}));

export const pushSubscriptions = mysqlTable("push_subscriptions", {
    id: int("id").primaryKey().autoincrement().notNull(),
    userId: varchar("user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: "cascade" }),
    endpoint: varchar("endpoint", { length: 500 }).notNull(),
    p256dh: varchar("p256dh", { length: 255 }).notNull(),
    auth: varchar("auth", { length: 255 }).notNull(),
    createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
    unique("endpoint_unique_idx").on(table.endpoint),
    index("push_user_idx").on(table.userId),
]);

export const pushSubscriptionsRelations = relations(pushSubscriptions, ({ one }) => ({
    user: one(users, {
        fields: [pushSubscriptions.userId],
        references: [users.id],
    }),
}));

// 📧 17. EMAIL TEMPLATES (OJS Parity)
export const emailTemplates = mysqlTable("email_templates", {
    id: int("id").primaryKey().autoincrement().notNull(),
    templateKey: varchar("template_key", { length: 100 }).unique().notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    description: varchar("description", { length: 500 }),
    subjectTemplate: varchar("subject_template", { length: 500 }).notNull(),
    bodyTemplate: text("body_template").notNull(),
    variables: json("variables").$type<string[]>(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
});

// 📢 18. ANNOUNCEMENTS (OJS Parity - Journal Announcements & Alerts)
export const announcements = mysqlTable("announcements", {
    id: int("id").primaryKey().autoincrement().notNull(),
    title: varchar("title", { length: 255 }).notNull(),
    type: mysqlEnum("type", ['call_for_papers', 'news', 'editorial_update', 'event']).default('news').notNull(),
    descriptionShort: varchar("description_short", { length: 500 }),
    description: text("description").notNull(),
    imageUrl: varchar("image_url", { length: 500 }),
    imageAltText: varchar("image_alt_text", { length: 255 }),
    dateExpire: timestamp("date_expire"),
    isActive: boolean("is_active").default(true).notNull(),
    priority: int("priority").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (table) => [
    index("idx_announcement_active").on(table.isActive),
    index("idx_announcement_type").on(table.type),
]);


// 📈 20. USAGE STATS (OJS Parity - COUNTER Release 5 & SUSHI Institutional Metrics)
export const usageStats = mysqlTable("usage_stats", {
    id: int("id").primaryKey().autoincrement().notNull(),
    publicationId: int("publication_id").notNull().references(() => publications.id, { onDelete: "cascade" }),
    year: int("year").notNull(),
    month: int("month").notNull(),
    metricType: mysqlEnum("metric_type", [
        'total_item_investigations',
        'unique_item_investigations',
        'total_item_requests',
        'unique_item_requests'
    ]).notNull(),
    metricCount: int("metric_count").default(0).notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (table) => [
    uniqueIndex("idx_usage_bucket").on(table.publicationId, table.year, table.month, table.metricType),
    index("idx_usage_year_month").on(table.year, table.month),
]);

export const usageStatsRelations = relations(usageStats, ({ one }) => ({
    publication: one(publications, {
        fields: [usageStats.publicationId],
        references: [publications.id],
    }),
}));

// 📚 21. REFERENCE EXTRACTION RUNS & EXTRACTED REFERENCES (Version-Aware)
export const referenceExtractionRuns = mysqlTable("reference_extraction_runs", {
    id: int("id").primaryKey().autoincrement().notNull(),
    submissionId: int("submission_id").notNull().references(() => submissions.id, { onDelete: "cascade" }),
    versionId: int("version_id").notNull().references(() => submissionVersions.id, { onDelete: "cascade" }),
    sourceFileId: int("source_file_id").references(() => submissionFiles.id, { onDelete: "set null" }),
    triggeredByUserId: varchar("triggered_by_user_id", { length: 36 }).references(() => users.id, { onDelete: "set null" }),
    status: mysqlEnum("status", [
        "pending",
        "completed",
        "completed_with_warnings",
        "scanned_no_text",
        "failed",
    ]).default("pending").notNull(),
    parserName: varchar("parser_name", { length: 50 }).default("grobid").notNull(),
    parserVersion: varchar("parser_version", { length: 50 }),
    sourceFormat: mysqlEnum("source_format", ["docx", "pdf"]),
    usedCachedPdf: boolean("used_cached_pdf").default(false).notNull(),
    pageCount: int("page_count").default(0).notNull(),
    referenceCount: int("reference_count").default(0).notNull(),
    warnings: json("warnings").$type<string[]>(),
    errorMessage: text("error_message"),
    claimToken: varchar("claim_token", { length: 64 }),
    leaseExpiresAt: timestamp("lease_expires_at"),
    startedAt: timestamp("started_at").defaultNow().notNull(),
    completedAt: timestamp("completed_at"),
}, (table) => [
    index("idx_ref_run_submission").on(table.submissionId),
    index("idx_ref_run_version").on(table.versionId),
    index("idx_ref_run_version_status_lease").on(table.versionId, table.status, table.leaseExpiresAt),
]);

export const referenceExtractionRunsRelations = relations(referenceExtractionRuns, ({ one, many }) => ({
    submission: one(submissions, {
        fields: [referenceExtractionRuns.submissionId],
        references: [submissions.id],
    }),
    version: one(submissionVersions, {
        fields: [referenceExtractionRuns.versionId],
        references: [submissionVersions.id],
    }),
    sourceFile: one(submissionFiles, {
        fields: [referenceExtractionRuns.sourceFileId],
        references: [submissionFiles.id],
    }),
    triggeredBy: one(users, {
        fields: [referenceExtractionRuns.triggeredByUserId],
        references: [users.id],
    }),
    references: many(submissionReferences),
}));

export const submissionReferences = mysqlTable("submission_references", {
    id: int("id").primaryKey().autoincrement().notNull(),
    runId: int("run_id").notNull().references(() => referenceExtractionRuns.id, { onDelete: "cascade" }),
    submissionId: int("submission_id").notNull().references(() => submissions.id, { onDelete: "cascade" }),
    versionId: int("version_id").notNull().references(() => submissionVersions.id, { onDelete: "cascade" }),
    sequenceNumber: int("sequence_number").notNull(),
    rawText: text("raw_text").notNull(),
    title: text("title"),
    authors: json("authors").$type<Array<{
        fullName: string;
        firstName: string | null;
        middleName: string | null;
        lastName: string | null;
    }>>(),
    year: int("year"),
    journalOrConference: text("journal_or_conference"),
    publisher: varchar("publisher", { length: 255 }),
    volume: varchar("volume", { length: 50 }),
    issue: varchar("issue", { length: 50 }),
    pages: varchar("pages", { length: 100 }),
    doi: varchar("doi", { length: 255 }),
    normalizedDoi: varchar("normalized_doi", { length: 255 }),
    isbn: varchar("isbn", { length: 64 }),
    issn: varchar("issn", { length: 64 }),
    url: varchar("url", { length: 1000 }),
    sourceLocation: varchar("source_location", { length: 100 }),
    confidence: double("confidence").default(0).notNull(),
    warnings: json("warnings").$type<string[]>(),
    verificationStatus: mysqlEnum("verification_status", [
        "unverified",
        "confirmed",
        "uncertain",
        "unmatched",
        "excluded",
    ]).default("unverified").notNull(),
    matchedSource: varchar("matched_source", { length: 30 }),
    externalMetadata: json("external_metadata").$type<Record<string, unknown>>(),
    verifiedByUserId: varchar("verified_by_user_id", { length: 36 }).references(() => users.id, { onDelete: "set null" }),
    verifiedAt: timestamp("verified_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (table) => [
    uniqueIndex("idx_sub_ref_run_seq").on(table.runId, table.sequenceNumber),
    index("idx_sub_ref_version").on(table.versionId),
    index("idx_sub_ref_submission").on(table.submissionId),
]);

export const submissionReferencesRelations = relations(submissionReferences, ({ one }) => ({
    run: one(referenceExtractionRuns, {
        fields: [submissionReferences.runId],
        references: [referenceExtractionRuns.id],
    }),
    submission: one(submissions, {
        fields: [submissionReferences.submissionId],
        references: [submissions.id],
    }),
    version: one(submissionVersions, {
        fields: [submissionReferences.versionId],
        references: [submissionVersions.id],
    }),
    verifiedBy: one(users, {
        fields: [submissionReferences.verifiedByUserId],
        references: [users.id],
    }),
}));

export type ProductionSectionBlock = {
    id: string;
    type: "paragraph" | "list" | "quote" | "equation" | "callout";
    text?: string;
    items?: string[];
    ordered?: boolean;
    label?: string;
};

export type ProductionSectionContent = {
    version: 1;
    blocks: ProductionSectionBlock[];
};

export type ProductionTableData = {
    headers: string[];
    rows: string[][];
};

export type ProductionValidationIssue = {
    code: string;
    severity: "error" | "warning";
    message: string;
    path?: string;
};

// 🏭 22. ARTICLE PRODUCTION & IMMUTABLE SNAPSHOTS (Phase 2)
export const articleProductions = mysqlTable("article_productions", {
    id: int("id").primaryKey().autoincrement().notNull(),
    submissionId: int("submission_id").notNull().references(() => submissions.id, { onDelete: "cascade" }).unique(),
    acceptedVersionId: int("accepted_version_id").notNull().references(() => submissionVersions.id, { onDelete: "restrict" }),
    status: mysqlEnum("status", [
        "accepted",
        "production_pending",
        "file_verification",
        "metadata_extraction",
        "editorial_metadata_review",
        "content_editing",
        "reference_verification",
        "jats_generation",
        "jats_validation",
        "proof_generation",
        "proof_review",
        "approved",
        "published",
        "production_failed",
        "correction_required",
    ]).default("production_pending").notNull(),
    currentDraftRevision: int("current_draft_revision").default(1).notNull(),
    approvedVersionId: int("approved_version_id"),
    title: text("title").notNull(),
    subtitle: text("subtitle"),
    abstract: text("abstract"),
    articleType: varchar("article_type", { length: 64 }).default("research-article").notNull(),
    language: varchar("language", { length: 16 }).default("en").notNull(),
    keywords: text("keywords"),
    fundingInformation: text("funding_information"),
    ethicsStatement: text("ethics_statement"),
    conflictOfInterest: text("conflict_of_interest"),
    dataAvailability: text("data_availability"),
    createdByUserId: varchar("created_by_user_id", { length: 36 }).references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (table) => [
    index("idx_art_prod_status").on(table.status),
    index("idx_art_prod_accepted_ver").on(table.acceptedVersionId),
]);

export const productionSections = mysqlTable("production_sections", {
    id: int("id").primaryKey().autoincrement().notNull(),
    productionId: int("production_id").notNull().references(() => articleProductions.id, { onDelete: "cascade" }),
    parentSectionId: int("parent_section_id"),
    sectionOrder: int("section_order").notNull(),
    sectionType: varchar("section_type", { length: 64 }).notNull(),
    title: varchar("title", { length: 500 }).notNull(),
    structuredContent: json("structured_content").$type<ProductionSectionContent>().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (table) => [
    index("idx_prod_sec_production_order").on(table.productionId, table.sectionOrder),
    index("idx_prod_sec_parent").on(table.parentSectionId),
]);

export const productionAssets = mysqlTable("production_assets", {
    id: int("id").primaryKey().autoincrement().notNull(),
    productionId: int("production_id").notNull().references(() => articleProductions.id, { onDelete: "cascade" }),
    assetType: mysqlEnum("asset_type", ["figure", "table", "supplementary"]).notNull(),
    originalFileId: int("original_file_id").references(() => submissionFiles.id, { onDelete: "set null" }),
    generatedFilePath: varchar("generated_file_path", { length: 500 }),
    assetOrder: int("asset_order").notNull(),
    label: varchar("label", { length: 100 }),
    caption: text("caption"),
    accessibilityDescription: text("accessibility_description"),
    tableData: json("table_data").$type<ProductionTableData | null>(),
    checksum: varchar("checksum", { length: 64 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (table) => [
    index("idx_prod_asset_production_order").on(table.productionId, table.assetOrder),
    index("idx_prod_asset_file").on(table.originalFileId),
]);

export const productionVersions = mysqlTable("production_versions", {
    id: int("id").primaryKey().autoincrement().notNull(),
    productionId: int("production_id").notNull().references(() => articleProductions.id, { onDelete: "cascade" }),
    versionNumber: int("version_number").notNull(),
    draftRevision: int("draft_revision").notNull(),
    sourceSubmissionVersionId: int("source_submission_version_id").notNull().references(() => submissionVersions.id, { onDelete: "restrict" }),
    metadataSnapshot: json("metadata_snapshot").$type<Record<string, unknown>>().notNull(),
    jatsFilePath: varchar("jats_file_path", { length: 500 }),
    jatsChecksum: varchar("jats_checksum", { length: 64 }),
    htmlFilePath: varchar("html_file_path", { length: 500 }),
    pdfFilePath: varchar("pdf_file_path", { length: 500 }),
    schemaVersion: varchar("schema_version", { length: 32 }).default("1.3").notNull(),
    validationStatus: mysqlEnum("validation_status", ["pending", "valid", "valid_with_warnings", "invalid"]).default("pending").notNull(),
    approvalStatus: mysqlEnum("approval_status", ["pending", "approved", "superseded", "rejected"]).default("pending").notNull(),
    approvedByUserId: varchar("approved_by_user_id", { length: 36 }).references(() => users.id, { onDelete: "set null" }),
    approvedAt: timestamp("approved_at"),
    createdByUserId: varchar("created_by_user_id", { length: 36 }).references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
    uniqueIndex("idx_prod_ver_unique").on(table.productionId, table.versionNumber),
    index("idx_prod_ver_approval").on(table.productionId, table.approvalStatus),
]);

export const productionReferenceSnapshots = mysqlTable("production_reference_snapshots", {
    id: int("id").primaryKey().autoincrement().notNull(),
    productionId: int("production_id").notNull().references(() => articleProductions.id, { onDelete: "cascade" }),
    productionVersionId: int("production_version_id").notNull().references(() => productionVersions.id, { onDelete: "cascade" }),
    sourceSubmissionVersionId: int("source_submission_version_id").notNull().references(() => submissionVersions.id, { onDelete: "restrict" }),
    sourceRunId: int("source_run_id").notNull().references(() => referenceExtractionRuns.id, { onDelete: "restrict" }),
    sourceReferenceId: int("source_reference_id").references(() => submissionReferences.id, { onDelete: "set null" }),
    referenceOrder: int("reference_order").notNull(),
    rawText: text("raw_text").notNull(),
    title: text("title"),
    authors: json("authors").$type<Array<{
        fullName: string;
        firstName: string | null;
        middleName: string | null;
        lastName: string | null;
    }>>().notNull(),
    year: int("year"),
    journalOrConference: text("journal_or_conference"),
    publisher: varchar("publisher", { length: 255 }),
    volume: varchar("volume", { length: 50 }),
    issue: varchar("issue", { length: 50 }),
    pages: varchar("pages", { length: 100 }),
    doi: varchar("doi", { length: 255 }),
    normalizedDoi: varchar("normalized_doi", { length: 255 }),
    isbn: varchar("isbn", { length: 64 }),
    issn: varchar("issn", { length: 64 }),
    url: varchar("url", { length: 1000 }),
    snapshotStatus: mysqlEnum("snapshot_status", ["frozen_for_revision", "approved_for_publication"]).default("frozen_for_revision").notNull(),
    verifiedByUserId: varchar("verified_by_user_id", { length: 36 }).references(() => users.id, { onDelete: "set null" }),
    verifiedAt: timestamp("verified_at"),
    frozenByUserId: varchar("frozen_by_user_id", { length: 36 }).references(() => users.id, { onDelete: "set null" }),
    frozenAt: timestamp("frozen_at").defaultNow().notNull(),
    approvedByUserId: varchar("approved_by_user_id", { length: 36 }).references(() => users.id, { onDelete: "set null" }),
    approvedAt: timestamp("approved_at"),
}, (table) => [
    uniqueIndex("idx_prod_ref_snap_ver_order").on(table.productionVersionId, table.referenceOrder),
    index("idx_prod_ref_snap_prod").on(table.productionId),
    index("idx_prod_ref_snap_run").on(table.sourceRunId),
]);

export const productionValidations = mysqlTable("production_validations", {
    id: int("id").primaryKey().autoincrement().notNull(),
    productionVersionId: int("production_version_id").notNull().references(() => productionVersions.id, { onDelete: "cascade" }),
    validatorName: varchar("validator_name", { length: 100 }).notNull(),
    schemaVersion: varchar("schema_version", { length: 32 }).notNull(),
    jatsChecksum: varchar("jats_checksum", { length: 64 }).notNull(),
    validationStatus: mysqlEnum("validation_status", ["valid", "valid_with_warnings", "invalid"]).notNull(),
    errorCount: int("error_count").default(0).notNull(),
    warningCount: int("warning_count").default(0).notNull(),
    issuesJson: json("issues_json").$type<ProductionValidationIssue[]>().notNull(),
    reportFilePath: varchar("report_file_path", { length: 500 }),
    createdByUserId: varchar("created_by_user_id", { length: 36 }).references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
    index("idx_prod_val_version").on(table.productionVersionId),
]);

export const productionAuditLogs = mysqlTable("production_audit_logs", {
    id: int("id").primaryKey().autoincrement().notNull(),
    productionId: int("production_id").notNull().references(() => articleProductions.id, { onDelete: "cascade" }),
    productionVersionId: int("production_version_id").references(() => productionVersions.id, { onDelete: "set null" }),
    actorUserId: varchar("actor_user_id", { length: 36 }).references(() => users.id, { onDelete: "set null" }),
    action: varchar("action", { length: 100 }).notNull(),
    previousState: varchar("previous_state", { length: 64 }),
    newState: varchar("new_state", { length: 64 }),
    details: json("details").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
    index("idx_prod_audit_production").on(table.productionId),
    index("idx_prod_audit_version").on(table.productionVersionId),
]);

export const articleProductionsRelations = relations(articleProductions, ({ one, many }) => ({
    submission: one(submissions, {
        fields: [articleProductions.submissionId],
        references: [submissions.id],
    }),
    acceptedVersion: one(submissionVersions, {
        fields: [articleProductions.acceptedVersionId],
        references: [submissionVersions.id],
    }),
    sections: many(productionSections),
    assets: many(productionAssets),
    versions: many(productionVersions),
    referenceSnapshots: many(productionReferenceSnapshots),
    auditLogs: many(productionAuditLogs),
}));

export const productionVersionsRelations = relations(productionVersions, ({ one, many }) => ({
    production: one(articleProductions, {
        fields: [productionVersions.productionId],
        references: [articleProductions.id],
    }),
    validations: many(productionValidations),
    referenceSnapshots: many(productionReferenceSnapshots),
}));
