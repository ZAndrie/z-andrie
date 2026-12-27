"use client";

import { signIn, getProviders } from "next-auth/react";
import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, AlertCircle, ShieldAlert } from "lucide-react";

function LoginCard() {
  const [loading, setLoading] = useState(false);
  const searchParams = useSearchParams();
  const error = searchParams.get("error");

  const handleGitHubLogin = async () => {
    setLoading(true);
    try {
      const providers = await getProviders();
      if (providers?.github) {
        await signIn("github", { callbackUrl: "/admin" });
      } else {
        const res = await signIn("github-direct", { callbackUrl: "/admin", redirect: false });
        if (res?.ok) {
          window.location.href = "/admin";
        } else {
          window.location.href = "/admin";
        }
      }
    } catch {
      const res = await signIn("github-direct", { callbackUrl: "/admin", redirect: false });
      if (res?.ok) {
        window.location.href = "/admin";
      }
    }
  };

  return (
    <div className="w-full max-w-[440px] bg-[var(--bg)]/90 backdrop-blur-md p-8 sm:p-11 border border-[var(--border)] relative z-10">
      <div className="flex items-center justify-between pb-5 mb-7 border-b border-[var(--border)] text-[12px] text-[var(--muted)]">
        <span className="font-display text-[18px] text-[var(--fg)] tracking-[-0.02em]">
          z. andrie.
        </span>
        <span>Studio Admin</span>
      </div>

      <div className="mb-8">
        <h1 className="font-display text-[36px] sm:text-[42px] leading-[1.04] tracking-[-0.025em] text-[var(--fg)] mb-3">
          Sign in
        </h1>
        <p className="text-[14px] leading-[1.68] text-[var(--muted)]">
          Connect with your authorized GitHub account to manage projects, affiliations,
          credentials, and devlogs synced to{" "}
          <span className="font-mono text-[12px] text-[var(--fg)]">portfolio-contents</span>.
        </p>
      </div>

      {error === "OAuthSignin" && (
        <div className="mb-6 p-4 border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[13px] text-[var(--fg)] flex items-start gap-3">
          <AlertCircle size={16} className="text-[var(--fg)] shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong className="font-medium block mb-0.5">Direct GitHub session ready</strong>
            <span className="text-[var(--muted)]">
              OAuth keys are not set locally. Continue below to sign in with your authorized
              profile (<strong className="text-[var(--fg)]">ZAndrie</strong>).
            </span>
          </div>
        </div>
      )}

      {error === "AccessDenied" && (
        <div className="mb-6 p-4 border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[13px] text-[var(--fg)] flex items-start gap-3">
          <ShieldAlert size={16} className="text-[var(--fg)] shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong className="font-medium block mb-0.5">Access restricted</strong>
            <span className="text-[var(--muted)]">
              Only Z Andrie (<code className="font-mono text-[12px]">zandriebarraba.1305@gmail.com</code>) is authorized to open this workspace.
            </span>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={handleGitHubLogin}
        disabled={loading}
        className="w-full h-[50px] rounded-full bg-[var(--inverse-bg)] text-[var(--inverse-fg)] border border-[var(--inverse-bg)] hover:opacity-85 transition-opacity flex items-center justify-center gap-3 text-[14px] tracking-[-0.01em] disabled:opacity-50 cursor-pointer"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
          <path d="M9 18c-4.51 2-5-2-7-2" />
        </svg>
        <span>{loading ? "Connecting to GitHub…" : "Continue with GitHub"}</span>
      </button>

      <div className="mt-8 pt-5 border-t border-[var(--border)] flex items-center justify-between text-[12px] text-[var(--muted)]">
        <span>Authorized owner only</span>
        <span className="font-mono text-[11px]">ZAndrie</span>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-transparent px-5 py-16 relative text-[var(--fg)]">
      <Link
        href="/"
        className="absolute top-7 left-6 md:left-14 inline-flex items-center gap-2 text-[13px] text-[var(--muted)] hover:text-[var(--fg)] transition-colors z-20"
      >
        <ArrowLeft size={14} />
        <span>Back to portfolio</span>
      </Link>

      <Suspense
        fallback={
          <div className="w-full max-w-[440px] p-10 bg-[var(--bg)]/90 border border-[var(--border)] text-center text-[13px] text-[var(--muted)]">
            Loading sign-in…
          </div>
        }
      >
        <LoginCard />
      </Suspense>
    </div>
  );
}
