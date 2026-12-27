import { withAuth } from "next-auth/middleware";
import type { NextRequest } from "next/server";

const ADMIN_EMAIL = (
  process.env.ADMIN_EMAIL || "zandriebarraba.1305@gmail.com"
)
  .trim()
  .toLowerCase();

const authProxy = withAuth({
  pages: {
    signIn: "/login",
  },
  callbacks: {
    authorized: ({ token }) => {
      const email =
        typeof token?.email === "string" ? token.email.trim().toLowerCase() : "";
      return Boolean(email && email === ADMIN_EMAIL);
    },
  },
});

export function proxy(req: NextRequest, event: unknown) {
  return (authProxy as (req: NextRequest, event: unknown) => unknown)(req, event);
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
