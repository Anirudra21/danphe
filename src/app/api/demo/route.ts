import { NextResponse } from "next/server";
import { z } from "zod";
import { appendToCollection, notifyByEmail } from "@/lib/store";

const demoSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(100),
  lastName: z.string().trim().min(1, "Last name is required").max(100),
  email: z.string().trim().email("Please enter a valid email address").max(254),
  phone: z.string().trim().min(5, "A valid phone number is required").max(30),
  country: z.string().trim().min(1, "Country is required").max(100),
  address: z.string().trim().min(3, "Address is required").max(300),
  organization: z.string().trim().min(2, "Organization name is required").max(200),
  institutionSize: z.string().trim().max(50).optional(),
  hospitalType: z.string().trim().min(1, "Hospital type is required").max(100),
  message: z.string().trim().max(5000).optional(),
});

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const result = demoSchema.safeParse(payload);
  if (!result.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: result.error.issues.map((i) => ({ path: i.path, message: i.message })) },
      { status: 422 }
    );
  }

  const { id, createdAt } = await appendToCollection("demos", result.data);

  await notifyByEmail(
    `New demo request from ${result.data.organization}`,
    `Name: ${result.data.firstName} ${result.data.lastName}\nEmail: ${result.data.email}\nPhone: ${result.data.phone}\nCountry: ${result.data.country}\nAddress: ${result.data.address}\nOrganization: ${result.data.organization}\nInstitution size: ${result.data.institutionSize || "N/A"}\nHospital type: ${result.data.hospitalType}\n\n${result.data.message || ""}`
  );

  return NextResponse.json({ ok: true, id, createdAt }, { status: 201 });
}
