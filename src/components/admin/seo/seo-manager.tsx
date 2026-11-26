"use client";

import { useState } from "react";
import Image from "next/image";
import { ExternalLink, Eye, EyeOff, Globe, ImagePlus, Loader2, RotateCcw, Save, Search } from "lucide-react";
import { adminFetch } from "@/lib/client-api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/admin/page-header";
import { MediaPickerDialog } from "@/components/admin/media/media-picker";
import { CHANGE_FREQ_OPTIONS } from "@/lib/seo-constants";
import { linesToText, stableStringify, str } from "@/components/admin/pages/shared";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface GlobalSeoForm {
  defaultTitle: string;
  defaultDescription: string;
  ogImage: string;
  keywords: string[];
  twitterHandle: string;
  twitterCard: string;
  robotsMaster: string;
  structuredData: boolean;
}

export interface PageSeoForm {
  key: string;
  label: string;
  path: string;
  title: string;
  description: string;
  keywords: string[];
  canonical: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  noindex: boolean;
  nofollow: boolean;
  sitemapIncluded: boolean;
  sitemapPriority: number;
  sitemapChangeFreq: string;
}

interface SeoManagerProps {
  initialGlobal: GlobalSeoForm;
  initialPages: PageSeoForm[];
}

// ---------------------------------------------------------------------------
// Manager
// ---------------------------------------------------------------------------

