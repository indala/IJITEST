import { NextRequest, NextResponse } from "next/server";
import { getIssuePapersByIssueId } from "@/actions/archives";
import { getSettingsData } from "@/actions/settings";
import { generateIciXml } from "@/lib/ici-generator";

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
        if (papers.length === 0) {
            return new NextResponse("No published papers found in this issue", { status: 400 });
        }

        const xml = generateIciXml({
            settings,
            papers,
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
                "Content-Disposition": `attachment; filename="ici-issue-vol${issue.volumeNumber}-iss${issue.issueNumber}.xml"`,
                "Cache-Control": "public, max-age=3600",
            },
        });
    } catch (error) {
        console.error("Index Copernicus issue export error:", error);
        return new NextResponse("Internal Server Error", { status: 500 });
    }
}
