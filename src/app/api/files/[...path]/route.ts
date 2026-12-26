import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from "@/lib/auth";
import { db } from '@/lib/db';
import {
    submissionFiles,
    submissionFileBlindingChecks,
    submissionVersions, 
    submissions, 
    reviewAssignments
} from '@/db/schema';
import { eq, and, or, desc } from 'drizzle-orm';
import { getStorageServiceRequestConfig } from '@/lib/storage-service-client';
import {
    canEditorAccessSubmissionFile,
    canReviewerAccessAssignment,
    canReviewerAccessSubmissionFile,
    canReviewerAccessVerifiedFile,
    canReviewerDownloadVerifiedFileSet,
    hasReviewerBlockedFileOverlap,
    type ReviewerDownloadIntegrityEntry,
} from '@/lib/payment-policy';
import path from 'path';
import { createHash } from 'node:crypto';
import { downloadFileFromStorage } from '@/lib/fs-utils';

/**
 * Secure file serving route.
 * Handles authorization based on user role and file relationship.
 */
export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ path: string[] }> }
) {
    const { path: pathSegments } = await params;

    // Path traversal check
    if (pathSegments.some(segment =>
        segment === '..'
        || segment === '.'
        || segment === ''
        || segment.includes('..')
        || segment.includes('\\')
        || segment.includes('\0')
    )) {
        return new NextResponse("Forbidden", { status: 403 });
    }

    const category = pathSegments[0]; // e.g., "submissions", "reviewer-apps", "issues"
    const filename = pathSegments.slice(1).join('/');

    // Handle case-insensitive redirects for published files starting with "ijitest-"
    if (category === 'published') {
        const canonicalFilename = filename.replace(/^ijitest-/i, 'IJITEST-');
        if (canonicalFilename !== filename) {
            const baseUrl = process.env['NEXT_PUBLIC_APP_URL'] || 'https://ijitest.org';
            return NextResponse.redirect(`${baseUrl}/api/files/published/${canonicalFilename}`, 308);
        }
    }

    const relativePath = `${category}/${filename}`;

    // 0. Published, docs, profiles, announcements, and compiled issue books are public open-access
    if (category && ['published', 'docs', 'profiles', 'announcements', 'issues'].includes(category)) {
        return serveFile(relativePath);
    }

    const session = await getServerSession();
    if (!session || !session.user) {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    // 1. Administrators have full access. Editors must pass the editorial-file allowlist.
    if (session.user.role === 'admin') {
        return serveFile(relativePath);
    }

    // 2. Role-specific Authorization
    try {
        if (category === 'submissions' && ['editor', 'author', 'reviewer'].includes(session.user.role)) {
            const isAuthorized = await checkSubmissionAccess(session.user.id, session.user.role, relativePath);
            if (isAuthorized) return serveFile(relativePath, Buffer.isBuffer(isAuthorized) ? isAuthorized : undefined);
        } 
        
        if (category === 'reviewer-apps') {
            return new NextResponse("Forbidden", { status: 403 });
        }

        if (category === 'reviews') {
            const isAuthorized = await checkReviewAccess(session.user.id, relativePath);
            if (isAuthorized) return serveFile(relativePath, Buffer.isBuffer(isAuthorized) ? isAuthorized : undefined);
        }

    } catch (error) {
        console.error("File proxy error:", error);
        return new NextResponse("Internal Server Error", { status: 500 });
    }

    return new NextResponse("Forbidden", { status: 403 });
}

async function serveFile(relativePath: string, verifiedBuffer?: Buffer) {
    const cleanRelativePath = relativePath.replace(/^\/+/, '');
    const ext = path.extname(relativePath).toLowerCase();
    const mimeTypes: Record<string, string> = {
        '.pdf': 'application/pdf',
        '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.webp': 'image/webp',
        '.svg': 'image/svg+xml',
        '.gif': 'image/gif',
    };

    const safeFilename = path.basename(relativePath).replace(/["\r\n]/g, '');
    const disposition = ext === '.svg' ? 'attachment' : 'inline';

    if (verifiedBuffer) {
        return new NextResponse(new Uint8Array(verifiedBuffer), {
            headers: {
                'Content-Type': mimeTypes[ext] || 'application/octet-stream',
                'Content-Disposition': `${disposition}; filename="${safeFilename}"`,
                'Content-Length': String(verifiedBuffer.length),
                'Cache-Control': 'private, no-store, no-cache, must-revalidate, max-age=0',
                'Pragma': 'no-cache',
                'Expires': '0',
                'X-Frame-Options': 'SAMEORIGIN',
                'Content-Security-Policy': "frame-ancestors 'self' https://indala.vercel.app",
            },
        });
    }

    // Attempt zero-buffer direct stream piping from storage-service
    try {
        const { serviceUrl, headers, timeoutMs } = getStorageServiceRequestConfig();
        const downloadUrl = new URL('storage/download', `${serviceUrl}/`);
        downloadUrl.searchParams.set('path', cleanRelativePath);

        const storageRes = await fetch(downloadUrl.toString(), {
            headers,
            cache: 'no-store',
            signal: AbortSignal.timeout(timeoutMs),
        });

        if (storageRes.ok && storageRes.body) {
            const responseHeaders: Record<string, string> = {
                'Content-Type': mimeTypes[ext] || storageRes.headers.get('content-type') || 'application/octet-stream',
                'Content-Disposition': `${disposition}; filename="${safeFilename}"`,
                'X-Frame-Options': 'SAMEORIGIN',
                'Content-Security-Policy': "frame-ancestors 'self' https://indala.vercel.app",
            };

            const contentLength = storageRes.headers.get('content-length');
            if (contentLength) {
                responseHeaders['Content-Length'] = contentLength;
            }

            const isPublicAsset = cleanRelativePath.startsWith('published/') || cleanRelativePath.startsWith('issues/');
            if (isPublicAsset) {
                responseHeaders['Cache-Control'] = 'public, max-age=86400, stale-while-revalidate=604800';
            } else if (ext === '.pdf') {
                responseHeaders['Cache-Control'] = 'private, no-store, no-cache, must-revalidate, max-age=0';
                responseHeaders['Pragma'] = 'no-cache';
                responseHeaders['Expires'] = '0';
            }

            return new NextResponse(storageRes.body, {
                status: 200,
                headers: responseHeaders,
            });
        }
    } catch (storageErr) {
        console.warn(`Storage service stream unavailable for ${relativePath}, attempting local fallback:`, storageErr);
    }

    // Fallback for public static assets stored locally in public/
    try {
        const publicRoot = path.resolve(process.cwd(), 'public');
        const localPublicPath = path.resolve(publicRoot, cleanRelativePath);
        if (!localPublicPath.startsWith(publicRoot + path.sep)) {
            return new NextResponse("Forbidden", { status: 403 });
        }
        const fs = await import('fs/promises');
        const fileBuffer = await fs.readFile(localPublicPath);

        return new NextResponse(new Uint8Array(fileBuffer), {
            headers: {
                'Content-Type': mimeTypes[ext] || 'application/octet-stream',
                'Content-Disposition': `${disposition}; filename="${safeFilename}"`,
                'X-Frame-Options': 'SAMEORIGIN',
                'Content-Security-Policy': "frame-ancestors 'self' https://indala.vercel.app",
                ...((cleanRelativePath.startsWith('published/') || cleanRelativePath.startsWith('issues/'))
                    ? { 'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800' }
                    : ext === '.pdf'
                        ? {
                            'Cache-Control': 'private, no-store, no-cache, must-revalidate, max-age=0',
                            'Pragma': 'no-cache',
                            'Expires': '0',
                        }
                        : {}),
            },
        });
    } catch (err) {
        console.error("Storage download failed:", err);
        return new NextResponse("File Not Found", { status: 404 });
    }
}

async function checkSubmissionAccess(userId: string, role: string, fileUrl: string): Promise<boolean | Buffer> {
    const cleanPath = fileUrl.replace(/^\/+/, '');
    const apiFileUrl = `/api/files/${cleanPath}`;
    const legacyUrl = `/uploads/${cleanPath}`;
    const directUrl = `/${cleanPath}`;

    const files = await db.select({
        fileId: submissionFiles.id,
        submissionId: submissionVersions.submissionId,
        versionId: submissionVersions.id,
        authorId: submissions.correspondingAuthorId,
        fileType: submissionFiles.fileType,
        fileUrl: submissionFiles.fileUrl,
        fileSize: submissionFiles.fileSize,
    })
    .from(submissionFiles)
    .innerJoin(submissionVersions, eq(submissionFiles.versionId, submissionVersions.id))
    .innerJoin(submissions, eq(submissionVersions.submissionId, submissions.id))
    .where(or(
        eq(submissionFiles.fileUrl, apiFileUrl),
        eq(submissionFiles.fileUrl, legacyUrl),
        eq(submissionFiles.fileUrl, directUrl),
        eq(submissionFiles.fileUrl, cleanPath)
    ));

    // A path resolving to payment evidence must remain private even if duplicate file rows exist.
    if (role === 'editor' && files.some((file) => !canEditorAccessSubmissionFile(file.fileType))) {
        return false;
    }

    if (role === 'reviewer') {
        if (hasReviewerBlockedFileOverlap(files)) return false;

        const reviewerFiles = files.filter((file) => canReviewerAccessSubmissionFile(file.fileType));
        if (reviewerFiles.length === 0) return false;

        let verifiedFileUrl: string | null = null;
        const integrityEntries: ReviewerDownloadIntegrityEntry[] = [];
        for (const file of reviewerFiles) {
            const [assignment] = await db.select({
                status: reviewAssignments.status,
                deadline: reviewAssignments.deadline,
            })
                .from(reviewAssignments)
                .where(and(
                    eq(reviewAssignments.submissionId, file.submissionId),
                    eq(reviewAssignments.versionId, file.versionId),
                    eq(reviewAssignments.reviewerId, userId),
                ))
                .orderBy(desc(reviewAssignments.reviewRound))
                .limit(1);

            if (!assignment || !canReviewerAccessAssignment(assignment.status, assignment.deadline)) continue;

            const [check] = await db.select({
                status: submissionFileBlindingChecks.status,
                fileUrlSnapshot: submissionFileBlindingChecks.fileUrlSnapshot,
                fileSizeSnapshot: submissionFileBlindingChecks.fileSizeSnapshot,
                fileSha256: submissionFileBlindingChecks.fileSha256,
                sourceFileId: submissionFileBlindingChecks.sourceFileId,
            })
                .from(submissionFileBlindingChecks)
                .where(eq(submissionFileBlindingChecks.submissionFileId, file.fileId))
                .limit(1);

            if (!canReviewerAccessVerifiedFile(
                file.fileType,
                check?.status,
                check?.fileUrlSnapshot === file.fileUrl,
                check?.fileSizeSnapshot === file.fileSize,
                Boolean(check?.fileSha256),
            ) || !check) {
                return false;
            }

            let sourceFile: ReviewerDownloadIntegrityEntry["sourceFile"] = null;
            if (file.fileType === 'reviewerPdf') {
                const [source] = await db.select({
                    id: submissionFiles.id,
                    fileUrl: submissionFiles.fileUrl,
                    fileSize: submissionFiles.fileSize,
                    check: {
                        status: submissionFileBlindingChecks.status,
                        fileUrlSnapshot: submissionFileBlindingChecks.fileUrlSnapshot,
                        fileSizeSnapshot: submissionFileBlindingChecks.fileSizeSnapshot,
                        fileSha256: submissionFileBlindingChecks.fileSha256,
                    },
                })
                    .from(submissionFiles)
                    .leftJoin(submissionFileBlindingChecks, eq(submissionFileBlindingChecks.submissionFileId, submissionFiles.id))
                    .where(and(
                        eq(submissionFiles.versionId, file.versionId),
                        eq(submissionFiles.fileType, 'blindedManuscript'),
                    ))
                    .limit(1);
                if (!source || !source.check?.status || check.sourceFileId !== source.id) return false;
                sourceFile = source;
            }

            verifiedFileUrl = file.fileUrl;
            integrityEntries.push({
                fileType: file.fileType,
                fileUrl: file.fileUrl,
                fileSize: file.fileSize,
                check,
                sourceFile,
            });
        }
        if (integrityEntries.length === 0 || !verifiedFileUrl) return false;

        // Verify the actual stored bytes against the editorial sign-off before returning any reviewer content.
        const verifiedBytes = await downloadFileFromStorage(verifiedFileUrl);
        const actualHash = createHash('sha256').update(verifiedBytes).digest('hex');
        if (!canReviewerDownloadVerifiedFileSet(integrityEntries, verifiedBytes.length, actualHash)) {
            return false;
        }
        return verifiedBytes;
    }

    const fileData = files[0];
    if (!fileData) return false;
    const { authorId, fileType } = fileData;

    if (role === 'author') {
        return authorId === userId;
    }

    if (role === 'editor') {
        return canEditorAccessSubmissionFile(fileType);
    }

    return false;
}

async function checkReviewAccess(userId: string, fileUrl: string) {
    return checkSubmissionAccess(userId, 'reviewer', fileUrl);
}
