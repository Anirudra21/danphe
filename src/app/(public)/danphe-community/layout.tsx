import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Danphe Community — Coming Soon",
  description:
    "The Danphe Health community hub is coming soon. Subscribe to be the first to know when we launch.",
  alternates: { canonical: "/danphe-community" },
};

export default function DanpheCommunityLayout({ children }: { children: React.ReactNode }) {
  return children;
}
