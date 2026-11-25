"use client";

import { useMemo, useState } from "react";
import { DndContext, closestCenter, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Loader2, Plus, Save, Sparkles, Tags, X } from "lucide-react";
import { adminFetch } from "@/lib/client-api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState } from "@/components/admin/empty-state";
import { useSortSensors } from "@/components/admin/dnd/sensors";
import { MAX_FEATURES, type PlanRow } from "@/components/admin/pricing/shared";

interface PlanDraft {
  id: string;
  slug: string;
  name: string;
  description: string;
  highlight: boolean;
  features: string[];
}

function toDraft(plan: PlanRow): PlanDraft {
  return {
    id: plan.id,
    slug: plan.slug,
    name: plan.name,
    description: plan.description,
    highlight: plan.highlight,
    features: [...plan.features],
  };
}

export function PricingManager({ initialPlans }: { initialPlans: PlanRow[] }) {
  const { toast } = useToast();
  const [plans, setPlans] = useState<PlanRow[]>(initialPlans);
  const [drafts, setDrafts] = useState<PlanDraft[]>(() => initialPlans.map(toDraft));
  const [savingId, setSavingId] = useState<string | null>(null);

  function patchPlan(id: string, patch: Partial<PlanDraft>) {
    setDrafts((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  }

  function dirtyCount(planId: string): number {
    const draft = drafts.find((d) => d.id === planId);
    const saved = plans.find((p) => p.id === planId);
    if (!draft || !saved) return 0;
    let count = 0;
    if (draft.name !== saved.name) count++;
    if (draft.description !== saved.description) count++;
    if (draft.highlight !== saved.highlight) count++;
    if (JSON.stringify(draft.features) !== JSON.stringify(saved.features)) count++;
    return count;
  }

  async function savePlan(draft: PlanDraft) {
    const name = draft.name.trim();
    if (name.length < 2 || name.length > 80) {
      toast({ title: "Check the plan name", description: "Name must be 2-80 characters.", variant: "destructive" });
      return;
    }
    if (draft.description.trim().length > 300) {
      toast({ title: "Check the description", description: "Description is limited to 300 characters.", variant: "destructive" });
      return;
    }
    const features = draft.features.map((f) => f.trim()).filter((f) => f.length > 0);
    if (features.length === 0) {
      toast({ title: "Check the feature list", description: "Keep at least one feature.", variant: "destructive" });
      return;
    }
    const tooLong = features.find((f) => f.length > 300);
    if (tooLong) {
      toast({ title: "Check the feature list", description: "Each feature is limited to 300 characters.", variant: "destructive" });
      return;
    }

    setSavingId(draft.id);
    try {
      const data = await adminFetch<{ plan: PlanRow }>(`/api/admin/pricing/${draft.id}`, {
        method: "PUT",
        body: JSON.stringify({
          name,
          description: draft.description.trim(),
          highlight: draft.highlight,
          features,
        }),
      });
      setPlans((prev) => prev.map((p) => (p.id === draft.id ? data.plan : p)));
      patchPlan(draft.id, toDraft(data.plan));
      toast({
        title: `${data.plan.name} saved`,
        description: `${features.length} ${features.length === 1 ? "feature" : "features"} on the public pricing section.`,
      });
    } catch (err) {
      toast({ title: "Could not save the plan", description: (err as Error).message, variant: "destructive" });
    } finally {
      setSavingId(null);
    }
  }

  const totalFeatures = useMemo(
    () => drafts.reduce((sum, d) => sum + d.features.filter((f) => f.trim() !== "").length, 0),
    [drafts]
  );

  return (
    <div className="min-w-0">
      <PageHeader
        title="Pricing plans"
        description="The two platform plans shown on the public pricing section. Drag features to reorder them."
      />

      <p className="mb-4 text-sm text-muted-foreground" role="status">
        {drafts.length} plans · {totalFeatures} features total.
      </p>

      {drafts.length === 0 ? (
        <EmptyState icon={<Tags className="h-7 w-7" aria-hidden />} title="No pricing plans" description="Run the database seed to restore the default plans." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {drafts.map((draft) => (
            <PlanCard
              key={draft.id}
              draft={draft}
              dirtyFields={dirtyCount(draft.id)}
              saving={savingId === draft.id}
              onChange={(patch) => patchPlan(draft.id, patch)}
              onSave={() => void savePlan(draft)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function PlanCard({
  draft,
  dirtyFields,
  saving,
  onChange,
  onSave,
}: {
  draft: PlanDraft;
  dirtyFields: number;
  saving: boolean;
  onChange: (patch: Partial<PlanDraft>) => void;
  onSave: () => void;
}) {
  const sensors = useSortSensors();

  const filledFeatures = draft.features.filter((f) => f.trim() !== "").length;

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = Number(String(active.id).split("-").pop());
    const to = Number(String(over.id).split("-").pop());
    if (Number.isNaN(from) || Number.isNaN(to)) return;
    onChange({ features: arrayMove(draft.features, from, to) });
  }

  return (
    <Card className={draft.highlight ? "border-primary/50" : ""}>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Input
              value={draft.name}
              maxLength={80}
              onChange={(e) => onChange({ name: e.target.value })}
              aria-label="Plan name"
              className="h-8 w-44 text-base font-semibold"
            />
            <Badge variant="secondary" className="font-mono text-[10px] lowercase">{draft.slug}</Badge>
          </CardTitle>
          <div className="flex items-center gap-2">
            <Switch
              id={`highlight-${draft.id}`}
              checked={draft.highlight}
              onCheckedChange={(v) => onChange({ highlight: v })}
              aria-label={`Mark ${draft.name} as highlighted`}
            />
            <Label htmlFor={`highlight-${draft.id}`} className="flex items-center gap-1 text-xs font-normal text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5" aria-hidden /> Highlighted
            </Label>
          </div>
        </div>
        {dirtyFields > 0 ? (
          <p className="text-xs text-primary" role="status">
            {dirtyFields} {dirtyFields === 1 ? "field" : "fields"} with unsaved changes
          </p>
        ) : null}
      </CardHeader>

      <CardContent className="grid gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor={`description-${draft.id}`}>Description</Label>
          <Textarea
            id={`description-${draft.id}`}
            value={draft.description}
            rows={2}
            maxLength={300}
            placeholder="Everything in Basic, plus integrations..."
            onChange={(e) => onChange({ description: e.target.value })}
          />
        </div>

        <fieldset className="grid gap-2">
          <div className="flex items-center justify-between">
            <legend className="text-sm font-medium text-foreground">
              Features{" "}
              <span className="ml-1 text-xs font-normal text-muted-foreground">
                {filledFeatures}/{MAX_FEATURES}
              </span>
            </legend>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onChange({ features: [...draft.features, ""] })}
              disabled={draft.features.length >= MAX_FEATURES}
            >
              <Plus className="mr-2 h-4 w-4" aria-hidden />
              Add feature
            </Button>
          </div>

          <DndContext id={`pricing-features-${draft.id}`} sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext
              items={draft.features.map((_, i) => `${draft.id}-${i}`)}
              strategy={verticalListSortingStrategy}
            >
              <ul className="grid max-h-96 gap-2 overflow-y-auto scrollbar-thin pr-1" aria-label={`${draft.name} features, in display order`}>
                {draft.features.map((feature, index) => (
                  <FeatureRow
                    key={`${draft.id}-${index}`}
                    rowId={`${draft.id}-${index}`}
                    value={feature}
                    placeholder={`Feature ${index + 1}`}
                    onChange={(value) => {
                      const features = draft.features.map((f, i) => (i === index ? value : f));
                      onChange({ features });
                    }}
                    onRemove={() => {
                      const features = draft.features.filter((_, i) => i !== index);
                      onChange({ features: features.length > 0 ? features : [""] });
                    }}
                  />
                ))}
              </ul>
            </SortableContext>
          </DndContext>

          <p className="text-xs text-muted-foreground">
            Each feature is limited to 300 characters. Empty rows are dropped when saving.
          </p>
        </fieldset>

        <div className="flex justify-end">
          <Button size="sm" onClick={onSave} disabled={saving}>
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : <Save className="mr-2 h-4 w-4" aria-hidden />}
            Save {draft.name.trim() || "plan"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function FeatureRow({
  rowId,
  value,
  placeholder,
  onChange,
  onRemove,
}: {
  rowId: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: rowId });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center gap-2 ${isDragging ? "relative z-20 rounded-md bg-muted opacity-90 shadow-md" : ""}`}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Reorder ${placeholder}`}
        className="flex h-8 w-7 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring active:cursor-grabbing"
      >
        <GripVertical className="h-4 w-4" aria-hidden />
      </button>
      <Input
        value={value}
        maxLength={300}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        aria-label={placeholder}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={onRemove}
        aria-label={`Remove ${placeholder}`}
        className="shrink-0 text-destructive hover:text-destructive"
      >
        <X className="h-4 w-4" aria-hidden />
      </Button>
    </li>
  );
}
