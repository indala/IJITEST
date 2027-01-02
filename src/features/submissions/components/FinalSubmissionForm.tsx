'use client';

import { useState, useTransition } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
    Download,
    CreditCard,
    ShieldCheck,
    ExternalLink,
    KeyRound
} from 'lucide-react';
import { toast } from "sonner";
import Link from 'next/link';
import { useSettingsContext } from "@/components/providers/SettingsContext";
import {
    initiateFinalSubmissionVerification,
    requestFinalSubmissionVerification,
    verifyManuscriptForFinalSubmission,
    submitPublicFinalSubmission,
    type ManuscriptVerificationResult
} from "@/actions/submit-multimode";

export default function FinalSubmissionForm() {
    const settings = useSettingsContext();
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
    const [cameraReadyFile, setCameraReadyFile] = useState<File | null>(null);
    const [copyrightFile, setCopyrightFile] = useState<File | null>(null);
    const [paymentReceiptFile, setPaymentReceiptFile] = useState<File | null>(null);
    const [utrNumber, setUtrNumber] = useState("");
    const [isSubmitting, startSubmitTransition] = useTransition();
    const [submissionSuccess, setSubmissionSuccess] = useState<{ paperId: string } | null>(null);

    const handleResendCode = () => {
        if (!paperId.trim() || !authorEmail.trim()) {
            toast.error("Enter the Manuscript ID and corresponding author email first.");
            return;
        }
        setStepOneError(null);
        startRequestCodeTransition(async () => {
            const res = await requestFinalSubmissionVerification(paperId, authorEmail);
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

        if (!codeSent) {
            startVerifyTransition(async () => {
                const res = await initiateFinalSubmissionVerification(paperId, authorEmail);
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
            const res = await verifyManuscriptForFinalSubmission(paperId, authorEmail, verificationCode);
            if (!res.success) {
                setVerifiedPaper(null);
                setStepOneError(res.error);
                toast.error(res.error);
            } else if (res.data) {
                setVerifiedViaSession(false);
                setVerifiedPaper(res.data);
                toast.success("Manuscript verified for final camera-ready submission.");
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
        setCameraReadyFile(null);
        setCopyrightFile(null);
        setPaymentReceiptFile(null);
        setUtrNumber("");
        setSubmissionSuccess(null);
    };

    const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!verifiedPaper) return;

        if (!cameraReadyFile) {
            toast.error("Please upload the final camera-ready manuscript (.docx).");
            return;
        }

        if (!copyrightFile) {
            toast.error("Please upload the signed publication license agreement (.docx or .pdf).");
            return;
        }

        const formData = new FormData();
        formData.append("paperId", verifiedPaper.paperId);
        formData.append("authorEmail", verifiedPaper.authorEmail);
        if (!verifiedViaSession && verificationCode) {
            formData.append("verificationCode", verificationCode);
        }
        formData.append("cameraReadyManuscript", cameraReadyFile);
        formData.append("copyrightForm", copyrightFile);
        if (utrNumber.trim()) {
            formData.append("utrNumber", utrNumber.trim());
        }
        if (paymentReceiptFile) {
            formData.append("paymentReceipt", paymentReceiptFile);
        }

        startSubmitTransition(async () => {
            const res = await submitPublicFinalSubmission(formData);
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
                toast.success("Final camera-ready package received successfully!");
                setSubmissionSuccess(res.data);
            } else {
                toast.error("Final submission returned no confirmation.");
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
                        <h2 className="card-title-brand m-0 text-foreground">Final Package Received</h2>
                        <p className="text-muted-foreground max-w-md mx-auto m-0">
                            The camera-ready manuscript and copyright agreement for manuscript <span className="font-mono font-bold text-foreground">{submissionSuccess.paperId}</span> have been safely recorded.
                        </p>
                        <p className="text-caption text-muted-foreground m-0">
                            Our production team will format the galley proof for your final sign-off prior to volume publication.
                        </p>
                    </div>

                    <div className="pt-4 flex flex-wrap justify-center gap-3">
                        <Button asChild className="btn-primary">
                            <Link href={`/track?id=${submissionSuccess.paperId}`}>
                                Track Publication Progress
                            </Link>
                        </Button>
                        <Button variant="outline" onClick={handleReset} className="cursor-pointer">
                            Submit Another Paper
                        </Button>
                    </div>
                </CardContent>
            </Card>
        );
    }

    const templateUrl = settings['templateUrl'] || '/docs/template-url.docx';
    const copyrightUrl = settings['copyrightUrl'] || '/docs/copyright-url.docx';

    return (
        <div className="space-y-6 sm:space-y-8">
            {/* Step 1: Verification */}
            <form onSubmit={handleVerify} className="space-y-4 bg-muted/20 p-4 sm:p-6 rounded-xl border border-border/60">
                <div className="space-y-1">
                    <h3 className="card-title-brand m-0">Step 1: Verify Accepted Manuscript</h3>
                    <p className="text-caption text-muted-foreground m-0">
                        Enter your Manuscript ID and registered corresponding author email to continue.
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="final-paperId" className="form-label-brand">
                            Manuscript ID <span className="text-destructive">*</span>
                        </Label>
                        <Input
                            id="final-paperId"
                            placeholder="e.g. IJITEST-2026-0012"
                            value={paperId}
                            onChange={(e) => {
                                setPaperId(e.target.value);
                                setCodeSent(false);
                                setDifferentSessionEmail(null);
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
                        <Label htmlFor="final-email" className="form-label-brand">
                            Corresponding Author Email <span className="text-destructive">*</span>
                        </Label>
                        <Input
                            id="final-email"
                            type="email"
                            placeholder="author@university.edu"
                            value={authorEmail}
                            onChange={(e) => {
                                setAuthorEmail(e.target.value);
                                setCodeSent(false);
                                setDifferentSessionEmail(null);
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
                                    <Label htmlFor="final-verification-code" className="form-label-brand">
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
                                        id="final-verification-code"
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
                                    {isRequestingCode ? "Sending Code…" : "Verifying Acceptance…"}
                                </span>
                            ) : (
                                <span className="flex items-center gap-2">
                                    <Search className="w-4 h-4" />
                                    {codeSent ? "Verify & Continue" : "Verify Accepted Paper"}
                                </span>
                            )}
                        </Button>
                    </div>
                ) : (
                    <div className="flex items-center justify-between pt-1">
                        <div className="flex items-center gap-2 text-emerald-600 font-medium text-caption">
                            <CheckCircle2 className="w-4 h-4" />
                            Manuscript Verified as Accepted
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

            {/* Step 2: Upload Final Package */}
            {verifiedPaper && (
                <form onSubmit={handleSubmit} className="space-y-6 animate-in fade-in-50 duration-300">
                    {/* Paper Summary Box */}
                    <div className="p-4 sm:p-5 rounded-xl border border-emerald-300 bg-emerald-50/30 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <Badge variant="outline" className="font-mono text-badge">
                                {verifiedPaper.paperId}
                            </Badge>
                            <Badge className="badge-success">
                                Accepted for Publication
                            </Badge>
                        </div>
                        <h3 className="text-foreground m-0 font-bold leading-snug">
                            {verifiedPaper.title}
                        </h3>
                        <p className="text-caption text-muted-foreground m-0">
                            Corresponding Author: <span className="font-semibold text-foreground">{verifiedPaper.authorName}</span> ({verifiedPaper.authorEmail})
                        </p>
                    </div>

                    {/* Quick Downloads Header */}
                    <div className="p-4 bg-muted/40 rounded-xl border border-border/70 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div className="space-y-0.5">
                            <h4 className="font-bold text-foreground m-0 text-caption">Download Official Templates</h4>
                            <p className="text-meta text-muted-foreground m-0">
                                Camera-ready manuscripts must strictly follow the IEEE journal layout.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button asChild variant="outline" size="sm" className="h-8 text-caption">
                                <a href={templateUrl} download target="_blank" rel="noopener noreferrer">
                                    <Download className="w-3.5 h-3.5 mr-1" /> Word Template (.docx)
                                </a>
                            </Button>
                            <Button asChild variant="outline" size="sm" className="h-8 text-caption">
                                <a href={copyrightUrl} download target="_blank" rel="noopener noreferrer">
                                    <Download className="w-3.5 h-3.5 mr-1" /> Copyright Form (.docx)
                                </a>
                            </Button>
                        </div>
                    </div>

                    {/* File Upload 1: Camera-Ready Manuscript */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="camera-ready-file-input" className="form-label-brand">
                                Final Camera-Ready Manuscript (.docx) <span className="text-destructive">*</span>
                            </Label>
                            <span className="text-meta text-muted-foreground">Strict Policy: .docx only</span>
                        </div>
                        <label
                            htmlFor="camera-ready-file-input"
                            className={`block border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 ${
                                cameraReadyFile
                                    ? 'border-emerald-500 bg-emerald-50/20'
                                    : 'border-border/70 hover:border-primary/40 bg-muted/10'
                            }`}
                        >
                            <input
                                id="camera-ready-file-input"
                                type="file"
                                accept=".docx"
                                className="sr-only"
                                onChange={(e) => {
                                    const file = e.target.files?.[0] || null;
                                    if (file && !file.name.toLowerCase().endsWith('.docx')) {
                                        toast.error("Strict Policy: Only .docx files are accepted for camera-ready papers.");
                                        e.target.value = '';
                                        return;
                                    }
                                    setCameraReadyFile(file);
                                }}
                            />
                            {cameraReadyFile ? (
                                <div className="space-y-1">
                                    <FileText className="w-8 h-8 text-emerald-600 mx-auto" />
                                    <p className="font-bold text-foreground m-0">{cameraReadyFile.name}</p>
                                    <p className="text-meta text-muted-foreground m-0">{(cameraReadyFile.size / 1024).toFixed(1)} KB</p>
                                </div>
                            ) : (
                                <div className="space-y-1.5">
                                    <Upload className="w-8 h-8 text-muted-foreground/60 mx-auto" />
                                    <p className="font-semibold text-foreground m-0 text-caption">
                                        Click or drop your camera-ready .docx file here
                                    </p>
                                    <p className="text-meta text-muted-foreground m-0">
                                        Ensure author biographies, photos, affiliations, and final IEEE references are incorporated.
                                    </p>
                                </div>
                            )}
                        </label>
                    </div>

                    {/* File Upload 2: Signed Publication License */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="copyright-file-input" className="form-label-brand">
                                Signed Publication License Agreement <span className="text-destructive">*</span>
                            </Label>
                            <span className="text-meta text-muted-foreground">.docx or .pdf</span>
                        </div>
                        <label
                            htmlFor="copyright-file-input"
                            className={`block border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 ${
                                copyrightFile
                                    ? 'border-emerald-500 bg-emerald-50/20'
                                    : 'border-border/70 hover:border-primary/40 bg-muted/10'
                            }`}
                        >
                            <input
                                id="copyright-file-input"
                                type="file"
                                accept=".docx,.pdf"
                                className="sr-only"
                                onChange={(e) => {
                                    const file = e.target.files?.[0] || null;
                                    if (file && !file.name.toLowerCase().endsWith('.docx') && !file.name.toLowerCase().endsWith('.pdf')) {
                                        toast.error("Publication license agreement must be a .docx or .pdf file.");
                                        e.target.value = '';
                                        return;
                                    }
                                    setCopyrightFile(file);
                                }}
                            />
                            {copyrightFile ? (
                                <div className="space-y-1">
                                    <ShieldCheck className="w-8 h-8 text-emerald-600 mx-auto" />
                                    <p className="font-bold text-foreground m-0">{copyrightFile.name}</p>
                                    <p className="text-meta text-muted-foreground m-0">{(copyrightFile.size / 1024).toFixed(1)} KB</p>
                                </div>
                            ) : (
                                <div className="space-y-1.5">
                                    <Upload className="w-7 h-7 text-muted-foreground/60 mx-auto" />
                                    <p className="font-semibold text-foreground m-0 text-caption">
                                        Upload the signed publication license agreement (.docx / .pdf)
                                    </p>
                                    <p className="text-meta text-muted-foreground m-0">
                                        Must be signed by the corresponding author on behalf of all authors. The agreement documents a non-exclusive publication license; it does not transfer copyright.
                                    </p>
                                </div>
                            )}
                        </label>
                    </div>

                    {/* Section 3: APC Payment Details */}
                    <div className="p-4 sm:p-5 rounded-xl border border-border/70 bg-card space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/50 pb-3">
                            <div className="space-y-0.5">
                                <h4 className="font-bold text-foreground m-0 text-caption flex items-center gap-1.5">
                                    <CreditCard className="w-4 h-4 text-primary" />
                                    Article Processing Charge (APC) Verification
                                </h4>
                                <p className="text-meta text-muted-foreground m-0">
                                    Provide payment confirmation or complete your grant settlement.
                                </p>
                            </div>
                            <Button asChild variant="outline" size="sm" className="h-8 text-caption shrink-0">
                                <Link href={`/payment/${verifiedPaper.paperId}`} target="_blank">
                                    Pay Online via Gateway <ExternalLink className="w-3 h-3 ml-1" />
                                </Link>
                            </Button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="utr-number" className="form-label-brand">
                                    Bank Transaction / UTR / Reference ID
                                </Label>
                                <Input
                                    id="utr-number"
                                    placeholder="e.g. UTR1234567890 or Razorpay PayID"
                                    value={utrNumber}
                                    onChange={(e) => setUtrNumber(e.target.value)}
                                    className="input-standard"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="receipt-file" className="form-label-brand">
                                    Payment Receipt / Screenshot <span className="text-meta text-muted-foreground">(Optional)</span>
                                </Label>
                                <Input
                                    id="receipt-file"
                                    type="file"
                                    accept=".pdf,.png,.jpg,.jpeg"
                                    onChange={(e) => setPaymentReceiptFile(e.target.files?.[0] || null)}
                                    className="input-standard cursor-pointer"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Submit Button */}
                    <Button
                        type="submit"
                        disabled={isSubmitting || !cameraReadyFile || !copyrightFile}
                        className="btn-primary w-full h-11 text-label uppercase tracking-wider cursor-pointer"
                    >
                        {isSubmitting ? (
                            <span className="flex items-center gap-2">
                                <Loader2 className="w-4 h-4 animate-spin" />
                                Submitting Camera-Ready Package…
                            </span>
                        ) : (
                            <span className="flex items-center gap-2">
                                <Upload className="w-4 h-4" />
                                Submit Camera-Ready Package
                            </span>
                        )}
                    </Button>
                </form>
            )}
        </div>
    );
}
