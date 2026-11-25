import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { can, type Permission, type Role } from "@/lib/rbac";
import { clientIp } from "@/lib/rate-limit";

/** Typed error carrying the HTTP status to respond with. */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string
  ) {
    super(message);
  }
}

export interface AuthedUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  ip: string;
}

/**
 * Authoritative permission check for API routes: verifies the Auth.js session
 * AND re-reads the user from the database (so deactivation/role changes take
 * effect immediately, even for valid JWTs).
 */
export async function requirePermission(permission: Permission): Promise<AuthedUser> {
  const session = await getServerSession(authOptions);
  const id = session?.user?.id;
  const email = session?.user?.email;
  if (!id || !email) throw new ApiError(401, "Authentication required", "UNAUTHENTICATED");

  const user = await db.user.findUnique({ where: { id } });
  if (!user || !user.active) throw new ApiError(401, "Account is inactive", "INACTIVE");
  if (!can(user.role, permission)) {
    throw new ApiError(403, "Your role does not allow this action", "FORBIDDEN");
  }
  return { id: user.id, email: user.email, name: user.name, role: user.role as Role, ip: "" };
}

/**
 * CSRF protection for mutating routes: browsers always send an Origin header
 * on cross-site requests, so a mismatch proves (or forbids) cross-origin use.
 */
export function assertSameOrigin(request: Request): void {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return;
  const origin = request.headers.get("origin");
  if (!origin) return; // non-browser clients carry no cookies; auth still applies
  const host = request.headers.get("host");
  let originHost: string | null = null;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new ApiError(403, "Invalid Origin header", "CSRF");
  }
  if (host && originHost !== host) {
    throw new ApiError(403, "Cross-origin request rejected", "CSRF");
  }
}

/** Parses and validates a JSON body with zod (422 on failure). */
export async function parseBody<T extends z.ZodTypeAny>(
  request: Request,
  schema: T
): Promise<z.infer<T>> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    throw new ApiError(400, "Invalid JSON body");
  }
  const result = schema.safeParse(payload);
  if (!result.success) {
    const err = new ApiError(422, "Validation failed", "VALIDATION") as ApiError & {
      issues: { path: (string | number)[]; message: string }[];
    };
    err.issues = result.error.issues.map((i) => ({
      path: i.path.map((p) => (typeof p === "number" ? p : String(p))),
      message: i.message,
    }));
    throw err;
  }
  return result.data;
}

/** Converts thrown ApiError/zod errors into consistent JSON responses. */
export function handleApiError(err: unknown, request?: Request): NextResponse {
  if (err instanceof ApiError) {
    const body: Record<string, unknown> = { error: err.message, code: err.code };
    const issues = (err as ApiError & { issues?: unknown }).issues;
    if (issues) body.issues = issues;
    return NextResponse.json(body, { status: err.status });
  }
  console.error("[api] unhandled error:", err);
  return NextResponse.json(
    { error: "Internal server error", code: "INTERNAL" },
    { status: 500 }
  );
}

export function ok(data: Record<string, unknown> = {}, status = 200): NextResponse {
  return NextResponse.json({ ok: true, ...data }, { status });
}

export { clientIp };
