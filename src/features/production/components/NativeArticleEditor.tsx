"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
    AlertTriangle,
    BookOpen,
    CheckCircle2,
    ChevronLeft,
    Eye,
    FileCode2,
    History,
    Layers,
    Lock,
    Plus,
    RefreshCw,
    Save,
    Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    createProductionFromAcceptedSubmission,
    generateAndValidateProductionJats,
    validateProductionJats,
    getProductionDetails,
    prepareImmutableProductionRevision,
    updateProductionDraftMetadata,
} from "@/actions/production";
import {
    canEditProductionDraft,
    PRODUCTION_STATUS_LABELS,
} from "@/features/production/lib/production-policy";
import type { ProductionDetailsBundle } from "@/features/production/lib/production-service";
import { StructuredSectionEditor } from "./StructuredSectionEditor";
import { ProductionAssetsManager } from "./ProductionAssetsManager";
import { ReferenceExtractionPanel } from "@/features/submissions/components/ReferenceExtractionPanel";

type EditorTab = "metadata" | "sections" | "assets" | "references" | "preview" | "revisions";

interface NativeArticleEditorProps {
    submissionId: number;
    submissionStatus: string;
    paperId: string;
    role: "admin" | "editor";
}

export function NativeArticleEditor({
    submissionId,
    submissionStatus,
    paperId,
    role,
}: NativeArticleEditorProps) {
    const [bundle, setBundle] = useState<ProductionDetailsBundle | null>(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<EditorTab>("metadata");
    const [isPending, startTransition] = useTransition();

    // Draft metadata form state
    const [title, setTitle] = useState("");
    const [subtitle, setSubtitle] = useState("");
    const [abstract, setAbstract] = useState("");
    const [keywords, setKeywords] = useState("");
    const [articleType, setArticleType] = useState("research-article");
    const [language, setLanguage] = useState("en");
    const [fundingInformation, setFundingInformation] = useState("");
    const [ethicsStatement, setEthicsStatement] = useState("");
    const [conflictOfInterest, setConflictOfInterest] = useState("");
    const [dataAvailability, setDataAvailability] = useState("");

    const syncFromBundle = useCallback((data: ProductionDetailsBundle | null) => {
        setBundle(data);
        if (data) {
            setTitle(data.production.title);
            setSubtitle(data.production.subtitle ?? "");
            setAbstract(data.production.abstract ?? "");
            setKeywords(data.production.keywords ?? "");
            setArticleType(data.production.articleType);
            setLanguage(data.production.language);
            setFundingInformation(data.production.fundingInformation ?? "");
            setEthicsStatement(data.production.ethicsStatement ?? "");
            setConflictOfInterest(data.production.conflictOfInterest ?? "");
            setDataAvailability(data.production.dataAvailability ?? "");
        }
    }, []);

    const reload = useCallback(async () => {
        const res = await getProductionDetails(submissionId);
        if (!res.success) {
            toast.error(res.error);
            return;
        }
        syncFromBundle(res.data ?? null);
    }, [submissionId, syncFromBundle]);

    useEffect(() => {
        let active = true;
        void getProductionDetails(submissionId)
            .then((res) => {
                if (!active) return;
                if (!res.success) {
                    toast.error(res.error);
                    return;
                }
                syncFromBundle(res.data ?? null);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [submissionId, syncFromBundle]);

    const handleCreateProduction = () => {
        startTransition(async () => {
            const res = await createProductionFromAcceptedSubmission(submissionId);
            if (!res.success) {
                toast.error(res.error);
                return;
            }
            toast.success("Production workspace initialized.");
            await reload();
        });
    };

    const handleSaveMetadata = () => {
        if (!bundle) return;
        if (!title.trim()) {
            toast.error("Article title is required.");
            return;
        }
        startTransition(async () => {
            const res = await updateProductionDraftMetadata({
                submissionId,
                expectedDraftRevision: bundle.production.currentDraftRevision,
                title,
                subtitle,
                abstract,
                keywords,
                articleType,
                language,
                fundingInformation,
                ethicsStatement,
                conflictOfInterest,
                dataAvailability,
            });
            if (!res.success) {
                toast.error(res.error);
                return;
            }
            toast.success(`Metadata saved (draft revision #${res.data?.currentDraftRevision ?? bundle.production.currentDraftRevision + 1}).`);
            await reload();
        });
    };

    const handleFreezeRevision = () => {
        if (!bundle) return;
        startTransition(async () => {
            const res = await prepareImmutableProductionRevision({
                submissionId,
                expectedDraftRevision: bundle.production.currentDraftRevision,
                schemaVersion: "1.3",
                requireConfirmedReferences: false,
            });
            if (!res.success || !res.data) {
                toast.error(res.success ? "Failed to create revision." : res.error);
                return;
            }
            toast.success(
                `Frozen revision v${res.data.version.versionNumber} with ${res.data.snapshotCount} editorially resolved reference(s).`,
            );
            await reload();
        });
    };

    const handleGenerateAndValidateJats = () => {
        if (!bundle) return;
        if (bundle.production.status !== "jats_generation") {
            toast.error("Move production to the JATS Generation stage before generating the artifact.");
            return;
        }
        const targetVersion = [...bundle.versions]
            .filter((version) => version.approvalStatus === "pending" && !version.jatsFilePath)
            .sort((a, b) => b.versionNumber - a.versionNumber)[0];
        if (!targetVersion) {
            toast.error("Freeze the current draft revision before generating JATS.");
            return;
        }

        startTransition(async () => {
            const result = await generateAndValidateProductionJats({
                submissionId,
                productionVersionId: targetVersion.id,
            });
            if (!result.success || !result.data) {
                toast.error(result.success ? "JATS generation did not return a result." : result.error);
                await reload();
                return;
            }
            if (result.data.validation.validationStatus === "invalid") {
                const firstIssue = result.data.validation.issuesJson[0]?.message;
                toast.error(firstIssue
                    ? `JATS 1.3 validation failed: ${firstIssue}`
                    : "JATS 1.3 validation failed. Review the validation report.");
            } else {
                toast.success(`JATS 1.3 validated successfully for revision v${targetVersion.versionNumber}.`);
            }
            await reload();
        });
    };

    const handleRetryJatsValidation = () => {
        if (!bundle) return;
        const targetVersion = [...bundle.versions]
            .filter((version) => version.approvalStatus === "pending"
                && Boolean(version.jatsFilePath)
                && version.validationStatus !== "invalid")
            .sort((a, b) => b.versionNumber - a.versionNumber)[0];
        if (!targetVersion) {
            toast.error("No pending JATS artifact is available for validation.");
            return;
        }

        startTransition(async () => {
            const result = await validateProductionJats({
                submissionId,
                productionVersionId: targetVersion.id,
            });
            if (!result.success || !result.data) {
                toast.error(result.success ? "JATS validation returned no result." : result.error);
                await reload();
                return;
            }
            if (result.data.validationStatus === "invalid") {
                toast.error(result.data.issuesJson[0]?.message || "JATS 1.3 validation failed.");
            } else {
                toast.success("JATS 1.3 validation passed.");
            }
            await reload();
        });
    };

    const backHref = `/${role}/submissions/${submissionId}`;

    if (loading) {
        return (
            <Card>
                <CardContent className="p-6 text-sm text-muted-foreground">
                    Loading native structured article editor...
                </CardContent>
            </Card>
        );
    }

    if (!bundle) {
        return (
            <div className="space-y-4">
                <Button asChild variant="ghost" size="sm" className="gap-2">
                    <Link href={backHref}>
                        <ChevronLeft className="w-4 h-4" /> Back to Submission {paperId}
                    </Link>
                </Button>
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <FileCode2 className="w-4 h-4 text-primary" />
                            Native Structured Article Editor
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <p className="text-sm text-muted-foreground">
                            No production workspace exists yet for {paperId}.
                        </p>
                        {submissionStatus === "accepted" ? (
                            <Button onClick={handleCreateProduction} disabled={isPending} className="gap-2">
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
            </div>
        );
    }

    const editable = canEditProductionDraft(bundle.production.status);
    const tabs: Array<{ id: EditorTab; label: string }> = [
        { id: "metadata", label: "Metadata & Authors" },
        { id: "sections", label: `Sections (${bundle.sections.length})` },
        { id: "assets", label: `Assets & Tables (${bundle.assets.length})` },
        { id: "references", label: `References (${bundle.reviewReferences.length})` },
        { id: "preview", label: "Draft Preview" },
        { id: "revisions", label: `Revisions & Audit (${bundle.versions.length})` },
    ];

    return (
        <div className="space-y-4 pb-10">
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Button asChild variant="ghost" size="sm" className="gap-2">
                    <Link href={backHref}>
                        <ChevronLeft className="w-4 h-4" /> Back to Submission {paperId}
                    </Link>
                </Button>
                <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{paperId}</Badge>
                    <Badge variant="secondary">{PRODUCTION_STATUS_LABELS[bundle.production.status]}</Badge>
                    <Badge variant="outline">
                        Accepted v{bundle.acceptedVersion.versionNumber} · Draft #{bundle.production.currentDraftRevision}
                    </Badge>
                    {editable && (
                        <Button size="sm" variant="outline" onClick={handleFreezeRevision} disabled={isPending} className="gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Freeze Draft Revision
                        </Button>
                    )}
                    <Button size="icon" variant="ghost" onClick={reload} disabled={isPending} title="Refresh">
                        <RefreshCw className="w-4 h-4" />
                    </Button>
                </div>
            </div>

            {!editable && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 flex items-center gap-2">
                    <Lock className="w-4 h-4 shrink-0" />
                    This production record is in an immutable state ({PRODUCTION_STATUS_LABELS[bundle.production.status]}). Edits are blocked.
                </div>
            )}

            {/* Tabs */}
            <div className="flex flex-wrap gap-1.5 border-b border-border/60 pb-2">
                {tabs.map((t) => (
                    <Button
                        key={t.id}
                        size="sm"
                        variant={activeTab === t.id ? "default" : "ghost"}
                        onClick={() => setActiveTab(t.id)}
                    >
                        {t.label}
                    </Button>
                ))}
            </div>

            {/* Tab 1: Metadata & Authors */}
            {activeTab === "metadata" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    <Card className="lg:col-span-8">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-sm uppercase tracking-wider">Article Metadata</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <div className="space-y-1">
                                <label className="text-xs font-medium text-muted-foreground">Title *</label>
                                <Input value={title} onChange={(e) => setTitle(e.target.value)} disabled={!editable || isPending} />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-medium text-muted-foreground">Subtitle</label>
                                <Input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} disabled={!editable || isPending} />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-muted-foreground">Article Type</label>
                                    <Input value={articleType} onChange={(e) => setArticleType(e.target.value)} disabled={!editable || isPending} />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-muted-foreground">Language</label>
                                    <Input value={language} onChange={(e) => setLanguage(e.target.value)} disabled={!editable || isPending} />
                                </div>
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-medium text-muted-foreground">Keywords (comma-separated)</label>
                                <Input value={keywords} onChange={(e) => setKeywords(e.target.value)} disabled={!editable || isPending} />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-medium text-muted-foreground">Abstract</label>
                                <Textarea value={abstract} onChange={(e) => setAbstract(e.target.value)} rows={4} disabled={!editable || isPending} />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-muted-foreground">Funding Statement</label>
                                    <Textarea value={fundingInformation} onChange={(e) => setFundingInformation(e.target.value)} rows={2} disabled={!editable || isPending} />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-muted-foreground">Ethics Statement</label>
                                    <Textarea value={ethicsStatement} onChange={(e) => setEthicsStatement(e.target.value)} rows={2} disabled={!editable || isPending} />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-muted-foreground">Conflict of Interest</label>
                                    <Textarea value={conflictOfInterest} onChange={(e) => setConflictOfInterest(e.target.value)} rows={2} disabled={!editable || isPending} />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-muted-foreground">Data Availability</label>
                                    <Textarea value={dataAvailability} onChange={(e) => setDataAvailability(e.target.value)} rows={2} disabled={!editable || isPending} />
                                </div>
                            </div>
                            {editable && (
                                <div className="flex justify-end pt-2">
                                    <Button onClick={handleSaveMetadata} disabled={isPending} size="sm" className="gap-1.5">
                                        <Save className="w-3.5 h-3.5" />
                                        Save Metadata
                                    </Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Authors & Publication Summary (Read-only, single source of truth) */}
                    <div className="lg:col-span-4 space-y-4">
                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-xs uppercase tracking-wider flex items-center gap-1.5">
                                    <Users className="w-3.5 h-3.5" />
                                    Submission Authors ({bundle.authors.length})
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2 text-xs">
                                {bundle.authors.length === 0 ? (
                                    <p className="text-muted-foreground">No structured co-author records found.</p>
                                ) : (
                                    bundle.authors.map((a, idx) => (
                                        <div key={a.id} className="p-2 rounded-lg border border-border/50 space-y-0.5">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="font-semibold">{idx + 1}. {a.name}</span>
                                                {a.isCorresponding && <Badge variant="secondary" className="text-[10px]">Corresponding</Badge>}
                                            </div>
                                            {a.institution && <p className="text-muted-foreground">{a.institution}</p>}
                                            {a.email && <p className="text-muted-foreground">{a.email}</p>}
                                            {a.orcidId && <p className="font-mono text-[11px]">ORCID: {a.orcidId}</p>}
                                        </div>
                                    ))
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-xs uppercase tracking-wider">Publication & DOI Record</CardTitle>
                            </CardHeader>
                            <CardContent className="text-xs space-y-1">
                                {bundle.publicationSummary ? (
                                    <>
                                        <p><span className="text-muted-foreground">DOI:</span> {bundle.publicationSummary.doi || "Not assigned"}</p>
                                        <p><span className="text-muted-foreground">Provider:</span> {bundle.publicationSummary.doiProvider} ({bundle.publicationSummary.doiRegistrationStatus})</p>
                                        <p><span className="text-muted-foreground">Issue:</span> Vol {bundle.publicationSummary.volumeNumber ?? "-"}, Issue {bundle.publicationSummary.issueNumber ?? "-"}</p>
                                    </>
                                ) : (
                                    <p className="text-muted-foreground">Not yet assigned to a volume/issue.</p>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            )}

            {/* Tab 2: Structured Sections */}
            {activeTab === "sections" && (
                <StructuredSectionEditor
                    submissionId={submissionId}
                    draftRevision={bundle.production.currentDraftRevision}
                    sections={bundle.sections}
                    editable={editable}
                    onSaved={reload}
                />
            )}

            {/* Tab 3: Assets & Tables */}
            {activeTab === "assets" && (
                <ProductionAssetsManager
                    submissionId={submissionId}
                    draftRevision={bundle.production.currentDraftRevision}
                    assets={bundle.assets}
                    acceptedFiles={bundle.acceptedFiles}
                    editable={editable}
                    onSaved={reload}
                />
            )}

            {/* Tab 4: References (Frozen Snapshots + Review Reference Status) */}
            {activeTab === "references" && (
                <div className="space-y-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm flex items-center gap-2">
                                <BookOpen className="w-4 h-4 text-primary" />
                                Frozen Revision Reference Snapshots ({bundle.referenceSnapshots.length})
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-xs">
                            <p className="text-muted-foreground">
                                Snapshots are immutable per revision. Corrections must be made in the{" "}
                                <Link href={backHref} className="underline text-primary">submission reference-review workflow</Link>
                                {" "}before freezing a new revision.
                            </p>
                            {bundle.referenceSnapshots.length === 0 ? (
                                <p className="text-muted-foreground py-3">
                                    No frozen reference snapshots yet. Use &quot;Freeze Draft Revision&quot; to snapshot confirmed references.
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {bundle.referenceSnapshots.map((snap) => (
                                        <div key={snap.id} className="p-2.5 rounded-lg border border-border/50 space-y-1">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <span className="font-semibold">
                                                    [{snap.referenceOrder}] {snap.title || snap.rawText}
                                                </span>
                                                <div className="flex items-center gap-1.5">
                                                    <Badge variant="outline" className="text-[10px]">
                                                        Ver #{snap.productionVersionId}
                                                    </Badge>
                                                    <Badge
                                                        variant={snap.snapshotStatus === "approved_for_publication" ? "default" : "secondary"}
                                                        className="text-[10px]"
                                                    >
                                                        {snap.snapshotStatus}
                                                    </Badge>
                                                </div>
                                            </div>
                                            <p className="text-muted-foreground">
                                                {snap.authors.map((a) => a.fullName).join(", ") || "No parsed authors"}
                                                {snap.journalOrConference ? ` · ${snap.journalOrConference}` : ""}
                                                {snap.year ? ` (${snap.year})` : ""}
                                                {snap.doi ? ` · DOI: ${snap.doi}` : ""}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

<ReferenceExtractionPanel
                        submissionId={submissionId}
                        versionId={bundle.acceptedVersion.id}
                        mode="publishing"
                    />
                </div>
            )}

            {/* Tab 5: Safe Draft Preview */}
            {activeTab === "preview" && (
                <Card>
                    <CardHeader className="border-b border-border/40">
                        <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 flex items-center gap-2 mb-2">
                            <AlertTriangle className="w-4 h-4 shrink-0" />
                            Draft Editorial Preview — Rendered from structured draft content only. Not JATS-validated or publication-ready.
                        </div>
                        <CardTitle className="text-xl font-serif">{title || "Untitled Article"}</CardTitle>
                        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
                        <p className="text-xs text-muted-foreground">
                            {bundle.authors.map((a) => a.name).join(", ")}
                        </p>
                    </CardHeader>
                    <CardContent className="p-6 space-y-6 text-sm">
                        {abstract && (
                            <section className="space-y-1">
                                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Abstract</h3>
                                <p className="leading-relaxed whitespace-pre-wrap">{abstract}</p>
                            </section>
                        )}
                        {bundle.sections.map((sec) => (
                            <section key={sec.id} className={`space-y-2 ${sec.parentSectionId ? "pl-4 border-l-2 border-border" : ""}`}>
                                <h3 className="text-base font-semibold flex items-center gap-2">
                                    <Eye className="w-3.5 h-3.5 text-muted-foreground" />
                                    {sec.title}
                                </h3>
                                {(sec.structuredContent?.blocks ?? []).map((b) => {
                                    if (b.type === "list") {
                                        const ListTag = b.ordered ? "ol" : "ul";
                                        return (
                                            <ListTag key={b.id} className={`${b.ordered ? "list-decimal" : "list-disc"} pl-6 space-y-1`}>
                                                {(b.items ?? []).map((item, idx) => (
                                                    <li key={idx}>{item}</li>
                                                ))}
                                            </ListTag>
                                        );
                                    }
                                    if (b.type === "quote") {
                                        return <blockquote key={b.id} className="border-l-2 border-primary/40 pl-3 italic text-muted-foreground">{b.text}</blockquote>;
                                    }
                                    if (b.type === "equation") {
                                        return (
                                            <pre key={b.id} className="p-2 rounded bg-muted font-mono text-xs overflow-x-auto">
                                                {b.label ? `${b.label}: ` : ""}{b.text}
                                            </pre>
                                        );
                                    }
                                    if (b.type === "callout") {
                                        return (
                                            <div key={b.id} className="p-3 rounded-lg bg-primary/5 border border-primary/20 text-xs">
                                                {b.label && <p className="font-semibold mb-1">{b.label}</p>}
                                                <p>{b.text}</p>
                                            </div>
                                        );
                                    }
                                    return <p key={b.id} className="leading-relaxed whitespace-pre-wrap">{b.text}</p>;
                                })}
                            </section>
                        ))}
                    </CardContent>
                </Card>
            )}

            {/* Tab 6: Revisions & Audit */}
            {activeTab === "revisions" && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <CardTitle className="text-sm flex items-center gap-1.5">
                                    <Layers className="w-4 h-4" />
                                    Immutable Revisions ({bundle.versions.length})
                                </CardTitle>
                                {bundle.production.status === "jats_generation" && bundle.versions.some((version) => version.approvalStatus === "pending" && !version.jatsFilePath) && (
                                    <Button size="sm" variant="outline" onClick={handleGenerateAndValidateJats} disabled={isPending} className="gap-1.5">
                                        <FileCode2 className="w-3.5 h-3.5" />
                                        Generate & Validate JATS
                                    </Button>
                                )}
                                {bundle.production.status === "jats_validation" && bundle.versions.some((version) => version.approvalStatus === "pending" && version.jatsFilePath && version.validationStatus !== "invalid") && (
                                    <Button size="sm" variant="outline" onClick={handleRetryJatsValidation} disabled={isPending} className="gap-1.5">
                                        <RefreshCw className="w-3.5 h-3.5" />
                                        Retry JATS Validation
                                    </Button>
                                )}
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-2 text-xs">
                            {bundle.versions.length === 0 ? (
                                <p className="text-muted-foreground">No revisions frozen yet.</p>
                            ) : (
                                bundle.versions.map((ver) => (
                                    <div key={ver.id} className="p-2.5 rounded-lg border border-border/50 space-y-2">
                                        <div className="flex items-center justify-between gap-2">
                                            <div>
                                                <p className="font-semibold">v{ver.versionNumber} (Draft #{ver.draftRevision})</p>
                                                <p className="text-muted-foreground">JATS {ver.schemaVersion}</p>
                                                {ver.jatsChecksum && <p className="text-muted-foreground font-mono">SHA-256 {ver.jatsChecksum.slice(0, 12)}…</p>}
                                            </div>
                                            <div className="flex gap-1.5">
                                                <Badge variant="outline" className="text-[10px]">Val: {ver.validationStatus}</Badge>
                                                <Badge variant="outline" className="text-[10px]">Appr: {ver.approvalStatus}</Badge>
                                            </div>
                                        </div>
                                        {bundle.validations
                                            .filter((validation) => validation.productionVersionId === ver.id && validation.validationStatus === "invalid")
                                            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
                                            .slice(0, 1)
                                            .map((validation) => (
                                                <div key={validation.id} className="rounded-md bg-destructive/5 p-2 text-destructive space-y-1">
                                                    <p className="font-semibold">JATS 1.3 validation errors ({validation.errorCount})</p>
                                                    {validation.issuesJson.slice(0, 4).map((issue, index) => (
                                                        <p key={index}>{issue.path ? `${issue.path}: ` : ""}{issue.message}</p>
                                                    ))}
                                                </div>
                                            ))}
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm flex items-center gap-1.5">
                                <History className="w-4 h-4" />
                                Production Audit Log ({bundle.auditLogs.length})
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-1.5 text-xs max-h-96 overflow-y-auto">
                            {bundle.auditLogs.map((log) => (
                                <div key={log.id} className="py-1.5 border-b border-border/30 flex items-center justify-between gap-2">
                                    <span>
                                        <span className="font-semibold">{log.action}</span>
                                        {log.previousState || log.newState ? ` (${log.previousState ?? "-"} → ${log.newState ?? "-"})` : ""}
                                    </span>
                                    <span className="text-muted-foreground">{new Date(log.createdAt).toLocaleString()}</span>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                </div>
            )}
        </div>
    );
}
