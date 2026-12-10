"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
    ArrowDown,
    ArrowUp,
    Layers,
    Plus,
    Save,
    Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ProductionSectionBlock, ProductionSectionContent } from "@/db/schema";
import type { ProductionSection } from "@/db/types";
import {
    deleteProductionSection,
    reorderProductionSections,
    upsertProductionSection,
} from "@/actions/production";

const SECTION_TYPE_PRESETS = [
    { value: "introduction", label: "Introduction" },
    { value: "methods", label: "Materials and Methods" },
    { value: "results", label: "Results" },
    { value: "discussion", label: "Discussion" },
    { value: "conclusion", label: "Conclusion" },
    { value: "acknowledgements", label: "Acknowledgements" },
    { value: "funding", label: "Funding" },
    { value: "conflict_of_interest", label: "Conflict of Interest" },
    { value: "data_availability", label: "Data Availability" },
    { value: "custom", label: "Custom Section" },
] as const;

const BLOCK_TYPES: Array<{ value: ProductionSectionBlock["type"]; label: string }> = [
    { value: "paragraph", label: "Paragraph" },
    { value: "list", label: "List" },
    { value: "quote", label: "Block Quote" },
    { value: "equation", label: "Equation" },
    { value: "callout", label: "Callout / Note" },
];

interface StructuredSectionEditorProps {
    submissionId: number;
    draftRevision: number;
    sections: ProductionSection[];
    editable: boolean;
    onSaved: () => Promise<void>;
}

function createEmptyBlock(type: ProductionSectionBlock["type"]): ProductionSectionBlock {
    if (type === "list") {
        return {
            id: crypto.randomUUID(),
            type: "list",
            items: [""],
            ordered: false,
        };
    }
    if (type === "equation" || type === "callout") {
        return {
            id: crypto.randomUUID(),
            type,
            text: "",
            label: "",
        };
    }
    return {
        id: crypto.randomUUID(),
        type,
        text: "",
    };
}

