"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { adminFetch } from "@/lib/client-api";
import { mediaUrl } from "@/components/admin/media-url";
import { MediaPickerField } from "@/components/admin/media/media-picker";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { settingsSchema, SOCIAL_ICON_OPTIONS, type SettingsPayload } from "@/lib/settings";
import { AlertTriangle, Loader2, Mail, Plus, Save, Trash2, Wrench } from "lucide-react";

/**
 * Site Settings form: brand, contact, social links, SEO, footer, maintenance
 * mode and an SMTP test button. Unsaved-changes warning + sticky save bar.
 */
export function SettingsManager({
  initial,
  emailConfigured,
}: {
  initial: SettingsPayload;
  emailConfigured: boolean;
}) {
  const { toast } = useToast();
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [maintainConfirm, setMaintainConfirm] = useState(false);

  const form = useForm<SettingsPayload>({
    resolver: zodResolver(settingsSchema),
    defaultValues: initial,
    mode: "onBlur",
  });
  const { register, handleSubmit, watch, setValue, formState, control } = form;
  const socials = useFieldArray({ control, name: "socials" });

  const dirty = formState.isDirty;
  const maintenanceMode = watch("maintenanceMode");

  // Warn before leaving with unsaved changes
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  async function onSubmit(values: SettingsPayload) {
    setSaving(true);
    try {
      await adminFetch("/api/admin/settings", { method: "PUT", body: JSON.stringify(values) });
      setSavedAt(new Date().toLocaleTimeString());
      form.reset(values);
      router.refresh();
      toast({
        title: "Settings saved",
        description: values.maintenanceMode
          ? "Maintenance mode is ON - the public site now shows the maintenance screen."
          : "The public site has been updated.",
      });
    } catch (err) {
      toast({ title: "Could not save settings", description: (err as Error).message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  async function testEmail() {
    setTesting(true);
    try {
      const data = await adminFetch<{ sentTo: string }>("/api/admin/settings/test-email", {
        method: "POST",
        body: JSON.stringify({ to: watch("email") }),
      });
      toast({ title: "Test email sent", description: `Check the inbox at ${data.sentTo}.` });
    } catch (err) {
      toast({ title: "Test failed", description: (err as Error).message, variant: "destructive" });
    } finally {
      setTesting(false);
    }
  }

  const logo = watch("logo");
  const favicon = watch("favicon");
  const ogImage = watch("ogImage");
  const seoTitle = watch("seoTitle") ?? "";
  const seoDescription = watch("seoDescription") ?? "";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 pb-20">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Brand */}
        <Card>
          <CardHeader>
            <CardTitle>Brand</CardTitle>
            <CardDescription>Company identity and default imagery.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="companyName">Company name</Label>
              <Input id="companyName" {...register("companyName")} aria-invalid={!!formState.errors.companyName} />
              {formState.errors.companyName ? (
                <p className="text-xs text-destructive">{formState.errors.companyName.message}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="siteUrl">Site URL</Label>
              <Input id="siteUrl" type="url" placeholder="https://danphehealth.com" {...register("siteUrl")} />
              {formState.errors.siteUrl ? (
                <p className="text-xs text-destructive">{formState.errors.siteUrl.message}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tagline">Tagline</Label>
              <Input id="tagline" {...register("tagline")} placeholder="Short brand tagline" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" rows={3} {...register("description")} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <MediaPickerField
                label="Logo"
                folder="brand"
                value={logo ? { path: logo, publicUrl: mediaUrl(logo) ?? logo } : null}
                onChange={(m) => setValue("logo", m?.path ?? "", { shouldDirty: true })}
              />
              <MediaPickerField
                label="Favicon"
                folder="brand"
                value={favicon ? { path: favicon, publicUrl: mediaUrl(favicon) ?? favicon } : null}
                onChange={(m) => setValue("favicon", m?.path ?? "", { shouldDirty: true })}
              />
            </div>
          </CardContent>
        </Card>

        {/* Contact */}
        <Card>
          <CardHeader>
            <CardTitle>Contact</CardTitle>
            <CardDescription>Shown in the header, footer and contact page.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" {...register("email")} />
                {formState.errors.email ? (
                  <p className="text-xs text-destructive">{formState.errors.email.message}</p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone">Phone (dial)</Label>
                <Input id="phone" {...register("phone")} placeholder="+977-1-4371423" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phoneDisplay">Phone (display)</Label>
                <Input id="phoneDisplay" {...register("phoneDisplay")} placeholder="01-4371423" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mapEmbed">Google Maps embed URL</Label>
                <Input id="mapEmbed" type="url" {...register("mapEmbed")} placeholder="https://www.google.com/maps/embed?..." />
                {formState.errors.mapEmbed ? (
                  <p className="text-xs text-destructive">{formState.errors.mapEmbed.message}</p>
                ) : null}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="address">Address</Label>
              <Textarea id="address" rows={2} {...register("address")} />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-4 py-3">
              <div>
                <p className="text-sm font-medium">Email delivery</p>
                <p className="text-xs text-muted-foreground">
                  {emailConfigured ? "SMTP/Resend configured" : "Not configured (emails are logged only)"}
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => void testEmail()} disabled={testing}>
                {testing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : <Mail className="mr-2 h-4 w-4" aria-hidden />}
                Test email
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Social links */}
        <Card>
          <CardHeader>
            <CardTitle>Social links</CardTitle>
            <CardDescription>Up to 8 links rendered in the header and footer.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {socials.fields.map((field, index) => (
              <div key={field.id} className="flex flex-wrap items-center gap-2">
                <Input
                  className="w-36"
                  placeholder="Label"
                  aria-label={`Social link ${index + 1} label`}
                  {...register(`socials.${index}.label` as const)}
                />
                <Input
                  className="min-w-[180px] flex-1"
                  placeholder="https://..."
                  aria-label={`Social link ${index + 1} URL`}
                  {...register(`socials.${index}.href` as const)}
                />
                <Select
                  value={watch(`socials.${index}.icon`)}
                  onValueChange={(v) => setValue(`socials.${index}.icon` as const, v as "facebook", { shouldDirty: true })}
                >
                  <SelectTrigger className="w-32" aria-label={`Social link ${index + 1} icon`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SOCIAL_ICON_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => socials.remove(index)}
                  aria-label={`Remove social link ${index + 1}`}
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                </Button>
              </div>
            ))}
            {socials.fields.length < 8 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => socials.append({ label: "", href: "", icon: "facebook" })}
              >
                <Plus className="mr-2 h-4 w-4" aria-hidden /> Add link
              </Button>
            ) : null}
          </CardContent>
        </Card>

        {/* SEO */}
        <Card>
          <CardHeader>
            <CardTitle>SEO &amp; Open Graph</CardTitle>
            <CardDescription>Default metadata for every public page.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between">
                <Label htmlFor="seoTitle">Default title</Label>
                <span className="text-[10px] text-muted-foreground">{seoTitle.length}/200</span>
              </div>
              <Input id="seoTitle" {...register("seoTitle")} />
              {formState.errors.seoTitle ? (
                <p className="text-xs text-destructive">{formState.errors.seoTitle.message}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between">
                <Label htmlFor="seoDescription">Default description</Label>
                <span className="text-[10px] text-muted-foreground">{seoDescription.length}/300</span>
              </div>
              <Textarea id="seoDescription" rows={3} {...register("seoDescription")} />
            </div>
            <MediaPickerField
              label="Open Graph image"
              folder="brand"
              aspect="wide"
              value={ogImage ? { path: ogImage, publicUrl: mediaUrl(ogImage) ?? ogImage } : null}
              onChange={(m) => setValue("ogImage", m?.path ?? "", { shouldDirty: true })}
            />
          </CardContent>
        </Card>

        {/* Footer + maintenance */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Footer &amp; maintenance</CardTitle>
            <CardDescription>Footer copy, copyright and the maintenance mode switch.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="copyright">Copyright line</Label>
              <Input id="copyright" {...register("copyright")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="footerText">Footer note (optional)</Label>
              <Input id="footerText" {...register("footerText")} placeholder="Short note above the copyright" />
            </div>
            <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-muted/40 p-4 sm:col-span-2">
              <div className="flex items-start gap-3">
                <Wrench className="mt-0.5 h-5 w-5 text-muted-foreground" aria-hidden />
                <div>
                  <p className="text-sm font-medium">Maintenance mode</p>
                  <p className="text-xs text-muted-foreground">
                    Replaces every public page with a &ldquo;we&rsquo;ll be back shortly&rdquo; screen. The admin
                    dashboard stays reachable at /admin.
                  </p>
                </div>
              </div>
              <Switch
                checked={maintenanceMode}
                onCheckedChange={(v) => {
                  if (v && !maintenanceMode) setMaintainConfirm(true);
                  else setValue("maintenanceMode", v, { shouldDirty: true });
                }}
                aria-label="Toggle maintenance mode"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Sticky save bar */}
      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-card/95 px-4 py-3 backdrop-blur lg:pl-[248px]">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {dirty
              ? "Unsaved changes"
              : savedAt
                ? `Saved at ${savedAt}`
                : "All changes saved"}
          </p>
          <Button type="submit" disabled={saving || !dirty}>
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : <Save className="mr-2 h-4 w-4" aria-hidden />}
            {saving ? "Saving..." : "Save settings"}
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={maintainConfirm}
        onOpenChange={setMaintainConfirm}
        title="Enable maintenance mode?"
        description="Visitors will see a maintenance screen instead of the site until you turn this off. You must save the form to apply it."
        confirmLabel="Enable (still needs saving)"
        onConfirm={() => {
          setValue("maintenanceMode", true, { shouldDirty: true });
          setMaintainConfirm(false);
          toast({
            title: "Maintenance mode staged",
            description: "Press Save settings to take the public site offline.",
          });
        }}
      >
        <p className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          Keep this browser tab open on /admin so you can disable it again.
        </p>
      </ConfirmDialog>
    </form>
  );
}
