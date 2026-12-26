import React from 'react';
import {
    FileStack, Users, Activity, AlertCircle, TrendingUp, ArrowRight, UserPlus, FileText, Clock, ExternalLink,
    CreditCard, ClipboardList, Download, Shield, ShieldCheck, Box, HardDrive, BookOpen
} from 'lucide-react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { NumberTicker } from '@/components/ui/number-ticker';

import type { Application, UserRole } from '@/db/types';
import { cn, formatDate } from '@/lib/utils';
import {
    DashboardStatsSkeleton,
    DashboardSubmissionsSkeleton,
    DashboardHealthSkeleton
} from './DashboardSkeletons';

export interface Stat {
    label: string;
    value: number | string;
    icon: string;
    variant: string;
    prefix?: string;
}

export interface HealthMetric {
    label: string;
    icon: string;
    status: string;
    value: string;
}

const ICON_MAP: Record<string, React.ElementType> = {
    FileStack, Users, Activity, AlertCircle, TrendingUp, ArrowRight, UserPlus, FileText, Clock, ExternalLink,
    CreditCard, ClipboardList, Download, Shield, ShieldCheck, Box, HardDrive, BookOpen
};

export interface DashboardUser {
    id: string;
    email?: string | null;
    role: string;
    name?: string | null;
    profile?: {
        fullName: string | null;
    } | null;
}

export interface DashboardSubmission {
    id: number;
    paperId: string;
    status: string;
    submittedAt: Date | string | null;
    title: string | null;
    authorName?: string | null;
}

export interface DashboardStaff {
    id: string;
    email: string | null;
    role: string;
    fullName?: string | null;
    lastActiveAt?: Date | string | null;
}

