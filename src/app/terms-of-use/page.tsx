import { redirect } from "next/navigation";

/** The terms page now lives at /terms-and-conditions (as on the reference site). */
export default function TermsOfUseRedirect() {
  redirect("/terms-and-conditions");
}
