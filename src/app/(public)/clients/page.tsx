import type { Metadata } from "next";
import { PageHero } from "@/components/shared/page-hero";
import { ClientsGrid } from "@/components/pages/clients-grid";
import { getClients } from "@/lib/content";

export const metadata: Metadata = {
  title: "Our Clients — Trusted by 53+ Hospitals",
  description:
    "Danphe Health is trusted by 53+ hospitals and healthcare institutions across Nepal and beyond, including Manipal, Tilganga, APF Hospital, Charak and many more.",
  alternates: { canonical: "/clients" },
};

export default async function ClientsPage() {
  // Clients come from the database (editable in the admin); the static list
  // is the fallback when the database is unreachable.
  const clients = await getClients();
  return (
    <>
      <PageHero
        title="Our Clients"
        subtitle="Trusted by 53+ hospitals and healthcare institutions across Nepal and beyond"
      />
      <ClientsGrid clients={clients} />
    </>
  );
}
