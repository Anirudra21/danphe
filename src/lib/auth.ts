import type { NextAuthOptions } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { writeAudit } from "@/lib/audit";
import { isRole, type Role } from "@/lib/rbac";

type AuthorizeReq = { headers?: Record<string, unknown> };

/** Best-effort client IP for login attempts / audit entries. */
function reqIp(req: AuthorizeReq | undefined): string {
  const fwd = req?.headers?.["x-forwarded-for"];
  if (typeof fwd === "string" && fwd) return fwd.split(",")[0]!.trim();
  if (Array.isArray(fwd) && fwd[0]) return String(fwd[0]);
  const real = req?.headers?.["x-real-ip"];
  if (typeof real === "string" && real) return real;
  return "";
}

/** Failed logins before a temporary lockout, and the lockout window. */
const MAX_FAILED_LOGINS = 5;
const LOGIN_WINDOW_MINUTES = 15;

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  mustResetPassword: boolean;
}

export const authOptions: NextAuthOptions = {
  // Explicit secret (from .env.local / .env) so the JWT signing here and the
  // token verification in proxy.ts always agree.
  secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60, // 8 hours
  },
  pages: {
    signIn: "/admin/login",
    error: "/admin/login",
  },
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(raw, req) {
        const email = String(raw?.email ?? "")
          .toLowerCase()
          .trim();
        const password = String(raw?.password ?? "");
        if (!email || !password) return null;

        // Lockout: too many recent failures for this email.
        const since = new Date(Date.now() - LOGIN_WINDOW_MINUTES * 60 * 1000);
        const failures = await db.loginAttempt.count({
          where: { email, success: false, createdAt: { gte: since } },
        });
        if (failures >= MAX_FAILED_LOGINS) {
          throw new Error("LOCKED_OUT");
        }

        const ip = reqIp(req);
        const user = await db.user.findUnique({ where: { email } });
        const valid = user && (await bcrypt.compare(password, user.passwordHash));

        await db.loginAttempt.create({
          data: { email, ip, success: Boolean(valid) },
        });
        // Every sign-in attempt lands in the (immutable) audit trail.
        await writeAudit({
          actorId: user?.id ?? null,
          actorEmail: email,
          action: valid ? "LOGIN" : "LOGIN_FAILED",
          entity: "User",
          entityId: user?.id ?? null,
          ip,
        });

        if (!user || !valid) return null;
        if (!user.active) return null;

        await db.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() },
        });

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: isRole(user.role) ? user.role : "SALES",
          mustResetPassword: user.mustResetPassword,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.mustResetPassword = user.mustResetPassword;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.id ?? token.sub ?? "");
        session.user.role = token.role as Role;
        session.user.mustResetPassword = Boolean(token.mustResetPassword);
      }
      return session;
    },
  },
};

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      role: Role;
      mustResetPassword: boolean;
    };
  }
  interface User {
    role?: string;
    mustResetPassword?: boolean;
  }
}
