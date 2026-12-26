"use client";

import Link from 'next/link';
import { LogOut, User as UserIcon } from 'lucide-react';
import {
    Avatar,
    AvatarFallback,
} from "@/components/ui/avatar";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import type { AppSession } from "@/lib/auth";

interface UserNavProps {
    user: AppSession['user'] | null;
    handleLogout: () => Promise<void>;
}

export function UserNav({ user, handleLogout }: UserNavProps) {
    const roleLabel = (user?.role || 'staff').toUpperCase().replaceAll('_', ' ');
    const displayName = user?.name || '';
    const initial = displayName ? displayName.charAt(0).toUpperCase() : null;

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button
                    type="button"
                    className="flex items-center gap-2.5 sm:gap-3 cursor-pointer hover:bg-muted/50 px-2 py-1.5 rounded-lg transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                >
                    <Avatar className="size-8 sm:size-9 shrink-0">
                        <AvatarFallback className="bg-primary text-primary-foreground text-sm font-semibold">
                            {initial ?? <UserIcon className="size-4" />}
                        </AvatarFallback>
                    </Avatar>
                    <div className="hidden sm:flex flex-col items-start gap-0.5 min-w-0">
                        <span className="panel-body font-medium text-foreground leading-none truncate max-w-36 md:max-w-44">
                            {displayName || 'Account'}
                        </span>
                        <span className="text-2xs text-muted-foreground leading-none font-normal uppercase tracking-wider">
                            {roleLabel}
                        </span>
                    </div>
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel className="font-semibold">My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <div className="px-2 py-1.5 space-y-1">
                    <span className="panel-body font-medium leading-none block truncate text-foreground">
                        {displayName || 'Account'}
                    </span>
                    {user?.email && (
                        <span className="panel-meta leading-tight block truncate">
                            {user.email}
                        </span>
                    )}
                    <div className="pt-1">
                        <span className="text-2xs bg-muted px-1.5 py-0.5 rounded border uppercase tracking-wider font-semibold text-muted-foreground">
                            {roleLabel}
                        </span>
                    </div>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild className="cursor-pointer">
                    <Link href={`/${user?.role || 'reviewer'}/profile`}>
                        <UserIcon className="mr-2 size-4 text-primary" />
                        <span>Profile settings</span>
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                    onClick={handleLogout}
                    className="text-destructive cursor-pointer focus:text-destructive focus:bg-destructive/10"
                >
                    <LogOut className="mr-2 size-4 text-destructive" />
                    <span>Log out</span>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
