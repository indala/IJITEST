"use client";

import { CreditCard, DollarSign, CheckCircle, Clock, Search, Plus, User, ShieldCheck, Mail, ArrowRight, AlertTriangle, History, Eye, Globe, Download, Copy, Send, Loader2, ChevronDown, Check } from 'lucide-react';
import SendReceiptButton from "@/features/submissions/components/SendReceiptButton";
import {
    usePayments,
    useUnpaidPapers,
    useInitializePayment,
    useUpdatePaymentStatus,
    useResendPaymentRequest
} from '@/features/payments';
import { getPaymentSecureLink } from '@/actions/payments';
import type { PaymentStatus } from '@/features/payments';
import Link from 'next/link';
import React, { useState, useCallback, useMemo, useActionState, useDeferredValue } from 'react';
import { useSettingsContext } from "@/components/providers/SettingsContext";
import { toast } from 'sonner';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";

const getStatusVariant = (status: string) => {
    switch (status) {
        case 'verified': return 'bg-emerald-50 text-emerald-800 border border-emerald-200';
        case 'paid': return 'bg-blue-50 text-blue-800 border border-blue-200';
        case 'pending': return 'bg-amber-50 text-amber-800 border border-amber-200';
        case 'waived': return 'bg-purple-50 text-purple-800 border border-purple-200';
        default: return 'bg-muted text-muted-foreground border-none';
    }
};

import type { PaymentRow } from '@/db/types';

