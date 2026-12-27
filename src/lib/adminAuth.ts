import { getServerSession, type Session } from "next-auth";
import { redirect } from "next/navigation";
import { ADMIN_EMAIL, authOptions } from "@/lib/auth";

export interface AdminSession extends Session {
  user: {
    name?: string | null;
    email: string;
    image?: string | null;
  };
}

/**
 * Verifies an active NextAuth server session belonging strictly to the
 * allowlisted portfolio owner. Returns `null` when unauthenticated or unauthorized.
 */
export async function getAdminSession(): Promise<AdminSession | null> {
  if (!process.env.NEXTAUTH_SECRET) {
    return null;
  }

  const session = await getServerSession(authOptions);
  const email = session?.user?.email?.trim().toLowerCase();

  if (!email || email !== ADMIN_EMAIL) {
    return null;
  }

  return session as AdminSession;
}

/**
 * Defense-in-depth guard for Admin Server Component pages.
 * Redirects unauthenticated or unauthorized requests to `/login`.
 */
export async function requireAdminPage(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}
