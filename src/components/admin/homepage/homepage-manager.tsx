"use client";

import { useMemo, useState } from "react";
import { DndContext, closestCenter, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Building2,
  ChevronDown,
  Clock,
  Eye,
  EyeOff,
  Globe as GlobeIcon,
  GripVertical,
  Layers,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  X,
} from "lucide-react";
import { adminFetch } from "@/lib/client-api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState } from "@/components/admin/empty-state";
import { useSortSensors } from "@/components/admin/dnd/sensors";
import {
  coerceAbout,
  coerceCta,
  coerceHero,
  hasContentEditor,
  sectionTitle,
  type AboutContent,
  type CtaContent,
  type CtaLink,
  type HeroContent,
  type SectionRow,
} from "@/components/admin/homepage/shared";

type DraftMap = Record<string, Record<string, unknown>>;

const ICON_OPTIONS: { value: string; label: string; node: React.ReactNode }[] = [
  { value: "Building2", label: "Building", node: <Building2 className="h-4 w-4" aria-hidden /> },
  { value: "Layers", label: "Layers", node: <Layers className="h-4 w-4" aria-hidden /> },
  { value: "Globe", label: "Globe", node: <GlobeIcon className="h-4 w-4" aria-hidden /> },
  { value: "Clock", label: "Clock", node: <Clock className="h-4 w-4" aria-hidden /> },
];

