"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { adminFetch } from "@/lib/client-api";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/admin/page-header";
import type { PageDef } from "@/lib/page-content";
import { SectionForm } from "@/components/admin/pages/section-form";
import { TeamManager } from "@/components/admin/pages/team-manager";
import { JobsManager } from "@/components/admin/pages/jobs-manager";
import { NewsManager } from "@/components/admin/pages/news-manager";
import {
  coerceDraft,
  formatIssues,
  stableStringify,
  type SectionRow,
  type JobRow,
  type NewsRow,
  type TeamRow,
} from "@/components/admin/pages/shared";

type DraftMap = Record<string, Record<string, unknown>>;

interface PagesManagerProps {
  page: PageDef;
  initialSections: SectionRow[];
  initialTeam?: TeamRow[];
  initialJobs?: JobRow[];
  initialNews?: NewsRow[];
}

export function PagesManager({ page, initialSections, initialTeam, initialJobs, initialNews }: PagesManagerProps) {
  const { toast } = useToast();
  const [sections, setSections] = useState<SectionRow[]>(initialSections);
  const [drafts, setDrafts] = useState<DraftMap>(() =>
    Object.fromEntries(initialSections.map((s) => [s.key, s.content]))
  );
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const dirtyCount = useMemo(
    () => sections.filter((s) => stableStringify(drafts[s.key]) !== stableStringify(s.content)).length,
    [sections, drafts]
  );

  function updateDraft(key: string, content: Record<string, unknown>) {
    setDrafts((prev) => ({ ...prev, [key]: content }));
  }

  function resetDraft(key: string) {
    const saved = sections.find((s) => s.key === key)?.content ?? {};
    setDrafts((prev) => ({ ...prev, [key]: JSON.parse(JSON.stringify(saved)) as Record<string, unknown> }));
    setErrors((prev) => ({ ...prev, [key]: "" }));
  }

  async function saveSection(key: string) {
    const sectionDef = page.sections.find((s) => s.key === key);
    const section = sections.find((s) => s.key === key);
    if (!sectionDef || !section) return;
    setSavingKey(key);
    setErrors((prev) => ({ ...prev, [key]: "" }));
    try {
      const payload = coerceDraft(sectionDef.fields, drafts[key]);
      const data = await adminFetch<{ section: SectionRow }>(`/api/admin/pages/${key}`, {
        method: "PUT",
        body: JSON.stringify({ content: payload }),
      });
      setSections((prev) => prev.map((s) => (s.key === key ? data.section : s)));
      setDrafts((prev) => ({ ...prev, [key]: data.section.content }));
      toast({
        title: "Section saved",
        description: `${sectionDef.title} updated — visible on ${page.path} immediately.`,
      });
    } catch (err) {
      const issues = (err as Error & { issues?: { path: (string | number)[]; message: string }[] }).issues;
      const detail = issues && issues.length > 0 ? formatIssues(issues) : (err as Error).message;
      setErrors((prev) => ({ ...prev, [key]: detail }));
      toast({ title: `Could not save ${sectionDef.title}`, description: detail, variant: "destructive" });
    } finally {
      setSavingKey(null);
    }
  }

  async function toggleVisibility(key: string, visible: boolean) {
    setTogglingKey(key);
    const before = sections;
    setSections((prev) => prev.map((s) => (s.key === key ? { ...s, visible } : s)));
    try {
      await adminFetch(`/api/admin/pages/${key}`, {
        method: "PUT",
        body: JSON.stringify({ visible }),
      });
      toast({ title: visible ? "Section shown" : "Section hidden", description: key });
    } catch (err) {
      setSections(before);
      toast({ title: "Change reverted", description: (err as Error).message, variant: "destructive" });
    } finally {
      setTogglingKey(null);
    }
  }

  const hasEntity = page.entity !== undefined;

  return (
    <div>
      <div className="mb-2">
        <Link
          href="/admin/content/pages"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          All pages
        </Link>
      </div>
      <PageHeader
        title={page.title}
        description={`${page.description ?? ""}${dirtyCount > 0 ? ` — ${dirtyCount} section(s) with unsaved changes.` : ""}`}
      />

      {hasEntity ? (
        <Tabs defaultValue="sections" className="mt-6">
          <TabsList>
            <TabsTrigger value="sections">Sections</TabsTrigger>
            <TabsTrigger value="entity">{page.entityLabel}</TabsTrigger>
          </TabsList>
          <TabsContent value="sections" className="mt-4 space-y-4">
            {sections.map((section) => {
              const def = page.sections.find((s) => s.key === section.key);
              if (!def) return null;
              const dirty = stableStringify(drafts[section.key]) !== stableStringify(section.content);
              return (
                <SectionForm
                  key={section.key}
                  sectionKey={section.key}
                  title={def.title}
                  description={def.description}
                  fields={def.fields}
                  draft={drafts[section.key] ?? {}}
                  visible={section.visible}
                  dirty={dirty}
                  saving={savingKey === section.key}
                  error={errors[section.key] || null}
                  onChange={(draft) => updateDraft(section.key, draft)}
                  onVisibilityChange={(visible) => void toggleVisibility(section.key, visible)}
                  onSave={() => void saveSection(section.key)}
                  onReset={() => resetDraft(section.key)}
                />
              );
            })}
          </TabsContent>
          <TabsContent value="entity" className="mt-4">
            {page.entity === "team" ? <TeamManager initialMembers={initialTeam ?? []} /> : null}
            {page.entity === "jobs" ? <JobsManager initialJobs={initialJobs ?? []} /> : null}
            {page.entity === "news" ? <NewsManager initialPosts={initialNews ?? []} /> : null}
          </TabsContent>
        </Tabs>
      ) : (
        <div className="mt-6 space-y-4">
          {sections.map((section) => {
            const def = page.sections.find((s) => s.key === section.key);
            if (!def) return null;
            const dirty = stableStringify(drafts[section.key]) !== stableStringify(section.content);
            return (
              <SectionForm
                key={section.key}
                sectionKey={section.key}
                title={def.title}
                description={def.description}
                fields={def.fields}
                draft={drafts[section.key] ?? {}}
                visible={section.visible}
                dirty={dirty}
                saving={savingKey === section.key}
                error={errors[section.key] || null}
                onChange={(draft) => updateDraft(section.key, draft)}
                onVisibilityChange={(visible) => void toggleVisibility(section.key, visible)}
                onSave={() => void saveSection(section.key)}
                onReset={() => resetDraft(section.key)}
              />
            );
          })}
        </div>
      )}

      {togglingKey ? (
        <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          Applying visibility change…
        </p>
      ) : null}
    </div>
  );
}
