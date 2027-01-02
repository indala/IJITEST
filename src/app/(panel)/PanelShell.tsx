"use client";

import { usePathname, useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import React, { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { sidebarItems, getFullHref } from '@/lib/navigation';
import { updateUserLastActive } from '@/actions/users';
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { PanelSidebar } from './_components/PanelSidebar';
import { PanelHeader } from './_components/PanelHeader';

import type { AppSession } from '@/lib/auth';
import { isUserRole } from '@/lib/auth-role';

interface PanelShellProps {
    children: React.ReactNode;
    session: AppSession | null;
}

export function PanelShell({ children, session }: PanelShellProps) {
    const pathname = usePathname();
    const router = useRouter();
    const { data: clientSession, isPending } = authClient.useSession();
    const queryClient = useQueryClient();
    const isRedirectingRef = useRef(false);
    const hadClientSessionRef = useRef(false);

    const status = isPending ? 'loading' : clientSession ? 'authenticated' : 'unauthenticated';

    useEffect(() => {
        if (clientSession?.user) {
            hadClientSessionRef.current = true;
            return;
        }
        if (
            status === 'unauthenticated'
            && (!session?.user || hadClientSessionRef.current)
            && !isRedirectingRef.current
        ) {
            isRedirectingRef.current = true;
            router.replace('/login');
        }
    }, [clientSession, status, session?.user, router]);

    const clientUser = clientSession?.user && isUserRole(clientSession.user.role)
        ? { ...clientSession.user, role: clientSession.user.role }
        : null;
    const user = clientUser ?? session?.user ?? null;
    const role = user?.role ?? 'reviewer';

    // Track user active status
    useEffect(() => {
        if (!user?.id || status !== 'authenticated') return;

        const updateActivity = () => {
            if (document.visibilityState === 'visible' && status === 'authenticated') {
                void updateUserLastActive();
            }
        };

        updateActivity();
        document.addEventListener('visibilitychange', updateActivity);
        const interval = setInterval(updateActivity, 5 * 60 * 1000);

        return () => {
            document.removeEventListener('visibilitychange', updateActivity);
            clearInterval(interval);
        };
    }, [user?.id, status]);

    const filteredItems = sidebarItems.filter(item =>
        item.roles.includes(role)
    ).map(item => ({
        ...item,
        fullHref: getFullHref(item, role)
    }));

    const handleLogout = async () => {
        if (isRedirectingRef.current) return;
        isRedirectingRef.current = true;
        queryClient.clear();
        try {
            await authClient.signOut();
        } finally {
            router.replace('/login');
        }
    };

    return (
        <SidebarProvider defaultOpen={true}>
            <div className="panel-shell flex min-h-dvh bg-muted/30 w-full transition-colors duration-500">
                <PanelSidebar
                    pathname={pathname}
                    user={user}
                    filteredItems={filteredItems}
                    handleLogout={handleLogout}
                />

                <SidebarInset className="flex flex-col min-w-0 bg-transparent">
                    <PanelHeader
                        filteredItems={filteredItems}
                        pathname={pathname}
                        user={user}
                        handleLogout={handleLogout}
                    />

                    <main className="panel-content">
                        {children}
                    </main>
                </SidebarInset>

            </div>
        </SidebarProvider>
    );
}