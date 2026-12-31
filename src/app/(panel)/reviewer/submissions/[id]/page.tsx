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
    ChevronLeft,
    Paperclip,
    Calendar,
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
import { SubmitReviewDialog } from "@/features/reviews/components/SubmitReviewDialog";
import { getSecureUrl } from "@/lib/utils";
import { type SubmissionIdParam } from "@/db/types";

export async function generateMetadata(): Promise<Metadata> {
    return {
        title: 'Manuscript Review',
        description: 'Reviewer workspace for evaluating assigned IJITEST manuscripts.',
    };
}

function AccessRestrictedView({ message }: { message?: string }) {
    return (
        <div className="flex flex-col items-center justify-center min-h-[55vh] p-6 text-center">
            <div className="w-16 h-16 rounded-xl bg-rose-500/10 flex items-center justify-center mb-5">
                <Lock className="w-8 h-8 text-rose-600" />
            </div>
            <h2 className="mb-2">Access Restricted</h2>
            <p className="text-caption text-muted-foreground max-w-sm mb-6">
                {message || "This manuscript is not currently assigned to you for review."}
            </p>
            <Button asChild variant="outline" className="h-9 px-4 gap-2 font-semibold rounded-lg cursor-pointer">
                <Link className="cursor-pointer" href="/reviewer/reviews">
                    <ArrowLeft className="w-4 h-4" /> Back to Assignments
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

    if (!user || (user.role !== 'reviewer' && user.role !== 'admin' && user.role !== 'editor')) {
        redirect('/login');
    }

    if (isNaN(id)) return notFound();

    const response = await getSubmissionById(id);
    if (!response.success) {
        if (response.error?.startsWith("Unauthorized access")) {
            return (
                <AccessRestrictedView message="This manuscript is not currently available for review. Make sure you have accepted the invitation, the review deadline has not passed, and you are assigned to the latest version." />
            );
        }
        return notFound();
    }
    if (!response.data) return notFound();

    const submission = response.data;
    const versionFiles = submission.latestVersion?.files ?? [];
    const reviewerPdf = versionFiles.find((file) => file.fileType === 'reviewerPdf');
    const supplementaryFiles = versionFiles.filter((file) => file.fileType === 'supplementary');
    const pdfUrl = user.role === 'reviewer' ? reviewerPdf?.fileUrl || '' : submission.pdfUrl;

    // Verify assignment for reviewers
    const myAssignment = user.role === 'reviewer'
        ? submission.reviewAssignments?.find((assignment) => assignment.reviewerId === user.id)
        : undefined;

    if (user.role === 'reviewer' && !myAssignment) {
        return <AccessRestrictedView />;
    }

    const canSubmitReview = user.role === 'reviewer' && myAssignment?.status === 'accepted';

    return (
        <section className="space-y-3 pb-6">
            {/* Breadcrumb / Top Bar */}
            <div className="flex items-center justify-between gap-3">
                <Button asChild variant="ghost" size="sm" className="h-8 px-2 gap-1.5 text-muted-foreground font-semibold -ml-2 rounded-lg cursor-pointer">
                    <Link className="cursor-pointer" href="/reviewer/reviews">
                        <ChevronLeft className="w-4 h-4" /> Back to Assignments
                    </Link>
                </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-start">
                {/* Left Column: Metadata (4 Cols) */}
                <div className="lg:col-span-4 space-y-3">
                    <Card className="border-border/70 shadow-xs overflow-hidden lg:sticky lg:top-20 rounded-xl py-0 gap-0 bg-card">
                        <CardHeader className="p-3.5 sm:p-4 bg-muted/20 border-b border-border/60">
                            <div className="space-y-2.5">
                                <div className="flex flex-wrap items-center gap-2">
                                    <Badge className={`h-5 px-2 text-badge font-semibold border-none rounded-md capitalize ${
                                        myAssignment?.status === 'completed'
                                            ? 'bg-emerald-600 text-white'
                                            : 'bg-primary text-white'
                                    }`}>
                                        {myAssignment ? myAssignment.status.replace('_', ' ') : 'Blinded Review View'}
                                    </Badge>
                                    {myAssignment && (
                                        <Badge variant="outline" className="h-5 px-2 text-badge font-medium border-border/70 bg-background">
                                            Round {myAssignment.reviewRound || 1}
                                        </Badge>
                                    )}
                                </div>
                                <CardTitle className="font-semibold tracking-tight text-foreground leading-snug text-base sm:text-lg">
                                    {submission.title}
                                </CardTitle>
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-caption font-medium text-muted-foreground">
                                    <div className="flex items-center gap-1.5 font-mono font-semibold text-primary">
                                        <Shield className="w-3.5 h-3.5" />
                                        <span>{submission.paperId}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <Clock className="w-3.5 h-3.5" />
                                        <span>Submitted {submission.submittedAt ? new Date(submission.submittedAt).toLocaleDateString() : 'N/A'}</span>
                                    </div>
                                    {myAssignment?.deadline && (
                                        <div className="flex items-center gap-1.5 text-amber-700 font-semibold">
                                            <Calendar className="w-3.5 h-3.5" />
                                            <span>Due {new Date(myAssignment.deadline).toLocaleDateString()}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="p-3.5 sm:p-4 space-y-3.5">
                            <div className="space-y-1.5">
                                <h4 className="flex items-center gap-2 text-sm font-semibold">
                                    <FileText className="w-4 h-4 text-primary" /> Abstract
                                </h4>
                                <p className="text-body-sm text-muted-foreground leading-relaxed">
                                    {submission.abstract || "No abstract provided."}
                                </p>
                            </div>

                            {submission.keywords && (
                                <>
                                    <Separator className="bg-border/60" />
                                    <div className="space-y-2">
                                        <h4 className="flex items-center gap-2 text-sm font-semibold">
                                            <Tag className="w-4 h-4 text-primary" /> Keywords
                                        </h4>
                                        <div className="flex flex-wrap gap-1.5">
                                            {submission.keywords.split(',').map((k: string) => (
                                                <Badge key={k.trim()} variant="outline" className="h-auto py-0.5 px-2.5 text-badge font-medium border-border/70 bg-muted/40 text-foreground rounded-md">
                                                    {k.trim()}
                                                </Badge>
                                            ))}
                                        </div>
                                    </div>
                                </>
                            )}

                            {supplementaryFiles.length > 0 && (
                                <>
                                    <Separator className="bg-border/60" />
                                    <div className="space-y-2">
                                        <h4 className="flex items-center gap-2 text-sm font-semibold">
                                            <Paperclip className="w-4 h-4 text-primary" /> Supplementary Files
                                        </h4>
                                        <div className="space-y-1.5">
                                            {supplementaryFiles.map((file, idx) => (
                                                <a
                                                    key={file.id}
                                                    href={getSecureUrl(file.fileUrl)}
                                                    download
                                                    className="flex items-center justify-between gap-2 p-2 rounded-lg border border-border/60 bg-muted/20 hover:bg-muted/40 transition-colors text-caption font-medium text-foreground"
                                                >
                                                    <span className="truncate">Supplementary File {idx + 1}</span>
                                                    <Download className="w-3.5 h-3.5 shrink-0 text-primary" />
                                                </a>
                                            ))}
                                        </div>
                                    </div>
                                </>
                            )}

                            {user.role !== 'reviewer' && submission.coAuthors && submission.coAuthors.length > 0 && (
                                <>
                                    <Separator className="bg-border/60" />
                                    <div className="space-y-2">
                                        <h4 className="flex items-center gap-2 text-sm font-semibold">
                                            <History className="w-4 h-4 text-primary" /> Co-Authors
                                        </h4>
                                        <div className="space-y-2">
                                            {submission.coAuthors.map((author, idx: number) => (
                                                <div key={idx} className="p-2.5 bg-muted/30 border border-border/60 rounded-lg space-y-0.5">
                                                    <p className="text-body-sm font-medium leading-none">{author.name}</p>
                                                    <p className="text-caption text-muted-foreground truncate">{author.institution}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </>
                            )}

                            <div className="space-y-2 pt-2 border-t border-border/60">
                                {pdfUrl ? (
                                    <Button asChild variant={canSubmitReview ? "outline" : "default"} className="w-full h-9 gap-2 font-semibold rounded-lg cursor-pointer">
                                        <a href={getSecureUrl(pdfUrl)} download>
                                            <Download className="w-4 h-4" /> Download Blinded PDF
                                        </a>
                                    </Button>
                                ) : user.role !== 'reviewer' ? (
                                    <AdminPdfUpload
                                        submissionId={submission.id}
                                        currentUrl={getSecureUrl(pdfUrl)}
                                    />
                                ) : (
                                    <p className="text-caption text-muted-foreground">
                                        The blinded reviewer PDF is not available yet for this assignment.
                                    </p>
                                )}

                                {canSubmitReview && myAssignment && (
                                    <SubmitReviewDialog
                                        assignmentId={myAssignment.id}
                                        paperId={submission.paperId}
                                    />
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="lg:col-span-8">
                    <Card className="border-border/70 shadow-xs overflow-hidden h-[60dvh] sm:h-[75dvh] lg:h-[calc(100dvh-130px)] min-h-[420px] lg:sticky lg:top-20 bg-muted/10 py-0 gap-0">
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
                                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
                                    <div className="w-14 h-14 rounded-xl bg-primary/5 flex items-center justify-center">
                                        <Shield className="w-7 h-7 text-primary/40" />
                                    </div>
                                    <div className="space-y-1">
                                        <h3 className="font-semibold">PDF Preview Unavailable</h3>
                                        <p className="text-caption text-muted-foreground max-w-xs mx-auto">
                                            The blinded reviewer PDF for this manuscript is not available yet.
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
