import type { Metadata } from "next";
import { PageHero } from "@/components/shared/page-hero";
import { ClientsGrid } from "@/components/pages/clients-grid";
import { getClients, getPageContent } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("clients");
}

function text(v: unknown): string {
  return typeof v === "string" ? v : "";
}

export default async function ClientsPage() {
  // Hero comes from the Pages module (Clients); the client list comes from
  // the Clients admin module.
  const [clients, { sections: c }] = await Promise.all([getClients(), getPageContent("clients")]);
  const hero = c.hero ?? {};
  return (
    <>
      <PageHero title={text(hero.title)} subtitle={text(hero.subtitle)} />
      <ClientsGrid clients={clients} />
    </>
  );
}
