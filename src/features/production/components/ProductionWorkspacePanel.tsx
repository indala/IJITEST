"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import {
    CheckCircle2,
    ExternalLink,
    FileCode2,
    History,
    Layers,
    Lock,
    Plus,
    RefreshCw,
    Save,
    Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    createProductionFromAcceptedSubmission,
    deleteProductionAsset,
    deleteProductionSection,
    getProductionDetails,
    prepareImmutableProductionRevision,
    updateProductionDraftMetadata,
    upsertProductionAsset,
    upsertProductionSection,
} from "@/actions/production";
import {
    canEditProductionDraft,
    PRODUCTION_STATUS_LABELS,
} from "@/features/production/lib/production-policy";
import type { ProductionDetailsBundle } from "@/features/production/lib/production-service";

interface ProductionWorkspacePanelProps {
    submissionId: number;
    submissionStatus: string;
    role: "admin" | "editor";
}

export function ProductionWorkspacePanel({
    submissionId,
    submissionStatus,
    role,
}: ProductionWorkspacePanelProps) {
    const [bundle, setBundle] = useState<ProductionDetailsBundle | null>(null);
    const [loading, setLoading] = useState(true);
    const [isPending, startTransition] = useTransition();

    // Draft metadata form state
    const [title, setTitle] = useState("");
    const [subtitle, setSubtitle] = useState("");
    const [abstract, setAbstract] = useState("");
    const [keywords, setKeywords] = useState("");
    const [articleType, setArticleType] = useState("research-article");

    // Quick section add state
    const [newSectionType, setNewSectionType] = useState("introduction");
    const [newSectionTitle, setNewSectionTitle] = useState("");
    const [newSectionText, setNewSectionText] = useState("");

    // Quick asset add state
    const [newAssetType, setNewAssetType] = useState<"figure" | "table" | "supplementary">("figure");
    const [newAssetLabel, setNewAssetLabel] = useState("");
    const [newAssetCaption, setNewAssetCaption] = useState("");
    const [newAssetAlt, setNewAssetAlt] = useState("");

    const syncFormFromBundle = useCallback((data: ProductionDetailsBundle | null) => {
        setBundle(data);
        if (data) {
            setTitle(data.production.title);
            setSubtitle(data.production.subtitle ?? "");
            setAbstract(data.production.abstract ?? "");
            setKeywords(data.production.keywords ?? "");
            setArticleType(data.production.articleType);
        }
    }, []);

    const loadDetails = useCallback(async () => {
        const res = await getProductionDetails(submissionId);
        if (!res.success) {
            toast.error(res.error);
            return;
        }
        syncFormFromBundle(res.data ?? null);
    }, [submissionId, syncFormFromBundle]);

    useEffect(() => {
        let active = true;
        void getProductionDetails(submissionId)
            .then((res) => {
                if (!active) return;
                if (!res.success) {
                    toast.error(res.error);
                    return;
                }
                syncFormFromBundle(res.data ?? null);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [submissionId, syncFormFromBundle]);

    const handleCreateProduction = () => {
        startTransition(async () => {
            const res = await createProductionFromAcceptedSubmission(submissionId);
            if (!res.success) {
                toast.error(res.error);
                return;
            }
            toast.success("Production workspace opened.");
            await loadDetails();
        });
    };

    const handleSaveMetadata = () => {
        if (!bundle) return;
        startTransition(async () => {
            const res = await updateProductionDraftMetadata({
                submissionId,
                expectedDraftRevision: bundle.production.currentDraftRevision,
                title,
                subtitle,
                abstract,
                keywords,
                articleType,
            });
            if (!res.success) {
                toast.error(res.error);
                return;
            }
            toast.success(`Draft metadata saved (revision #${res.data?.currentDraftRevision ?? bundle.production.currentDraftRevision + 1}).`);
            await loadDetails();
        });
    };

    const handleAddSection = () => {
        if (!bundle) return;
        startTransition(async () => {
            const res = await upsertProductionSection({
                submissionId,
                expectedDraftRevision: bundle.production.currentDraftRevision,
                sectionOrder: bundle.sections.length + 1,
                sectionType: newSectionType,
                title: newSectionTitle,
                structuredContent: {
                    version: 1,
                    blocks: newSectionText.trim()
                        ? [{ id: crypto.randomUUID(), type: "paragraph", text: newSectionText.trim() }]
                        : [],
                },
            });
            if (!res.success) {
                toast.error(res.error);
                return;
            }
            setNewSectionTitle("");
            setNewSectionText("");
            toast.success("Section added.");
            await loadDetails();
        });
    };

    const handleDeleteSection = (sectionId: number) => {
        if (!bundle) return;
        startTransition(async () => {
            const res = await deleteProductionSection({
                submissionId,
                expectedDraftRevision: bundle.production.currentDraftRevision,
                sectionId,
            });
            if (!res.success) {
                toast.error(res.error);
                return;
            }
            toast.success("Section removed.");
            await loadDetails();
        });
    };

    const handleAddAsset = () => {
        if (!bundle) return;
        startTransition(async () => {
            const res = await upsertProductionAsset({
                submissionId,
                expectedDraftRevision: bundle.production.currentDraftRevision,
                assetType: newAssetType,
                assetOrder: bundle.assets.length + 1,
                label: newAssetLabel,
                caption: newAssetCaption,
                accessibilityDescription: newAssetAlt,
            });
            if (!res.success) {
                toast.error(res.error);
                return;
            }
            setNewAssetLabel("");
            setNewAssetCaption("");
            setNewAssetAlt("");
            toast.success("Asset added.");
            await loadDetails();
        });
    };

    const handleDeleteAsset = (assetId: number) => {
        if (!bundle) return;
        startTransition(async () => {
            const res = await deleteProductionAsset({
                submissionId,
                expectedDraftRevision: bundle.production.currentDraftRevision,
                assetId,
            });
            if (!res.success) {
                toast.error(res.error);
                return;
            }
            toast.success("Asset removed.");
            await loadDetails();
        });
    };

    const handlePrepareRevision = () => {
        if (!bundle) return;
        startTransition(async () => {
            const res = await prepareImmutableProductionRevision({
                submissionId,
                expectedDraftRevision: bundle.production.currentDraftRevision,
                schemaVersion: "1.3",
                requireConfirmedReferences: false,
            });
            if (!res.success || !res.data) {
                toast.error(res.success ? "Revision created but no data returned." : res.error);
                return;
            }
            toast.success(
                `Prepared revision v${res.data.version.versionNumber} with ${res.data.snapshotCount} review-confirmed references frozen for revision.`,
            );
            await loadDetails();
        });
    };

    if (loading) {
        return (
            <Card className="border-border/50 bg-card/50">
                <CardContent className="p-4 text-sm text-muted-foreground">
                    Loading production workspace...
                </CardContent>
            </Card>
        );
    }

    if (!bundle) {
        return (
            <Card className="border-primary/20 bg-primary/5">
                <CardHeader className="p-4 pb-2">
                    <CardTitle className="text-sm font-semibold uppercase tracking-wider flex items-center gap-2">
                        <FileCode2 className="w-4 h-4 text-primary" />
                        Article Production Workspace
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-2 space-y-3">
                    <p className="text-xs text-muted-foreground">
                        No production workspace has been initialized for this submission yet.
                    </p>
                    {submissionStatus === "accepted" ? (
                        <Button onClick={handleCreateProduction} disabled={isPending} size="sm" className="gap-2">
                            <Plus className="w-4 h-4" />
                            Open Production Workspace
                        </Button>
                    ) : (
                        <p className="text-xs text-amber-700">
                            Only formally accepted submissions can enter production.
                        </p>
                    )}
                </CardContent>
            </Card>
        );
    }

    const editable = canEditProductionDraft(bundle.production.status);

    return (
        <Card className="border-primary/20 bg-card/60 shadow-sm">
            <CardHeader className="p-4 border-b border-border/50 flex flex-row items-center justify-between gap-3">
                <div className="space-y-1">
                    <CardTitle className="text-sm font-semibold uppercase tracking-wider flex items-center gap-2">
                        <FileCode2 className="w-4 h-4 text-primary" />
                        Article Production Workspace
                    </CardTitle>
                    <p className="text-xs text-muted-foreground">
                        Accepted Source: v{bundle.acceptedVersion.versionNumber} (ID {bundle.acceptedVersion.id})
                        {" · "}Draft Revision #{bundle.production.currentDraftRevision}
                        {bundle.production.approvedVersionId ? ` · Approved Version ID ${bundle.production.approvedVersionId}` : ""}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs font-semibold">
                        {PRODUCTION_STATUS_LABELS[bundle.production.status]}
                    </Badge>
                    <Button asChild variant="outline" size="sm" className="h-7 text-xs gap-1">
                        <Link href={`/${role}/submissions/${submissionId}/production`}>
                            <ExternalLink className="w-3 h-3" />
                            Full Editor
                        </Link>
                    </Button>
                    <Button variant="ghost" size="icon" onClick={loadDetails} disabled={isPending} title="Refresh">
                        <RefreshCw className="w-3.5 h-3.5" />
                    </Button>
                </div>
            </CardHeader>

            <CardContent className="p-4 space-y-5">
                {!editable && (
                    <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 flex items-center gap-2">
                        <Lock className="w-4 h-4 shrink-0" />
                        Approved and published production versions are immutable. Request a correction to create a new revision.
                    </div>
                )}

                {/* Draft Metadata */}
                <div className="space-y-2.5">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Draft Article Metadata
                    </h4>
                    <div className="grid gap-2">
                        <Input
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Article title"
                            disabled={!editable || isPending}
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <Input
                                value={subtitle}
                                onChange={(e) => setSubtitle(e.target.value)}
                                placeholder="Subtitle (optional)"
                                disabled={!editable || isPending}
                            />
                            <Input
                                value={articleType}
                                onChange={(e) => setArticleType(e.target.value)}
                                placeholder="Article type (e.g. research-article)"
                                disabled={!editable || isPending}
                            />
                        </div>
                        <Input
                            value={keywords}
                            onChange={(e) => setKeywords(e.target.value)}
                            placeholder="Comma-separated keywords"
                            disabled={!editable || isPending}
                        />
                        <Textarea
                            value={abstract}
                            onChange={(e) => setAbstract(e.target.value)}
                            placeholder="Structured abstract"
                            rows={3}
                            disabled={!editable || isPending}
                        />
                    </div>
                    {editable && (
                        <Button onClick={handleSaveMetadata} disabled={isPending} size="sm" className="gap-1.5">
                            <Save className="w-3.5 h-3.5" />
                            Save Draft Metadata
                        </Button>
                    )}
                </div>

                {/* Sections */}
                <div className="space-y-2.5 pt-2 border-t border-border/40">
                    <div className="flex items-center justify-between">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                            <Layers className="w-3.5 h-3.5" />
                            Structured Sections ({bundle.sections.length})
                        </h4>
                    </div>
                    {bundle.sections.length > 0 && (
                        <div className="space-y-1.5">
                            {bundle.sections.map((sec) => (
                                <div key={sec.id} className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-border/50 bg-background text-xs">
                                    <div>
                                        <span className="font-semibold">{sec.sectionOrder}. {sec.title}</span>
                                        <span className="ml-2 text-muted-foreground">({sec.sectionType})</span>
                                    </div>
                                    {editable && (
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => handleDeleteSection(sec.id)}
                                            disabled={isPending}
                                            className="h-7 w-7 text-rose-600"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </Button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                    {editable && (
                        <div className="grid gap-2 p-3 rounded-lg bg-muted/30 border border-border/40">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <Input
                                    value={newSectionType}
                                    onChange={(e) => setNewSectionType(e.target.value)}
                                    placeholder="Section type (e.g. introduction)"
                                    disabled={isPending}
                                />
                                <Input
                                    value={newSectionTitle}
                                    onChange={(e) => setNewSectionTitle(e.target.value)}
                                    placeholder="Section title"
                                    disabled={isPending}
                                />
                            </div>
                            <Textarea
                                value={newSectionText}
                                onChange={(e) => setNewSectionText(e.target.value)}
                                placeholder="Initial paragraph text (optional)"
                                rows={2}
                                disabled={isPending}
                            />
                            <Button
                                onClick={handleAddSection}
                                disabled={isPending || !newSectionTitle.trim()}
                                variant="secondary"
                                size="sm"
                                className="w-fit gap-1.5"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                Add Section
                            </Button>
                        </div>
                    )}
                </div>

                {/* Assets */}
                <div className="space-y-2.5 pt-2 border-t border-border/40">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Production Assets ({bundle.assets.length})
                    </h4>
                    {bundle.assets.length > 0 && (
                        <div className="space-y-1.5">
                            {bundle.assets.map((asset) => (
                                <div key={asset.id} className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-border/50 bg-background text-xs">
                                    <div>
                                        <span className="font-semibold uppercase">{asset.assetType}</span>
                                        {asset.label && <span className="ml-2 font-medium">{asset.label}</span>}
                                        {asset.caption && <span className="ml-2 text-muted-foreground">— {asset.caption}</span>}
                                    </div>
                                    {editable && (
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => handleDeleteAsset(asset.id)}
                                            disabled={isPending}
                                            className="h-7 w-7 text-rose-600"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </Button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                    {editable && (
                        <div className="grid gap-2 p-3 rounded-lg bg-muted/30 border border-border/40">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <select
                                    value={newAssetType}
                                    onChange={(e) => setNewAssetType(e.target.value as "figure" | "table" | "supplementary")}
                                    className="h-9 rounded-md border border-input bg-background px-3 text-xs"
                                    disabled={isPending}
                                >
                                    <option value="figure">Figure</option>
                                    <option value="table">Table</option>
                                    <option value="supplementary">Supplementary</option>
                                </select>
                                <Input
                                    value={newAssetLabel}
                                    onChange={(e) => setNewAssetLabel(e.target.value)}
                                    placeholder="Label (e.g. Figure 1)"
                                    disabled={isPending}
                                />
                                <Input
                                    value={newAssetAlt}
                                    onChange={(e) => setNewAssetAlt(e.target.value)}
                                    placeholder="Accessibility description"
                                    disabled={isPending}
                                />
                            </div>
                            <Input
                                value={newAssetCaption}
                                onChange={(e) => setNewAssetCaption(e.target.value)}
                                placeholder="Caption"
                                disabled={isPending}
                            />
                            <Button
                                onClick={handleAddAsset}
                                disabled={isPending}
                                variant="secondary"
                                size="sm"
                                className="w-fit gap-1.5"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                Add Asset
                            </Button>
                        </div>
                    )}
                </div>

                {/* Versions & History */}
                <div className="space-y-2.5 pt-2 border-t border-border/40">
                    <div className="flex items-center justify-between gap-2">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                            <History className="w-3.5 h-3.5" />
                            Immutable Revisions ({bundle.versions.length}) & Audit Log ({bundle.auditLogs.length})
                        </h4>
                        {editable && (
                            <Button onClick={handlePrepareRevision} disabled={isPending} size="sm" variant="outline" className="gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Freeze Draft Revision
                            </Button>
                        )}
                    </div>
                    {bundle.versions.length > 0 && (
                        <div className="space-y-1.5">
                            {bundle.versions.map((ver) => {
                                const snapCount = bundle.referenceSnapshots.filter((s) => s.productionVersionId === ver.id).length;
                                return (
                                    <div key={ver.id} className="p-2.5 rounded-lg border border-border/50 bg-background text-xs flex flex-wrap items-center justify-between gap-2">
                                        <div>
                                            <span className="font-semibold">v{ver.versionNumber}</span>
                                            <span className="ml-2 text-muted-foreground">Draft #{ver.draftRevision} · JATS {ver.schemaVersion}</span>
                                            <span className="ml-2 text-muted-foreground">· {snapCount} frozen refs</span>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            <Badge variant="outline" className="text-[10px]">Val: {ver.validationStatus}</Badge>
                                            <Badge variant="outline" className="text-[10px]">Appr: {ver.approvalStatus}</Badge>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                    {bundle.auditLogs.length > 0 && (
                        <div className="space-y-1 max-h-40 overflow-y-auto">
                            {bundle.auditLogs.slice(0, 8).map((log) => (
                                <div key={log.id} className="text-[11px] text-muted-foreground flex items-center justify-between border-b border-border/20 py-1">
                                    <span>
                                        <span className="font-medium text-foreground">{log.action}</span>
                                        {log.previousState || log.newState ? ` (${log.previousState ?? "-"} → ${log.newState ?? "-"})` : ""}
                                    </span>
                                    <span>{new Date(log.createdAt).toLocaleString()}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
