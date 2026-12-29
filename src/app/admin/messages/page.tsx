import { Mail, ExternalLink, ArrowUpRight } from "lucide-react";
import { requireAdminPage } from "@/lib/adminAuth";
import { fetchGitHubMessages } from "@/lib/github";
import MessageList from "./MessageList";

export const dynamic = "force-dynamic";

export default async function MessagesAdminPage() {
  await requireAdminPage();
  const messages = await fetchGitHubMessages(undefined, true);
  const unreadCount = messages.filter((m) => m.status === "unread").length;

  return (
    <div className="flex flex-col gap-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[var(--border)]">
        <div>
          <p className="text-[12px] uppercase tracking-[0.14em] text-[var(--muted)] mb-2">
            07 · Messages
          </p>
          <h1 className="font-display text-[36px] sm:text-[44px] leading-[1.04] tracking-[-0.025em] text-[var(--fg)]">
            Messages &amp; Inquiries
          </h1>
          <p className="text-[14px] text-[var(--muted)] leading-[1.7] max-w-2xl mt-2">
            Inquiries from your contact form are forwarded to Gmail and archived here so you can
            track status, add notes, and manage follow-ups.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <a
            href="https://mail.google.com/mail/u/0/#search/New+Portfolio+Message"
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2 rounded-full border border-[var(--border-strong)] text-[12px] text-[var(--fg)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] hover:border-[var(--inverse-bg)] transition-colors inline-flex items-center gap-1.5"
          >
            <Mail size={13} />
            <span>Open Gmail</span>
            <ExternalLink size={11} />
          </a>
          <a
            href="/#contact"
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2 rounded-full border border-[var(--border)] text-[12px] text-[var(--muted)] hover:text-[var(--fg)] transition-colors inline-flex items-center gap-1"
          >
            <span>Contact form</span>
            <ArrowUpRight size={12} />
          </a>
        </div>
      </div>

      {/* Compact Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="border border-[var(--border)] bg-[var(--bg)] p-5">
          <span className="text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
            Total Archived
          </span>
          <p className="font-display text-[28px] text-[var(--fg)] mt-1 tabular-nums">
            {String(messages.length).padStart(2, "0")}
          </p>
        </div>

        <div className="border border-[var(--border)] bg-[var(--bg)] p-5">
          <span className="text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
            Unread
          </span>
          <p className="font-display text-[28px] text-[var(--fg)] mt-1 tabular-nums">
            {String(unreadCount).padStart(2, "0")}
          </p>
        </div>

        <div className="border border-[var(--border)] bg-[var(--bg)] p-5">
          <span className="text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
            Forwarding Inbox
          </span>
          <p className="font-display text-[18px] text-[var(--fg)] mt-2 break-all">
            zandriebarraba.1305@gmail.com
          </p>
        </div>
      </div>

      <MessageList initialMessages={messages} />
    </div>
  );
}
