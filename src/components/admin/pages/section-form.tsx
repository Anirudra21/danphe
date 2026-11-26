"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronDown, ChevronUp, GripVertical, ImagePlus, Loader2, Plus, RotateCcw, Save, Trash2, X } from "lucide-react";
import { MediaPickerDialog } from "@/components/admin/media/media-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Badge } from "@/components/ui/badge";
import type { SectionField } from "@/lib/page-content";
import { linesToText, str } from "@/components/admin/pages/shared";

/**
 * Dynamic form rendered from the page-content field registry. One instance per
 * section; drafts are lifted to the parent (PagesManager) which handles save.
 */

interface FieldProps {
  field: SectionField;
  value: unknown;
  onChange: (v: unknown) => void;
}

function ScalarField({ field, value, onChange }: FieldProps) {
  if (field.type === "text") {
    return (
      <div>
        <Label className="mb-1.5 text-sm">{field.label}</Label>
        <Input
          value={str(value)}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          maxLength={field.maxLength ?? 500}
        />
      </div>
    );
  }
  if (field.type === "textarea") {
    return (
      <div>
        <Label className="mb-1.5 text-sm">{field.label}</Label>
        <Textarea
          value={str(value)}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          rows={field.rows ?? 4}
          maxLength={field.maxLength ?? 5000}
        />
      </div>
    );
  }
  if (field.type === "lines") {
    return (
      <div>
        <Label className="mb-1.5 text-sm">{field.label}</Label>
        <Textarea
          value={linesToText(value)}
          onChange={(e) => onChange(e.target.value.split("\n"))}
          rows={Math.min(10, Math.max(3, (Array.isArray(value) ? value.length : 3)))}
          placeholder={"One item per line"}
        />
        {field.hint ? <p className="mt-1 text-xs text-muted-foreground">{field.hint}</p> : null}
      </div>
    );
  }
  if (field.type === "number") {
    return (
      <div>
        <Label className="mb-1.5 text-sm">{field.label}</Label>
        <Input
          type="number"
          value={str(value)}
          onChange={(e) => onChange(e.target.value)}
          min={field.min}
          max={field.max}
        />
      </div>
    );
  }
  if (field.type === "image") {
    return <ImageInput field={field} value={str(value)} onChange={(v) => onChange(v)} />;
  }
  return null;
}

function ImageInput({
  field,
  value,
  onChange,
}: {
  field: Extract<SectionField, { type: "image" }>;
  value: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <Label className="mb-1.5 text-sm">{field.label}</Label>
      <div className="flex items-center gap-3">
        <div className="flex h-16 w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
          {value ? (
            <Image src={value} alt="" width={112} height={64} className="h-full w-full object-cover" unoptimized />
          ) : (
            <ImagePlus className="h-6 w-6 text-muted-foreground" aria-hidden />
          )}
        </div>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="/images/... or uploaded URL"
            className="min-w-0"
          />
          <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)} className="shrink-0">
            Browse
          </Button>
          {value ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onChange("")}
              aria-label={`Clear ${field.label}`}
              className="shrink-0"
            >
              <X className="h-4 w-4" aria-hidden />
            </Button>
          ) : null}
        </div>
      </div>
      <MediaPickerDialog
        open={open}
        onOpenChange={setOpen}
        folder="uploads"
        kind="image"
        title={field.label}
        onSelect={(m) => onChange(m.publicUrl)}
      />
      {field.altKey ? (
        <p className="mt-1.5 text-xs text-muted-foreground">
          Alt text is edited in the “{field.altKey}” field of this section.
        </p>
      ) : null}
    </div>
  );
}

