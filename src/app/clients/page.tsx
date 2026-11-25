import type { Metadata } from "next";
import { PageHero } from "@/components/shared/page-hero";
import { ClientsGrid } from "@/components/pages/clients-grid";

export const metadata: Metadata = {
  title: "Our Clients",
  description:
    "Danphe Health is trusted by 53+ hospitals and healthcare institutions across Nepal and beyond, including Manipal, Tilganga, APF Hospital, Charak and many more.",
  alternates: { canonical: "/clients" },
};

export default function ClientsPage() {
  return (
    <>
      <PageHero
        title="Our Clients"
        subtitle="Trusted by 53+ hospitals and healthcare institutions across Nepal and beyond"
      />
      <ClientsGrid />
    </>
  );
}
