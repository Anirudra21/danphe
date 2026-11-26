import { DanpheCommunity, type CommunityContent } from "@/components/pages/community-coming-soon";
import { getPageContent } from "@/lib/content";

function text(v: unknown): string {
  return typeof v === "string" ? v : "";
}

export default async function DanpheCommunityPage() {
  // Copy comes from the Pages module (Danphe Community).
  const { sections: c } = await getPageContent("danphe-community");
  const content = c.content ?? {};
  const props: CommunityContent = {
    backLabel: text(content.backLabel) || "Go Back To Home",
    title: text(content.title) || "We will be live soon",
    text: text(content.text) || text(content.notifyText) || "Get notified when we launch.",
    notifyText: text(content.notifyText),
    inputPlaceholder: text(content.inputPlaceholder) || "Enter your email",
    buttonLabel: text(content.buttonLabel) || "Subscribe",
    successText: text(content.successText) || "Thank you! We will notify you when we go live.",
  };
  return <DanpheCommunity content={props} />;
}
