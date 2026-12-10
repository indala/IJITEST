"use client";

import { useState } from "react";
import { toast } from "sonner";
import { FileText, Image as ImageIcon, Plus, Save, Table2, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ProductionTableData } from "@/db/schema";
import type { ProductionAsset, SubmissionFile } from "@/db/types";
import { deleteProductionAsset, upsertProductionAsset } from "@/actions/production";

interface ProductionAssetsManagerProps {
    submissionId: number;
    draftRevision: number;
    assets: ProductionAsset[];
    acceptedFiles: SubmissionFile[];
    editable: boolean;
    onSaved: () => Promise<void>;
}

const DEFAULT_TABLE_DATA: ProductionTableData = {
    headers: ["Column 1", "Column 2"],
    rows: [["", ""]],
};

export function ProductionAssetsManager({
    submissionId,
    draftRevision,
    assets,
    acceptedFiles,
    editable,
    onSaved,
}: ProductionAssetsManagerProps) {
    const [selectedAssetId, setSelectedAssetId] = useState<number | null>(assets[0]?.id ?? null);
    const [saving, setSaving] = useState(false);

    const activeAsset = assets.find((a) => a.id === selectedAssetId) ?? null;

    const [assetType, setAssetType] = useState<ProductionAsset["assetType"]>(
        activeAsset?.assetType ?? "figure",
    );
    const [originalFileId, setOriginalFileId] = useState<number | null>(
        activeAsset?.originalFileId ?? null,
    );
    const [assetOrder, setAssetOrder] = useState<number>(
        activeAsset?.assetOrder ?? assets.length + 1,
    );
    const [label, setLabel] = useState(activeAsset?.label ?? "");
    const [caption, setCaption] = useState(activeAsset?.caption ?? "");
    const [accessibilityDescription, setAccessibilityDescription] = useState(
        activeAsset?.accessibilityDescription ?? "",
    );
    const [tableData, setTableData] = useState<ProductionTableData>(
        activeAsset?.tableData ?? structuredClone(DEFAULT_TABLE_DATA),
    );

    const selectAsset = (asset: ProductionAsset | null) => {
        if (!asset) {
            setSelectedAssetId(null);
            setAssetType("figure");
            setOriginalFileId(null);
            setAssetOrder(assets.length + 1);
            setLabel("");
            setCaption("");
            setAccessibilityDescription("");
            setTableData(structuredClone(DEFAULT_TABLE_DATA));
            return;
        }
        setSelectedAssetId(asset.id);
        setAssetType(asset.assetType);
        setOriginalFileId(asset.originalFileId ?? null);
        setAssetOrder(asset.assetOrder);
        setLabel(asset.label ?? "");
        setCaption(asset.caption ?? "");
        setAccessibilityDescription(asset.accessibilityDescription ?? "");
        setTableData(asset.tableData ? structuredClone(asset.tableData) : structuredClone(DEFAULT_TABLE_DATA));
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const res = await upsertProductionAsset({
                submissionId,
                expectedDraftRevision: draftRevision,
                ...(activeAsset ? { assetId: activeAsset.id } : {}),
                assetType,
                originalFileId,
                assetOrder,
                label: label.trim() || null,
                caption: caption.trim() || null,
                accessibilityDescription: accessibilityDescription.trim() || null,
                tableData: assetType === "table" ? tableData : null,
            });
            if (!res.success || !res.data) {
                toast.error(res.success ? "Failed to save asset." : res.error);
                return;
            }
            toast.success(activeAsset ? "Asset updated." : "Asset added.");
            setSelectedAssetId(res.data.asset.id);
            await onSaved();
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (assetId: number) => {
        setSaving(true);
        try {
            const res = await deleteProductionAsset({
                submissionId,
                expectedDraftRevision: draftRevision,
                assetId,
            });
            if (!res.success) {
                toast.error(res.error);
                return;
            }
            toast.success("Asset removed.");
            if (selectedAssetId === assetId) selectAsset(null);
            await onSaved();
        } finally {
            setSaving(false);
        }
    };

    const updateHeader = (colIdx: number, val: string) => {
        setTableData((prev) => ({
            ...prev,
            headers: prev.headers.map((h, i) => (i === colIdx ? val : h)),
        }));
    };

    const updateCell = (rowIdx: number, colIdx: number, val: string) => {
        setTableData((prev) => ({
            ...prev,
            rows: prev.rows.map((r, rI) =>
                rI === rowIdx ? r.map((c, cI) => (cI === colIdx ? val : c)) : r,
            ),
        }));
    };

    const addColumn = () => {
        setTableData((prev) => ({
            headers: [...prev.headers, `Column ${prev.headers.length + 1}`],
            rows: prev.rows.map((r) => [...r, ""]),
        }));
    };

    const addRow = () => {
        setTableData((prev) => ({
            ...prev,
            rows: [...prev.rows, prev.headers.map(() => "")],
        }));
    };

    return (
        <div className="space-y-5">
            {/* Accepted Submission Files (Read-only reference) */}
            <div className="p-3 rounded-xl border border-border/50 bg-muted/20 space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    Accepted Submission Files ({acceptedFiles.length})
                </h4>
                {acceptedFiles.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No files recorded on the accepted version.</p>
                ) : (
                    <div className="flex flex-wrap gap-2">
                        {acceptedFiles.map((f) => (
                            <Badge key={f.id} variant="outline" className="text-[11px] font-normal">
                                #{f.id} · {f.fileType} · {f.originalName || f.fileUrl}
                            </Badge>
                        ))}
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Asset List */}
                <div className="lg:col-span-4 space-y-2.5 border border-border/50 rounded-xl p-3 bg-muted/20">
                    <div className="flex items-center justify-between">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Production Assets ({assets.length})
                        </h4>
                        {editable && (
                            <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => selectAsset(null)} disabled={saving}>
                                <Plus className="w-3 h-3" />
                                New
                            </Button>
                        )}
                    </div>
                    {assets.length === 0 ? (
                        <p className="text-xs text-muted-foreground py-4 text-center">No assets linked yet.</p>
                    ) : (
                        <div className="space-y-1.5">
                            {assets.map((asset) => (
                                <div
                                    key={asset.id}
                                    className={`p-2 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                                        asset.id === selectedAssetId
                                            ? "border-primary bg-primary/5"
                                            : "border-border/50 bg-background"
                                    }`}
                                >
                                    <button
                                        type="button"
                                        onClick={() => selectAsset(asset)}
                                        className="text-left flex-1 min-w-0 cursor-pointer"
                                    >
                                        <p className="font-semibold flex items-center gap-1.5 truncate">
                                            {asset.assetType === "table" ? (
                                                <Table2 className="w-3 h-3 shrink-0" />
                                            ) : (
                                                <ImageIcon className="w-3 h-3 shrink-0" />
                                            )}
                                            {asset.assetOrder}. {asset.label || asset.assetType}
                                        </p>
                                        {asset.caption && (
                                            <p className="text-[11px] text-muted-foreground truncate">{asset.caption}</p>
                                        )}
                                    </button>
                                    {editable && (
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-6 w-6 text-rose-600 shrink-0"
                                            disabled={saving}
                                            onClick={() => handleDelete(asset.id)}
                                        >
                                            <Trash2 className="w-3 h-3" />
                                        </Button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Asset Editor */}
                <div className="lg:col-span-8 space-y-3 border border-border/50 rounded-xl p-4 bg-background">
                    <h4 className="text-sm font-semibold border-b border-border/40 pb-2">
                        {activeAsset ? `Editing Asset: ${activeAsset.label || activeAsset.assetType}` : "New Production Asset"}
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="space-y-1">
                            <label className="text-xs font-medium text-muted-foreground">Asset Type</label>
                            <select
                                value={assetType}
                                onChange={(e) => setAssetType(e.target.value as ProductionAsset["assetType"])}
                                disabled={!editable || saving}
                                className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                            >
                                <option value="figure">Figure</option>
                                <option value="table">Table</option>
                                <option value="supplementary">Supplementary</option>
                            </select>
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs font-medium text-muted-foreground">Label</label>
                            <Input
                                value={label}
                                onChange={(e) => setLabel(e.target.value)}
                                placeholder="e.g. Figure 1 or Table 1"
                                disabled={!editable || saving}
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs font-medium text-muted-foreground">Order</label>
                            <Input
                                type="number"
                                min={1}
                                value={assetOrder}
                                onChange={(e) => setAssetOrder(Number(e.target.value) || 1)}
                                disabled={!editable || saving}
                            />
                        </div>
                    </div>

                    <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">Source Submission File (Optional)</label>
                        <select
                            value={originalFileId ?? ""}
                            onChange={(e) => setOriginalFileId(e.target.value ? Number(e.target.value) : null)}
                            disabled={!editable || saving}
                            className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                        >
                            <option value="">No source file linked</option>
                            {acceptedFiles.map((f) => (
                                <option key={f.id} value={f.id}>
                                    #{f.id} · {f.fileType} · {f.originalName || f.fileUrl}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">Caption</label>
                        <Textarea
                            value={caption}
                            onChange={(e) => setCaption(e.target.value)}
                            placeholder="Figure or table caption"
                            rows={2}
                            disabled={!editable || saving}
                        />
                    </div>

                    <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">Accessibility Description (Alt Text)</label>
                        <Textarea
                            value={accessibilityDescription}
                            onChange={(e) => setAccessibilityDescription(e.target.value)}
                            placeholder="Describe the visual or tabular content for screen readers"
                            rows={2}
                            disabled={!editable || saving}
                        />
                    </div>

                    {assetType === "table" && (
                        <div className="space-y-2 pt-2 border-t border-border/40">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                    Structured Table Data
                                </label>
                                {editable && (
                                    <div className="flex gap-1.5">
                                        <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={addColumn}>
                                            + Column
                                        </Button>
                                        <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={addRow}>
                                            + Row
                                        </Button>
                                    </div>
                                )}
                            </div>
                            <div className="overflow-x-auto border rounded-lg">
                                <table className="w-full text-xs">
                                    <thead className="bg-muted/40">
                                        <tr>
                                            {tableData.headers.map((h, cIdx) => (
                                                <th key={cIdx} className="p-1.5 border-b border-r last:border-r-0">
                                                    <Input
                                                        value={h}
                                                        onChange={(e) => updateHeader(cIdx, e.target.value)}
                                                        disabled={!editable || saving}
                                                        className="h-7 text-xs font-semibold"
                                                    />
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {tableData.rows.map((row, rIdx) => (
                                            <tr key={rIdx} className="border-b last:border-b-0">
                                                {row.map((cell, cIdx) => (
                                                    <td key={cIdx} className="p-1.5 border-r last:border-r-0">
                                                        <Input
                                                            value={cell}
                                                            onChange={(e) => updateCell(rIdx, cIdx, e.target.value)}
                                                            disabled={!editable || saving}
                                                            className="h-7 text-xs"
                                                        />
                                                    </td>
                                                ))}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {editable && (
                        <div className="flex justify-end pt-2">
                            <Button onClick={handleSave} disabled={saving} size="sm" className="gap-1.5">
                                <Save className="w-3.5 h-3.5" />
                                {activeAsset ? "Save Asset" : "Add Asset"}
                            </Button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
