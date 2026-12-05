'use client'

import { CreditCard, Loader2, CheckCircle2, AlertCircle, TrendingUp, Handshake, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import PageHeader from "@/components/layout/PageHeader";
import { getPaymentPageContext, requestPaymentAccessVerification, verifyPaymentAccess, type PaymentPageContext } from '@/actions/payments';
import Script from 'next/script';
import dynamic from 'next/dynamic';
import { toast } from 'sonner';

const RazorpayPayment = dynamic(() => import('@/features/submissions/components/RazorpayPayment'), { ssr: false });
const PayPalPayment = dynamic(() => import('@/features/payments/components/PayPalPayment'), { ssr: false });

import { useSettingsContext } from '@/components/providers/SettingsContext';

export default function PaymentClient({ id }: { id: string }) {
    const settings = useSettingsContext();
    const searchParams = useSearchParams();
    const tokenFromUrl = searchParams.get('token') || '';
    const emailFromUrl = searchParams.get('email') || '';

    const [context, setContext] = useState<PaymentPageContext | null>(null);
    const [loading, setLoading] = useState(true);
    const [queryError, setQueryError] = useState<string>("");
    const [paid, setPaid] = useState(false);

    const manuscript = context && context.verified ? context.manuscript : null;
    const [gateway, setGateway] = useState<'razorpay' | 'paypal'>('razorpay');

    const [verifiedToken, setVerifiedToken] = useState<string>(tokenFromUrl);
    const [verifiedEmail, setVerifiedEmail] = useState<string>(emailFromUrl);
    const [emailInput, setEmailInput] = useState<string>(emailFromUrl || "");
    const [verificationCode, setVerificationCode] = useState("");
    const [codeSent, setCodeSent] = useState(false);
    const [verifying, setVerifying] = useState(false);
    const [verifyError, setVerifyError] = useState("");

    const isVerified = Boolean((context?.verified && (verifiedToken || context.token)) || tokenFromUrl);

    useEffect(() => {
        let active = true;
        void (async () => {
            try {
                const res = await getPaymentPageContext(id, verifiedToken || tokenFromUrl || undefined);
                if (!active) return;
                if (res.success && res.data) {
                    setQueryError("");
                    setContext(res.data);
                    if (res.data.verified) {
                        setVerifiedToken(res.data.token);
                        if (res.data.manuscript.paymentCurrency === 'USD') {
                            setGateway('paypal');
                        }
                    }
                } else {
                    setQueryError(!res.success ? res.error : "Manuscript not found or invalid link.");
                }
            } catch {
                if (active) setQueryError("Failed to fetch manuscript details.");
            } finally {
                if (active) setLoading(false);
            }
        })();
        return () => {
            active = false;
        };
    }, [id, verifiedToken, tokenFromUrl]);

    const handlePaymentAccessVerification = async (paperId: string) => {
        setVerifying(true);
        setVerifyError("");
        try {
            if (!codeSent) {
                const request = await requestPaymentAccessVerification(paperId, emailInput.trim());
                if (request.success) {
                    setCodeSent(true);
                    toast.success("Verification code sent", {
                        description: "Check the registered corresponding author email.",
                    });
                } else {
                    setVerifyError(request.error);
                }
                return;
            }

            const result = await verifyPaymentAccess(
                paperId,
                emailInput.trim(),
                verificationCode.trim(),
            );
            if (result.success && result.data) {
                setVerifiedToken(result.data.token);
                setVerifiedEmail(emailInput.trim());
                toast.success("Payment access verified.");
            } else if (!result.success) {
                setVerifyError(result.error);
            } else {
                setVerifyError("Verification failed. Please try again.");
            }
        } catch {
            setVerifyError("Verification failed. Please try again.");
        } finally {
            setVerifying(false);
        }
    };

    const defaultApc = parseFloat(settings['apcInr'] || '2500');
    const rawPaymentAmount = manuscript?.paymentAmount ? parseFloat(manuscript.paymentAmount) : NaN;
    const apcTotal = !isNaN(rawPaymentAmount) ? rawPaymentAmount : (isNaN(defaultApc) ? 2500 : defaultApc);
    const apcFee = Math.floor(apcTotal * 0.85);
    const apcIndexing = apcTotal - apcFee;
    const currency = manuscript?.paymentCurrency || 'INR';
    const currencySymbol = currency === 'INR' ? '₹' : (currency === 'USD' ? '$' : `${currency} `);
    const hasDiscount = !isNaN(rawPaymentAmount) && rawPaymentAmount < defaultApc;

    const error = queryError
        ? queryError
        : (!context && !loading ? "Manuscript not found or invalid link." : "");

    // Real payment is handled by the RazorpayPayment component
    // handlePayment removed as it was a mock

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center bg-background">
            <div className="flex flex-col items-center gap-4">
                <Loader2 className="w-10 h-10 text-primary animate-spin" />
                <p className="text-label text-muted-foreground opacity-50 m-0">Secure Session Initializing</p>
            </div>
        </div>
    );

    if (error || (manuscript && !['accepted', 'paymentPending', 'published'].includes(manuscript.status))) return (
        <div className="min-h-screen flex items-center justify-center bg-background p-6">
            <div className="max-w-md w-full bg-card border border-border/50 rounded-xl text-center p-8 sm:p-12 shadow-sm border-l-4 border-l-destructive/50">
                <div className="w-16 h-16 bg-destructive/5 rounded-xl flex items-center justify-center mx-auto mb-8 text-destructive">
                    <AlertCircle className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                    <h2 className="m-0 text-destructive">Access Denied</h2>
                    <p className="text-muted-foreground leading-relaxed m-0">
                        Credentials could not be verified for active payment processing.
                    </p>
                </div>
                <Button asChild className="h-10 mt-8 px-8 bg-primary hover:bg-primary/90 text-white font-bold text-label rounded-lg shadow-sm transition-all">
                    <Link href="/track">Return home</Link>
                </Button>
            </div>
        </div>
    );

    const isAlreadyPaid = paid || (manuscript && (
        manuscript.status === 'published' ||
        manuscript.paymentStatus === 'paid' ||
        manuscript.paymentStatus === 'verified' ||
        manuscript.paymentStatus === 'waived'
    ));

    if (isAlreadyPaid) return (
        <div className="min-h-screen flex items-center justify-center bg-background p-6">
            <div className="max-w-md w-full bg-card border border-border/50 rounded-xl text-center p-8 sm:p-12 shadow-sm border-l-4 border-l-secondary">
                <div className="w-16 h-16 bg-secondary/5 rounded-xl flex items-center justify-center mx-auto mb-8 text-secondary">
                    <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                    <h2 className="m-0 text-primary">{manuscript?.paymentStatus === 'waived' ? "Fee Waived" : "Grant Secured"}</h2>
                    <p className="text-muted-foreground leading-relaxed m-0">
                        {manuscript?.paymentStatus === 'waived'
                            ? "Publication fee has been fully waived by the editorial board. Your research is queued for global indexing."
                            : "Payment processed successfully. Your research is now queued for global indexing."}
                    </p>
                </div>
                <div className="pt-8 space-y-4">
                    <Button asChild className="h-10 w-full bg-primary hover:bg-primary/90 text-white font-bold text-label rounded-lg shadow-sm transition-all">
                        <Link href="/">Return home</Link>
                    </Button>
                </div>
            </div>
        </div>
    );

    if (context && !context.verified) return (
        <div className="min-h-screen flex items-center justify-center bg-background p-6">
            <div className="max-w-md w-full bg-card border border-border/50 rounded-xl p-8 shadow-sm space-y-5 border-l-4 border-l-secondary">
                <div className="flex items-center gap-2 text-primary font-bold text-lg">
                    <ShieldCheck className="w-5 h-5 text-secondary" />
                    <span>Author Verification Required</span>
                </div>
                <p className="text-body-sm text-muted-foreground m-0 leading-relaxed">
                    To access the APC invoice and payment portal for manuscript <strong>{context.paperId}</strong>, verify the registered corresponding author email:
                </p>
                <div className="space-y-3">
                    <Input
                        type="email"
                        placeholder="author@example.com"
                        value={emailInput}
                        onChange={(e) => {
                            setEmailInput(e.target.value);
                            setCodeSent(false);
                            setVerificationCode("");
                            setVerifyError("");
                        }}
                        className="bg-background text-body-sm"
                    />
                    {codeSent && (
                        <Input
                            type="text"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            placeholder="6-digit verification code"
                            value={verificationCode}
                            onChange={(e) => setVerificationCode(e.target.value)}
                            maxLength={6}
                            className="bg-background text-body-sm"
                        />
                    )}
                    {verifyError && (
                        <p className="text-meta text-destructive font-semibold m-0">{verifyError}</p>
                    )}
                    <Button
                        type="button"
                        disabled={verifying || !emailInput.trim() || (codeSent && !verificationCode.trim())}
                        onClick={() => handlePaymentAccessVerification(context.paperId)}
                        className="w-full bg-primary hover:bg-primary/90 text-white font-semibold text-label h-10 rounded-lg cursor-pointer"
                    >
                        {verifying ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : null}
                        {codeSent ? "Verify Code & Unlock Payment" : "Send Verification Code"}
                    </Button>
                </div>
            </div>
        </div>
    );

    if (!manuscript) return null;

    return (
        <div className="min-h-screen bg-background">
            <Script
                id="razorpay-checkout-js"
                src="https://checkout.razorpay.com/v1/checkout.js"
            />
            <PageHeader
                title="Manuscript Grant"
                description="Article Processing Charge (APC) for finalized research."
                breadcrumbs={[
                    { name: 'Home', href: '/' },
                    { name: 'Track', href: '/track' },
                    { name: 'Payment', href: `/payment/${id}` },
                ]}
            />

            <div className="container-responsive py-12 sm:py-24">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20">

                    {/* Invoice Left */}
                    <div className="lg:col-span-7 space-y-12">
                        <section className="bg-card border border-border/50 rounded-xl shadow-sm overflow-hidden">
                            <div className="p-8 sm:p-10 border-b border-border/50 bg-muted/20">
                                <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                                    <div className="flex items-center gap-2">
                                        <Badge className="bg-primary/5 text-primary border-primary/20 px-3 h-6 text-label">Official Invoice</Badge>
                                        {hasDiscount && (
                                            <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 px-2.5 h-6 text-label">
                                                Fee Concession Applied
                                            </Badge>
                                        )}
                                    </div>
                                    <span className="text-label text-muted-foreground">Date: {new Date().toLocaleDateString()}</span>
                                </div>
                                <h3 className="m-0 leading-tight">{manuscript.title}</h3>
                                <div className="flex items-center gap-2 text-muted-foreground pt-2">
                                    <TrendingUp className="w-3.5 h-3.5 text-secondary" />
                                    <span className="text-meta">Manuscript ID: {manuscript.paperId}</span>
                                </div>
                            </div>

                            <div className="p-4 sm:p-5 space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-0.5">
                                        <p className="text-label text-muted-foreground m-0">Beneficiary</p>
                                        <p className="font-semibold text-primary m-0">{manuscript.authorName}</p>
                                    </div>
                                    <div className="space-y-0.5">
                                        <p className="text-label text-muted-foreground m-0">Currency Profile</p>
                                        <p className="font-semibold text-primary m-0">{currency} ({currencySymbol.trim()}) - Unified Settlement</p>
                                    </div>
                                </div>

                                <div className="space-y-2 pt-3 border-t border-border/50">
                                    <div className="flex justify-between items-center text-body-sm">
                                        <span className="text-muted-foreground">Article Processing Fee (85%)</span>
                                        <span className="font-semibold text-primary">{currencySymbol} {apcFee.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                                    </div>
                                    <div className="flex justify-between items-center text-body-sm">
                                        <span className="text-muted-foreground">Global Indexing Fee (15%)</span>
                                        <span className="font-semibold text-primary">{currencySymbol} {apcIndexing.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                                    </div>
                                    <div className="flex justify-between items-center pt-3 mt-2 border-t border-dashed border-border/50">
                                        <span className="text-label text-primary">Total Due</span>
                                        <span className="text-body-sm font-bold text-primary">{currencySymbol} {apcTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                                    </div>
                                </div>
                            </div>
                        </section>

                        <section className="p-4 sm:p-5 bg-primary rounded-xl text-white relative overflow-hidden shadow-md">
                            <div className="relative z-10 flex flex-col md:flex-row gap-3 items-center">
                                <div className="w-9 h-9 bg-white/10 rounded-lg flex items-center justify-center shrink-0 border border-white/20 text-white">
                                    <ShieldAlert className="w-4 h-4" />
                                </div>
                                <div className="space-y-1">
                                    <h4 className="m-0 text-white">No Refund Policy</h4>
                                    <p className="text-white/70 leading-relaxed border-l-2 border-white/20 pl-3.5 m-0">
                                        Submission of payment constitutes final agreement. Transactions are non-reversible according to ethics standards.
                                    </p>
                                </div>
                            </div>
                        </section>
                    </div>

                    {/* Action Right */}
                    <div className="lg:col-span-5">
                        <div className="lg:sticky lg:top-32 space-y-12">
                            <section className="bg-card border border-border/50 rounded-xl shadow-sm p-8 text-center space-y-8 border-l-4 border-l-secondary">
                                <div className="w-16 h-16 bg-secondary/5 rounded-xl flex items-center justify-center mx-auto text-secondary border border-secondary/10">
                                    <CreditCard className="w-8 h-8" />
                                </div>
                                <div className="space-y-1">
                                    <h3 className="text-primary m-0">Secure Settlement</h3>
                                    <p className="text-label text-muted-foreground opacity-50 m-0">256-Bit SSL Active</p>
                                </div>

                                {/* Payment Gateway Switcher */}
                                <div className="grid grid-cols-2 gap-1.5 p-1 bg-muted/40 rounded-lg border border-border/60">
                                    <button
                                        type="button"
                                        onClick={() => setGateway('razorpay')}
                                        className={`py-1.5 px-2 rounded-md text-meta font-bold transition-all ${
                                            gateway === 'razorpay'
                                                ? 'bg-card text-primary shadow-xs border border-border/50'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        🇮🇳 India (INR)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setGateway('paypal')}
                                        className={`py-1.5 px-2 rounded-md text-meta font-bold transition-all ${
                                            gateway === 'paypal'
                                                ? 'bg-blue-600 text-white shadow-xs'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        🌐 PayPal (USD)
                                    </button>
                                </div>

                                {apcTotal > 0 ? (
                                    !isVerified ? (
                                        <div className="p-4 bg-muted/40 border border-primary/20 rounded-xl space-y-3 text-left">
                                            <div className="flex items-center gap-2 text-primary font-bold text-body-sm">
                                                <ShieldCheck className="w-4 h-4 text-secondary" />
                                                <span>Author Verification Required</span>
                                            </div>
                                            <p className="text-meta text-muted-foreground m-0 leading-relaxed">
                                                To initiate settlement securely, enter the corresponding author email registered with manuscript <strong>{manuscript.paperId}</strong>:
                                            </p>
                                            <div className="space-y-2">
                                                <Input
                                                    type="email"
                                                    placeholder="author@example.com"
                                                    value={emailInput}
                                                    onChange={(e) => {
                                                        setEmailInput(e.target.value);
                                                        setVerifyError("");
                                                    }}
                                                    className="bg-card text-body-sm"
                                                />
                                                {verifyError && (
                                                    <p className="text-meta text-destructive font-semibold m-0">{verifyError}</p>
                                                )}
                                                <Button
                                                    type="button"
                                                    disabled={verifying || !emailInput.trim()}
                                                    onClick={async () => {
                                                        setVerifying(true);
                                                        setVerifyError("");
                                                        try {
                                                            const res = codeSent
                                                                ? await verifyPaymentAccess(manuscript.paperId, emailInput.trim(), verificationCode.trim())
                                                                : await requestPaymentAccessVerification(manuscript.paperId, emailInput.trim());
                                                            if (res.success && res.data && "token" in res.data) {
                                                                setVerifiedToken(res.data.token);
                                                                setVerifiedEmail(emailInput.trim());
                                                                toast.success("Payment access verified.");
                                                            } else if (res.success) {
                                                                setCodeSent(true);
                                                                toast.success("Verification code sent. Check your email.");
                                                            } else {
                                                                setVerifyError(res.error);
                                                            }
                                                        } catch {
                                                            setVerifyError("Verification failed. Please try again.");
                                                        } finally {
                                                            setVerifying(false);
                                                        }
                                                    }}
                                                    className="w-full bg-primary hover:bg-primary/90 text-white font-semibold text-label h-9 rounded-lg cursor-pointer"
                                                >
                                                    {verifying ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : null}
                                                    Verify Email & Unlock Payment
                                                </Button>
                                            </div>
                                        </div>
                                    ) : (
                                        gateway === 'razorpay' ? (
                                            <div className="space-y-4">
                                                <div className="flex items-center justify-center gap-1.5 text-meta text-emerald-700 bg-emerald-50 border border-emerald-200 py-1 px-2.5 rounded-md">
                                                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                                    <span>Verified Author Session Active</span>
                                                </div>
                                                <RazorpayPayment
                                                    submissionId={manuscript.id}
                                                    paperId={manuscript.paperId}
                                                    currency={currency}
                                                    token={verifiedToken || tokenFromUrl}
                                                    authorEmail={verifiedEmail || emailFromUrl}
                                                    onSuccess={() => setPaid(true)}
                                                />
                                                <div className="flex items-center justify-center gap-4 pt-1 opacity-40">
                                                    <span className="text-label">UPI</span>
                                                    <span className="text-label">GPay</span>
                                                    <span className="text-label">Cards</span>
                                                    <span className="text-label">NetBanking</span>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="space-y-4">
                                                <div className="flex items-center justify-center gap-1.5 text-meta text-emerald-700 bg-emerald-50 border border-emerald-200 py-1 px-2.5 rounded-md">
                                                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                                    <span>Verified Author Session Active</span>
                                                </div>
                                                <PayPalPayment
                                                    submissionId={manuscript.id}
                                                    paperId={manuscript.paperId}
                                                    usdAmount={
                                                        (currency === 'USD' && !isNaN(rawPaymentAmount))
                                                            ? rawPaymentAmount.toFixed(2)
                                                            : (settings['apcUsd'] || "50.00")
                                                    }
                                                    token={verifiedToken || tokenFromUrl}
                                                    authorEmail={verifiedEmail || emailFromUrl}
                                                    onSuccess={() => setPaid(true)}
                                                />
                                            </div>
                                        )
                                    )
                                ) : (
                                    <p className="font-semibold text-muted-foreground m-0">No payment required.</p>
                                )}
                            </section>

                            <section className="p-6 bg-muted/20 border border-border/50 rounded-xl flex items-start gap-5 relative overflow-hidden">
                                <div className="w-10 h-10 bg-card rounded-lg flex items-center justify-center shrink-0 shadow-sm text-primary border border-border/50">
                                    <Handshake className="w-5 h-5" />
                                </div>
                                <div className="space-y-1">
                                    <h4 className="text-label text-muted-foreground m-0">Support Desk</h4>
                                    <p className="text-muted-foreground/60 leading-relaxed font-medium m-0">
                                        For disputes or bulk requests, contact <span className="text-secondary font-semibold">{settings['supportEmail']}</span>.
                                    </p>
                                </div>
                            </section>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
}
