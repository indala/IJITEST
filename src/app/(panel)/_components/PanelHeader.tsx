import { SidebarTrigger } from "@/components/ui/sidebar"
import { Separator } from "@/components/ui/separator";
import NotificationCenter from '@/features/notifications/components/NotificationCenter';
import PurgeCacheButton from '@/components/admin/PurgeCacheButton';
import { UserNav } from './UserNav';

import type { AppSession } from "@/lib/auth";

interface PanelHeaderProps {
    filteredItems: { name: string; fullHref: string; [key: string]: unknown }[];
    pathname: string;
    user: AppSession['user'] | null;
    handleLogout: () => Promise<void>;
}

export function PanelHeader({
    filteredItems,
    pathname,
    user,
    handleLogout,
}: PanelHeaderProps) {
    const activeItem = filteredItems.find(i => 
        pathname === i.fullHref || 
        (i.fullHref !== '/author' && i.fullHref !== '/editor' && i.fullHref !== '/reviewer' && i.fullHref !== '/admin' && pathname.startsWith(i.fullHref + '/'))
    );

    const isStaff = user?.role === 'admin' || user?.role === 'editor';

    return (
        <header className="bg-background/95 backdrop-blur-sm border-b border-border/70 flex items-center justify-between px-4 sm:px-6 h-14 sticky top-0 z-30 transition-colors">
            <div className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
                <SidebarTrigger className="lg:hidden h-8 w-8 cursor-pointer text-primary shrink-0" />
                <div className="flex flex-col min-w-0 flex-1">
                    <h1 className="panel-header-title truncate m-0 ">
                        {activeItem?.name || 'Overview'}
                    </h1>
                </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                {isStaff && <PurgeCacheButton />}
                <NotificationCenter />
                <Separator orientation="vertical" className="mx-0.5 h-5 hidden sm:block bg-primary/10" />
                <UserNav
                    user={user}
                    handleLogout={handleLogout}
                />
            </div>
        </header>
    );
}
