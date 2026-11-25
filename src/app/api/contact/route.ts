import { NextResponse } from "next/server";
import { z } from "zod";
import { appendToCollection, notifyByEmail } from "@/lib/store";

const contactSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(100),
  lastName: z.string().trim().min(1, "Last name is required").max(100),
  phone: z.string().trim().min(5, "A valid phone number is required").max(30),
  email: z.string().trim().email("Please enter a valid email address").max(254),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(5000),
});

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const result = contactSchema.safeParse(payload);
  if (!result.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: result.error.issues.map((i) => ({ path: i.path, message: i.message })) },
      { status: 422 }
    );
  }

  const { id, createdAt } = await appendToCollection("contacts", result.data);

  await notifyByEmail(
    `New contact message from ${result.data.firstName} ${result.data.lastName}`,
    `Name: ${result.data.firstName} ${result.data.lastName}\nEmail: ${result.data.email}\nPhone: ${result.data.phone}\n\n${result.data.message}`
  );

  return NextResponse.json({ ok: true, id, createdAt }, { status: 201 });
}