export function StructuredSectionEditor({
    submissionId,
    draftRevision,
    sections,
    editable,
    onSaved,
}: StructuredSectionEditorProps) {
    const [selectedSectionId, setSelectedSectionId] = useState<number | null>(
        sections[0]?.id ?? null,
    );
    const [saving, setSaving] = useState(false);

    // Editor state for the selected section (or new section when selectedSectionId === null)
    const activeSection = useMemo(
        () => sections.find((s) => s.id === selectedSectionId) ?? null,
        [sections, selectedSectionId],
    );

    const [editTitle, setEditTitle] = useState(activeSection?.title ?? "");
    const [editType, setEditType] = useState(activeSection?.sectionType ?? "introduction");
    const [editParentId, setEditParentId] = useState<number | null>(activeSection?.parentSectionId ?? null);
    const [editBlocks, setEditBlocks] = useState<ProductionSectionBlock[]>(
        activeSection?.structuredContent?.blocks ?? [createEmptyBlock("paragraph")],
    );

    const selectSection = (sec: ProductionSection | null) => {
        if (!sec) {
            setSelectedSectionId(null);
            setEditTitle("");
            setEditType("introduction");
            setEditParentId(null);
            setEditBlocks([createEmptyBlock("paragraph")]);
            return;
        }
        setSelectedSectionId(sec.id);
        setEditTitle(sec.title);
        setEditType(sec.sectionType);
        setEditParentId(sec.parentSectionId ?? null);
        setEditBlocks(
            sec.structuredContent?.blocks?.length
                ? structuredClone(sec.structuredContent.blocks)
                : [createEmptyBlock("paragraph")],
        );
    };

    const handleSaveSection = async () => {
        if (!editTitle.trim()) {
            toast.error("Section title is required.");
            return;
        }
        setSaving(true);
        try {
            const content: ProductionSectionContent = {
                version: 1,
                blocks: editBlocks.map((b): ProductionSectionBlock => {
                    if (b.type === "list") {
                        return {
                            id: b.id,
                            type: "list",
                            items: (b.items ?? []).map((item) => item),
                            ordered: Boolean(b.ordered),
                        };
                    }
                    const nextBlock: ProductionSectionBlock = {
                        id: b.id,
                        type: b.type,
                        text: b.text ?? "",
                    };
                    if (b.label !== undefined) {
                        nextBlock.label = b.label;
                    }
                    return nextBlock;
                }),
            };
            const res = await upsertProductionSection({
                submissionId,
                expectedDraftRevision: draftRevision,
                ...(activeSection ? { sectionId: activeSection.id } : {}),
                parentSectionId: editParentId,
                sectionOrder: activeSection ? activeSection.sectionOrder : sections.length + 1,
                sectionType: editType.trim() || "custom",
                title: editTitle.trim(),
                structuredContent: content,
            });
            if (!res.success || !res.data) {
                toast.error(res.success ? "Failed to save section." : res.error);
                return;
            }
            toast.success(activeSection ? "Section updated." : "Section created.");
            setSelectedSectionId(res.data.section.id);
            await onSaved();
        } finally {
            setSaving(false);
        }
    };

    const handleMoveSection = async (index: number, direction: -1 | 1) => {
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= sections.length) return;
        const reordered = [...sections];
        const [moved] = reordered.splice(index, 1);
        if (!moved) return;
        reordered.splice(targetIndex, 0, moved);

        setSaving(true);
        try {
            const res = await reorderProductionSections({
                submissionId,
                expectedDraftRevision: draftRevision,
                orderedSectionIds: reordered.map((s) => s.id),
            });
            if (!res.success) {
                toast.error(res.error);
                return;
            }
            toast.success("Section order updated.");
            await onSaved();
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteSection = async (sectionId: number) => {
        setSaving(true);
        try {
            const res = await deleteProductionSection({
                submissionId,
                expectedDraftRevision: draftRevision,
                sectionId,
            });
            if (!res.success) {
                toast.error(res.error);
                return;
            }
            toast.success("Section deleted.");
            if (selectedSectionId === sectionId) {
                selectSection(null);
            }
            await onSaved();
        } finally {
            setSaving(false);
        }
    };

    const updateBlock = (blockId: string, patch: Partial<ProductionSectionBlock>) => {
        setEditBlocks((prev) =>
            prev.map((b) => (b.id === blockId ? { ...b, ...patch } : b)),
        );
    };

    const moveBlock = (index: number, direction: -1 | 1) => {
        const target = index + direction;
        if (target < 0 || target >= editBlocks.length) return;
        setEditBlocks((prev) => {
            const next = [...prev];
            const [item] = next.splice(index, 1);
            if (!item) return prev;
            next.splice(target, 0, item);
            return next;
        });
    };

    const removeBlock = (blockId: string) => {
        setEditBlocks((prev) => prev.filter((b) => b.id !== blockId));
    };

    const hasChildren = (sectionId: number) => sections.some((s) => s.parentSectionId === sectionId);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left: Section Outline */}
            <div className="lg:col-span-4 space-y-3 border border-border/50 rounded-xl p-3 bg-muted/20">
                <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5" />
                        Section Outline ({sections.length})
                    </h3>
                    {editable && (
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => selectSection(null)}
                            disabled={saving}
                            className="h-7 text-xs gap-1"
                        >
                            <Plus className="w-3 h-3" />
                            New
                        </Button>
                    )}
                </div>

                {sections.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-4 text-center">
                        No structured sections yet. Create a section on the right.
                    </p>
                ) : (
                    <div className="space-y-1.5">
                        {sections.map((sec, idx) => {
                            const isSelected = sec.id === selectedSectionId;
                            const isNested = sec.parentSectionId !== null;
                            return (
                                <div
                                    key={sec.id}
                                    className={`p-2 rounded-lg border text-xs flex items-center justify-between gap-2 transition-colors ${
                                        isSelected
                                            ? "border-primary bg-primary/5"
                                            : "border-border/50 bg-background hover:bg-muted/40"
                                    } ${isNested ? "ml-4" : ""}`}
                                >
                                    <button
                                        type="button"
                                        onClick={() => selectSection(sec)}
                                        className="text-left flex-1 min-w-0 cursor-pointer"
                                    >
                                        <p className="font-semibold truncate">
                                            {sec.sectionOrder}. {sec.title}
                                        </p>
                                        <p className="text-[11px] text-muted-foreground truncate">
                                            {sec.sectionType} · {sec.structuredContent?.blocks?.length ?? 0} block(s)
                                        </p>
                                    </button>
                                    {editable && (
                                        <div className="flex items-center gap-0.5 shrink-0">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-6 w-6"
                                                disabled={saving || idx === 0}
                                                onClick={() => handleMoveSection(idx, -1)}
                                                title="Move up"
                                            >
                                                <ArrowUp className="w-3 h-3" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-6 w-6"
                                                disabled={saving || idx === sections.length - 1}
                                                onClick={() => handleMoveSection(idx, 1)}
                                                title="Move down"
                                            >
                                                <ArrowDown className="w-3 h-3" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-6 w-6 text-rose-600"
                                                disabled={saving || hasChildren(sec.id)}
                                                onClick={() => handleDeleteSection(sec.id)}
                                                title={hasChildren(sec.id) ? "Remove child sections first" : "Delete section"}
                                            >
                                                <Trash2 className="w-3 h-3" />
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Right: Structured Content Block Editor */}
            <div className="lg:col-span-8 space-y-4 border border-border/50 rounded-xl p-4 bg-background">
                <div className="flex items-center justify-between gap-2 border-b border-border/40 pb-3">
                    <div>
                        <h3 className="text-sm font-semibold">
                            {activeSection ? `Editing Section #${activeSection.sectionOrder}` : "New Structured Section"}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                            Content is stored as structured JSON blocks (`ProductionSectionContent`), never raw HTML.
                        </p>
                    </div>
                    {activeSection && (
                        <Badge variant="outline" className="text-xs">
                            ID {activeSection.id}
                        </Badge>
                    )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2 space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">Section Heading</label>
                        <Input
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            placeholder="e.g. Introduction"
                            disabled={!editable || saving}
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">Section Type</label>
                        <select
                            value={editType}
                            onChange={(e) => {
                                const val = e.target.value;
                                setEditType(val);
                                if (!editTitle.trim()) {
                                    const preset = SECTION_TYPE_PRESETS.find((p) => p.value === val);
                                    if (preset && preset.value !== "custom") setEditTitle(preset.label);
                                }
                            }}
                            disabled={!editable || saving}
                            className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                        >
                            {SECTION_TYPE_PRESETS.map((p) => (
                                <option key={p.value} value={p.value}>{p.label}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">Parent Section (Optional Nesting)</label>
                    <select
                        value={editParentId ?? ""}
                        onChange={(e) => setEditParentId(e.target.value ? Number(e.target.value) : null)}
                        disabled={!editable || saving}
                        className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                    >
                        <option value="">Top-level section (no parent)</option>
                        {sections
                            .filter((s) => s.id !== activeSection?.id)
                            .map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.sectionOrder}. {s.title}
                                </option>
                            ))}
                    </select>
                </div>

                {/* Blocks */}
                <div className="space-y-3 pt-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Content Blocks ({editBlocks.length})
                        </h4>
                        {editable && (
                            <div className="flex flex-wrap gap-1.5">
                                {BLOCK_TYPES.map((bt) => (
                                    <Button
                                        key={bt.value}
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        className="h-7 text-xs gap-1"
                                        disabled={saving}
                                        onClick={() => setEditBlocks((prev) => [...prev, createEmptyBlock(bt.value)])}
                                    >
                                        <Plus className="w-3 h-3" />
                                        {bt.label}
                                    </Button>
                                ))}
                            </div>
                        )}
                    </div>

                    {editBlocks.length === 0 ? (
                        <p className="text-xs text-muted-foreground py-4 text-center border border-dashed rounded-lg">
                            No content blocks in this section yet.
                        </p>
                    ) : (
                        <div className="space-y-2.5">
                            {editBlocks.map((block, bIdx) => (
                                <div key={block.id} className="p-3 rounded-lg border border-border/60 bg-muted/20 space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <Badge variant="secondary" className="text-[11px] uppercase">
                                            {bIdx + 1}. {block.type}
                                        </Badge>
                                        {editable && (
                                            <div className="flex items-center gap-1">
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-6 w-6"
                                                    disabled={saving || bIdx === 0}
                                                    onClick={() => moveBlock(bIdx, -1)}
                                                >
                                                    <ArrowUp className="w-3 h-3" />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-6 w-6"
                                                    disabled={saving || bIdx === editBlocks.length - 1}
                                                    onClick={() => moveBlock(bIdx, 1)}
                                                >
                                                    <ArrowDown className="w-3 h-3" />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-6 w-6 text-rose-600"
                                                    disabled={saving}
                                                    onClick={() => removeBlock(block.id)}
                                                >
                                                    <Trash2 className="w-3 h-3" />
                                                </Button>
                                            </div>
                                        )}
                                    </div>

                                    {(block.type === "equation" || block.type === "callout") && (
                                        <Input
                                            value={block.label ?? ""}
                                            onChange={(e) => updateBlock(block.id, { label: e.target.value })}
                                            placeholder={block.type === "equation" ? "Equation label (e.g. Eq. 1)" : "Callout title"}
                                            disabled={!editable || saving}
                                            className="h-8 text-xs"
                                        />
                                    )}

                                    {block.type === "list" ? (
                                        <div className="space-y-2">
                                            <label className="flex items-center gap-2 text-xs text-muted-foreground">
                                                <input
                                                    type="checkbox"
                                                    checked={Boolean(block.ordered)}
                                                    onChange={(e) => updateBlock(block.id, { ordered: e.target.checked })}
                                                    disabled={!editable || saving}
                                                />
                                                Ordered list (numbered)
                                            </label>
                                            <Textarea
                                                value={(block.items ?? []).join("\n")}
                                                onChange={(e) =>
                                                    updateBlock(block.id, {
                                                        items: e.target.value.split("\n"),
                                                    })
                                                }
                                                placeholder="One list item per line"
                                                rows={3}
                                                disabled={!editable || saving}
                                                className="text-xs"
                                            />
                                        </div>
                                    ) : (
                                        <Textarea
                                            value={block.text ?? ""}
                                            onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                                            placeholder={`Enter ${block.type} content...`}
                                            rows={block.type === "equation" ? 2 : 3}
                                            disabled={!editable || saving}
                                            className={block.type === "equation" ? "font-mono text-xs" : "text-xs"}
                                        />
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {editable && (
                    <div className="pt-2 flex justify-end">
                        <Button onClick={handleSaveSection} disabled={saving} size="sm" className="gap-1.5">
                            <Save className="w-3.5 h-3.5" />
                            {activeSection ? "Save Section Changes" : "Create Section"}
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
}
