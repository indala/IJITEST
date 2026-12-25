import { getSubmissionById } from "@/actions/submissions";
import { getServerSession } from "@/lib/auth";
import {
    History,
    FileText,
    Download,
    ArrowLeft,
    Clock,
    Shield,
    Lock,
    Tag,
    ChevronLeft
} from "lucide-react";
import { PdfViewer } from "@/components/reviewer/PdfViewer";
import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import type { Metadata } from 'next';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import AdminPdfUpload from "@/features/submissions/components/AdminPdfUpload";
import { getSecureUrl } from "@/lib/utils";
import { type SubmissionIdParam } from "@/db/types";

export async function generateMetadata(): Promise<Metadata> {
    return {
        title: 'Manuscript Review',
        description: 'Reviewer evaluation workspace for IJITEST manuscripts.',
    };
}

function AccessRestrictedView({ message }: { message?: string }) {
    return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 text-center">
            <div className="w-24 h-24 rounded-xl bg-rose-500/10 flex items-center justify-center mb-8 shadow-inner shadow-rose-500/5">
                <Lock className="w-12 h-12 text-rose-600" />
            </div>
            <h2 className="mb-3">Access Restricted</h2>
            <p className="opacity-60 max-w-sm mb-10">
                {message || "This manuscript has not been assigned to your profile for technical evaluation."}
            </p>
            <Button asChild variant="outline" className="h-12 px-8 gap-3 font-bold tracking-widest rounded-xl transition-all uppercase shadow-sm cursor-pointer">
                <Link className="cursor-pointer" href="/reviewer/reviews">
                    <ArrowLeft className="w-4 h-4" /> Back to My Assignments
                </Link>
            </Button>
        </div>
    );
}

