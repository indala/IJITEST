import { NextRequest, NextResponse } from "next/server";
import { getIssuePapersByIssueId } from "@/actions/archives";
import { getSettingsData } from "@/actions/settings";
import { generateCrossRefXml } from "@/lib/crossref-generator";
import { getApprovedProductionArtifactsForSubmissions } from "@/features/production/server/approved-production-artifact";
import { normalizeDoiPrefix } from "@/lib/doi-format";

export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ issueId: string }> }
) {
    try {
        const { issueId } = await params;
        const numericIssueId = Number(issueId);
        if (!issueId || isNaN(numericIssueId)) {
            return new NextResponse("Valid numeric issue ID is required", { status: 400 });
        }

        const [issueRes, settings] = await Promise.all([
            getIssuePapersByIssueId(numericIssueId),
            getSettingsData()
        ]);

        if (!issueRes.success) {
            return new NextResponse(issueRes.error, { status: 404 });
        }
        if (!issueRes.data) {
            return new NextResponse("Issue not found", { status: 404 });
        }

        const { issue, papers } = issueRes.data;
        const prefix = normalizeDoiPrefix(settings['doiPrefix']);
        
        // Only include papers eligible for official CrossRef deposit
        const crossrefPapers = papers.filter(p => Boolean(p.doi && (p.doiProvider === 'crossref' || p.doi.startsWith(prefix))));
        const skippedCount = papers.length - crossrefPapers.length;

        if (crossrefPapers.length === 0) {
            return new NextResponse("No published papers in this issue have an official CrossRef DOI assigned", { status: 400 });
        }

        const approvedArtifacts = await getApprovedProductionArtifactsForSubmissions(crossrefPapers.map((paper) => paper.id));
        const citationsByPaperId = new Map<string, import("@/db/types").ProductionReferenceSnapshot[]>();
        for (const paper of crossrefPapers) {
            const artifact = approvedArtifacts.get(paper.id);
            if (artifact) citationsByPaperId.set(paper.paperId, artifact.references);
        }

        const xml = generateCrossRefXml({
            settings,
            papers: crossrefPapers,
            citationsByPaperId,
            issue: {
                volumeNumber: issue.volumeNumber,
                issueNumber: issue.issueNumber,
                year: issue.year,
                monthRange: issue.monthRange,
                datePublished: issue.datePublished,
            },
        });

        return new NextResponse(xml, {
            status: 200,
            headers: {
                "Content-Type": "application/xml; charset=utf-8",
                "Content-Disposition": `attachment; filename="crossref-issue-vol${issue.volumeNumber}-iss${issue.issueNumber}.xml"`,
                "X-Exported-Papers": String(crossrefPapers.length),
                "X-Skipped-Papers": String(skippedCount),
                "Cache-Control": "public, max-age=3600",
            },
        });
    } catch (error) {
        console.error("CrossRef issue export error:", error);
        return new NextResponse("Internal Server Error", { status: 500 });
    }
}
