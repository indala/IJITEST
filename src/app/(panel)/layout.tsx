import { Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import { getServerSession } from "@/lib/auth";
import { connection } from 'next/server';
import { PanelShell } from './PanelShell';
import SocketProvider from '@/components/providers/SocketProvider';
import type { Metadata } from 'next';

export const metadata: Metadata = {
    robots: 'noindex',
};

function PanelShellFallback() {
    return (
        <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin opacity-20" />
            <p className="text-label font-semibold capitalize tracking-widest animate-pulse">Initializing panel clearance...</p>
        </div>
    );
}

async function PanelLayoutContent({
    children,
}: {
    children: React.ReactNode;
}) {
    await connection();
    const session = await getServerSession();

    return (
        <SocketProvider>
            <PanelShell session={session}>{children}</PanelShell>
        </SocketProvider>
    );
}

export default function PanelLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <Suspense fallback={<PanelShellFallback />}>
            <PanelLayoutContent>{children}</PanelLayoutContent>
        </Suspense>
    );
}
