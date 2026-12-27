import { NextAuthOptions } from "next-auth";
import GithubProvider from "next-auth/providers/github";

export const ADMIN_EMAIL = (
  process.env.ADMIN_EMAIL || "zandriebarraba.1305@gmail.com"
)
  .trim()
  .toLowerCase();

const hasGithubOAuth = Boolean(
  process.env.GITHUB_ID &&
    process.env.GITHUB_SECRET &&
    process.env.GITHUB_ID.trim() !== "" &&
    process.env.GITHUB_SECRET.trim() !== ""
);

const providers: NextAuthOptions["providers"] = [];

if (hasGithubOAuth) {
  providers.push(
    GithubProvider({
      clientId: process.env.GITHUB_ID!.trim(),
      clientSecret: process.env.GITHUB_SECRET!.trim(),
    })
  );
}

export const authOptions: NextAuthOptions = {
  // Never fall back to a hardcoded secret committed to source control.
  // NextAuth fails closed if NEXTAUTH_SECRET is missing in production.
  secret: process.env.NEXTAUTH_SECRET,
  providers,
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider !== "github") {
        return false;
      }
      const email = user.email?.trim().toLowerCase();
      return Boolean(email && email === ADMIN_EMAIL);
    },
    async jwt({ token, user, account }) {
      if (user && account?.provider === "github") {
        token.email = user.email?.trim().toLowerCase();
        token.name = user.name;
        token.picture = user.image;
        token.isAdmin = token.email === ADMIN_EMAIL;
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.email = (token.email as string) || "";
        session.user.name = (token.name as string) || "";
        session.user.image = (token.picture as string) || "";
      }
      return session;
    },
  },
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  },
};
