import "server-only";
import { getPaperById } from "@/actions/archives";
import { getSettingsData } from "@/actions/settings";
import { generatePublicationCertificate } from "@/lib/certificate-generator";

export interface GeneratedCertificatePdf {
    pdfBytes: Uint8Array;
    filename: string;
    paperTitle: string;
    paperId: string;
}

/**
 * Fetches published paper metadata and journal settings, then generates
 * the Publication Certificate PDF bytes. Returns null if the paper is not found.
 */
export async function createPublicationCertificatePdf(
    paperId: string,
): Promise<GeneratedCertificatePdf | null> {
    const normalizedId = paperId.trim().toUpperCase();
    if (!normalizedId) return null;

    const [paperRes, settings] = await Promise.all([
        getPaperById(normalizedId),
        getSettingsData(),
    ]);

    if (!paperRes.success || !paperRes.data) {
        return null;
    }

    const paper = paperRes.data;
    const authors = Array.isArray(paper.authorsList) && paper.authorsList.length > 0
        ? paper.authorsList
        : [paper.authorName];

    const pdfBytes = await generatePublicationCertificate({
        paperId: paper.paperId,
        title: paper.title,
        authors,
        volume: paper.volumeNumber || 1,
        issue: paper.issueNumber || 1,
        year: paper.publicationYear || new Date().getFullYear(),
        monthRange: paper.monthRange,
        doi: paper.doi || null,
        publishedDate: paper.publishedAt || paper.updatedAt,
        issn: settings["issnNumber"] || "3139-6887",
        journalTitle: settings["journalName"] || "International Journal of Innovative Trends in Engineering Science and Technology",
        baseUrl: settings["journalWebsite"] || "https://ijitest.org",
    });

    const safePaperId = paper.paperId.replace(/[^A-Za-z0-9._-]/g, "_");
    return {
        pdfBytes,
        filename: `Certificate-${safePaperId}.pdf`,
        paperTitle: paper.title,
        paperId: paper.paperId,
    };
}
