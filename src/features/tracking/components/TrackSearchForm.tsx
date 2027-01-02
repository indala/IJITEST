import { Search, ShieldAlert, ShieldCheck, FileText, User, ArrowRight, Loader2, KeyRound } from 'lucide-react';
import { useFormStatus } from 'react-dom';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { Submission, User as DBUser } from "@/db/models";
import type { JournalSettings } from "@/db/protocols";

function TrackButton({ label }: { label: string }) {
    const { pending } = useFormStatus();
    return (
        <Button
            type="submit"
            disabled={pending}
            size="lg"
            className="w-full"
        >
            {pending ? (
                <>
                    Processing <Loader2 className="w-4 h-4 animate-spin" />
                </>
            ) : (
                <>
                    {label} <ArrowRight className="w-4 h-4" />
                </>
            )}
        </Button>
    );
}

interface TrackSearchFormProps {
    paperIdInput: Submission['paperId'];
    emailInput: DBUser['email'];
    codeInput: string;
    codeSent: boolean;
    isStaff?: boolean;
    skipVerification?: boolean;
    sessionRole?: string | undefined;
    onPaperIdChange: (val: Submission['paperId']) => void;
    onEmailChange: (val: DBUser['email']) => void;
    onCodeChange: (val: string) => void;
    onResetCode: () => void;
    formAction: (formData: FormData) => void;
    journalShortName?: JournalSettings['journalShortName'];
}

export function TrackSearchForm({
    paperIdInput,
    emailInput,
    codeInput,
    codeSent,
    isStaff = false,
    skipVerification = false,
    sessionRole,
    onPaperIdChange,
    onEmailChange,
    onCodeChange,
    onResetCode,
    formAction,
    journalShortName = '',
}: TrackSearchFormProps) {
    const buttonLabel = skipVerification
        ? "Track Manuscript"
        : codeSent
            ? "Verify & Track Manuscript"
            : "Send Verification Code";

    return (
        <div className="bg-card border border-border/70 rounded-xl overflow-hidden shadow-2xs max-w-3xl mx-auto w-full group">
            <div className="bg-primary p-4 sm:p-6 text-white relative overflow-hidden">
                <div className="relative z-10 flex flex-col sm:flex-row items-center gap-4">
                    <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center text-white border border-white/20 shrink-0">
                        <Search className="w-6 h-6" />
                    </div>
                    <div className="text-center sm:text-left space-y-0.5">
                        <h2 className="m-0 text-white">Track Manuscript Status</h2>
                        <p className="text-white/70 m-0 flex items-center justify-center sm:justify-start gap-1.5">
                            {skipVerification ? (
                                <>
                                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                                    {isStaff
                                        ? `Signed in as ${sessionRole} — direct tracking enabled`
                                        : "Signed in as author — OTP not required for your own manuscripts"}
                                </>
                            ) : (
                                <>
                                    <ShieldAlert className="w-3.5 h-3.5 text-white/50" /> Secure Email-Verified Tracking
                                </>
                            )}
                        </p>
                    </div>
                </div>
            </div>

            <div className="p-4 sm:p-6">
                <form action={formAction} className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                    <div className={isStaff ? "sm:col-span-2 space-y-1.5" : "space-y-1.5"}>
                        <label htmlFor="track-paper-id" className="text-label text-muted-foreground ml-0.5">Manuscript ID</label>
                        <div className="relative">
                            <Input
                                id="track-paper-id"
                                name="paperId"
                                value={paperIdInput}
                                onChange={(e) => onPaperIdChange(e.target.value)}
                                required
                                autoFocus={isStaff}
                                readOnly={codeSent && !skipVerification}
                                className="h-10 rounded-lg bg-muted/20 border-border/70 text-primary px-3 text-body-sm"
                                placeholder={`${journalShortName}-2026-XXX`}
                            />
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground/40">
                                <FileText className="w-4 h-4" />
                            </div>
                        </div>
                    </div>
                    {!isStaff && (
                        <div className="space-y-1.5">
                            <label htmlFor="track-author-email" className="text-label text-muted-foreground ml-0.5">Corresponding Author Email</label>
                            <div className="relative">
                                <Input
                                    id="track-author-email"
                                    type="email"
                                    name="email"
                                    value={emailInput}
                                    onChange={(e) => onEmailChange(e.target.value)}
                                    autoFocus={!!paperIdInput && !emailInput}
                                    required
                                    readOnly={codeSent && !skipVerification}
                                    className="h-10 rounded-lg bg-muted/20 border-border/70 text-primary px-3 text-body-sm"
                                    placeholder="author@institution.edu"
                                />
                                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground/40">
                                    <User className="w-4 h-4" />
                                </div>
                            </div>
                        </div>
                    )}

                    {codeSent && !skipVerification && (
                        <div className="sm:col-span-2 space-y-2 p-3.5 rounded-lg bg-muted/30 border border-border/60">
                            <div className="flex items-center justify-between gap-2">
                                <label htmlFor="track-verification-code" className="text-label text-primary font-semibold">
                                    Email Verification Code
                                </label>
                                <button
                                    type="button"
                                    onClick={onResetCode}
                                    className="text-caption text-secondary hover:underline cursor-pointer"
                                >
                                    Change email / request new code
                                </button>
                            </div>
                            <div className="relative">
                                <Input
                                    id="track-verification-code"
                                    name="verificationCode"
                                    value={codeInput}
                                    onChange={(e) => onCodeChange(e.target.value)}
                                    required
                                    autoFocus
                                    maxLength={12}
                                    className="h-10 rounded-lg bg-background border-border/70 text-primary px-3 font-mono tracking-widest text-body-sm"
                                    placeholder="Enter 6-digit code sent to your email"
                                />
                                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground/40">
                                    <KeyRound className="w-4 h-4" />
                                </div>
                            </div>
                            <p className="text-caption text-muted-foreground m-0">
                                If your Paper ID and corresponding author email match our records, a one-time 6-digit code has been sent (valid for 15 minutes).
                            </p>
                        </div>
                    )}

                    <div className="sm:col-span-2 pt-2">
                        <TrackButton label={buttonLabel} />
                    </div>
                </form>
            </div>
        </div>
    );
}
