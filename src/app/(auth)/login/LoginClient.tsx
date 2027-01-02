"use client";

// Login Client Component for authentication form and submission.

import { useState, type SubmitEvent } from 'react';
import { Lock, Mail, Eye, EyeOff, ShieldCheck, Loader2, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';

export default function LoginClient({ journalName }: { journalName?: string }) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const callbackUrl = searchParams.get('callbackUrl');
    
    const [showPassword, setShowPassword] = useState(false);
    const [email, setEmail] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [isPending, setIsPending] = useState(false);

    const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (isPending) return;

        setError(null);
        setIsPending(true);

        try {
            const formData = new FormData(event.currentTarget);
            const emailValue = (formData.get('email') as string) || '';
            const password = (formData.get('password') as string) || '';

            const result = await authClient.signIn.email({
                email: emailValue,
                password,
            });

            if (result.error) {
                setError("Invalid email or password");
                setIsPending(false);
                return;
            }

            const { data: session } = await authClient.getSession();
            const role = session?.user.role;

            if (callbackUrl && callbackUrl.startsWith('/') && !callbackUrl.startsWith('//')) {
                router.replace(callbackUrl);
            } else if (role) {
                router.replace(`/${role}`);
            } else {
                setError("Unable to load your session. Please try again.");
                setIsPending(false);
            }
        } catch {
            setError("Unable to sign in right now. Please try again.");
            setIsPending(false);
        }
    };

    return (
        <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4 2xl:p-8 relative">
            <Link
                href="/"
                className="absolute top-4 left-4 md:top-6 md:left-6 lg:top-8 lg:left-8 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border/50 bg-card text-caption font-semibold text-muted-foreground hover:text-primary hover:bg-muted/30 transition-all shadow-sm group"
            >
                <Home className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
                <span>Back to Home</span>
            </Link>
            <div className="max-w-md w-full 2xl:max-w-lg">
                <section className="text-center mb-8 2xl:mb-12">
                    <div className="bg-primary/5 w-16 h-16 2xl:w-20 2xl:h-20 rounded-xl 2xl:rounded-2xl flex items-center justify-center mx-auto mb-4 2xl:mb-6 border border-primary/10">
                        <Lock className="w-8 h-8 2xl:w-10 2xl:h-10 text-primary" />
                    </div>
                    <h1 className="mb-1 2xl:mb-2">Portal Access</h1>
                    <p className="font-medium leading-relaxed text-center ">
                        {journalName || "International Journal of Innovative Trends in Science, Engineering and Technology"}
                    </p>
                </section>

                <div className="bg-card p-8 2xl:p-10 rounded-xl 2xl:rounded-2xl border border-border/50 shadow-sm overflow-hidden">
                    {error && (
                        <div
                            id="login-error"
                            role="alert"
                            className="mb-6 p-4 bg-destructive/5 border border-destructive/10 text-destructive rounded-lg text-caption font-semibold flex items-center gap-2"
                        >
                            <ShieldCheck className="w-4 h-4 text-destructive" />
                            {error}
                        </div>
                    )}
                    <form onSubmit={handleSubmit} className="space-y-6 2xl:space-y-8">
                        <div className="space-y-2 2xl:space-y-3">
                            <label htmlFor="email" className="form-label-brand font-bold text-muted-foreground uppercase tracking-widest ml-1">Email Address</label>
                            <InputGroup className="h-11 2xl:h-13 rounded-lg 2xl:rounded-xl border-border/50 bg-muted/20">
                                <InputGroupAddon align="inline-start" className="pl-3 2xl:pl-4">
                                    <Mail className="w-4 h-4 2xl:w-5 2xl:h-5 text-muted-foreground/60" />
                                </InputGroupAddon>
                                <InputGroupInput
                                    id="email"
                                    name="email"
                                    type="email"
                                    required
                                    disabled={isPending}
                                    placeholder="editor@ijitest.org"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    autoComplete="email"
                                    autoCapitalize="none"
                                    autoCorrect="off"
                                    spellCheck="false"
                                    aria-describedby={error ? "login-error" : undefined}
                                    aria-invalid={error ? "true" : "false"}
                                    className="text-caption font-medium placeholder:text-muted-foreground/50"
                                />
                            </InputGroup>
                        </div>

                        <div className="space-y-2 2xl:space-y-3">
                            <label htmlFor="password" className="form-label-brand font-bold text-muted-foreground uppercase tracking-widest ml-1">Password</label>
                            <InputGroup className="h-11 2xl:h-13 rounded-lg 2xl:rounded-xl border-border/50 bg-muted/20">
                                <InputGroupAddon align="inline-start" className="pl-3 2xl:pl-4">
                                    <Lock className="w-4 h-4 2xl:w-5 2xl:h-5 text-muted-foreground/60" />
                                </InputGroupAddon>
                                <InputGroupInput
                                    id="password"
                                    name="password"
                                    type={showPassword ? "text" : "password"}
                                    required
                                    disabled={isPending}
                                    placeholder="••••••••"
                                    autoComplete="current-password"
                                    aria-describedby={error ? "login-error" : undefined}
                                    aria-invalid={error ? "true" : "false"}
                                    className="text-caption font-medium placeholder:text-muted-foreground/50"
                                />
                                <InputGroupAddon align="inline-end" className="pr-1 2xl:pr-2">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        aria-label={showPassword ? "Hide password" : "Show password"}
                                        disabled={isPending}
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="h-8 w-8 2xl:h-10 2xl:w-10 text-muted-foreground/60 hover:text-primary transition-colors hover:bg-transparent"
                                    >
                                        {showPassword ? <EyeOff className="w-4 h-4 2xl:w-5 2xl:h-5" /> : <Eye className="w-4 h-4 2xl:w-5 2xl:h-5" />}
                                    </Button>
                                </InputGroupAddon>
                            </InputGroup>
                        </div>

                        <div className="flex items-center justify-between pt-2 2xl:pt-3">
                            <label className="flex items-center gap-2 cursor-pointer group">
                                <span className="text-label font-bold text-muted-foreground tracking-widest uppercase">Remember session</span>
                            </label>
                            <Link href="/auth/forgot-password" title="Forgot Password" className="text-label font-bold text-primary hover:text-primary/80 tracking-widest uppercase transition-colors">
                                Forgot Password?
                            </Link>
                        </div>

                        <LoginSubmitButton pending={isPending} />
                    </form>
                </div>

                <span className="text-center mt-8 2xl:mt-12 text-label text-muted-foreground font-semibold tracking-widest uppercase opacity-40 block">
                    Authorized Access Only
                </span>
            </div>
        </main>
    );
}

function LoginSubmitButton({ pending }: { pending: boolean }) {
    return (
        <Button
            type="submit"
            disabled={pending}
            className="w-full h-11 2xl:h-13 btn-primary rounded-lg 2xl:rounded-xl shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
        >
            {pending ? (
                <>Logging in <Loader2 className="w-4 h-4 2xl:w-5 2xl:h-5 animate-spin" /></>
            ) : (
                <>Login <ShieldCheck className="w-4 h-4 2xl:w-5 2xl:h-5" /></>
            )}
        </Button>
    );
}