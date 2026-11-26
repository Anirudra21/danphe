import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("danphe-community");
}

export default function DanpheCommunityLayout({ children }: { children: React.ReactNode }) {
  return children;
}