export default async function ReviewerSubmissionView({ params }: { params: Promise<SubmissionIdParam> }) {
    const { id: idStr } = await params;
    const id = parseInt(idStr);
    const session = await getServerSession();
    const user = session?.user;

    if (!user || user.role !== 'reviewer' && user.role !== 'admin' && user.role !== 'editor') {
        redirect('/login');
    }

    if (isNaN(id)) return notFound();

    const response = await getSubmissionById(id);
    if (!response.success) {
        if (response.error?.startsWith("Unauthorized access")) {
            return (
                <AccessRestrictedView message="This manuscript is not currently available for review. Ensure you have accepted the invitation, the review deadline has not passed, and you are assigned to the latest version." />
            );
        }
        return notFound();
    }
    if (!response.data) return notFound();

    const submission = response.data;
    const reviewerPdf = submission.latestVersion?.files.find((file) => file.fileType === 'reviewerPdf');
    const pdfUrl = user.role === 'reviewer' ? reviewerPdf?.fileUrl || '' : submission.pdfUrl;

    // Verify assignment for reviewers
    if (user.role === 'reviewer') {
        const isAssigned = submission.reviewAssignments?.some((assignment) => assignment.reviewerId === user.id);
        if (!isAssigned) {
            return <AccessRestrictedView />;
        }
    }

    return (
        <section className="space-y-3 sm:space-y-4 pb-10">
            {/* Breadcrumb / Top Bar */}
            <div className="flex items-center justify-between gap-3">
                <Button asChild variant="ghost" size="sm" className="h-8 px-2.5 gap-2 text-muted-foreground font-bold uppercase tracking-widest -ml-2 rounded-lg transition-all cursor-pointer">
                    <Link className="cursor-pointer" href="/reviewer/reviews">
                        <ChevronLeft className="w-4 h-4" /> Back to My Assignments
                    </Link>
                </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-start">
                {/* Left Column: Metadata (4 Cols) */}
                <div className="lg:col-span-4 space-y-3 sm:space-y-4">
                    <Card className="border-primary/5 shadow-vip overflow-hidden lg:sticky lg:top-24 rounded-xl py-0 gap-0 bg-white">
                        <CardHeader className="p-3 sm:p-4 bg-primary/5 border-b border-primary/10">
                            <div className="space-y-3">
                                <Badge className="h-6 px-2.5 text-badge font-bold tracking-wide bg-emerald-600 text-white border-none shadow-xs rounded-md uppercase w-fit">
                                    Assigned for Review
                                </Badge>
                                <CardTitle className="font-bold tracking-tight text-foreground leading-snug text-base sm:text-lg">
                                    {submission.title}
                                </CardTitle>
                                <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-caption font-medium text-muted-foreground">
                                    <div className="flex items-center gap-1.5 font-semibold text-primary">
                                        <Shield className="w-4 h-4" />
                                        <span>{submission.paperId}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <Clock className="w-4 h-4" />
                                        <span>{submission.submittedAt ? new Date(submission.submittedAt).toLocaleDateString() : 'Unknown Date'}</span>
                                    </div>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="p-3 sm:p-4 space-y-3 sm:space-y-4">
                            <div className="space-y-2 sm:space-y-3">
                                <h4 className="flex items-center gap-2 sm:gap-3 text-sm sm:text-base font-semibold">
                                    <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-primary" /> Abstract
                                </h4>
                                <p className="text-body-sm opacity-70 italic leading-relaxed">
                                    &quot;{submission.abstract || "No abstract provided."}&quot;
                                </p>
                            </div>

                            <Separator className="bg-primary/5" />

                            {submission.keywords && (
                                <div className="space-y-4">
                                    <h4 className="flex items-center gap-3">
                                        <Tag className="w-5 h-5" /> Keywords
                                    </h4>
                                    <div className="flex flex-wrap gap-2">
                                        {submission.keywords.split(',').map((k: string) => (
                                            <Badge key={k} variant="outline" className="h-auto py-1 px-3 text-badge font-semibold border-primary/10 bg-primary/5 text-primary rounded-lg">
                                                {k.trim()}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {user.role !== 'reviewer' && submission.coAuthors && submission.coAuthors.length > 0 && (
                                <div className="space-y-4 pt-4 border-t border-primary/5">
                                    <h4 className="flex items-center gap-3">
                                        <History className="w-5 h-5" /> Collaborating Authors
                                    </h4>
                                    <div className="space-y-3">
                                        {submission.coAuthors.map((author, idx: number) => (
                                            <div key={idx} className="p-4 bg-primary/5 border border-primary/10 rounded-xl space-y-1 shadow-sm">
                                                <p className="leading-none">{author.name}</p>
                                                <p className="opacity-60 truncate">{author.institution}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className="pt-4 2xl:pt-6">
                                {pdfUrl ? (
                                    <Button asChild className="w-full h-11 gap-2.5 font-bold uppercase tracking-wider shadow-md rounded-lg bg-primary hover:bg-primary/90 transition-all cursor-pointer text-white">
                                        <a href={getSecureUrl(pdfUrl)} download>
                                            <Download className="w-4 h-4" /> Download PDF
                                        </a>
                                    </Button>
                                ) : user.role !== 'reviewer' ? (
                                    <AdminPdfUpload
                                        submissionId={submission.id}
                                        currentUrl={getSecureUrl(pdfUrl)}
                                    />
                                ) : (
                                    <p className="text-sm text-muted-foreground">The verified reviewer PDF is not available for this assignment.</p>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="lg:col-span-8">
                    <Card className="border-border/50 shadow-sm overflow-hidden h-[60dvh] sm:h-[75dvh] lg:h-[calc(100dvh-140px)] min-h-[420px] lg:sticky lg:top-24 bg-muted/10">
                        <CardContent className="p-0 h-full flex flex-col">
                            {pdfUrl ? (
                                <div className="flex-1 h-full relative group">
                                    <PdfViewer
                                        pdfUrl={getSecureUrl(pdfUrl)}
                                        title={submission.title}
                                    />
                                    <div className="absolute inset-0 pointer-events-none ring-1 ring-inset ring-black/5" />
                                </div>
                            ) : (
                                <div className="flex-1 flex flex-col items-center justify-center p-20 text-center space-y-6">
                                    <div className="w-20 h-20 rounded-2xl bg-primary/5 flex items-center justify-center shadow-inner">
                                        <Shield className="w-10 h-10 text-primary/30" />
                                    </div>
                                    <div className="space-y-2">
                                        <h3>PDF Preview Unavailable</h3>
                                        <p className="opacity-60 max-w-xs mx-auto">
                                            The PDF version of this manuscript is not available yet.
                                        </p>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </section>
    );
}
