import { NextRequest, NextResponse } from 'next/server';
import { getPaperById } from '@/actions/archives';
import { getStorageServiceRequestConfig } from '@/lib/storage-service-client';
import path from 'path';

/**
 * Same-subdirectory PDF endpoint for Google Scholar (citation_pdf_url) compliance.
 * Streams the published manuscript PDF directly under /archives/[volume]/[issue]/[paperId]/pdf.
 */
export async function GET(
    _request: NextRequest,
    context: { params: Promise<{ volume: string; issue: string; paperId: string }> },
) {
    const { volume, issue, paperId } = await context.params;
    const canonicalPaperId = paperId.trim().toUpperCase();

    const paperRes = await getPaperById(canonicalPaperId);
    const paper = paperRes.success ? paperRes.data : null;

    if (!paper || !paper.pdfUrl) {
        return new NextResponse('PDF Not Found', { status: 404 });
    }

    const expectedVolume = `volume${paper.volumeNumber}`;
    const expectedIssue = `issue${paper.issueNumber}`;
    if (
        paper.volumeNumber &&
        paper.issueNumber &&
        (volume !== expectedVolume || issue !== expectedIssue || canonicalPaperId !== paperId)
    ) {
        const baseUrl = (process.env['NEXT_PUBLIC_APP_URL'] || 'https://ijitest.org').replace(/\/$/, '');
        return NextResponse.redirect(
            `${baseUrl}/archives/${expectedVolume}/${expectedIssue}/${paper.paperId}/pdf`,
            308,
        );
    }

    const relativePath = paper.pdfUrl
        .split(/[?#]/, 1)[0]!
        .replace(/^https?:\/\/[^/]+/, '')
        .replace(/^\/?api\/files\//, '')
        .replace(/^\/?uploads\//, '')
        .replace(/^\/+/, '');

    if (!relativePath || relativePath.includes('\\') || relativePath.includes('\0') || relativePath.split('/').some((seg) => seg === '..' || seg === '.' || seg === '' || seg.includes('..'))) {
        return new NextResponse('Forbidden', { status: 403 });
    }

    const safeFilename = `${paper.paperId.replace(/[^A-Za-z0-9._-]/g, '_')}.pdf`;

    try {
        const { serviceUrl, headers, timeoutMs } = getStorageServiceRequestConfig();
        const downloadUrl = new URL('storage/download', `${serviceUrl}/`);
        downloadUrl.searchParams.set('path', relativePath);

        const storageRes = await fetch(downloadUrl.toString(), {
            headers,
            cache: 'no-store',
            signal: AbortSignal.timeout(timeoutMs),
        });

        if (storageRes.ok && storageRes.body) {
            const responseHeaders: Record<string, string> = {
                'Content-Type': 'application/pdf',
                'Content-Disposition': `inline; filename="${safeFilename}"`,
                'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
                'X-Robots-Tag': 'all',
            };
            const contentLength = storageRes.headers.get('content-length');
            if (contentLength) {
                responseHeaders['Content-Length'] = contentLength;
            }
            return new NextResponse(storageRes.body, {
                status: 200,
                headers: responseHeaders,
            });
        }
    } catch (storageErr) {
        console.warn(`Storage stream unavailable for ${relativePath}, attempting local fallback:`, storageErr);
    }

    try {
        const publicRoot = path.resolve(process.cwd(), 'public');
        const localPublicPath = path.resolve(publicRoot, relativePath);
        if (!localPublicPath.startsWith(publicRoot + path.sep)) {
            return new NextResponse('Forbidden', { status: 403 });
        }
        const fs = await import('fs/promises');
        const fileBuffer = await fs.readFile(localPublicPath);

        return new NextResponse(new Uint8Array(fileBuffer), {
            status: 200,
            headers: {
                'Content-Type': 'application/pdf',
                'Content-Disposition': `inline; filename="${safeFilename}"`,
                'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
                'X-Robots-Tag': 'all',
            },
        });
    } catch {
        return new NextResponse('PDF Not Found', { status: 404 });
    }
}
