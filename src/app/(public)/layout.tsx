import { Preloader } from "@/components/layout/preloader";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { FloatingButtons } from "@/components/layout/floating-buttons";
import { MaintenanceScreen } from "@/components/layout/maintenance-screen";
import { getSettings } from "@/lib/content";

/**
 * Chrome for every public page: preloader, header, footer and floating
 * buttons. When maintenance mode is enabled in Site Settings, visitors see
 * the maintenance screen instead (the admin at /admin stays reachable so the
 * toggle can be flipped back).
 */
export default async function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSettings();

  if (settings.maintenanceMode) {
    return <MaintenanceScreen />;
  }

  return (
    <>
      <Preloader />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[200] focus:rounded-full focus:bg-danphe-accent focus:px-5 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-glow-accent"
      >
        Skip to content
      </a>
      <div className="flex min-h-screen flex-col">
        <Header
          settings={{
            email: settings.email,
            phone: settings.phone,
            phoneDisplay: settings.phoneDisplay,
            socials: settings.socials,
          }}
        />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <Footer
          settings={{
            address: settings.address,
            phoneDisplay: settings.phoneDisplay,
            phone: settings.phone,
            email: settings.email,
            copyright: settings.copyright,
            socials: settings.socials,
          }}
        />
      </div>
      <FloatingButtons />
    </>
  );
}