/** Order-insensitive JSON comparison so key order never fakes a "dirty" flag. */
function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => a.localeCompare(b));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(",")}}`;
}

function formatIssues(issues: { path: (string | number)[]; message: string }[]): string {
  return issues
    .slice(0, 3)
    .map((i) => `${i.path.length > 0 ? `${i.path.join(".")}: ` : ""}${i.message}`)
    .join(" • ");
}

export function HomepageManager({ initialSections }: { initialSections: SectionRow[] }) {
  const { toast } = useToast();
  const [sections, setSections] = useState<SectionRow[]>(initialSections);
  const [drafts, setDrafts] = useState<DraftMap>(() =>
    Object.fromEntries(initialSections.map((s) => [s.key, s.content]))
  );
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);

  const sensors = useSortSensors();

  const dirtyCount = useMemo(
    () =>
      sections.filter((s) => stableStringify(drafts[s.key]) !== stableStringify(s.content)).length,
    [sections, drafts]
  );

  function updateDraft(key: string, content: Record<string, unknown>) {
    setDrafts((prev) => ({ ...prev, [key]: content }));
  }

  function resetDraft(key: string) {
    const saved = sections.find((s) => s.key === key)?.content ?? {};
    setDrafts((prev) => ({ ...prev, [key]: JSON.parse(JSON.stringify(saved)) as Record<string, unknown> }));
  }

  async function saveSection(key: string) {
    const section = sections.find((s) => s.key === key);
    if (!section) return;
    setSavingKey(key);
    try {
      const data = await adminFetch<{ section: SectionRow }>(`/api/admin/homepage/${key}`, {
        method: "PUT",
        body: JSON.stringify({ content: drafts[key] }),
      });
      setSections((prev) => prev.map((s) => (s.key === key ? data.section : s)));
      setDrafts((prev) => ({ ...prev, [key]: data.section.content }));
      toast({ title: "Section saved", description: `${sectionTitle(key)} updated on the public site.` });
    } catch (err) {
      const issues = (err as Error & { issues?: { path: (string | number)[]; message: string }[] }).issues;
      const detail = issues && issues.length > 0 ? formatIssues(issues) : (err as Error).message;
      toast({ title: `Could not save ${sectionTitle(key)}`, description: detail, variant: "destructive" });
    } finally {
      setSavingKey(null);
    }
  }

  async function toggleVisible(key: string) {
    const section = sections.find((s) => s.key === key);
    if (!section) return;
    setTogglingKey(key);
    const before = sections;
    setSections((prev) => prev.map((s) => (s.key === key ? { ...s, visible: !s.visible } : s)));
    try {
      const data = await adminFetch<{ section: SectionRow }>(`/api/admin/homepage/${key}`, {
        method: "PUT",
        body: JSON.stringify({
          content: section.content,
          visible: !section.visible,
        }),
      });
      setSections((prev) => prev.map((s) => (s.key === key ? data.section : s)));
    } catch (err) {
      setSections(before);
      toast({ title: "Change reverted", description: (err as Error).message, variant: "destructive" });
    } finally {
      setTogglingKey(null);
    }
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = sections.findIndex((s) => s.key === active.id);
    const to = sections.findIndex((s) => s.key === over.id);
    if (from === -1 || to === -1) return;
    const next = arrayMove(sections, from, to);
    const before = sections;
    setSections(next);
    try {
      await adminFetch("/api/admin/homepage/reorder", {
        method: "PATCH",
        body: JSON.stringify({ keys: next.map((s) => s.key) }),
      });
      // Re-number local order fields to match the persisted sequence so later
      // saves/toggles never write stale positions.
      setSections(next.map((s, i) => ({ ...s, order: i })));
    } catch (err) {
      setSections(before);
      toast({ title: "Reorder reverted", description: (err as Error).message, variant: "destructive" });
    }
  }

  return (
    <div className="min-w-0">
      <PageHeader
        title="Homepage sections"
        description="Control the order and visibility of every homepage section. Hero, About and CTA content is editable."
        actions={
          <Badge variant={dirtyCount > 0 ? "default" : "secondary"} className="h-6 px-3 text-xs">
            {dirtyCount > 0 ? `${dirtyCount} unsaved ${dirtyCount === 1 ? "section" : "sections"}` : "All changes saved"}
          </Badge>
        }
      />

      <p className="mb-4 text-sm text-muted-foreground" role="status">
        {sections.length} sections, ordered top to bottom as they appear on the homepage.
      </p>

      {sections.length === 0 ? (
        <EmptyState title="No homepage sections" description="Run the database seed to restore the default sections." />
      ) : (
        <DndContext id="admin-home-sections" sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={sections.map((s) => s.key)} strategy={verticalListSortingStrategy}>
            <ul className="flex max-h-[75vh] flex-col gap-3 overflow-y-auto scrollbar-thin pr-1" aria-label="Homepage sections, in display order">
              {sections.map((section) => {
                const draft = drafts[section.key] ?? {};
                const dirty = stableStringify(draft) !== stableStringify(section.content);
                return (
                  <SectionItem
                    key={section.key}
                    section={section}
                    draft={draft}
                    dirty={dirty}
                    saving={savingKey === section.key}
                    toggling={togglingKey === section.key}
                    onDraftChange={(content) => updateDraft(section.key, content)}
                    onReset={() => resetDraft(section.key)}
                    onSave={() => void saveSection(section.key)}
                    onToggleVisible={() => void toggleVisible(section.key)}
                  />
                );
              })}
            </ul>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}

function SectionItem({
  section,
  draft,
  dirty,
  saving,
  toggling,
  onDraftChange,
  onReset,
  onSave,
  onToggleVisible,
}: {
  section: SectionRow;
  draft: Record<string, unknown>;
  dirty: boolean;
  saving: boolean;
  toggling: boolean;
  onDraftChange: (content: Record<string, unknown>) => void;
  onReset: () => void;
  onSave: () => void;
  onToggleVisible: () => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: section.key });
  const [open, setOpen] = useState(false);

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`rounded-xl border bg-card ${isDragging ? "relative z-20 opacity-80 shadow-lg" : ""} ${dirty ? "border-primary/50" : "border-border"}`}
    >
      <div className="flex items-center gap-2 p-3 sm:gap-3 sm:p-4">
        <button
          ref={setActivatorNodeRef}
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Reorder ${sectionTitle(section.key)} section`}
          className="flex h-9 w-9 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring active:cursor-grabbing"
        >
          <GripVertical className="h-4 w-4" aria-hidden />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-heading truncate text-sm font-semibold text-foreground">{sectionTitle(section.key)}</p>
            <code className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">{section.key}</code>
            {!section.visible ? (
              <Badge variant="outline" className="gap-1 text-[10px] text-muted-foreground">
                <EyeOff className="h-3 w-3" aria-hidden /> Hidden
              </Badge>
            ) : null}
            {dirty ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-primary">
                <span className="h-2 w-2 rounded-full bg-primary" aria-hidden />
                Unsaved changes
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Position {section.order + 1} · updated {new Date(section.updatedAt).toLocaleDateString()}
            {!hasContentEditor(section.key) ? " · visibility and order only" : ""}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center gap-2">
            <Switch
              id={`visible-${section.key}`}
              checked={section.visible}
              onCheckedChange={onToggleVisible}
              disabled={toggling}
              aria-label={`Toggle visibility of the ${sectionTitle(section.key)} section`}
            />
            <Label htmlFor={`visible-${section.key}`} className="hidden text-xs font-normal text-muted-foreground sm:block">
              Visible
            </Label>
          </div>
          <Collapsible open={open} onOpenChange={setOpen}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="icon" aria-expanded={open} aria-label={`Expand ${sectionTitle(section.key)} section`}>
                <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
              </Button>
            </CollapsibleTrigger>
          </Collapsible>
        </div>
      </div>

      <Collapsible open={open} onOpenChange={setOpen}>
        <CollapsibleContent className="px-3 pb-4 sm:px-4">
          <div className="border-t border-border pt-4">
            {hasContentEditor(section.key) ? (
              <SectionEditor sectionKey={section.key} draft={draft} onChange={onDraftChange} />
            ) : (
              <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
                Visibility and order only — this section pulls its content automatically from clients, testimonials,
                modules and FAQs.
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={onReset} disabled={!dirty || saving}>
                <RotateCcw className="mr-2 h-4 w-4" aria-hidden />
                Discard changes
              </Button>
              <Button size="sm" onClick={onSave} disabled={saving}>
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : <Save className="mr-2 h-4 w-4" aria-hidden />}
                Save section
              </Button>
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </li>
  );
}

