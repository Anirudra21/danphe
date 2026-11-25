import { NextResponse } from "next/server";
import { sendMail, emailConfigured } from "@/lib/email";
import { requirePermission, handleApiError, assertSameOrigin } from "@/lib/api-helpers";

/**
 * POST /api/admin/settings/test-email  { to? }
 * Sends a test email through the configured SMTP/Resend transport so the
 * Site Settings "SMTP test" button can verify delivery.
 */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requirePermission("settings:write");

    let to = process.env.SALES_INBOX_EMAIL || "info@danphehealth.com";
    try {
      const body = (await request.json()) as { to?: string };
      if (typeof body.to === "string" && body.to.includes("@")) to = body.to.slice(0, 200);
    } catch {
      // empty body is fine - default recipient
    }

    if (!emailConfigured()) {
      return NextResponse.json(
        {
          error:
            "No email transport is configured. Set SMTP_HOST or RESEND_API_KEY in the environment first.",
          code: "NOT_CONFIGURED",
        },
        { status: 400 }
      );
    }

    const result = await sendMail({
      to,
      subject: "Danphe Health - SMTP test",
      text: `This is a test email sent from the Danphe Health admin by ${user.email}. If you can read this, delivery works.`,
      replyTo: undefined,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error ?? "Delivery failed" }, { status: 502 });
    }
    return NextResponse.json({ ok: true, sentTo: to });
  } catch (err) {
    return handleApiError(err, request);
  }
}