export function SeoManager({ initialGlobal, initialPages }: SeoManagerProps) {
  const { toast } = useToast();

  const [global, setGlobal] = useState<GlobalSeoForm>(initialGlobal);
  const [globalSaved, setGlobalSaved] = useState<GlobalSeoForm>(initialGlobal);
  const [savingGlobal, setSavingGlobal] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const [pages, setPages] = useState<PageSeoForm[]>(initialPages);
  const [pagesSaved, setPagesSaved] = useState<PageSeoForm[]>(initialPages.map((p) => ({ ...p })));
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pickerFor, setPickerFor] = useState<string | null>(null); // "global" | page key

  const globalDirty = stableStringify(global) !== stableStringify(globalSaved);

  function updateGlobal(patch: Partial<GlobalSeoForm>) {
    setGlobal((prev) => ({ ...prev, ...patch }));
  }

  async function saveGlobal() {
    setSavingGlobal(true);
    setGlobalError(null);
    try {
      await adminFetch("/api/admin/seo", {
        method: "PUT",
        body: JSON.stringify({
          defaultTitle: global.defaultTitle.trim(),
          defaultDescription: global.defaultDescription.trim(),
          ogImage: global.ogImage.trim(),
          keywords: global.keywords.map((k) => k.trim()).filter((k) => k !== ""),
          twitterHandle: global.twitterHandle.trim(),
          twitterCard: global.twitterCard,
          robotsMaster: global.robotsMaster,
          structuredData: global.structuredData,
        }),
      });
      setGlobalSaved({ ...global });
      toast({ title: "Global SEO saved", description: "Defaults applied across the site." });
    } catch (err) {
      setGlobalError((err as Error).message);
      toast({ title: "Could not save global SEO", description: (err as Error).message, variant: "destructive" });
    } finally {
      setSavingGlobal(false);
    }
  }

  function updatePage(key: string, patch: Partial<PageSeoForm>) {
    setPages((prev) => prev.map((p) => (p.key === key ? { ...p, ...patch } : p)));
  }

  async function savePage(key: string) {
    const page = pages.find((p) => p.key === key);
    if (!page) return;
    setSavingKey(key);
    setErrors((prev) => ({ ...prev, [key]: "" }));
    try {
      await adminFetch(`/api/admin/seo/${key}`, {
        method: "PUT",
        body: JSON.stringify({
          title: page.title.trim(),
          description: page.description.trim(),
          keywords: page.keywords.map((k) => k.trim()).filter((k) => k !== ""),
          canonical: page.canonical.trim(),
          ogTitle: page.ogTitle.trim(),
          ogDescription: page.ogDescription.trim(),
          ogImage: page.ogImage.trim(),
          noindex: page.noindex,
          nofollow: page.nofollow,
          sitemapIncluded: page.sitemapIncluded,
          sitemapPriority: Number.isNaN(page.sitemapPriority) ? 0.5 : page.sitemapPriority,
          sitemapChangeFreq: page.sitemapChangeFreq,
        }),
      });
      setPagesSaved((prev) => prev.map((p) => (p.key === key ? { ...pages.find((x) => x.key === key)! } : p)));
      toast({ title: "SEO saved", description: `${page.label} metadata is live.` });
    } catch (err) {
      const detail = (err as Error).message;
      setErrors((prev) => ({ ...prev, [key]: detail }));
      toast({ title: `Could not save ${page.label} SEO`, description: detail, variant: "destructive" });
    } finally {
      setSavingKey(null);
    }
  }

  function resetPage(key: string) {
    const saved = pagesSaved.find((p) => p.key === key);
    if (saved) setPages((prev) => prev.map((p) => (p.key === key ? { ...saved } : p)));
    setErrors((prev) => ({ ...prev, [key]: "" }));
  }

  const pickerOpen = pickerFor !== null;
  const pickerTarget = pickerFor === "global" ? global.ogImage : pages.find((p) => p.key === pickerFor)?.ogImage ?? "";

  return (
    <div>
      <PageHeader
        title="SEO"
        description="Global defaults plus per-page overrides for titles, descriptions, keywords, canonicals, Open Graph, robots and the sitemap."
      />

      {/* Global SEO ---------------------------------------------------------- */}
      <Card className="mt-6">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-primary" aria-hidden />
                Global SEO defaults
              </CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                Used by every page that does not define its own values.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {globalDirty ? <Badge variant="secondary">Unsaved</Badge> : null}
              <Button
                variant="ghost"
                size="sm"
                disabled={!globalDirty || savingGlobal}
                onClick={() => setGlobal({ ...globalSaved })}
              >
                <RotateCcw className="h-4 w-4" aria-hidden />
              </Button>
              <Button size="sm" onClick={() => void saveGlobal()} disabled={savingGlobal || !globalDirty}>
                {savingGlobal ? <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden /> : <Save className="mr-1 h-4 w-4" aria-hidden />}
                Save
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid gap-5 md:grid-cols-2">
          <div>
            <Label className="mb-1.5">Default title</Label>
            <Input value={global.defaultTitle} onChange={(e) => updateGlobal({ defaultTitle: e.target.value })} maxLength={200} />
          </div>
          <div>
            <Label className="mb-1.5">Twitter handle</Label>
            <Input value={global.twitterHandle} onChange={(e) => updateGlobal({ twitterHandle: e.target.value })} placeholder="@handle" maxLength={30} />
          </div>
          <div className="md:col-span-2">
            <Label className="mb-1.5">Default description</Label>
            <Textarea
              value={global.defaultDescription}
              onChange={(e) => updateGlobal({ defaultDescription: e.target.value })}
              rows={3}
              maxLength={500}
            />
            <p className="mt-1 text-xs text-muted-foreground">{global.defaultDescription.length}/500 characters</p>
          </div>
          <div className="md:col-span-2">
            <Label className="mb-1.5">Site keywords</Label>
            <Textarea
              value={linesToText(global.keywords)}
              onChange={(e) => updateGlobal({ keywords: e.target.value.split("\n") })}
              rows={4}
              placeholder="One keyword per line"
            />
          </div>
          <div>
            <Label className="mb-1.5">Default sharing image (Open Graph)</Label>
            <div className="flex items-center gap-3">
              <div className="flex h-16 w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
                {global.ogImage ? (
                  <Image src={global.ogImage} alt="" width={112} height={64} className="h-full w-full object-cover" unoptimized />
                ) : (
                  <ImagePlus className="h-6 w-6 text-muted-foreground" aria-hidden />
                )}
              </div>
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <Input
                  value={global.ogImage}
                  onChange={(e) => updateGlobal({ ogImage: e.target.value })}
                  placeholder="/images/og/og-image.png"
                  maxLength={1000}
                />
                <Button type="button" variant="outline" size="sm" className="shrink-0" onClick={() => setPickerFor("global")}>
                  Browse
                </Button>
              </div>
            </div>
          </div>
          <div className="grid gap-5">
            <div>
              <Label className="mb-1.5">Twitter card type</Label>
              <Select value={global.twitterCard} onValueChange={(v) => updateGlobal({ twitterCard: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="summary_large_image">Summary large image</SelectItem>
                  <SelectItem value="summary">Summary</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-1.5">Search engine visibility</Label>
              <Select value={global.robotsMaster} onValueChange={(v) => updateGlobal({ robotsMaster: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="index">Index — allow search engines</SelectItem>
                  <SelectItem value="noindex">Noindex — hide the whole site</SelectItem>
                </SelectContent>
              </Select>
              <p className="mt-1 text-xs text-muted-foreground">
                Noindex also disables the sitemap and adds robots meta noindex on every page.
              </p>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border p-3">
              <div>
                <p className="text-sm font-medium text-foreground">Structured data (Schema.org)</p>
                <p className="text-xs text-muted-foreground">Organization, WebSite, FAQ and application JSON-LD.</p>
              </div>
              <Switch
                checked={global.structuredData}
                onCheckedChange={(v) => updateGlobal({ structuredData: v })}
                aria-label="Toggle structured data"
              />
            </div>
          </div>
          {globalError ? (
            <p className="md:col-span-2 text-sm text-destructive" role="alert">
              {globalError}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {/* Per-page SEO --------------------------------------------------------- */}
      <h2 className="mb-3 mt-8 text-base font-semibold text-foreground">Per-page SEO</h2>
      <p className="mb-4 text-sm text-muted-foreground">
        Empty fields inherit the global defaults. Set values here to override them for a single page.
      </p>
      <div className="space-y-3">
        {pages.map((page) => {
          const dirty = stableStringify(page) !== stableStringify(pagesSaved.find((p) => p.key === page.key));
          return (
            <Collapsible key={page.key} className="rounded-xl border border-border bg-card">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <CollapsibleTrigger className="min-w-0 flex-1 text-left">
                  <div className="flex items-center gap-2">
                    <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                    <span className="text-sm font-semibold text-foreground">{page.label}</span>
                    <span className="font-mono text-xs text-muted-foreground">{page.path}</span>
                    {page.noindex ? (
                      <Badge variant="outline" className="gap-1">
                        <EyeOff className="h-3 w-3" aria-hidden /> noindex
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="gap-1">
                        <Eye className="h-3 w-3" aria-hidden /> indexed
                      </Badge>
                    )}
                  </div>
                </CollapsibleTrigger>
                <div className="flex items-center gap-2">
                  {dirty ? <Badge variant="secondary">Unsaved</Badge> : null}
                  <a
                    href={page.path === "/solution/[slug]" ? "/solutions" : page.path}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                    aria-label={`Open ${page.label} on the site`}
                    title={`Open ${page.label} on the site`}
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden />
                  </a>
                  <Button size="sm" onClick={() => void savePage(page.key)} disabled={savingKey === page.key || !dirty}>
                    {savingKey === page.key ? (
                      <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden />
                    ) : (
                      <Save className="mr-1 h-4 w-4" aria-hidden />
                    )}
                    Save
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => resetPage(page.key)} disabled={savingKey === page.key || !dirty} aria-label={`Reset ${page.label}`}>
                    <RotateCcw className="h-4 w-4" aria-hidden />
                  </Button>
                </div>
              </div>
              {errors[page.key] ? (
                <p className="border-t border-destructive/30 bg-destructive/10 px-4 py-2 text-sm text-destructive" role="alert">
                  {errors[page.key]}
                </p>
              ) : null}
              <CollapsibleContent>
                <div className="grid gap-5 border-t border-border p-4 md:grid-cols-2">
                  <div>
                    <Label className="mb-1.5">Title</Label>
                    <Input value={page.title} onChange={(e) => updatePage(page.key, { title: e.target.value })} maxLength={200} placeholder="Inherits global default" />
                  </div>
                  <div>
                    <Label className="mb-1.5">Canonical URL path</Label>
                    <Input
                      value={page.canonical}
                      onChange={(e) => updatePage(page.key, { canonical: e.target.value })}
                      placeholder={page.path === "/solution/[slug]" ? "/solution/{slug}" : page.path}
                      maxLength={500}
                    />
                    <p className="mt-1 text-xs text-muted-foreground">Absolute path starting with /</p>
                  </div>
                  <div className="md:col-span-2">
                    <Label className="mb-1.5">Meta description</Label>
                    <Textarea
                      value={page.description}
                      onChange={(e) => updatePage(page.key, { description: e.target.value })}
                      rows={3}
                      maxLength={500}
                      placeholder="Inherits global default"
                    />
                    <p className="mt-1 text-xs text-muted-foreground">{page.description.length}/500 characters</p>
                  </div>
                  <div className="md:col-span-2">
                    <Label className="mb-1.5">Keywords</Label>
                    <Textarea
                      value={linesToText(page.keywords)}
                      onChange={(e) => updatePage(page.key, { keywords: e.target.value.split("\n") })}
                      rows={3}
                      placeholder="Inherits global keywords"
                    />
                    <p className="mt-1 text-xs text-muted-foreground">One keyword per line</p>
                  </div>
                  <div>
                    <Label className="mb-1.5">Open Graph title</Label>
                    <Input value={page.ogTitle} onChange={(e) => updatePage(page.key, { ogTitle: e.target.value })} maxLength={200} placeholder="Inherits page title" />
                  </div>
                  <div>
                    <Label className="mb-1.5">Open Graph description</Label>
                    <Input value={page.ogDescription} onChange={(e) => updatePage(page.key, { ogDescription: e.target.value })} maxLength={500} placeholder="Inherits page description" />
                  </div>
                  <div className="md:col-span-2">
                    <Label className="mb-1.5">Sharing image override</Label>
                    <div className="flex items-center gap-3">
                      <div className="flex h-16 w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
                        {page.ogImage ? (
                          <Image src={page.ogImage} alt="" width={112} height={64} className="h-full w-full object-cover" unoptimized />
                        ) : (
                          <ImagePlus className="h-6 w-6 text-muted-foreground" aria-hidden />
                        )}
                      </div>
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <Input
                          value={page.ogImage}
                          onChange={(e) => updatePage(page.key, { ogImage: e.target.value })}
                          placeholder="Inherits global image"
                          maxLength={1000}
                        />
                        <Button type="button" variant="outline" size="sm" className="shrink-0" onClick={() => setPickerFor(page.key)}>
                          Browse
                        </Button>
                      </div>
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 md:col-span-2">
                    <div className="flex items-center justify-between rounded-lg border border-border p-3">
                      <div>
                        <p className="text-sm font-medium text-foreground">Robots: noindex</p>
                        <p className="text-xs text-muted-foreground">Hide this page from search results.</p>
                      </div>
                      <Switch checked={page.noindex} onCheckedChange={(v) => updatePage(page.key, { noindex: v })} aria-label={`noindex ${page.label}`} />
                    </div>
                    <div className="flex items-center justify-between rounded-lg border border-border p-3">
                      <div>
                        <p className="text-sm font-medium text-foreground">Robots: nofollow</p>
                        <p className="text-xs text-muted-foreground">Do not follow links on this page.</p>
                      </div>
                      <Switch checked={page.nofollow} onCheckedChange={(v) => updatePage(page.key, { nofollow: v })} aria-label={`nofollow ${page.label}`} />
                    </div>
                    <div className="flex items-center justify-between rounded-lg border border-border p-3">
                      <div>
                        <p className="text-sm font-medium text-foreground">Include in sitemap</p>
                        <p className="text-xs text-muted-foreground">List this path in /sitemap.xml.</p>
                      </div>
                      <Switch
                        checked={page.sitemapIncluded}
                        onCheckedChange={(v) => updatePage(page.key, { sitemapIncluded: v })}
                        aria-label={`sitemap ${page.label}`}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4 rounded-lg border border-border p-3">
                      <div>
                        <Label className="mb-1.5">Sitemap priority</Label>
                        <Input
                          type="number"
                          step="0.1"
                          min={0}
                          max={1}
                          value={str(page.sitemapPriority)}
                          onChange={(e) => {
                            const v = e.target.value;
                            updatePage(page.key, { sitemapPriority: v === "" ? 0.5 : Number(v) });
                          }}
                        />
                      </div>
                      <div>
                        <Label className="mb-1.5">Change frequency</Label>
                        <Select value={page.sitemapChangeFreq} onValueChange={(v) => updatePage(page.key, { sitemapChangeFreq: v })}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {CHANGE_FREQ_OPTIONS.map((f) => (
                              <SelectItem key={f} value={f}>
                                {f}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>
          );
        })}
      </div>

      <MediaPickerDialog
        open={pickerOpen}
        onOpenChange={(open) => !open && setPickerFor(null)}
        folder="uploads"
        kind="image"
        title="Sharing image"
        onSelect={(m) => {
          if (pickerFor === "global") {
            updateGlobal({ ogImage: m.publicUrl });
          } else if (pickerFor) {
            updatePage(pickerFor, { ogImage: m.publicUrl });
          }
          setPickerFor(null);
        }}
      />
    </div>
  );
}
