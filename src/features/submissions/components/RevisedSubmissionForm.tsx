'use client';

import { useState, useTransition } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
    Search,
    Upload,
    FileText,
    CheckCircle2,
    Loader2,
    RefreshCw,
    KeyRound
} from 'lucide-react';
import { toast } from "sonner";
import Link from 'next/link';
import {
    initiateRevisionVerification,
    requestRevisionVerification,
    verifyManuscriptForRevision,
    submitPublicRevision,
    type ManuscriptVerificationResult
} from "@/actions/submit-multimode";

export default function RevisedSubmissionForm() {
    const [paperId, setPaperId] = useState("");
    const [authorEmail, setAuthorEmail] = useState("");
    const [verificationCode, setVerificationCode] = useState("");
    const [codeSent, setCodeSent] = useState(false);
    const [differentSessionEmail, setDifferentSessionEmail] = useState<string | null>(null);
    const [verifiedViaSession, setVerifiedViaSession] = useState(false);
    const [stepOneError, setStepOneError] = useState<string | null>(null);
    const [isRequestingCode, startRequestCodeTransition] = useTransition();
    const [isVerifying, startVerifyTransition] = useTransition();
    const [verifiedPaper, setVerifiedPaper] = useState<ManuscriptVerificationResult | null>(null);

    // Form inputs
    const [manuscriptFile, setManuscriptFile] = useState<File | null>(null);
    const [rebuttalFile, setRebuttalFile] = useState<File | null>(null);
    const [changelog, setChangelog] = useState("");
    const [isSubmitting, startSubmitTransition] = useTransition();
    const [submissionSuccess, setSubmissionSuccess] = useState<{ paperId: string; version: number } | null>(null);

    const handleResendCode = () => {
        if (!paperId.trim() || !authorEmail.trim()) {
            toast.error("Enter the Manuscript ID and corresponding author email first.");
            return;
        }
        setStepOneError(null);
        startRequestCodeTransition(async () => {
            const res = await requestRevisionVerification(paperId, authorEmail);
            if (!res.success) {
                setStepOneError(res.error);
                toast.error(res.error);
                return;
            }
            setCodeSent(true);
            setVerificationCode("");
            toast.success("Verification code sent to your registered corresponding author email.");
        });
    };

    const handleVerify = (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!paperId.trim() || !authorEmail.trim()) {
            toast.error("Enter both Manuscript ID and corresponding author email.");
            return;
        }

        setStepOneError(null);

        // Phase 1: Server decides based on stateful session whether OTP is required.
        if (!codeSent) {
            startVerifyTransition(async () => {
                const res = await initiateRevisionVerification(paperId, authorEmail);
                if (!res.success || !res.data) {
                    const msg = res.success ? "Verification returned no data." : res.error;
                    setVerifiedPaper(null);
                    setStepOneError(msg);
                    toast.error(msg);
                    return;
                }
                if (res.data.verified) {
                    setVerifiedViaSession(true);
                    setDifferentSessionEmail(null);
                    setVerifiedPaper(res.data.manuscript);
                    toast.success("Manuscript verified using your signed-in author session.");
                } else {
                    setVerifiedViaSession(false);
                    setDifferentSessionEmail(res.data.differentSessionEmail ?? null);
                    setCodeSent(true);
                    setVerificationCode("");
                    toast.success("Verification code sent to your registered corresponding author email.");
                }
            });
            return;
        }

        if (verificationCode.trim().length !== 6) {
            toast.error("Enter the 6-digit email verification code.");
            return;
        }

        startVerifyTransition(async () => {
            const res = await verifyManuscriptForRevision(paperId, authorEmail, verificationCode);
            if (!res.success) {
                setVerifiedPaper(null);
                setStepOneError(res.error);
                toast.error(res.error);
            } else if (res.data) {
                setVerifiedViaSession(false);
                setVerifiedPaper(res.data);
                toast.success("Manuscript verified for revision submission.");
            } else {
                setVerifiedPaper(null);
                setStepOneError("Verification returned no manuscript data.");
                toast.error("Verification returned no manuscript data.");
            }
        });
    };

    const handleReset = () => {
        setVerifiedPaper(null);
        setVerifiedViaSession(false);
        setDifferentSessionEmail(null);
        setStepOneError(null);
        setVerificationCode("");
        setCodeSent(false);
        setManuscriptFile(null);
        setRebuttalFile(null);
        setChangelog("");
        setSubmissionSuccess(null);
    };

    const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!verifiedPaper) return;

        if (!manuscriptFile) {
            toast.error("Please select your revised manuscript (.docx).");
            return;
        }

        const formData = new FormData();
        formData.append("paperId", verifiedPaper.paperId);
        formData.append("authorEmail", verifiedPaper.authorEmail);
        if (!verifiedViaSession && verificationCode) {
            formData.append("verificationCode", verificationCode);
        }
        formData.append("manuscript", manuscriptFile);
        formData.append("changelog", changelog);
        if (rebuttalFile) {
            formData.append("rebuttalFile", rebuttalFile);
        }

        startSubmitTransition(async () => {
            const res = await submitPublicRevision(formData);
            if (!res.success) {
                toast.error(res.error);
                if (/verification|credentials|eligible|status|code/i.test(res.error)) {
                    setVerifiedPaper(null);
                    setVerifiedViaSession(false);
                    setDifferentSessionEmail(null);
                    setCodeSent(false);
                    setVerificationCode("");
                }
            } else if (res.data) {
                toast.success("Revised manuscript submitted successfully!");
                setSubmissionSuccess(res.data);
            } else {
                toast.error("Revision submission returned no confirmation.");
            }
        });
    };

    if (submissionSuccess) {
        return (
            <Card className="border-border/70 shadow-sm bg-card overflow-hidden">
                <CardContent className="p-6 sm:p-10 text-center space-y-4">
                    <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto">
                        <CheckCircle2 className="w-8 h-8" />
                    </div>
                    <div className="space-y-1">
                        <h2 className="card-title-brand m-0 text-foreground">Revision Submitted Successfully</h2>
                        <p className="text-muted-foreground max-w-md mx-auto m-0">
                            Version {submissionSuccess.version} of manuscript <span className="font-mono font-bold text-foreground">{submissionSuccess.paperId}</span> has been received and queued for editorial re-evaluation.
                        </p>
                    </div>

                    <div className="pt-4 flex flex-wrap justify-center gap-3">
                        <Button asChild className="btn-primary">
                            <Link href={`/track?id=${submissionSuccess.paperId}`}>
                                Track Manuscript Status
                            </Link>
                        </Button>
                        <Button variant="outline" onClick={handleReset} className="cursor-pointer">
                            Submit Another Revision
                        </Button>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-6 sm:space-y-8">
            {/* Step 1: Verification */}
            <form onSubmit={handleVerify} className="space-y-4 bg-muted/20 p-4 sm:p-6 rounded-xl border border-border/60">
                <div className="space-y-1">
                    <h3 className="card-title-brand m-0">Step 1: Verify Manuscript</h3>
                    <p className="text-caption text-muted-foreground m-0">
                        Enter your Manuscript ID and registered corresponding author email to continue.
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="rev-paperId" className="form-label-brand">
                            Manuscript ID <span className="text-destructive">*</span>
                        </Label>
                        <Input
                            id="rev-paperId"
                            placeholder="e.g. IJITEST-2026-0042"
                            value={paperId}
                            onChange={(e) => {
                                setPaperId(e.target.value);
                                setCodeSent(false);
                                setStepOneError(null);
                                setVerificationCode("");
                            }}
                            readOnly={codeSent && !verifiedPaper}
                            disabled={isVerifying || isRequestingCode || !!verifiedPaper}
                            className="input-standard"
                            required
                        />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="rev-email" className="form-label-brand">
                            Corresponding Author Email <span className="text-destructive">*</span>
                        </Label>
                        <Input
                            id="rev-email"
                            type="email"
                            placeholder="author@university.edu"
                            value={authorEmail}
                            onChange={(e) => {
                                setAuthorEmail(e.target.value);
                                setCodeSent(false);
                                setStepOneError(null);
                                setVerificationCode("");
                            }}
                            readOnly={codeSent && !verifiedPaper}
                            disabled={isVerifying || isRequestingCode || !!verifiedPaper}
                            className="input-standard"
                            required
                        />
                    </div>
                </div>

                {!verifiedPaper ? (
                    <div className="space-y-3">
                        {codeSent && (
                            <div className="space-y-2 p-3.5 rounded-lg bg-muted/30 border border-border/60">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <Label htmlFor="rev-verification-code" className="form-label-brand">
                                        Email Verification Code
                                    </Label>
                                    <div className="flex items-center gap-3">
                                        <button
                                            type="button"
                                            onClick={handleResendCode}
                                            disabled={isRequestingCode || isVerifying}
                                            className="text-caption text-secondary hover:underline cursor-pointer disabled:opacity-50"
                                        >
                                            {isRequestingCode ? "Sending…" : "Resend code"}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setCodeSent(false);
                                                setDifferentSessionEmail(null);
                                                setVerificationCode("");
                                            }}
                                            disabled={isRequestingCode || isVerifying}
                                            className="text-caption text-muted-foreground hover:text-foreground hover:underline cursor-pointer disabled:opacity-50"
                                        >
                                            Change details
                                        </button>
                                    </div>
                                </div>
                                <div className="relative">
                                    <Input
                                        id="rev-verification-code"
                                        inputMode="numeric"
                                        autoComplete="one-time-code"
                                        autoFocus
                                        maxLength={6}
                                        placeholder="Enter 6-digit code sent to your email"
                                        value={verificationCode}
                                        onChange={(e) => {
                                            setStepOneError(null);
                                            setVerificationCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                                        }}
                                        disabled={isVerifying || isRequestingCode}
                                        className="input-standard pr-9 font-mono tracking-widest"
                                        required
                                    />
                                    <KeyRound className="w-4 h-4 text-muted-foreground/50 absolute right-3 top-1/2 -translate-y-1/2" />
                                </div>
                                <p className="text-caption text-muted-foreground m-0">
                                    {differentSessionEmail
                                        ? `Signed in as ${differentSessionEmail}, which does not match this author email — email verification is required. `
                                        : ""}
                                    A 6-digit verification code has been sent to {authorEmail.trim()} (valid for 15 minutes).
                                </p>
                            </div>
                        )}
                        {stepOneError && (
                            <p role="alert" className="text-caption text-destructive bg-destructive/10 border border-destructive/30 rounded-lg px-3 py-2 mt-0 mb-3">
                                {stepOneError}
                            </p>
                        )}
                        <Button
                            type="submit"
                            disabled={
                                isVerifying ||
                                isRequestingCode ||
                                !paperId.trim() ||
                                !authorEmail.trim() ||
                                (codeSent && verificationCode.length !== 6)
                            }
                            className="btn-primary cursor-pointer w-full sm:w-auto"
                        >
                            {isVerifying || isRequestingCode ? (
                                <span className="flex items-center gap-2">
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    {isRequestingCode ? "Sending Code…" : "Verifying Manuscript…"}
                                </span>
                            ) : (
                                <span className="flex items-center gap-2">
                                    <Search className="w-4 h-4" />
                                    {codeSent ? "Verify & Continue" : "Verify Manuscript"}
                                </span>
                            )}
                        </Button>
                    </div>
                ) : (
                    <div className="flex items-center justify-between pt-1">
                        <div className="flex items-center gap-2 text-emerald-600 font-medium text-caption">
                            <CheckCircle2 className="w-4 h-4" />
                            Manuscript Verified for Revision
                        </div>
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={handleReset}
                            className="text-caption cursor-pointer h-8"
                        >
                            <RefreshCw className="w-3.5 h-3.5 mr-1" />
                            Change Paper ID
                        </Button>
                    </div>
                )}
            </form>

            {/* Step 2: Upload Revision Details (When Verified) */}
            {verifiedPaper && (
                <form onSubmit={handleSubmit} className="space-y-6 animate-in fade-in-50 duration-300">
                    {/* Paper Summary Box */}
                    <div className="p-4 sm:p-5 rounded-xl border border-secondary/30 bg-secondary/5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <Badge variant="outline" className="font-mono text-badge">
                                {verifiedPaper.paperId}
                            </Badge>
                            <Badge className="badge-warning">
                                Revision Requested
                            </Badge>
                        </div>
                        <h3 className="text-foreground m-0 font-bold leading-snug">
                            {verifiedPaper.title}
                        </h3>
                        <p className="text-caption text-muted-foreground m-0">
                            Author: <span className="font-semibold text-foreground">{verifiedPaper.authorName}</span> ({verifiedPaper.authorEmail})
                        </p>
                    </div>

                    {/* Revised Manuscript File Upload */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="revised-file-input" className="form-label-brand">
                                Revised Manuscript Document (.docx) <span className="text-destructive">*</span>
                            </Label>
                            <span className="text-meta text-muted-foreground">Max 20MB (.docx only)</span>
                        </div>
                        <label
                            htmlFor="revised-file-input"
                            className={`block border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 ${
                                manuscriptFile
                                    ? 'border-emerald-500 bg-emerald-50/20'
                                    : 'border-border/70 hover:border-primary/40 bg-muted/10'
                            }`}
                        >
                            <input
                                id="revised-file-input"
                                type="file"
                                accept=".docx"
                                className="sr-only"
                                onChange={(e) => {
                                    const file = e.target.files?.[0] || null;
                                    if (file && !file.name.toLowerCase().endsWith('.docx')) {
                                        toast.error("Strict Policy: Only .docx files are accepted for revised manuscripts.");
                                        e.target.value = '';
                                        return;
                                    }
                                    setManuscriptFile(file);
                                }}
                            />
                            {manuscriptFile ? (
                                <div className="space-y-1">
                                    <FileText className="w-8 h-8 text-emerald-600 mx-auto" />
                                    <p className="font-bold text-foreground m-0">{manuscriptFile.name}</p>
                                    <p className="text-meta text-muted-foreground m-0">{(manuscriptFile.size / 1024).toFixed(1)} KB</p>
                                </div>
                            ) : (
                                <div className="space-y-1.5">
                                    <Upload className="w-8 h-8 text-muted-foreground/60 mx-auto" />
                                    <p className="font-semibold text-foreground m-0 text-caption">
                                        Click or drop your revised .docx manuscript here
                                    </p>
                                    <p className="text-meta text-muted-foreground m-0">
                                        Ensure all reviewer feedback corrections are highlighted or tracked.
                                    </p>
                                </div>
                            )}
                        </label>
                    </div>

                    {/* Rebuttal File Upload (Optional Document) */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="rebuttal-file-input" className="form-label-brand">
                                Response to Reviewers / Rebuttal Letter <span className="text-meta text-muted-foreground">(Optional File)</span>
                            </Label>
                            <span className="text-meta text-muted-foreground">.docx or .pdf</span>
                        </div>
                        <label
                            htmlFor="rebuttal-file-input"
                            className={`block border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 ${
                                rebuttalFile
                                    ? 'border-emerald-500 bg-emerald-50/20'
                                    : 'border-border/70 hover:border-primary/40 bg-muted/10'
                            }`}
                        >
                            <input
                                id="rebuttal-file-input"
                                type="file"
                                accept=".docx,.pdf"
                                className="sr-only"
                                onChange={(e) => {
                                    const file = e.target.files?.[0] || null;
                                    if (file && !file.name.toLowerCase().endsWith('.docx') && !file.name.toLowerCase().endsWith('.pdf')) {
                                        toast.error("Rebuttal document must be a .docx or .pdf file.");
                                        e.target.value = '';
                                        return;
                                    }
                                    setRebuttalFile(file);
                                }}
                            />
                            {rebuttalFile ? (
                                <div className="space-y-1">
                                    <FileText className="w-7 h-7 text-emerald-600 mx-auto" />
                                    <p className="font-bold text-foreground m-0">{rebuttalFile.name}</p>
                                    <p className="text-meta text-muted-foreground m-0">{(rebuttalFile.size / 1024).toFixed(1)} KB</p>
                                </div>
                            ) : (
                                <div className="space-y-1">
                                    <Upload className="w-6 h-6 text-muted-foreground/60 mx-auto" />
                                    <p className="font-semibold text-foreground m-0 text-caption">
                                        Upload point-by-point response letter (.docx / .pdf)
                                    </p>
                                </div>
                            )}
                        </label>
                    </div>

                    {/* Text Changelog / Response Summary */}
                    <div className="space-y-1.5">
                        <Label htmlFor="changelog" className="form-label-brand">
                            Summary of Changes / Response to Reviewers <span className="text-destructive">*</span>
                        </Label>
                        <Textarea
                            id="changelog"
                            placeholder="Detail how you addressed each reviewer comment (e.g. 'Reviewer 1 comment 1: We updated Section 3.2 to include additional comparative data...')"
                            value={changelog}
                            onChange={(e) => setChangelog(e.target.value)}
                            className="min-h-32 input-standard"
                            required
                        />
                    </div>

                    {/* Submit Button */}
                    <Button
                        type="submit"
                        disabled={isSubmitting || !manuscriptFile}
                        className="btn-primary w-full h-11 text-label uppercase tracking-wider cursor-pointer"
                    >
                        {isSubmitting ? (
                            <span className="flex items-center gap-2">
                                <Loader2 className="w-4 h-4 animate-spin" />
                                Submitting Revised Manuscript…
                            </span>
                        ) : (
                            <span className="flex items-center gap-2">
                                <Upload className="w-4 h-4" />
                                Submit Revised Manuscript
                            </span>
                        )}
                    </Button>
                </form>
            )}
        </div>
    );
}
