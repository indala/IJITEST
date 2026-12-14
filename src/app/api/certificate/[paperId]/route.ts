import { NextRequest, NextResponse } from "next/server";
import { createPublicationCertificatePdf } from "@/lib/certificate-service";

/**
 * Direct PDF endpoint for Publication Certificates.
 * Used by publication notification emails and authenticated UI downloads.
 */
export async function GET(
    request: NextRequest,
    context: { params: Promise<{ paperId: string }> },
) {
    try {
        const { paperId } = await context.params;
        if (!paperId || !paperId.trim()) {
            return new NextResponse("Paper ID is required", { status: 400 });
        }

        const result = await createPublicationCertificatePdf(paperId);
        if (!result) {
            return new NextResponse("Certificate not found", { status: 404 });
        }

        const forceDownload = request.nextUrl.searchParams.get("download") === "1";
        const disposition = forceDownload ? "attachment" : "inline";

        return new NextResponse(Buffer.from(result.pdfBytes), {
            status: 200,
            headers: {
                "Content-Type": "application/pdf",
                "Content-Disposition": `${disposition}; filename="${result.filename}"`,
                "Cache-Control": "public, max-age=3600",
                "X-Robots-Tag": "noindex",
            },
        });
    } catch (error) {
        console.error("[GET /api/certificate/[paperId]] Error:", error);
        return new NextResponse("Failed to generate certificate", { status: 500 });
    }
}
