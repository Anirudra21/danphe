import { NextResponse } from "next/server";
import { z } from "zod";
import { appendToCollection, notifyByEmail } from "@/lib/store";

const subscribeSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").max(254),
});

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const result = subscribeSchema.safeParse(payload);
  if (!result.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: result.error.issues.map((i) => ({ path: i.path, message: i.message })) },
      { status: 422 }
    );
  }

  const { id, createdAt } = await appendToCollection("subscribers", result.data);

  await notifyByEmail(
    `New newsletter subscription: ${result.data.email}`,
    `A new visitor subscribed with the email ${result.data.email}.`
  );

  return NextResponse.json({ ok: true, id, createdAt }, { status: 201 });
}