const formatLastActive = (dateStr: Date | string | null | undefined) => {
    if (!dateStr) return "never active";
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return "active now";
    if (diffMins < 60) return `active ${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `active ${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return "active yesterday";
    return `active ${diffDays}d ago`;
};

const isRecentlyActive = (dateStr: Date | string | null | undefined) => {
    if (!dateStr) return false;
    return Date.now() - new Date(dateStr).getTime() < 15 * 60 * 1000;
};

export interface DashboardRegistryProps {
    role: Extract<UserRole, 'admin' | 'editor' | 'author'>;
    user: DashboardUser | null | undefined;
    stats?: Stat[];
    statsSlot?: React.ReactNode;
    recentSubmissions?: DashboardSubmission[];
    recentSubmissionsSlot?: React.ReactNode;
    mySubmissions?: DashboardSubmission[];
    mySubmissionsSlot?: React.ReactNode;
    healthMetrics?: HealthMetric[];
    healthMetricsSlot?: React.ReactNode;
    pendingApplications?: Application[];
    pendingApplicationsSlot?: React.ReactNode;
    allStaff?: DashboardStaff[];
    allStaffSlot?: React.ReactNode;
    extraActions?: React.ReactNode;
    recentSubmissionsTitle?: string;
    children?: React.ReactNode;
    metricsLabels?: {
        pubRate: string;
        revRate: string;
    };
    percentages?: {
        pub: number;
        rev: number;
    };
    activityOverviewSlot?: React.ReactNode;
}

/* Modular Subcomponents for Parallel Suspense Streaming */

export function DashboardStatsGrid({ stats }: { stats: Stat[] }) {
    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
            {stats.map((stat) => (
                <Card key={stat.label} className="border-border/50 shadow-2xs bg-card transition-all rounded-xl py-0">
                    <CardContent className="p-3 sm:p-4 flex items-center justify-between gap-3">
                        <div className="flex flex-col items-start gap-2 min-w-0">
                            <div className={`size-9 sm:size-10 rounded-lg flex items-center justify-center border border-border/5 shrink-0 ${
                                stat.variant === 'primary' ? 'bg-primary/5 text-primary' : 'bg-muted/50 text-muted-foreground'
                            }`}>
                                <div className="[&>svg]:size-4 sm:[&>svg]:size-5">
                                    {(() => {
                                        const Icon = ICON_MAP[stat.icon] || Box;
                                        return <Icon />;
                                    })()}
                                </div>
                            </div>
                            <span className="panel-label block uppercase truncate w-full">{stat.label}</span>
                        </div>
                        <div className="panel-kpi shrink-0 text-right">
                            {typeof stat.value === 'number' ? <NumberTicker value={stat.value} prefix={stat.prefix || ""} /> : stat.value}
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}

export function DashboardRecentSubmissionsCard({
    recentSubmissions,
    recentSubmissionsTitle = "Submissions",
    role
}: {
    recentSubmissions: DashboardSubmission[];
    recentSubmissionsTitle?: string;
    role: string;
}) {
    return (
        <Card className="border-border/70 shadow-2xs bg-card rounded-xl py-0 gap-0">
            <CardHeader className="flex flex-row items-center justify-between p-3 sm:p-3.5 border-b border-border/70">
                <CardTitle className="panel-section-title text-primary m-0">
                    {recentSubmissionsTitle}
                </CardTitle>
                <Button asChild variant="ghost" size="sm" className="text-primary hover:bg-primary/10 rounded-lg font-semibold h-8 px-2.5">
                    <Link href={`/${role}/submissions`} className="flex items-center gap-1">
                        View all <ArrowRight className="w-3.5 h-3.5 ml-1" />
                    </Link>
                </Button>
            </CardHeader>
            <CardContent className="p-0">
                <div className="divide-y divide-border/50">
                    {recentSubmissions.length === 0 ? (
                        <div className="p-8 text-center panel-meta text-muted-foreground/60">No submissions found.</div>
                    ) : recentSubmissions.map((sub) => (
                        <Link
                            href={`/${role}/submissions/${sub.id}`}
                            key={sub.id}
                            className="flex items-center justify-between gap-3 px-3.5 py-2.5 sm:py-3 hover:bg-muted/30 transition-all group"
                        >
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-9 h-7 rounded bg-muted/60 flex flex-col items-center justify-center panel-label font-bold border border-border/60 shrink-0">
                                    <span className="text-primary">{sub.paperId?.split('-').pop()}</span>
                                </div>
                                <div className="min-w-0">
                                    <div className="panel-body font-medium truncate group-hover:text-primary transition-colors">{sub.title}</div>
                                    <span className="panel-meta block truncate">
                                        {sub.authorName} • {formatDate(sub.submittedAt)}
                                    </span>
                                </div>
                            </div>
                            <Badge className={`px-2 py-0.5 text-2xs font-semibold rounded-md border-none shrink-0 capitalize ${
                                sub.status === 'published' ? 'bg-emerald-50 text-emerald-600' :
                                sub.status === 'rejected' ? 'bg-rose-50 text-rose-600' :
                                'badge-brand'} `}>
                                {sub.status?.replace('_', ' ')}
                            </Badge>
                        </Link>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}

export function DashboardApplicationsCard({ pendingApplications }: { pendingApplications: Application[] }) {
    if (pendingApplications.length === 0) return null;
    return (
        <Card className="border-border/70 shadow-2xs bg-card rounded-xl">
            <CardHeader className="p-3.5 sm:p-4 border-b border-border/70 bg-muted/20">
                <CardTitle className="panel-section-title flex items-center gap-2 m-0">
                    <ClipboardList className="w-4 h-4 text-primary" /> Pending Applications
                </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
                <div className="divide-y divide-border/30">
                    {pendingApplications.map((app) => (
                        <div key={app.id} className="p-3.5 space-y-2">
                            <div className="flex items-center justify-between">
                                <Badge variant="outline" className="badge-brand font-medium h-5 rounded px-2">{app.type}</Badge>
                                <span className="panel-meta">{app.createdAt ? new Date(app.createdAt).toLocaleDateString() : ''}</span>
                            </div>
                            <div className="panel-body font-medium">{app.fullName}</div>
                            <Button asChild size="sm" variant="outline" className="w-full h-8 rounded-lg hover:bg-muted font-medium">
                                <Link href="/admin/applications">Review</Link>
                            </Button>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}

export function DashboardMySubmissionsGrid({ mySubmissions }: { mySubmissions: DashboardSubmission[] }) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {mySubmissions.length === 0 ? (
                <Card className="md:col-span-2 lg:col-span-3 border-dashed border bg-muted/20 py-8 text-center rounded-xl border-border/70">
                    <div className="max-w-xs mx-auto space-y-3">
                        <div className="w-10 h-10 rounded-xl bg-card border border-border/70 flex items-center justify-center mx-auto">
                            <FileText className="w-5 h-5 text-muted-foreground/40" />
                        </div>
                        <p className="panel-meta m-0 px-4">Submit and track your own manuscripts from the portal.</p>
                        <Button asChild className="btn-primary">
                            <Link href="/submit">Submit Paper</Link>
                        </Button>
                    </div>
                </Card>
            ) : mySubmissions.map((paper) => (
                <Card key={paper.id} className="border-border/70 shadow-2xs bg-card hover:border-primary/30 transition-all group overflow-hidden rounded-xl py-0 gap-0">
                    <div className="p-3 sm:p-4 space-y-2.5">
                        <div className="flex items-center justify-between">
                            <Badge variant="outline" className="panel-meta px-2 py-0.5 rounded border-border/70">ID: {paper.paperId}</Badge>
                            <Badge className={`panel-meta py-0.5 px-2.5 border-none rounded capitalize ${
                                    paper.status === 'published' ? 'bg-emerald-50 text-emerald-600' :
                                    paper.status === 'rejected' ? 'bg-rose-50 text-rose-600' :
                                    'badge-brand'
                                } `}>
                                {paper.status}
                            </Badge>
                        </div>
                        <div className="panel-body font-semibold line-clamp-2 h-10 group-hover:text-primary transition-colors leading-snug">{paper.title}</div>
                        <div className="flex items-center justify-between pt-3 border-t border-border/50">
                            <span className="panel-meta flex items-center gap-1.5"><Clock className="w-3 h-3" /> {formatDate(paper.submittedAt)}</span>
                            <Button asChild variant="ghost" size="sm" className="h-8 px-3 text-primary hover:bg-primary/10 rounded-lg font-semibold">
                                <Link href={`/track?id=${paper.paperId}`} className="flex items-center gap-1.5">
                                    Track <ExternalLink className="w-3 h-3" />
                                </Link>
                            </Button>
                        </div>
                    </div>
                    <div className="h-1 bg-muted overflow-hidden">
                        <div
                            className={cn(
                                "h-full transition-all duration-700",
                                paper.status === 'published' ? 'bg-emerald-500 w-full' : 'bg-primary w-1/5'
                            )}
                        />
                    </div>
                </Card>
            ))}
        </div>
    );
}

export function DashboardActivityOverviewCard({
    metricsLabels = { pubRate: "Publication Rate", revRate: "Review Rate" },
    percentages = { pub: 0, rev: 0 }
}: {
    metricsLabels?: { pubRate: string; revRate: string };
    percentages?: { pub: number; rev: number };
}) {
    return (
        <Card className="p-3.5 sm:p-4 border-border/70 shadow-2xs bg-card rounded-xl">
            <div className="panel-label mb-3 uppercase">Activity Overview</div>
            <div className="space-y-3">
                <div>
                    <div className="flex justify-between panel-label mb-1 uppercase">
                        <span>{metricsLabels.pubRate}</span>
                        <span>{percentages.pub.toFixed(1)}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                        <div 
                            className="h-full bg-emerald-500 transition-all duration-500"
                            style={{ width: `${Math.round(percentages.pub)}%` }} 
                        />
                    </div>
                </div>
                <div>
                    <div className="flex justify-between panel-label mb-1 uppercase">
                        <span>{metricsLabels.revRate}</span>
                        <span>{percentages.rev.toFixed(1)}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                        <div 
                            className="h-full bg-primary transition-all duration-500"
                            style={{ width: `${Math.round(percentages.rev)}%` }} 
                        />
                    </div>
                </div>
            </div>
        </Card>
    );
}

export function DashboardActiveUsersCard({
    allStaff = [],
    role
}: {
    allStaff?: DashboardStaff[];
    role: string;
}) {
    return (
        <Card className="border-border/70 shadow-2xs bg-card overflow-hidden rounded-xl py-0 gap-0">
            <CardHeader className="p-3 sm:p-3.5 border-b border-border/70 flex flex-row items-center justify-between bg-muted/20">
                <CardTitle className="panel-section-title flex items-center gap-2 m-0">
                    <Users className="w-4 h-4 text-primary" /> Active Users
                </CardTitle>
                {role === 'admin' && (
                    <Button size="sm" asChild className="btn-primary panel-btn">
                        <Link href="/admin/users">Manage</Link>
                    </Button>
                )}
            </CardHeader>
            <CardContent className="p-0">
                {allStaff.length === 0 ? (
                    <div className="p-12 text-center panel-meta text-muted-foreground/60">No active users found.</div>
                ) : (
                    <div className="divide-y divide-border/50">
                        {allStaff.map((staff) => {
                            const online = isRecentlyActive(staff.lastActiveAt);
                            return (
                                <div key={staff.id} className="p-3 px-4 flex items-center justify-between gap-3 hover:bg-muted/30 transition-all">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="relative size-8 rounded-lg bg-primary/5 text-primary flex items-center justify-center panel-label font-bold border border-primary/10 shrink-0">
                                            {staff.fullName?.charAt(0) || staff.email?.charAt(0) || 'U'}
                                            {online && (
                                                <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-emerald-500 ring-2 ring-card" />
                                            )}
                                        </div>
                                        <div className="min-w-0">
                                            <div className="panel-body font-medium leading-tight truncate">{staff.fullName || staff.email}</div>
                                            <span className={cn("panel-meta block truncate", online && "text-emerald-600 font-medium")}>
                                                {formatLastActive(staff.lastActiveAt)}
                                            </span>
                                        </div>
                                    </div>
                                    <Badge variant="outline" className={`panel-meta h-5 border-none px-2 rounded capitalize shrink-0 ${
                                        staff.role === 'admin' ? 'bg-rose-50 text-rose-600' :
                                        staff.role === 'editor' ? 'badge-brand' :
                                        'bg-emerald-50 text-emerald-600'
                                    }`}>
                                        {staff.role}
                                    </Badge>
                                </div>
                            );
                        })}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

export function DashboardSystemHealthCard({
    healthMetrics,
}: {
    healthMetrics: HealthMetric[];
}) {
    return (
        <Card className="border-border/70 shadow-2xs bg-card rounded-xl py-0 gap-0">
            <CardHeader className="p-3 sm:p-3.5 border-b border-border/70 bg-muted/20">
                <CardTitle className="panel-section-title m-0">System Health</CardTitle>
            </CardHeader>
            <CardContent className="p-3 sm:p-3.5 space-y-2">
                {healthMetrics.map((metric) => (
                    <div key={metric.label} className="p-2.5 sm:p-3 rounded-lg bg-muted/20 border border-border/50 space-y-0.5 hover:bg-muted/30 transition-all">
                        <div className="flex justify-between items-center panel-label">
                            <span className="flex items-center gap-1.5">
                                {(() => {
                                    const Icon = ICON_MAP[metric.icon] || Box;
                                    return <Icon className="w-3.5 h-3.5" />;
                                })()}
                                {metric.label}
                            </span>
                            <span className={metric.status === 'Optimal' || metric.status === 'Healthy' || metric.status === 'Excellent' ? 'text-emerald-600' : 'text-amber-600'}>{metric.status}</span>
                        </div>
                        <div className="panel-body font-semibold">{metric.value}</div>
                    </div>
                ))}
            </CardContent>
        </Card>
    );
}

export function DashboardHealthSectionView({
    healthMetrics,
    allStaff = [],
    role
}: {
    healthMetrics: HealthMetric[];
    allStaff?: DashboardStaff[];
    role: string;
}) {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
            <div className="lg:col-span-2">
                <DashboardActiveUsersCard allStaff={allStaff} role={role} />
            </div>
            <DashboardSystemHealthCard healthMetrics={healthMetrics} />
        </div>
    );
}

/* Master Registry Component with Slot Injection */

export function DashboardRegistry({
    role,
    user,
    stats,
    statsSlot,
    recentSubmissions,
    recentSubmissionsSlot,
    healthMetrics,
    healthMetricsSlot,
    pendingApplications = [],
    pendingApplicationsSlot,
    allStaff = [],
    allStaffSlot,
    extraActions,
    recentSubmissionsTitle = "Submissions",
    metricsLabels = { pubRate: "Publication Rate", revRate: "Review Rate" },
    percentages = { pub: 0, rev: 0 },
    activityOverviewSlot,
    children
}: DashboardRegistryProps) {
    return (
        <section className="space-y-3 sm:space-y-4">
            {/* Header Section - Renders instantly */}
            <header className="panel-header">
                <h1 className="panel-title m-0">
                    Welcome back, {user?.profile?.fullName || user?.name || user?.email}
                </h1>
                <div className="flex w-full sm:w-auto items-center justify-between sm:justify-end gap-3">
                    <span className="panel-meta inline-flex items-center gap-2 whitespace-nowrap" suppressHydrationWarning>
                        <span className="relative flex size-2 shrink-0">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                            <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                        </span>
                        {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric', day: 'numeric' })}
                    </span>
                    {extraActions}
                </div>
            </header>

            {/* Stats Grid - Streamed via statsSlot or rendered directly */}
            {statsSlot ? statsSlot : stats ? (
                <DashboardStatsGrid stats={stats} />
            ) : (
                <DashboardStatsSkeleton />
            )}

            <Tabs defaultValue="overview" className="space-y-2.5 sm:space-y-4">
                <TabsList className="bg-muted/50 flex flex-wrap sm:inline-flex justify-start h-auto gap-1 rounded-xl border border-border/70 p-1">
                    <TabsTrigger value="overview" className="panel-nav-item px-3 sm:px-4 py-1.5 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all">Overview</TabsTrigger>
                    <TabsTrigger value="users" className="panel-nav-item px-3 sm:px-4 py-1.5 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all">Users</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-3 sm:space-y-4">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
                        <div className="lg:col-span-2 space-y-3 sm:space-y-4">
                            {/* Recent Submissions Card */}
                            {recentSubmissionsSlot ? recentSubmissionsSlot : recentSubmissions ? (
                                <DashboardRecentSubmissionsCard
                                    recentSubmissions={recentSubmissions}
                                    recentSubmissionsTitle={recentSubmissionsTitle}
                                    role={role}
                                />
                            ) : (
                                <DashboardSubmissionsSkeleton />
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                                {activityOverviewSlot ? (
                                    activityOverviewSlot
                                ) : (
                                    <DashboardActivityOverviewCard
                                        metricsLabels={metricsLabels}
                                        percentages={percentages}
                                    />
                                )}
                                <div className="space-y-3 sm:space-y-4">
                                    {children}
                                </div>
                            </div>
                        </div>

                        <div className="space-y-3 sm:space-y-4">
                            {role === 'admin' && (
                                pendingApplicationsSlot ? pendingApplicationsSlot : (
                                    pendingApplications.length > 0 && (
                                        <DashboardApplicationsCard pendingApplications={pendingApplications} />
                                    )
                                )
                            )}

                            {role === 'editor' && (
                                <Card className="border-border/70 shadow-2xs bg-card rounded-xl">
                                    <CardHeader className="p-3.5 sm:p-4 border-b border-border/70 bg-muted/20">
                                        <CardTitle className="panel-section-title flex items-center gap-2 m-0">
                                            <ClipboardList className="w-4 h-4 text-primary" /> Active Tasks
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="p-4 sm:p-5 space-y-3">
                                        {[
                                            { icon: <FileStack className="w-4 h-4" />, label: 'Manuscript Screening' },
                                            { icon: <ShieldCheck className="w-4 h-4" />, label: 'Peer Review Oversight' },
                                            { icon: <AlertCircle className="w-4 h-4" />, label: 'Workflow Deadlines' }
                                        ].map((task, i) => (
                                            <div key={i} className="flex items-center gap-3 panel-meta group">
                                                <div className="group-hover:text-primary transition-colors">
                                                    {task.icon}
                                                </div>
                                                <span>{task.label}</span>
                                            </div>
                                        ))}
                                        <div className="pt-4 border-t border-border/50 text-center">
                                            <Button asChild className="w-full h-9 btn-primary rounded-lg shadow-sm">
                                                <Link href="/editor/submissions" className="flex items-center gap-2 justify-center">
                                                    Open Queue <ArrowRight className="w-4 h-4" />
                                                </Link>
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            )}

                            {healthMetricsSlot ? healthMetricsSlot : healthMetrics ? (
                                <DashboardSystemHealthCard healthMetrics={healthMetrics} />
                            ) : (
                                <DashboardHealthSkeleton />
                            )}
                        </div>
                    </div>
                </TabsContent>

                <TabsContent value="users" className="space-y-3 sm:space-y-4">
                    {allStaffSlot ? allStaffSlot : (
                        <DashboardActiveUsersCard allStaff={allStaff} role={role} />
                    )}
                </TabsContent>
            </Tabs>
        </section>
    );
}

DashboardRegistry.displayName = 'DashboardRegistry';
