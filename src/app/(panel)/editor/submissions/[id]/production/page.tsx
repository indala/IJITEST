import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { AlertCircle } from "lucide-react";
import { getServerSession } from "@/lib/auth";
import { getSubmissionById } from "@/actions/submissions";
import { Button } from "@/components/ui/button";
import type { SubmissionIdParam } from "@/db/types";
import { NativeArticleEditor } from "@/features/production/components/NativeArticleEditor";

export const metadata: Metadata = {
    title: "Article Production Editor",
    description: "Native structured article editor for accepted IJITEST manuscripts.",
};

async function EditorProductionEditorContent({ params }: { params: Promise<SubmissionIdParam> }) {
    const session = await getServerSession();
    if (!session?.user || (session.user.role !== "admin" && session.user.role !== "editor")) {
        redirect("/login");
    }

    const { id: idStr } = await params;
    const id = parseInt(idStr, 10);
    if (isNaN(id)) {
        return (
            <div className="p-6 text-center space-y-3">
                <AlertCircle className="w-10 h-10 mx-auto text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Invalid submission ID.</p>
                <Button asChild variant="outline" size="sm">
                    <Link href="/editor/submissions">Return to Editorial Queue</Link>
                </Button>
            </div>
        );
    }

    const res = await getSubmissionById(id);
    if (!res.success || !res.data) {
        return (
            <div className="p-6 text-center space-y-3">
                <AlertCircle className="w-10 h-10 mx-auto text-muted-foreground" />
                <p className="text-sm text-muted-foreground">{res.success ? "Submission not found." : res.error}</p>
                <Button asChild variant="outline" size="sm">
                    <Link href="/editor/submissions">Return to Editorial Queue</Link>
                </Button>
            </div>
        );
    }

    return (
        <NativeArticleEditor
            submissionId={res.data.id}
            submissionStatus={res.data.status}
            paperId={res.data.paperId}
            role="editor"
        />
    );
}

export default function EditorProductionEditorPage(props: { params: Promise<SubmissionIdParam> }) {
    return (
        <Suspense fallback={<div className="p-6 text-sm text-muted-foreground">Loading production editor...</div>}>
            <EditorProductionEditorContent params={props.params} />
        </Suspense>
    );
}
