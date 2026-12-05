'use client';

import { useState, useEffect, useRef, useActionState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useSettingsContext } from '@/components/providers/SettingsContext';
import { requestTrackingVerification, trackManuscript } from '@/actions/track';
import type { ActionResponse, TrackedManuscript } from "@/db/contracts";
import type { Submission, User as DBUser } from "@/db/models";
import type { JournalSettings } from "@/db/protocols";
import { TrackSearchForm } from './TrackSearchForm';
import { TrackedManuscriptCard } from './TrackedManuscriptCard';
import { TrackErrorCard } from './TrackErrorCard';

interface TrackClientProps {
    journalShortName?: JournalSettings['journalShortName'];
}

export default function TrackClient({ journalShortName }: TrackClientProps) {
    const settings = useSettingsContext();
    const searchParams = useSearchParams();
    const [paperIdInput, setPaperIdInput] = useState<Submission['paperId']>(searchParams.get('id') || '');
    const [emailInput, setEmailInput] = useState<DBUser['email']>('');
    const [codeInput, setCodeInput] = useState<string>('');
    const [codeSent, setCodeSent] = useState<boolean>(false);

    const [localState, setLocalState] = useState<ActionResponse<{ manuscript: TrackedManuscript }> | null>(null);

    const [, formAction] = useActionState(
        async (
            _prevState: ActionResponse<{ manuscript: TrackedManuscript }> | null,
            formData: FormData
        ): Promise<ActionResponse<{ manuscript: TrackedManuscript }> | null> => {
            const paperId = (formData.get('paperId') as string) || '';
            const email = (formData.get('email') as string) || '';
            const verificationCode = (formData.get('verificationCode') as string) || '';

            if (!paperId.trim()) {
                const err: ActionResponse<{ manuscript: TrackedManuscript }> = { success: false, error: "Manuscript ID is required." };
                setLocalState(err);
                return err;
            }
            if (!email.trim()) {
                const err: ActionResponse<{ manuscript: TrackedManuscript }> = { success: false, error: "Email Address is required." };
                setLocalState(err);
                return err;
            }

            setLocalState(null);

            if (!codeSent) {
                const reqRes = await requestTrackingVerification(paperId.trim(), email.trim());
                if (!reqRes.success) {
                    const err: ActionResponse<{ manuscript: TrackedManuscript }> = { success: false, error: reqRes.error };
                    setLocalState(err);
                    return err;
                }
                setCodeSent(true);
                return null;
            }

            if (!verificationCode.trim()) {
                const err: ActionResponse<{ manuscript: TrackedManuscript }> = { success: false, error: "Verification code is required." };
                setLocalState(err);
                return err;
            }

            const result = await trackManuscript(paperId.trim(), email.trim(), verificationCode.trim());
            setLocalState(result);
            return result;
        },
        null
    );

    const manuscript = localState?.success ? localState.data?.manuscript : null;
    const errorMessage = localState?.success ? null : localState?.error;
    const isSuccess = !!localState?.success;
    const isError = localState !== null && !localState.success;

    const resultsRef = useRef<HTMLDivElement>(null);
    const resolvedShortName = journalShortName || settings['journalShortName'] || '';

    useEffect(() => {
        if ((isSuccess || isError) && resultsRef.current) {
            const offset = 80;
            const elementPosition = resultsRef.current.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - offset;

            window.scrollTo({
                top: offsetPosition,
                behavior: 'smooth'
            });
        }
    }, [isSuccess, isError]);

    return (
        <section className="container-responsive section-vertical">
            <TrackSearchForm
                paperIdInput={paperIdInput}
                emailInput={emailInput}
                codeInput={codeInput}
                codeSent={codeSent}
                onPaperIdChange={(val) => {
                    setPaperIdInput(val);
                    setCodeSent(false);
                    setCodeInput('');
                    setLocalState(null);
                }}
                onEmailChange={(val) => {
                    setEmailInput(val);
                    setCodeSent(false);
                    setCodeInput('');
                    setLocalState(null);
                }}
                onCodeChange={(val) => {
                    setCodeInput(val);
                    setLocalState(null);
                }}
                onResetCode={() => {
                    setCodeSent(false);
                    setCodeInput('');
                    setLocalState(null);
                }}
                formAction={formAction}
                journalShortName={resolvedShortName}
            />

            <div id="tracking-results" ref={resultsRef} className="mt-6 sm:mt-8 scroll-mt-24 max-w-3xl mx-auto w-full">
                {isSuccess && manuscript && (
                    <TrackedManuscriptCard manuscript={manuscript} />
                )}

                {isError && (
                    <TrackErrorCard
                        errorMessage={errorMessage}
                        onRetry={() => setLocalState(null)}
                    />
                )}
            </div>
        </section>
    );
}
