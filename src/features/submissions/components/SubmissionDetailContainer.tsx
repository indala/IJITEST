import {
    User,
    Mail,
    FileText,
    Download,
    CheckCircle,
    Shield,
    Globe,
    History,
    MessageSquare,
    ExternalLink,
    Tag,
    ChevronLeft,
    Calendar,
    Bookmark,
    ThumbsUp,
    ThumbsDown,
    AlertCircle,
    Clock
} from "lucide-react";
import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { getSecureUrl } from "@/lib/utils";
import type { ReviewWithReviewer, SubmissionUI } from "@/db/contracts";
import type { UserRole, SubmissionStatus } from "@/db/models";
import { PdfViewer } from "@/components/reviewer/PdfViewer";
import { ExpertiseDossier } from "@/features/profile/components/ExpertiseDossier";
import DeleteSubmissionButton from "@/features/submissions/components/DeleteSubmissionButton";
import AdminPdfUpload from "@/features/submissions/components/AdminPdfUpload";
import PublicationAssignment from "@/features/submissions/components/PublicationAssignment";
import RebrandPdfButton from "@/features/submissions/components/RebrandPdfButton";
import EditDoiModal from "@/features/submissions/components/EditDoiModal";
import { SubmissionTimeline } from "@/features/submissions/components/SubmissionTimeline";
import { BlindingVerificationPanel } from "@/features/submissions/components/BlindingVerificationPanel";
import { ReferenceExtractionPanel } from "@/features/submissions/components/ReferenceExtractionPanel";
import { SubmissionDecisionActions } from "@/features/submissions/components/SubmissionDecisionActions";
import { ProductionWorkspacePanel } from "@/features/production/components/ProductionWorkspacePanel";

interface SubmissionDetailContainerProps {
    role: Extract<UserRole, "admin" | "editor">;
    submission: SubmissionUI;
}

