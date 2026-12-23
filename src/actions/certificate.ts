"use server";

import { createPublicationCertificatePdf } from "@/lib/certificate-service";

export interface CertificateActionResult {
    success: boolean;
    error?: string;
    pdfBase64?: string;
    filename?: string;
    paperTitle?: string;
}

/**
 * Server Action to generate a publication certificate for a given paper ID.
 * Returns the PDF document encoded as base64 for client-side download or inspection.
 */
export async function generateCertificateAction(paperId: string): Promise<CertificateActionResult> {
    try {
        if (!paperId || typeof paperId !== "string" || !paperId.trim()) {
            return { success: false, error: "Paper ID is required" };
        }

        const result = await createPublicationCertificatePdf(paperId);
        if (!result) {
            return { success: false, error: "Paper not found or not published" };
        }

        return {
            success: true,
            pdfBase64: Buffer.from(result.pdfBytes).toString("base64"),
            filename: result.filename,
            paperTitle: result.paperTitle,
        };
    } catch (error) {
        console.error("[generateCertificateAction] Error:", error);
        return {
            success: false,
            error: error instanceof Error ? error.message : "Failed to generate certificate",
        };
    }
}
