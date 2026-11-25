/**
 * Email delivery for lead notifications, auto-replies and password resets.
 *
 * Priority: SMTP (nodemailer) -> Resend HTTP API -> console logging.
 * Without credentials nothing throws: emails are simply logged.
 */

interface SendMailInput {
  to: string | string[];
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
}

export function emailConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST || process.env.RESEND_API_KEY);
}

export async function sendMail(input: SendMailInput): Promise<{ ok: boolean; error?: string }> {
  try {
    if (process.env.SMTP_HOST) {
      return await sendViaSmtp(input);
    }
    if (process.env.RESEND_API_KEY) {
      return await sendViaResend(input);
    }
    console.info(
      `[email] not configured - logging instead.\nTo: ${Array.isArray(input.to) ? input.to.join(", ") : input.to}\nSubject: ${input.subject}\n${input.text.slice(0, 500)}`
    );
    return { ok: true };
  } catch (err) {
    console.error("[email] send failed:", err);
    return { ok: false, error: err instanceof Error ? err.message : "unknown error" };
  }
}

async function sendViaSmtp(input: SendMailInput): Promise<{ ok: boolean; error?: string }> {
  const nodemailer = await import("nodemailer");
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: Number(process.env.SMTP_PORT ?? 587) === 465,
    auth:
      process.env.SMTP_USER && process.env.SMTP_PASSWORD
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
        : undefined,
  });
  await transport.sendMail({
    from: process.env.SMTP_FROM ?? "Danphe Health <no-reply@danphehealth.com>",
    to: input.to,
    subject: input.subject,
    text: input.text,
    html: input.html,
    replyTo: input.replyTo,
  });
  return { ok: true };
}

async function sendViaResend(input: SendMailInput): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.SMTP_FROM ?? "Danphe Health <onboarding@resend.dev>",
      to: Array.isArray(input.to) ? input.to : [input.to],
      subject: input.subject,
      text: input.text,
      html: input.html,
      reply_to: input.replyTo,
    }),
  });
  if (!res.ok) {
    return { ok: false, error: `Resend HTTP ${res.status}` };
  }
  return { ok: true };
}

/** Notifies the sales inbox about a new lead. Fire-and-forget safe. */
export async function notifySalesInbox(subject: string, text: string, replyTo?: string): Promise<void> {
  const to = process.env.SALES_INBOX_EMAIL || "info@danphehealth.com";
  await sendMail({ to, subject, text, replyTo });
}