export default function SubmissionDetailContainer({ role, submission }: SubmissionDetailContainerProps) {
    const getStatusVariant = (status: SubmissionStatus) => {
        switch (status) {
            case 'submitted': return 'bg-indigo-500/10 text-indigo-600 border-none';
            case 'underReview': return 'bg-amber-500/10 text-amber-600 border-none';
            case 'accepted': return 'bg-purple-500/10 text-purple-600 border-none';
            case 'published': return 'bg-cyan-500/10 text-cyan-600 border-none';
            case 'rejected': return 'bg-rose-500/10 text-rose-600 border-none';
            case 'revisionRequested': return 'bg-orange-500/10 text-orange-600 border-none';
            default: return 'bg-muted text-muted-foreground border-none';
        }
    };

    const isPublished = submission.status === 'published';
    const isReviewStage = ['submitted', 'editorAssigned', 'underReview', 'revisionRequested'].includes(submission.status);
    const hasActiveArchive = isPublished && submission.volumeNumber && submission.issueNumber;
    const publicArchiveUrl = hasActiveArchive
        ? `/archives/volume${submission.volumeNumber}/issue${submission.issueNumber}/${submission.paperId}`
        : "/archives";

    return (
        <section className="space-y-3 sm:space-y-4 pb-8 sm:pb-12">
            {/* Breadcrumb / Top Bar */}
            <div className="flex items-center justify-between gap-3">
                <Button asChild variant="ghost" size="sm" className="h-8 gap-2 text-muted-foreground hover:text-primary font-semibold -ml-2 cursor-pointer">
                    <Link className="cursor-pointer" href={role === 'admin' ? "/admin/submissions" : "/editor/submissions"}>
                        <ChevronLeft className="w-4 h-4" /> Back to Submissions
                    </Link>
                </Button>
            </div>

            <Card className="border-border/50 shadow-sm sm:shadow-lg overflow-hidden bg-background py-0 gap-0 2xl:rounded-2xl">
                <CardHeader className="p-3 sm:p-4 lg:p-5 bg-muted/20 border-b border-border/50">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 sm:gap-4">
                        <div className="space-y-2.5 sm:space-y-4 max-w-2xl 2xl:max-w-4xl">
                            <div className="flex flex-wrap items-center gap-2">
                                <Badge className={`h-6 px-2.5 text-xs font-semibold whitespace-nowrap capitalize ${getStatusVariant(submission.status)} `}>
                                    {submission.status.replace(/([A-Z])/g, ' $1').replace('_', ' ')}
                                </Badge>
                                {submission.section && (
                                    <Badge variant="outline" className="h-6 px-2.5 text-xs font-semibold bg-primary/10 text-primary border-primary/20 flex items-center gap-1.5">
                                        <Bookmark className="w-3 h-3" />
                                        <span>{submission.section.title}</span>
                                        {submission.section.abbrev && <span className="opacity-60 font-mono text-meta">({submission.section.abbrev})</span>}
                                    </Badge>
                                )}
                            </div>
                            <h1 className="text-lg sm:text-2xl 2xl:text-3xl font-bold font-serif capitalize leading-snug">
                                {submission.title}
                            </h1>
                            <div className="flex flex-wrap items-center gap-3 sm:gap-6 2xl:gap-10 text-meta tracking-widest capitalize">
                                <div className="flex items-center gap-1.5 sm:gap-2 2xl:gap-4">
                                    <Calendar className="w-3.5 h-3.5 2xl:w-5 2xl:h-5 opacity-50" />
                                    <span>{submission.submittedAt ? new Date(submission.submittedAt).toLocaleDateString(undefined, { dateStyle: 'long' }) : 'Unknown Date'}</span>
                                </div>
                                <div className="flex items-center gap-1.5 sm:gap-2 2xl:gap-4 text-primary">
                                    <Shield className="w-3.5 h-3.5 2xl:w-5 2xl:h-5" />
                                    <span>{submission.paperId}</span>
                                </div>
                                {submission.keywords && (
                                    <div className="flex items-center gap-1.5 sm:gap-2 2xl:gap-4">
                                        <Tag className="w-3.5 h-3.5 2xl:w-6 2xl:h-6 opacity-50" />
                                        <span className="truncate max-w-[200px] 2xl:max-w-md">{submission.keywords}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="flex flex-col gap-2 2xl:gap-4 shrink-0">
                            {submission.filePath && (
                                <Button asChild className="h-9 px-4 gap-2 bg-primary text-white font-semibold capitalize rounded-lg shadow-sm hover:opacity-90 transition-all cursor-pointer">
                                    <a href={getSecureUrl(submission.filePath)} download>
                                        <Download className="w-4 h-4 2xl:w-6 2xl:h-6" /> Download manuscript
                                    </a>
                                </Button>
                            )}
                            <p className="text-label font-semibold text-muted-foreground text-center tracking-widest opacity-60">Authored by {submission.authorName}</p>
                        </div>
                    </div>
                </CardHeader>

                <CardContent className="p-0">
                    <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-border/50">
                        {/* Main Content (8 cols) */}
                        <div className="lg:col-span-8 p-3 sm:p-4 lg:p-5 space-y-4 sm:space-y-5">
                            <div className="space-y-2 sm:space-y-3">
                                <div className="flex items-center gap-2 text-label font-semibold text-muted-foreground tracking-wider uppercase">
                                    <FileText className="w-3.5 h-3.5" /> Abstract
                                </div>
                                <div className="p-3 sm:p-4 bg-muted/5 rounded-xl border border-border/30">
                                    <p className="text-foreground leading-relaxed text-justify font-medium selection:bg-primary/20">
                                        {submission.abstract || "No abstract provided."}
                                    </p>
                                </div>
                            </div>

                            <BlindingVerificationPanel submissionId={submission.id} />
                            {isReviewStage && submission.latestVersion && (
                                <ReferenceExtractionPanel
                                    submissionId={submission.id}
                                    versionId={submission.latestVersion.id}
                                />
                            )}

                            {submission.pdfUrl && (
                                <div className="space-y-3 sm:space-y-4 pt-4 border-t border-border/30">
                                    <div className="flex items-center gap-2 text-label font-semibold text-muted-foreground tracking-wider uppercase">
                                        <Shield className="w-4 h-4" /> Manuscript Preview
                                    </div>
                                    <div className="rounded-2xl border border-border/50 overflow-hidden shadow-vip-hover h-[60vh] sm:h-[75vh] lg:h-screen min-h-[420px] bg-muted/10 relative group">
                                        <PdfViewer
                                            pdfUrl={getSecureUrl(submission.pdfUrl)}
                                            title={submission.title}
                                        />
                                        <div className="absolute inset-0 pointer-events-none ring-1 ring-inset ring-black/5" />
                                    </div>
                                </div>
                            )}

                            {submission.status !== 'submitted' && (
                                <div className="space-y-3 pt-4 border-t border-border/30">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <MessageSquare className="w-3.5 h-3.5 text-primary/60" />
                                            <span className="text-label font-semibold text-muted-foreground tracking-wider uppercase">Peer Reviews</span>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 gap-3">
                                        {(() => {
                                            const completedReviews = (submission.allReviews ?? []).filter(
                                                (r: ReviewWithReviewer) => r.status === 'completed'
                                            );
                                            if (completedReviews.length === 0) {
                                                return (
                                                    <div className="p-6 text-center bg-muted/10 rounded-xl border border-dashed border-border/60 flex flex-col items-center gap-2">
                                                        <History className="w-7 h-7 text-muted-foreground/30" />
                                                        <p className="text-caption font-medium text-muted-foreground">Awaiting peer reviews</p>
                                                    </div>
                                                );
                                            }
                                            const reviewerNumberById = new Map<string, number>();
                                            let nextReviewerNum = 1;
                                            return completedReviews.map((r) => {
                                                const key = r.reviewerId || String(r.id);
                                                if (!reviewerNumberById.has(key)) {
                                                    reviewerNumberById.set(key, nextReviewerNum++);
                                                }
                                                const reviewerNum = reviewerNumberById.get(key)!;
                                                return (
                                                    <Card key={r.id} className="border-border/60 shadow-none bg-muted/5 overflow-hidden py-0 gap-0">
                                                        <CardHeader className="p-3 sm:p-3.5 bg-muted/20 border-b border-border/40 flex flex-row items-center justify-between">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <Badge variant="outline" className="h-5 px-2 text-xs font-semibold bg-background border-border text-primary">
                                                                    Reviewer {reviewerNum}
                                                                </Badge>
                                                                <Badge variant="outline" className="h-5 px-2 text-badge font-medium border-border/60">
                                                                    Round {r.reviewRound || 1}
                                                                </Badge>
                                                                <span className="text-caption font-medium text-muted-foreground">
                                                                    {r.reviewer?.profile?.fullName || "Assigned Reviewer"}
                                                                </span>
                                                            </div>
                                                            <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                                                        </CardHeader>
                                                        <CardContent className="p-3 sm:p-3.5">
                                                            <p className="text-caption text-foreground/85 leading-relaxed whitespace-pre-wrap">
                                                                &quot;{r.review?.commentsToAuthor || "No comments provided."}&quot;
                                                            </p>
                                                        </CardContent>
                                                    </Card>
                                                );
                                            });
                                        })()}
                                    </div>
                                </div>
                            )}

                            {/* Chronological Submission Event Log & Timeline */}
                            <div className="pt-6 border-t border-border/30">
                                <SubmissionTimeline submissionId={submission.id} />
                            </div>
                        </div>

                        {/* Sidebar (4 cols) */}
                        <div className="lg:col-span-4 p-3.5 sm:p-4 lg:p-5 bg-muted/20 space-y-5">
                            <div className="space-y-3">
                                <h3 className="font-semibold text-muted-foreground tracking-wider uppercase text-xs">Author Details</h3>
                                <Card className="border-border/50 shadow-sm bg-background 2xl:rounded-3xl">
                                    <CardContent className="p-3.5 sm:p-5 space-y-3 sm:space-y-4 2xl:space-y-8">
                                        <div className="flex items-start gap-3 2xl:gap-6">
                                            <div className="w-8 h-8 2xl:w-14 2xl:h-14 rounded-lg 2xl:rounded-2xl bg-primary/5 flex items-center justify-center shrink-0">
                                                <User className="w-4 h-4 2xl:w-8 2xl:h-8 text-primary" />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-label font-semibold tracking-widest text-muted-foreground opacity-60 mb-0.5 uppercase">Corresponding Author</p>
                                                <p className="font-semibold text-label text-foreground tracking-wider">{submission.authorName}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-start gap-3 2xl:gap-6">
                                            <div className="w-8 h-8 2xl:w-14 2xl:h-14 rounded-lg 2xl:rounded-2xl bg-primary/5 flex items-center justify-center shrink-0">
                                                <Mail className="w-4 h-4 2xl:w-8 2xl:h-8 text-primary" />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-label font-semibold tracking-widest text-muted-foreground opacity-60 mb-0.5 uppercase">Email Address</p>
                                                <p className="font-semibold text-label text-foreground tracking-wider truncate">{submission.authorEmail}</p>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>

                                {submission.correspondingAuthor?.profile?.bio && (
                                    <ExpertiseDossier bio={submission.correspondingAuthor.profile.bio} />
                                )}

                                {submission.coAuthors && submission.coAuthors.length > 0 && (
                                    <div className="space-y-3 pt-2">
                                        <h4 className="font-semibold text-muted-foreground tracking-wider uppercase text-xs">Co-Authors</h4>
                                        <div className="space-y-2">
                                            {submission.coAuthors.filter((a) => !a.isCorresponding).map((author, idx: number) => (
                                                <div key={idx} className="p-3 bg-card border border-border/60 rounded-lg space-y-0.5">
                                                    <div className="flex items-center justify-between">
                                                        <p className="font-semibold text-label text-foreground tracking-wider">{author.name}</p>
                                                        <span className="text-label font-semibold text-primary/30 uppercase tracking-wider">CO-AUTH {idx + 1}</span>
                                                    </div>
                                                    <p className="text-caption font-medium text-muted-foreground truncate">{author.institution}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {submission.reviewerSuggestions && submission.reviewerSuggestions.length > 0 && (
                                    <div className="space-y-3 pt-2">
                                        <h4 className="font-semibold text-muted-foreground tracking-[0.2em] opacity-60 uppercase">Author Reviewer Preferences</h4>
                                        <div className="space-y-2">
                                            {submission.reviewerSuggestions.map((sug, idx) => (
                                                <div
                                                    key={idx}
                                                    className={`p-3 rounded-xl border space-y-1.5 shadow-2xs ${sug.type === 'opposed'
                                                            ? 'bg-rose-500/5 border-rose-300 text-rose-700'
                                                            : 'bg-emerald-500/5 border-emerald-300 text-emerald-700'
                                                        } `}
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center gap-1.5 font-bold text-body-sm">
                                                            {sug.type === 'opposed' ? <ThumbsDown className="w-3.5 h-3.5 text-rose-600" /> : <ThumbsUp className="w-3.5 h-3.5 text-emerald-600" />}
                                                            <span>{sug.givenName} {sug.familyName || ""}</span>
                                                        </div>
                                                        <span className={`text-label font-black uppercase tracking-wider px-1.5 py-0.5 rounded ${sug.type === 'opposed' ? 'bg-rose-500/10 text-rose-600' : 'bg-emerald-500/10 text-emerald-600'
                                                            } `}>
                                                            {sug.type === 'opposed' ? 'Opposed' : 'Preferred'}
                                                        </span>
                                                    </div>
                                                    <p className="text-caption text-muted-foreground truncate m-0">{sug.email} {sug.affiliation ? `• ${sug.affiliation}` : ''}</p>
                                                    {sug.suggestionReason && (
                                                        <p className="text-caption italic text-muted-foreground m-0 border-t border-border/30 pt-1">
                                                            &quot;{sug.suggestionReason}&quot;
                                                        </p>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <Separator className="bg-border/50" />

                            <div className="space-y-3">
                                <div className="flex flex-col gap-1">
                                    <h3 className="font-semibold text-muted-foreground uppercase tracking-[0.2em] opacity-60">Galley & PDF Production</h3>
                                    <p className="text-label font-semibold text-muted-foreground/40 leading-relaxed uppercase tracking-widest">
                                        Manage publication layout proof, DOCX conversion, and PDF assets.
                                    </p>
                                </div>
                                <div className="space-y-3">
                                    <Card className="border-primary/10 shadow-sm bg-card/50 overflow-hidden py-0">
                                        <CardContent className="p-3 sm:p-4 space-y-3.5">
                                            <AdminPdfUpload submissionId={submission.id} currentUrl={getSecureUrl(submission.pdfUrl)} />

                                            {submission.pdfUrl ? (
                                                <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-500/3 border border-emerald-500/10 transition-all">
                                                    <div className="relative">
                                                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping absolute inset-0" />
                                                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 relative" />
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="text-label font-semibold text-emerald-600 uppercase tracking-widest">Galley Proof Ready</span>
                                                        <span className="text-label font-semibold text-emerald-600/50 uppercase tracking-wider">PDF Available for Review & Publishing</span>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-500/5 border border-amber-500/10">
                                                    <div className="w-2.5 h-2.5 rounded-full bg-amber-500 opacity-60" />
                                                    <div className="flex flex-col">
                                                        <span className="text-label font-semibold text-amber-600 uppercase tracking-widest">No PDF Available</span>
                                                        <span className="text-label font-semibold text-amber-600/50 uppercase tracking-wider">Convert from DOCX or upload PDF proof</span>
                                                    </div>
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>
                                </div>
                            </div>

                            <Separator className="bg-border/50" />

                            <div className="space-y-3">
                                <h3 className="font-semibold text-muted-foreground tracking-wider uppercase text-xs">Editorial Decision</h3>
                                <div className="space-y-3">
                                    {submission.status === 'submitted' && (
                                        <div className="space-y-3">
                                            <div className="p-4 bg-orange-500/5 border border-orange-500/20 rounded-xl space-y-2">
                                                <p className="text-label font-semibold text-orange-600 tracking-widest">Initial Assessment</p>
                                                <p className="font-medium text-orange-600/70">Manuscript is ready for reviewer assignment.</p>
                                            </div>
                                            <Button asChild className="w-full h-9 gap-2 bg-orange-600 hover:bg-orange-700 text-white font-semibold rounded-lg shadow-sm cursor-pointer">
                                                <Link className="cursor-pointer" href={role === 'admin' ? `/admin/reviews?assign=${submission.id}` : `/editor/reviews?assign=${submission.id}`}>
                                                    Assign to Reviewer
                                                </Link>
                                            </Button>
                                        </div>
                                    )}

                                    {submission.status === 'underReview' && (
                                        <div className="grid grid-cols-1 gap-2 2xl:gap-4">
                                            <SubmissionDecisionActions
                                                submissionId={submission.id}
                                                paperId={submission.paperId}
                                                paperTitle={submission.title}
                                                status={submission.status}
                                                paymentStatus={submission.payment?.status ?? null}
                                                canWaive={role === "admin"}
                                            />
                                        </div>
                                    )}

                                    {['accepted', 'published'].includes(submission.status) && (
                                        <div className="space-y-4">
                                            <div className="p-6 bg-emerald-500/5 border border-emerald-500/20 rounded-xl text-center space-y-3">
                                                <div className="w-10 h-10 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-center mx-auto">
                                                    <CheckCircle className="w-5 h-5 text-emerald-600" />
                                                </div>
                                                <div className="space-y-1">
                                                    <p className="text-label font-semibold text-emerald-600 tracking-widest">Editorial decision: Accepted</p>
                                                    {role === "admin" && (
                                                        <p className="text-label font-medium text-muted-foreground tracking-widest">
                                                            {submission.payment?.status === 'verified'
                                                                ? 'Financial clearance verified'
                                                                : submission.payment?.status === 'paid'
                                                                    ? 'Payment received; verification pending'
                                                                    : submission.payment?.status === 'waived'
                                                                        ? 'APC waived'
                                                                        : submission.payment?.status === 'failed'
                                                                            ? 'Payment failed; finance action required'
                                                                            : submission.payment?.status === 'pending'
                                                                                ? 'APC invoice issued; payment pending'
                                                                                : 'No APC invoice recorded'}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                            <SubmissionDecisionActions
                                                submissionId={submission.id}
                                                paperId={submission.paperId}
                                                paperTitle={submission.title}
                                                status={submission.status}
                                                paymentStatus={submission.payment?.status ?? null}
                                                canWaive={role === "admin"}
                                            />
                                        </div>
                                    )}

                                    {submission.status === 'published' && (
                                        <div className="space-y-4">
                                            {role === 'admin' && submission.payment && !['paid', 'verified', 'waived'].includes(submission.payment.status) && (
                                                <Card className="bg-amber-500/10 border-amber-500/20 rounded-xl">
                                                    <CardContent className="p-4 space-y-3">
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-caption font-semibold text-amber-800 uppercase tracking-wider">APC Fee: Pending</span>
                                                            <span className="text-badge font-mono bg-amber-500/20 text-amber-900 px-2 py-0.5 rounded font-bold">
                                                                {submission.payment.currency} {submission.payment.amount}
                                                            </span>
                                                        </div>
                                                        <p className="text-caption text-muted-foreground">
                                                            This manuscript was published with fee pending. You can waive the fee:
                                                        </p>
                                                        <SubmissionDecisionActions
                                                            submissionId={submission.id}
                                                            paperId={submission.paperId}
                                                            paperTitle={submission.title}
                                                            status={submission.status}
                                                            paymentStatus={submission.payment.status}
                                                            canWaive={role === "admin"}
                                                        />
                                                    </CardContent>
                                                </Card>
                                            )}
                                            <Card className="bg-emerald-950 text-white border-none overflow-hidden rounded-xl shadow-2xl py-0">
                                                <CardContent className="p-4 sm:p-5 space-y-3.5 relative">
                                                    <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-400 opacity-10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
                                                    <div className="flex items-center gap-4">
                                                        <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center shrink-0 border border-white/10">
                                                            <Globe className="w-5 h-5 text-emerald-400" />
                                                        </div>
                                                        <div className="space-y-0.5">
                                                            <p className="text-label font-semibold text-emerald-400 tracking-widest">Published</p>
                                                            <h3 className="font-semibold tracking-wider text-white">Archive Details</h3>
                                                        </div>
                                                    </div>
                                                    <Separator className="bg-white/10" />
                                                    <div className="space-y-3">
                                                        <div className="flex items-center justify-between">
                                                            <p className="text-label font-semibold text-white/40 tracking-widest uppercase">Issue</p>
                                                            <p className="font-semibold text-white">
                                                                {submission.volumeNumber && `Vol ${submission.volumeNumber}, Issue ${submission.issueNumber}`}
                                                                {submission.startPage && `, pp. ${submission.startPage}-${submission.endPage}`}
                                                            </p>
                                                        </div>
                                                        <div className="flex items-center justify-between pt-2 border-t border-white/10">
                                                            <div className="space-y-0.5 max-w-[65%]">
                                                                <div className="flex items-center gap-1.5">
                                                                    <p className="text-label font-semibold text-white/40 tracking-widest uppercase">DOI Allocation</p>
                                                                    {submission.publication?.doiProvider === 'zenodo' && (
                                                                        <span className="text-badge px-1.5 py-0.2 rounded font-bold uppercase tracking-wider bg-sky-500/20 text-sky-300 border border-sky-500/30">Zenodo</span>
                                                                    )}
                                                                    {submission.publication?.doiProvider === 'crossref' && (
                                                                        <span className="text-badge px-1.5 py-0.2 rounded font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">CrossRef</span>
                                                                    )}
                                                                    {submission.publication?.doiProvider === 'custom' && (
                                                                        <span className="text-badge px-1.5 py-0.2 rounded font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/30">Custom</span>
                                                                    )}
                                                                </div>
                                                                <p className="text-meta font-mono font-medium text-emerald-300 break-all">
                                                                    {(submission.publication?.doiProvider === 'zenodo' ? (submission.publication?.zenodoDoi || submission.doi) : (submission.publication?.doi || submission.doi)) || <span className="text-white/40 italic font-sans text-caption">Unassigned (No DOI)</span>}
                                                                </p>
                                                                {submission.publication?.doiProvider === 'crossref' && (submission.publication?.doi || submission.doi) && (
                                                                    <div className="flex items-center gap-1.5 pt-0.5">
                                                                        {submission.publication.doiRegistrationStatus === 'registered' && (
                                                                            <span className="text-badge px-1.5 py-0.2 rounded font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 flex items-center gap-1">
                                                                                <CheckCircle className="w-2.5 h-2.5 text-emerald-400" /> Live on CrossRef
                                                                            </span>
                                                                        )}
                                                                        {submission.publication.doiRegistrationStatus === 'pending' && (
                                                                            <span className="text-badge px-1.5 py-0.2 rounded font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 flex items-center gap-1" title={submission.publication.doiRegistrationBatchId ? `Batch ID: ${submission.publication.doiRegistrationBatchId}` : undefined}>
                                                                                <Clock className="w-2.5 h-2.5 text-amber-400" /> Pending CrossRef
                                                                            </span>
                                                                        )}
                                                                        {submission.publication.doiRegistrationStatus === 'failed' && (
                                                                            <span className="text-badge px-1.5 py-0.2 rounded font-bold uppercase tracking-wider bg-rose-500/20 text-rose-300 flex items-center gap-1">
                                                                                <AlertCircle className="w-2.5 h-2.5 text-rose-400" /> Crossref Rejected
                                                                            </span>
                                                                        )}
                                                                        {(!submission.publication.doiRegistrationStatus || submission.publication.doiRegistrationStatus === 'none') && (
                                                                            <span className="text-badge px-1.5 py-0.2 rounded font-bold uppercase tracking-wider bg-white/10 text-white/60">
                                                                                Unregistered
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                            {role === 'admin' && (
                                                                <EditDoiModal
                                                                    submissionId={submission.id}
                                                                    paperId={submission.paperId}
                                                                    volumeNumber={submission.volumeNumber || submission.issue?.volumeNumber}
                                                                    year={submission.issue?.year}
                                                                    currentDoi={submission.publication?.doi || submission.doi}
                                                                    currentProvider={submission.publication?.doiProvider}
                                                                    zenodoDoi={submission.publication?.zenodoDoi}
                                                                    zenodoStatus={submission.publication?.zenodoStatus}
                                                                    doiRegistrationStatus={submission.publication?.doiRegistrationStatus}
                                                                    doiRegistrationBatchId={submission.publication?.doiRegistrationBatchId}
                                                                    zenodoRecordUrl={
                                                                        submission.publication?.zenodoRecordUrl ||
                                                                        (submission.publication?.zenodoRecordId
                                                                            ? `https://zenodo.org/records/${submission.publication.zenodoRecordId}`
                                                                            : undefined)
                                                                    }
                                                                />
                                                            )}
                                                        </div>
                                                        <Button asChild variant="ghost" className="w-full h-9 gap-2 bg-white/5 hover:bg-white/10 text-white font-semibold border border-white/10 rounded-lg cursor-pointer">
                                                            <Link className="cursor-pointer" href={publicArchiveUrl}>
                                                                <ExternalLink className="w-3.5 h-3.5" /> View Public Archive
                                                            </Link>
                                                        </Button>
                                                        {submission.doi && (
                                                            <Button asChild variant="ghost" className="w-full h-9 gap-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/20 rounded-lg cursor-pointer">
                                                                <a href={`/api/export/crossref/${submission.paperId}`} download={`crossref-${submission.paperId}.xml`}>
                                                                    <Download className="w-3.5 h-3.5" /> Export CrossRef XML
                                                                </a>
                                                            </Button>
                                                        )}
                                                        <div className="grid grid-cols-2 gap-2">
                                                            <Button asChild variant="ghost" className="h-9 gap-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 font-semibold tracking-widest border border-blue-500/20 rounded-xl cursor-pointer">
                                                                <a href={`/api/export/jats/${submission.paperId}`} download={`jats-${submission.paperId}.xml`}>
                                                                    <Download className="w-3 h-3" /> JATS XML
                                                                </a>
                                                            </Button>
                                                            <Button asChild variant="ghost" className="h-9 gap-1.5 bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 font-semibold tracking-widest border border-purple-500/20 rounded-xl cursor-pointer">
                                                                <a href={`/api/export/pubmed/${submission.paperId}`} download={`pubmed-${submission.paperId}.xml`}>
                                                                    <Download className="w-3 h-3" /> PubMed XML
                                                                </a>
                                                            </Button>
                                                        </div>
                                                        <div className="grid grid-cols-2 gap-2">
                                                            <Button asChild variant="ghost" className="h-9 gap-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 font-semibold tracking-widest border border-amber-500/20 rounded-xl cursor-pointer">
                                                                <a href={`/api/export/doaj/${submission.paperId}`} download={`doaj-${submission.paperId}.xml`}>
                                                                    <Download className="w-3 h-3" /> DOAJ 0.2 XML
                                                                </a>
                                                            </Button>
                                                            <Button asChild variant="ghost" className="h-9 gap-1.5 bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 font-semibold tracking-widest border border-sky-500/20 rounded-xl cursor-pointer">
                                                                <a href={`/api/export/ici/${submission.paperId}`} download={`ici-${submission.paperId}.xml`}>
                                                                    <Download className="w-3 h-3" /> ICI XML
                                                                </a>
                                                            </Button>
                                                        </div>
                                                        {role === 'admin' && <RebrandPdfButton submissionId={submission.id} />}
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        </div>
                                    )}

                                    {(submission.status === 'accepted' || submission.status === 'published') && (
                                        <ProductionWorkspacePanel
                                            submissionId={submission.id}
                                            submissionStatus={submission.status}
                                            role={role}
                                        />
                                    )}

                                    {submission.status === 'accepted' && (!submission.payment || ['paid', 'verified', 'waived'].includes(submission.payment.status)) && (
                                        <div className="space-y-4">
                                            {role === 'admin' ? (
                                                <div className="p-6 bg-emerald-500/5 border border-emerald-500/20 rounded-xl space-y-6">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-10 h-10 bg-white border border-emerald-100 rounded-xl flex items-center justify-center shrink-0">
                                                            <CheckCircle className="w-5 h-5 text-emerald-600" />
                                                        </div>
                                                        <div className="space-y-0.5">
                                                            <p className="text-label font-semibold text-emerald-600 tracking-widest">Ready for Indexing</p>
                                                            <p className="text-caption font-medium text-muted-foreground">Payment Verified / Waived</p>
                                                        </div>
                                                    </div>

                                                    <PublicationAssignment
                                                        submissionId={submission.id}
                                                        currentIssueId={submission.issueId ?? null}
                                                        paperId={submission.paperId}
                                                        volumeNumber={submission.volumeNumber || submission.issue?.volumeNumber}
                                                        year={submission.issue?.year}
                                                    />
                                                </div>
                                            ) : (
                                                <div className="p-6 bg-emerald-500/5 border border-emerald-500/20 rounded-xl space-y-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-10 h-10 bg-white border border-emerald-100 rounded-xl flex items-center justify-center shrink-0">
                                                            <CheckCircle className="w-5 h-5 text-emerald-600" />
                                                        </div>
                                                        <div className="space-y-0.5">
                                                            <p className="text-label font-semibold text-emerald-600 tracking-widest">Ready for Indexing</p>
                                                            <p className="text-caption font-medium text-muted-foreground">Payment Verified / Waived</p>
                                                        </div>
                                                    </div>
                                                    <p className="text-label text-primary leading-relaxed pl-1 border-l-2 border-primary/20">
                                                        {"This manuscript is awaiting administrative assignment and publication in a journal volume/issue."}
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    <div className="pt-4 mt-6 border-t border-border/50">
                                        {!['paid', 'verified', 'waived'].includes(submission.payment?.status || '') && submission.status !== 'published' ? (
                                            <DeleteSubmissionButton submissionId={submission.id} status={submission.status} variant="full" />
                                        ) : (
                                            <div className="bg-muted p-4 rounded-xl border border-border/50 text-label text-muted-foreground/60 font-semibold tracking-widest text-center">
                                                Records Locked (Archived)
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </section>
    );
}