function ResendPaymentModal({ item }: { item: PaymentRow }) {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const resendMutation = useResendPaymentRequest();

    const handleResend = async () => {
        setLoading(true);
        try {
            const res = await resendMutation.mutateAsync(item.id);
            if (res.success) {
                toast.success("Payment Link Resent", {
                    description: res.data?.message || `Notification dispatched to ${item.authorEmail}`,
                });
                setOpen(false);
            } else {
                toast.error("Failed to resend", { description: res.error });
            }
        } catch {
            toast.error("Failed to resend payment link");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 px-2.5 text-amber-700 bg-amber-50 hover:bg-amber-100 hover:text-amber-800 border-amber-300 gap-1.5 rounded-lg text-meta font-bold cursor-pointer"
                    title="Resend payment request link with warning"
                >
                    <Send className="w-3.5 h-3.5" />
                    <span>Resend Link</span>
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md rounded-2xl p-5 sm:p-6 bg-card border-border/70 shadow-2xl">
                <DialogHeader className="space-y-2">
                    <DialogTitle className="flex items-center gap-2 text-amber-800 font-bold">
                        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                        <span>Warning ⚠️: Resend Payment Request</span>
                    </DialogTitle>
                    <DialogDescription className="text-body-sm text-foreground/80 leading-relaxed pt-1">
                        A payment request was already previously initialized for manuscript <strong className="text-foreground">{item.paperId}</strong>.
                    </DialogDescription>
                </DialogHeader>

                <div className="p-3.5 bg-amber-500/10 border border-amber-500/20 rounded-xl space-y-2 text-body-sm">
                    <div className="flex items-center justify-between text-meta">
                        <span className="text-muted-foreground">Recipient Author:</span>
                        <span className="font-semibold text-foreground">{item.authorName}</span>
                    </div>
                    <div className="flex items-center justify-between text-meta">
                        <span className="text-muted-foreground">Author Email:</span>
                        <span className="font-mono text-foreground">{item.authorEmail}</span>
                    </div>
                    <div className="flex items-center justify-between text-meta">
                        <span className="text-muted-foreground">Remittance Due:</span>
                        <span className="font-bold text-emerald-700">{item.amount} {item.currency}</span>
                    </div>
                    <div className="flex items-center justify-between text-meta">
                        <span className="text-muted-foreground">Current Status:</span>
                        <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-badge font-bold">
                            {item.status.toUpperCase()}
                        </Badge>
                    </div>
                </div>

                <p className="text-meta text-muted-foreground m-0 leading-relaxed">
                    Resending will dispatch a fresh email notification with the secure payment token directly to <strong>{item.authorEmail}</strong> and log an updated reminder event.
                </p>

                <DialogFooter className="gap-2 sm:gap-0 pt-2">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setOpen(false)}
                        disabled={loading}
                        className="rounded-lg"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        onClick={handleResend}
                        disabled={loading}
                        className="bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg cursor-pointer"
                    >
                        {loading ? (
                            <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
                                <span>Resending...</span>
                            </>
                        ) : (
                            <>
                                <span>⚠️ Confirm Resend</span>
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

const PaymentItemCard = React.memo(({ item, onUpdateStatus }: { item: PaymentRow, onUpdateStatus: (id: number, status: PaymentStatus, txId: string) => Promise<void> }) => (
    <Card key={item.id} className="border-border/70 shadow-2xs hover:border-primary/30 transition-all group overflow-hidden bg-card relative rounded-xl">
        <div className={`absolute top-0 left-0 w-1 h-full ${item.status === 'verified' ? 'bg-emerald-500' : item.status === 'paid' ? 'bg-blue-500' : item.status === 'waived' ? 'bg-purple-500' : 'bg-orange-500'} `} />
        <CardContent className="p-4 sm:p-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex-1 space-y-3 min-w-0 pl-1">
                    <div className="flex items-center gap-2.5">
                        <Badge className={`h-5 px-2.5 text-badge font-semibold rounded-md ${getStatusVariant(item.status)} `}>
                            {item.status === 'verified' ? 'Authorized' : item.status}
                        </Badge>
                        <div className="flex items-center gap-1.5 bg-muted/60 px-2.5 py-0.5 rounded text-meta font-mono border border-border/60 text-muted-foreground">
                            <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                            <span>{item.paperId}</span>
                        </div>
                    </div>
                    <h3 className="font-semibold text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                        {item.title}
                    </h3>
                    <div className="flex flex-wrap gap-6 sm:gap-10 items-center border-t border-border/50 pt-3 text-body-sm">
                        <div className="space-y-0.5">
                            <p className="text-meta">Author</p>
                            <div className="flex items-center gap-1.5 text-foreground font-medium">
                                <User className="w-3.5 h-3.5 text-primary" />
                                <span>{item.authorName}</span>
                            </div>
                        </div>
                        <div className="space-y-0.5">
                            <p className="text-meta">Remittance Amount</p>
                            <div className="flex items-center gap-1.5 text-emerald-600 font-bold">
                                <CreditCard className="w-3.5 h-3.5" />
                                <span>{item.amount} {item.currency}</span>
                            </div>
                        </div>
                        {item.provider === "bank_transfer" && item.transactionId && (
                            <div className="space-y-0.5">
                                <p className="text-meta">Author-submitted UTR / Reference</p>
                                <span className="font-mono text-foreground">{item.transactionId}</span>
                            </div>
                        )}
                        {item.paymentProofUrl && (
                            <div className="space-y-0.5">
                                <p className="text-meta">Payment Evidence</p>
                                <a
                                    href={item.paymentProofUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-primary underline underline-offset-2"
                                >
                                    {item.paymentProofName || "View uploaded receipt"}
                                </a>
                            </div>
                        )}
                    </div>
                </div>
                <div className="shrink-0 flex flex-wrap items-center gap-2.5 border-t lg:border-t-0 pt-3 lg:pt-0 border-border/50">
                    <div className="flex items-center gap-1.5">
                        <Button asChild variant="ghost" size="icon" aria-label="View manuscript detail" className="w-8 h-8 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors">
                            <Link href={`/admin/submissions/${item.submissionId}`} title="View manuscript detail">
                                <Eye className="w-4 h-4" />
                                <span className="sr-only">View manuscript detail</span>
                            </Link>
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label="Copy Payment Link"
                            title="Copy authenticated payment link to clipboard"
                            className="w-8 h-8 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                            onClick={async () => {
                                try {
                                    const res = await getPaymentSecureLink(item.paperId, item.authorEmail);
                                    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://ijitest.org';
                                    const payUrl = res.success && res.data ? res.data.paymentUrl : `${origin}/payment/${item.paperId}`;
                                    await navigator.clipboard.writeText(payUrl);
                                    toast.success("Authenticated Payment Link Copied", {
                                        description: payUrl
                                    });
                                } catch {
                                    const fallback = `${typeof window !== 'undefined' ? window.location.origin : 'https://ijitest.org'}/payment/${item.paperId}`;
                                    await navigator.clipboard.writeText(fallback);
                                    toast.success("Payment Link Copied", { description: fallback });
                                }
                            }}
                        >
                            <Copy className="w-4 h-4" />
                            <span className="sr-only">Copy Payment Link</span>
                        </Button>
                        <Button asChild variant="ghost" size="icon" aria-label={`Send payment request to ${item.authorName}`} className="w-8 h-8 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors">
                            <a 
                                href={`mailto:${item.authorEmail}?subject=${encodeURIComponent(`[IJITEST] Payment Request: Article Processing Charge for ${item.paperId}`)}&body=${encodeURIComponent(`Dear ${item.authorName},\n\nYour manuscript (${item.paperId}) has been accepted for publication in IJITEST.\n\nPlease complete your Article Processing Charge payment of ${item.amount} ${item.currency} using this secure link:\n\n${typeof window !== 'undefined' ? window.location.origin : 'https://ijitest.org'}/payment/${item.paperId}\n\nBest regards,\nDr. Ravi Babu T.\nEditor-in-Chief, IJITEST`)}`} 
                                title={`Send payment request email to ${item.authorName}`}
                            >
                                <Mail className="w-4 h-4" />
                                <span className="sr-only">Contact {item.authorName}</span>
                            </a>
                        </Button>
                        {item.status === 'pending' && (
                            <ResendPaymentModal item={item} />
                        )}
                        {['paid', 'verified'].includes(item.status) && (
                            <>
                                <Button asChild variant="ghost" size="icon" aria-label="Download Tax Invoice PDF" title="Download Tax Invoice PDF" className="w-8 h-8 rounded-lg text-muted-foreground hover:text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer">
                                    <a href={`/api/payments/invoice/${item.id}`} download target="_blank" rel="noopener noreferrer">
                                        <Download className="w-4 h-4" />
                                        <span className="sr-only">Download Invoice PDF</span>
                                    </a>
                                </Button>
                                <SendReceiptButton
                                    paymentId={item.id}
                                    className="w-8 h-8 rounded-lg text-muted-foreground hover:text-sky-600 hover:bg-sky-50 transition-colors cursor-pointer"
                                    aria-label="Email APC Receipt to Author"
                                    title="Email APC Receipt to Author"
                                >
                                    <Send className="w-4 h-4" />
                                    <span className="sr-only">Email APC Receipt to Author</span>
                                </SendReceiptButton>
                            </>
                        )}
                    </div>
                    <Separator orientation="vertical" className="h-6 mx-1 bg-border/70 hidden lg:block" />
                    {item.status === 'pending' ? (
                        <Button
                            onClick={async () => {
                                const txId = prompt("Enter Bank/Gateway Transaction Reference:", item.provider === "bank_transfer" ? item.transactionId || "" : "");
                                if (txId) {
                                    await onUpdateStatus(item.id, 'paid', txId);
                                }
                            }}
                            className="h-8 px-3 font-semibold gap-1.5 bg-card border border-secondary text-secondary hover:text-secondary-foreground hover:bg-secondary rounded-lg transition-colors cursor-pointer"
                        >
                            <CheckCircle className="w-3.5 h-3.5" /> Verify
                        </Button>
                    ) : item.status === 'paid' ? (
                        <Button
                            onClick={async () => {
                                if (confirm("Finalize archive authorization for this manuscript?")) {
                                    await onUpdateStatus(item.id, 'verified', item.transactionId || '');
                                }
                            }}
                            className="h-8 px-3 font-semibold gap-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors cursor-pointer shadow-xs"
                        >
                            <ShieldCheck className="w-3.5 h-3.5" /> Authorize Archive
                        </Button>
                    ) : item.status === 'verified' ? (
                        <div className="flex items-center gap-1.5 bg-emerald-50 px-3 py-1 rounded-md text-emerald-600 text-body-sm font-semibold border border-emerald-200/60">
                            <Globe className="w-3.5 h-3.5" />
                            <span>Archive Active</span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-1.5 bg-purple-50 px-3 py-1 rounded-md text-purple-600 text-body-sm font-semibold border border-purple-200/60">
                            <ArrowRight className="w-3.5 h-3.5" />
                            <span>Fee Waived</span>
                        </div>
                    )}
                </div>
            </div>
        </CardContent>
    </Card>
));

PaymentItemCard.displayName = 'PaymentItemCard';

export default function PaymentManagement() {
    const { data: payments = [], isLoading: loading } = usePayments();
    const { data: unpaidPapers = [] } = useUnpaidPapers();
    const initMutation = useInitializePayment();
    const updateMutation = useUpdatePaymentStatus();

    const settings = useSettingsContext();
    const defaultApcInr = settings.apcInr || '2500';
    const defaultApcUsd = settings.apcUsd || '50';

    const [showInitModal, setShowInitModal] = useState(false);
    const [selectedCurrency, setSelectedCurrency] = useState<'INR' | 'USD'>('INR');
    const [amountValue, setAmountValue] = useState<string>(defaultApcInr);
    const [selectedPaperId, setSelectedPaperId] = useState<string>('');
    const [paperPickerOpen, setPaperPickerOpen] = useState(false);
    const [paperSearchQuery, setPaperSearchQuery] = useState<string>('');
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    const selectedPaper = useMemo(() => {
        return unpaidPapers.find(p => p.id.toString() === selectedPaperId);
    }, [unpaidPapers, selectedPaperId]);

    const filteredUnpaidPapers = useMemo(() => {
        const q = paperSearchQuery.trim().toLowerCase();
        if (!q) return unpaidPapers;
        return unpaidPapers.filter(
            (p) =>
                p.paperId.toLowerCase().includes(q) ||
                p.title.toLowerCase().includes(q) ||
                p.authorName.toLowerCase().includes(q) ||
                (p.authorEmail ?? '').toLowerCase().includes(q),
        );
    }, [unpaidPapers, paperSearchQuery]);

    const handleCurrencyChange = (curr: 'INR' | 'USD') => {
        setSelectedCurrency(curr);
        if (curr === 'USD') {
            setAmountValue(defaultApcUsd);
        } else {
            setAmountValue(defaultApcInr);
        }
    };

    const handleModalOpenChange = (open: boolean) => {
        if (open) {
            setSelectedCurrency('INR');
            setAmountValue(defaultApcInr);
            setSelectedPaperId('');
            setPaperSearchQuery('');
            setPaperPickerOpen(false);
        }
        setShowInitModal(open);
    };

    // Defer the search query to improve typing responsiveness
    const deferredSearchQuery = useDeferredValue(searchQuery);

    const [, initPaymentAction, isInitPaymentPending] = useActionState(
        async (_prevState: unknown, formData: FormData): Promise<unknown> => {
            const submissionId = parseInt(formData.get('submissionId') as string);
            if (!Number.isFinite(submissionId) || submissionId <= 0) {
                toast.error("Please select an accepted paper.");
                return { success: false, error: "Please select an accepted paper." };
            }
            const amount = parseFloat(formData.get('amount') as string);
            const currency = formData.get('currency') as string;

            try {
                const res = await initMutation.mutateAsync({ submissionId, amount, currency });
                if (res.success) {
                    setShowInitModal(false);
                    setSelectedPaperId('');
                    const isResend = res.data?.isResend;
                    toast.success(isResend ? "Payment Link Resent" : "Transaction Initialized", {
                        description: res.data?.message || (isResend ? "Updated notification sent to author" : "Payment link generated"),
                    });
                } else {
                    toast.error(res.error);
                }
                return res;
            } catch {
                toast.error("Failed to process transaction");
                return { success: false, error: "Failed to process transaction" };
            }
        },
        null
    );

    const handleStatusUpdate = useCallback(async (id: number, status: PaymentStatus, transactionId: string) => {
        try {
            const res = await updateMutation.mutateAsync({ id, status, transactionId });
            if (res.success) {
                toast.success("Status Synchronized");
            } else {
                toast.error(res.error);
            }
        } catch {
            toast.error("Failed to update status");
        }
    }, [updateMutation]);

    const filteredPayments = useMemo(() => {
        return payments.filter(p => {
            const matchesSearch =
                p.title.toLowerCase().includes(deferredSearchQuery.toLowerCase()) ||
                p.authorName.toLowerCase().includes(deferredSearchQuery.toLowerCase()) ||
                p.paperId.toLowerCase().includes(deferredSearchQuery.toLowerCase()) ||
                (p.transactionId && p.transactionId.toLowerCase().includes(deferredSearchQuery.toLowerCase()));

            const matchesStatus = statusFilter === 'all' || p.status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [payments, deferredSearchQuery, statusFilter]);

    const revenueStats = useMemo(() => {
        return {
            gross: payments.filter(p => p.status === 'verified').reduce((acc, curr) => acc + parseFloat(curr.amount), 0),
            paid: payments.filter(p => p.status === 'paid' || p.status === 'verified').length,
            projected: payments.filter(p => p.status === 'pending').reduce((acc, curr) => acc + parseFloat(curr.amount), 0),
            pending: payments.filter(p => p.status === 'pending').length
        };
    }, [payments]);

    const stats = useMemo(() => [
        { label: 'Gross revenue (verified)', value: `₹${revenueStats.gross}`, variant: 'emerald', icon: <DollarSign className="w-4 h-4" /> },
        { label: 'Verified transactions', value: revenueStats.paid, variant: 'blue', icon: <CheckCircle className="w-4 h-4" /> },
        { label: 'Projected revenue', value: `₹${revenueStats.projected}`, variant: 'orange', icon: <History className="w-4 h-4" /> },
        { label: 'Pending requests', value: revenueStats.pending, variant: 'rose', icon: <Clock className="w-4 h-4" /> },
    ], [revenueStats]);

    if (loading) return (
        <div className="p-24 text-center space-y-4">
            <div className="w-10 h-10 border-2 border-primary/20 border-t-primary rounded-full animate-spin mx-auto" />
            <p className="text-caption text-muted-foreground animate-pulse font-medium">Verifying Financial Records...</p>
        </div>
    );

    return (
        <section className="space-y-4">
            {/* Header Section */}
            <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-border/70 pb-3 sm:pb-4">
                <div className="space-y-1">
                    <h1 className="panel-title font-bold text-primary">Financial Oversight</h1>
                    <p className="panel-subtitle text-body-sm text-muted-foreground">Article processing charge (APC) management and financial protocol enforcement.</p>
                </div>
                <div className="flex items-center gap-2.5">
                    <Dialog open={showInitModal} onOpenChange={handleModalOpenChange}>
                        <DialogTrigger asChild>
                            <Button className="btn-primary h-9">
                                <Plus className="w-4 h-4 mr-2" /> Initialize APC Request
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md rounded-2xl p-5 sm:p-6 bg-card border-border/70 shadow-2xl">
                            <DialogHeader className="space-y-2">
                                <DialogTitle className="font-semibold text-foreground tracking-tight">Manual Request</DialogTitle>
                                <DialogDescription className="text-caption text-muted-foreground leading-relaxed">
                                    Initialize a payment request for an accepted manuscript without automated triggers.
                                </DialogDescription>
                            </DialogHeader>
                            <form action={initPaymentAction} className="space-y-4 pt-2">
                                <div className="space-y-2 relative">
                                    <div className="flex items-center justify-between gap-2">
                                        <Label htmlFor="init-payment-paper" className="text-label text-foreground">Accepted Paper</Label>
                                        <span className="text-caption text-muted-foreground">
                                            {unpaidPapers.length} eligible
                                        </span>
                                    </div>
                                    <input type="hidden" name="submissionId" value={selectedPaperId} />
                                    <button
                                        id="init-payment-paper"
                                        type="button"
                                        aria-expanded={paperPickerOpen}
                                        onClick={() => setPaperPickerOpen((prev) => !prev)}
                                        className="flex items-center justify-between gap-2 h-10 w-full rounded-lg bg-background border border-border/70 px-3 text-left text-body-sm text-foreground hover:border-primary/40 transition-colors cursor-pointer"
                                    >
                                        {selectedPaper ? (
                                            <span className="truncate font-medium">
                                                {selectedPaper.paperId} | {selectedPaper.title}
                                            </span>
                                        ) : (
                                            <span className="truncate text-muted-foreground">
                                                {unpaidPapers.length === 0 ? "No accepted unpaid papers" : "Select target paper..."}
                                            </span>
                                        )}
                                        <ChevronDown className={`w-4 h-4 text-muted-foreground shrink-0 transition-transform ${paperPickerOpen ? 'rotate-180' : ''}`} />
                                    </button>

                                    {paperPickerOpen && (
                                        <div className="rounded-xl border border-border/70 bg-card shadow-lg overflow-hidden">
                                            <div className="p-2 border-b border-border/60 bg-muted/20">
                                                <InputGroup className="h-9 bg-background border-border/70 rounded-lg">
                                                    <InputGroupAddon>
                                                        <Search className="w-3.5 h-3.5 text-muted-foreground" />
                                                    </InputGroupAddon>
                                                    <InputGroupInput
                                                        type="search"
                                                        autoFocus
                                                        value={paperSearchQuery}
                                                        onChange={(e) => setPaperSearchQuery(e.target.value)}
                                                        placeholder="Search by Paper ID, title, or author..."
                                                        aria-label="Search accepted papers"
                                                        className="text-body-sm"
                                                    />
                                                </InputGroup>
                                            </div>
                                            <div className="max-h-56 overflow-y-auto p-1 space-y-0.5">
                                                {filteredUnpaidPapers.length === 0 ? (
                                                    <div className="px-3 py-4 text-center text-caption text-muted-foreground">
                                                        No matching accepted papers found.
                                                    </div>
                                                ) : (
                                                    filteredUnpaidPapers.map((paper) => {
                                                        const isSelected = paper.id.toString() === selectedPaperId;
                                                        return (
                                                            <button
                                                                key={paper.id}
                                                                type="button"
                                                                onClick={() => {
                                                                    setSelectedPaperId(paper.id.toString());
                                                                    if (paper.hasPaymentRequest && paper.existingAmount) {
                                                                        setAmountValue(paper.existingAmount);
                                                                        if (paper.existingCurrency === 'INR' || paper.existingCurrency === 'USD') {
                                                                            setSelectedCurrency(paper.existingCurrency);
                                                                        }
                                                                    }
                                                                    setPaperPickerOpen(false);
                                                                }}
                                                                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left text-body-sm transition-colors cursor-pointer ${
                                                                    isSelected
                                                                        ? 'bg-primary/10 text-primary font-medium'
                                                                        : 'hover:bg-muted/60 text-foreground'
                                                                }`}
                                                            >
                                                                <div className="min-w-0 flex-1 flex items-center gap-2">
                                                                    <Check className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'opacity-100 text-primary' : 'opacity-0'}`} />
                                                                    <div className="min-w-0">
                                                                        <div className="truncate font-medium">
                                                                            {paper.paperId} | {paper.title}
                                                                        </div>
                                                                        <div className="truncate text-caption text-muted-foreground">
                                                                            {paper.authorName}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                                {paper.hasPaymentRequest ? (
                                                                    <span className="shrink-0 text-badge font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                                                                        ⚠️ Sent ({paper.existingAmount} {paper.existingCurrency})
                                                                    </span>
                                                                ) : (
                                                                    <span className="shrink-0 text-badge font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                                                                        New
                                                                    </span>
                                                                )}
                                                            </button>
                                                        );
                                                    })
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {selectedPaper?.hasPaymentRequest && (
                                    <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-1.5 text-amber-950">
                                        <div className="flex items-center gap-1.5 font-bold text-body-sm text-amber-800">
                                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                                            <span>Warning ⚠️: Payment Link Already Sent</span>
                                        </div>
                                        <p className="text-meta text-amber-900 m-0 leading-relaxed">
                                            A payment request was already created for manuscript <strong>{selectedPaper.paperId}</strong> to <strong>{selectedPaper.authorName}</strong> ({selectedPaper.authorEmail}).
                                        </p>
                                        <div className="text-caption text-amber-800 font-medium pt-0.5 flex flex-wrap items-center gap-3">
                                            <span>• Existing Amount: {selectedPaper.existingAmount} {selectedPaper.existingCurrency}</span>
                                            <span>• Status: {selectedPaper.existingStatus?.toUpperCase()}</span>
                                        </div>
                                        <p className="text-caption text-amber-700 italic m-0 pt-0.5">
                                            Submitting will update the amount and <strong>resend</strong> the payment link email to the author.
                                        </p>
                                    </div>
                                )}
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="init-payment-amount" className="text-label text-foreground">Amount</Label>
                                        <Input
                                            id="init-payment-amount"
                                            name="amount"
                                            type="number"
                                            step="0.01"
                                            required
                                            value={amountValue}
                                            onChange={(e) => setAmountValue(e.target.value)}
                                            className="h-10 bg-background border-border/70 rounded-lg font-mono font-semibold"
                                            placeholder={selectedCurrency === 'INR' ? defaultApcInr : defaultApcUsd}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-label text-foreground">Currency</Label>
                                        <Select
                                            name="currency"
                                            value={selectedCurrency}
                                            onValueChange={(val: 'INR' | 'USD') => handleCurrencyChange(val)}
                                        >
                                            <SelectTrigger className="h-10 w-full rounded-lg bg-background border-border/70">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent className="rounded-xl border-border/70 bg-card">
                                                <SelectItem value="INR">INR (₹{defaultApcInr})</SelectItem>
                                                <SelectItem value="USD">USD (${defaultApcUsd})</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                <DialogFooter className="pt-4">
                                    <Button 
                                        type="submit" 
                                        disabled={isInitPaymentPending} 
                                        className={`w-full h-10 rounded-lg cursor-pointer font-bold ${
                                            selectedPaper?.hasPaymentRequest 
                                                ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-xs' 
                                                : 'btn-primary'
                                        }`}
                                    >
                                        {isInitPaymentPending 
                                            ? "Processing..." 
                                            : (selectedPaper?.hasPaymentRequest ? "⚠️ Resend Payment Request" : "Create Payment Request")}
                                    </Button>
                                </DialogFooter>
                            </form>
                        </DialogContent>
                    </Dialog>
                </div>
            </header>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {stats.map(stat => (
                    <Card key={stat.label} className="border-border/70 shadow-2xs bg-card rounded-xl">
                        <CardContent className="p-3.5 sm:p-4">
                            <div className="flex items-center justify-between mb-2">
                                <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${stat.variant === 'emerald' ? 'bg-emerald-500/10 text-emerald-600' : stat.variant === 'blue' ? 'bg-blue-500/10 text-blue-600' : stat.variant === 'orange' ? 'bg-orange-500/10 text-orange-600' : 'bg-rose-500/10 text-rose-600'} `}>
                                    <div className="[&>svg]:w-4 [&>svg]:h-4">
                                        {stat.icon}
                                    </div>
                                </div>
                                <Badge variant="outline" className="h-5 px-2 text-badge text-muted-foreground border-border/70">Live Metric</Badge>
                            </div>
                            <div className="space-y-0.5">
                                <p className="text-label text-muted-foreground">{stat.label}</p>
                                <h3 className="font-bold text-foreground">{stat.value}</h3>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Registry Search & Filter */}
            <div className="flex flex-col sm:flex-row items-center gap-2.5 bg-muted/20 p-2.5 sm:p-3 rounded-xl border border-border/70">
                <InputGroup className="flex-1 h-9 bg-card border-border/70 rounded-lg shadow-2xs">
                    <InputGroupAddon className="pl-3">
                        <Search className="w-4 h-4 text-muted-foreground" />
                    </InputGroupAddon>
                    <InputGroupInput
                        placeholder="Search by Title, ID, Author, or Transaction..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="h-full px-3 text-body-sm bg-transparent border-0 ring-0 focus-visible:ring-0"
                    />
                </InputGroup>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger className="h-9 px-3 bg-card border-border/70 rounded-lg shadow-2xs text-foreground min-w-[150px]">
                            <SelectValue placeholder="Global Status" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl border-border/70 bg-card">
                            <SelectItem value="all">Global Status</SelectItem>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="paid">Remitted</SelectItem>
                            <SelectItem value="verified">Verified</SelectItem>
                            <SelectItem value="waived">Waived</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {/* Payments List */}
            <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                    <div className="flex items-center gap-2">
                        <h2 className="text-label text-muted-foreground uppercase">Transaction Registry</h2>
                        <span className="badge-brand font-medium h-5 px-2 rounded-md inline-flex items-center justify-center">{filteredPayments.length}</span>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-3">
                    {filteredPayments.map((item) => (
                        <PaymentItemCard key={item.id} item={item} onUpdateStatus={handleStatusUpdate} />
                    ))}

                    {filteredPayments.length === 0 && !loading && (
                        <div className="flex flex-col items-center justify-center py-24 bg-card border border-dashed border-border/70 rounded-2xl space-y-4">
                            <div className="w-12 h-12 rounded-xl bg-muted/50 border border-border/70 flex items-center justify-center text-muted-foreground/30">
                                <AlertTriangle className="w-6 h-6" />
                            </div>
                            <div className="text-center space-y-1">
                                <h3 className="font-semibold text-foreground">No Records Found</h3>
                                <p className="text-caption text-muted-foreground max-w-sm">No financial transactions correlate with your active query.</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