function ObjectListField({
  field,
  value,
  onChange,
}: {
  field: Extract<SectionField, { type: "object-list" }>;
  value: unknown;
  onChange: (v: unknown) => void;
}) {
  const items: Record<string, unknown>[] = Array.isArray(value) ? (value as Record<string, unknown>[]) : [];
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  function updateItem(index: number, key: string, v: unknown) {
    const next = items.map((item, i) => (i === index ? { ...item, [key]: v } : item));
    onChange(next);
  }
  function moveItem(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange(next);
    setOpenIndex(target);
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="text-sm">{field.label}</Label>
        <Badge variant="secondary">
          {items.length}
          {field.max ? `/${field.max}` : ""}
        </Badge>
      </div>
      {items.map((item, index) => (
        <div key={index} className="rounded-lg border border-border bg-muted/30">
          <div className="flex items-center gap-1 px-2 py-1.5">
            <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            <button
              type="button"
              className="flex-1 truncate text-left text-sm font-medium text-foreground"
              onClick={() => setOpenIndex(openIndex === index ? null : index)}
            >
              {field.itemLabel} {index + 1}
              {typeof item.title === "string" && item.title !== "" ? ` — ${item.title}` : ""}
            </button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Move up"
              disabled={index === 0}
              onClick={() => moveItem(index, -1)}
            >
              <ChevronUp className="h-4 w-4" aria-hidden />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Move down"
              disabled={index === items.length - 1}
              onClick={() => moveItem(index, 1)}
            >
              <ChevronDown className="h-4 w-4" aria-hidden />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Remove ${field.itemLabel.toLowerCase()}`}
              onClick={() => onChange(items.filter((_, i) => i !== index))}
              className="text-destructive hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" aria-hidden />
            </Button>
          </div>
          {openIndex === index ? (
            <div className="space-y-4 border-t border-border p-3">
              {field.fields.map((sub) => (
                <ScalarField
                  key={sub.key}
                  field={sub}
                  value={item[sub.key]}
                  onChange={(v) => updateItem(index, sub.key, v)}
                />
              ))}
            </div>
          ) : null}
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={field.max !== undefined && items.length >= field.max}
        onClick={() => {
          const blank: Record<string, unknown> = {};
          for (const sub of field.fields) {
            blank[sub.key] = sub.type === "lines" ? [] : sub.type === "number" ? 0 : "";
          }
          onChange([...items, blank]);
          setOpenIndex(items.length);
        }}
      >
        <Plus className="mr-1 h-4 w-4" aria-hidden />
        Add {field.itemLabel.toLowerCase()}
      </Button>
    </div>
  );
}

export interface SectionFormProps {
  sectionKey: string;
  title: string;
  description?: string;
  fields: SectionField[];
  draft: Record<string, unknown>;
  visible: boolean;
  dirty: boolean;
  saving: boolean;
  error: string | null;
  onChange: (draft: Record<string, unknown>) => void;
  onVisibilityChange: (visible: boolean) => void;
  onSave: () => void;
  onReset: () => void;
}

export function SectionForm({
  title,
  description,
  fields,
  draft,
  visible,
  dirty,
  saving,
  error,
  onChange,
  onVisibilityChange,
  onSave,
  onReset,
}: SectionFormProps) {
  return (
    <Collapsible defaultOpen className="rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <div className="min-w-0">
          <CollapsibleTrigger className="text-left">
            <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          </CollapsibleTrigger>
          {description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}
        </div>
        <div className="flex items-center gap-3">
          {dirty ? <Badge variant="secondary">Unsaved</Badge> : null}
          <div className="flex items-center gap-2">
            <Label className="text-xs text-muted-foreground">Visible</Label>
            <Switch checked={visible} onCheckedChange={onVisibilityChange} aria-label={`Toggle ${title} visibility`} />
          </div>
          <Button size="sm" onClick={onSave} disabled={saving || !dirty}>
            {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden /> : <Save className="mr-1 h-4 w-4" aria-hidden />}
            Save
          </Button>
          <Button size="sm" variant="ghost" onClick={onReset} disabled={saving || !dirty} aria-label={`Reset ${title}`}>
            <RotateCcw className="h-4 w-4" aria-hidden />
          </Button>
        </div>
      </div>
      {error ? (
        <p className="border-t border-destructive/30 bg-destructive/10 px-4 py-2 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      <CollapsibleContent>
        <div className="space-y-5 border-t border-border p-4">
          {fields.map((field) =>
            field.type === "object-list" ? (
              <ObjectListField
                key={field.key}
                field={field}
                value={draft[field.key]}
                onChange={(v) => onChange({ ...draft, [field.key]: v })}
              />
            ) : (
              <ScalarField
                key={field.key}
                field={field}
                value={draft[field.key]}
                onChange={(v) => onChange({ ...draft, [field.key]: v })}
              />
            )
          )}
          <p className="text-xs text-muted-foreground">
            Leave a field empty to fall back to its default value on the public site.
          </p>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