function SectionEditor({
  sectionKey,
  draft,
  onChange,
}: {
  sectionKey: string;
  draft: Record<string, unknown>;
  onChange: (content: Record<string, unknown>) => void;
}) {
  if (sectionKey === "hero") {
    return <HeroEditor value={coerceHero(draft)} onChange={(hero) => onChange(hero as unknown as Record<string, unknown>)} />;
  }
  if (sectionKey === "about") {
    return <AboutEditor value={coerceAbout(draft)} onChange={(about) => onChange(about as unknown as Record<string, unknown>)} />;
  }
  return <CtaEditor value={coerceCta(draft)} onChange={(cta) => onChange(cta as unknown as Record<string, unknown>)} />;
}

// ---------------------------------------------------------------------------
// Hero editor
// ---------------------------------------------------------------------------

function HeroEditor({ value, onChange }: { value: HeroContent; onChange: (hero: HeroContent) => void }) {
  const setStat = (index: number, patch: Partial<HeroContent["stats"][number]>) => {
    const stats = value.stats.map((s, i) => (i === index ? { ...s, ...patch } : s));
    onChange({ ...value, stats });
  };

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="hero-badge">Badge</Label>
          <Input
            id="hero-badge"
            value={value.badge}
            maxLength={150}
            onChange={(e) => onChange({ ...value, badge: e.target.value })}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="hero-heading">Heading</Label>
          <Input
            id="hero-heading"
            value={value.heading}
            maxLength={200}
            onChange={(e) => onChange({ ...value, heading: e.target.value })}
          />
        </div>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="hero-subtitle">Subtitle</Label>
        <Textarea
          id="hero-subtitle"
          value={value.subtitle}
          maxLength={300}
          rows={2}
          onChange={(e) => onChange({ ...value, subtitle: e.target.value })}
        />
      </div>

      <fieldset className="grid gap-3 rounded-lg border border-border p-3">
        <legend className="px-1 text-xs font-medium text-muted-foreground">Primary call to action</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="hero-cta-primary-label">Label</Label>
            <Input
              id="hero-cta-primary-label"
              value={value.ctaPrimary.label}
              maxLength={60}
              onChange={(e) => onChange({ ...value, ctaPrimary: { ...value.ctaPrimary, label: e.target.value } })}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="hero-cta-primary-href">Link</Label>
            <Input
              id="hero-cta-primary-href"
              value={value.ctaPrimary.href}
              maxLength={300}
              onChange={(e) => onChange({ ...value, ctaPrimary: { ...value.ctaPrimary, href: e.target.value } })}
            />
          </div>
        </div>
      </fieldset>

      <fieldset className="grid gap-3 rounded-lg border border-border p-3">
        <legend className="px-1 text-xs font-medium text-muted-foreground">Secondary call to action</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="hero-cta-secondary-label">Label</Label>
            <Input
              id="hero-cta-secondary-label"
              value={value.ctaSecondary.label}
              maxLength={60}
              onChange={(e) => onChange({ ...value, ctaSecondary: { ...value.ctaSecondary, label: e.target.value } })}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="hero-cta-secondary-href">Link</Label>
            <Input
              id="hero-cta-secondary-href"
              value={value.ctaSecondary.href}
              maxLength={300}
              onChange={(e) => onChange({ ...value, ctaSecondary: { ...value.ctaSecondary, href: e.target.value } })}
            />
          </div>
        </div>
      </fieldset>

      <fieldset className="grid gap-3 rounded-lg border border-border p-3">
        <div className="flex items-center justify-between">
          <legend className="px-1 text-xs font-medium text-muted-foreground">Hero stats (1-6)</legend>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onChange({ ...value, stats: [...value.stats, { icon: "Building2", value: 0, suffix: "", label: "" }] })}
            disabled={value.stats.length >= 6}
          >
            <Plus className="mr-2 h-4 w-4" aria-hidden />
            Add stat
          </Button>
        </div>
        <div className="grid gap-2">
          {value.stats.map((stat, index) => (
            <div key={index} className="flex flex-wrap items-end gap-2 rounded-md border border-border/60 p-2">
              <div className="grid gap-1">
                <Label htmlFor={`hero-stat-icon-${index}`} className="text-xs text-muted-foreground">Icon</Label>
                <Select value={stat.icon} onValueChange={(v) => setStat(index, { icon: v })}>
                  <SelectTrigger id={`hero-stat-icon-${index}`} className="w-[130px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ICON_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        <span className="flex items-center gap-2">
                          {option.node}
                          {option.label}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1">
                <Label htmlFor={`hero-stat-value-${index}`} className="text-xs text-muted-foreground">Value</Label>
                <Input
                  id={`hero-stat-value-${index}`}
                  type="number"
                  min={0}
                  max={100000}
                  value={stat.value}
                  className="w-24"
                  onChange={(e) => setStat(index, { value: Number(e.target.value) || 0 })}
                />
              </div>
              <div className="grid gap-1">
                <Label htmlFor={`hero-stat-suffix-${index}`} className="text-xs text-muted-foreground">Suffix</Label>
                <Input
                  id={`hero-stat-suffix-${index}`}
                  value={stat.suffix}
                  maxLength={10}
                  className="w-20"
                  placeholder="+ / % /7"
                  onChange={(e) => setStat(index, { suffix: e.target.value })}
                />
              </div>
              <div className="grid min-w-[140px] flex-1 gap-1">
                <Label htmlFor={`hero-stat-label-${index}`} className="text-xs text-muted-foreground">Label</Label>
                <Input
                  id={`hero-stat-label-${index}`}
                  value={stat.label}
                  maxLength={60}
                  placeholder="Hospitals"
                  onChange={(e) => setStat(index, { label: e.target.value })}
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => onChange({ ...value, stats: value.stats.filter((_, i) => i !== index) })}
                disabled={value.stats.length <= 1}
                aria-label={`Remove stat ${index + 1}`}
                className="text-destructive hover:text-destructive"
              >
                <X className="h-4 w-4" aria-hidden />
              </Button>
            </div>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

// ---------------------------------------------------------------------------
// About editor
// ---------------------------------------------------------------------------

function AboutEditor({ value, onChange }: { value: AboutContent; onChange: (about: AboutContent) => void }) {
  const setPoint = (index: number, text: string) => {
    const points = value.points.map((p, i) => (i === index ? text : p));
    onChange({ points });
  };

  return (
    <fieldset className="grid gap-2 rounded-lg border border-border p-3">
      <div className="flex items-center justify-between">
        <legend className="px-1 text-xs font-medium text-muted-foreground">About points (1-10)</legend>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onChange({ points: [...value.points, ""] })}
          disabled={value.points.length >= 10}
        >
          <Plus className="mr-2 h-4 w-4" aria-hidden />
          Add point
        </Button>
      </div>
      <div className="grid gap-2">
        {value.points.map((point, index) => (
          <div key={index} className="flex items-start gap-2">
            <div className="grid flex-1 gap-1">
              <Label htmlFor={`about-point-${index}`} className="sr-only">
                Point {index + 1}
              </Label>
              <Textarea
                id={`about-point-${index}`}
                value={point}
                rows={2}
                maxLength={200}
                placeholder="Complete hospital management ecosystem with 9+ integrated modules"
                onChange={(e) => setPoint(index, e.target.value)}
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onChange({ points: value.points.filter((_, i) => i !== index) })}
              disabled={value.points.length <= 1}
              aria-label={`Remove point ${index + 1}`}
              className="text-destructive hover:text-destructive"
            >
              <X className="h-4 w-4" aria-hidden />
            </Button>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">Each point is limited to 200 characters.</p>
    </fieldset>
  );
}

// ---------------------------------------------------------------------------
// CTA editor
// ---------------------------------------------------------------------------

function CtaEditor({ value, onChange }: { value: CtaContent; onChange: (cta: CtaContent) => void }) {
  const setPrimary = (patch: Partial<CtaLink>) =>
    onChange({ ...value, primaryCta: { ...value.primaryCta, ...patch } });
  const setSecondary = (patch: Partial<CtaLink>) =>
    onChange({ ...value, secondaryCta: { ...value.secondaryCta, ...patch } });

  return (
    <div className="grid gap-4">
      <div className="grid gap-1.5">
        <Label htmlFor="cta-badge">Badge</Label>
        <Input
          id="cta-badge"
          value={value.badge}
          maxLength={120}
          placeholder="Book a Free Demo"
          onChange={(e) => onChange({ ...value, badge: e.target.value })}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="cta-heading">Heading</Label>
          <Input
            id="cta-heading"
            value={value.heading}
            maxLength={200}
            onChange={(e) => onChange({ ...value, heading: e.target.value })}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="cta-text">Text</Label>
          <Textarea
            id="cta-text"
            value={value.text}
            maxLength={300}
            rows={2}
            onChange={(e) => onChange({ ...value, text: e.target.value })}
          />
        </div>
      </div>
      <fieldset className="grid gap-3 rounded-lg border border-border p-3">
        <legend className="px-1 text-xs font-medium text-muted-foreground">Primary button</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="cta-primary-label">Label</Label>
            <Input
              id="cta-primary-label"
              value={value.primaryCta.label}
              maxLength={60}
              onChange={(e) => setPrimary({ label: e.target.value })}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="cta-primary-href">Link</Label>
            <Input
              id="cta-primary-href"
              value={value.primaryCta.href}
              maxLength={300}
              onChange={(e) => setPrimary({ href: e.target.value })}
            />
          </div>
        </div>
      </fieldset>
      <fieldset className="grid gap-3 rounded-lg border border-border p-3">
        <legend className="px-1 text-xs font-medium text-muted-foreground">Secondary button</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="cta-secondary-label">Label</Label>
            <Input
              id="cta-secondary-label"
              value={value.secondaryCta.label}
              maxLength={60}
              onChange={(e) => setSecondary({ label: e.target.value })}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="cta-secondary-href">Link</Label>
            <Input
              id="cta-secondary-href"
              value={value.secondaryCta.href}
              maxLength={300}
              onChange={(e) => setSecondary({ href: e.target.value })}
            />
          </div>
        </div>
      </fieldset>
    </div>
  );
}
