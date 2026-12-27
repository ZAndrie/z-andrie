import { Mail, ExternalLink, Phone, Inbox, ArrowUpRight } from "lucide-react";
import { requireAdminPage } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

export default async function MessagesAdminPage() {
  await requireAdminPage();
  return (
    <div className="flex flex-col gap-8 pb-20">
      <div className="pb-6 border-b border-[var(--border)]">
        <p className="text-[12px] uppercase tracking-[0.14em] text-[var(--muted)] mb-2">
          07 · Messages
        </p>
        <h1 className="font-display text-[36px] sm:text-[44px] leading-[1.04] tracking-[-0.025em] text-[var(--fg)]">
          Messages
        </h1>
        <p className="text-[14px] text-[var(--muted)] leading-[1.7] max-w-2xl mt-2">
          Inquiries sent through your portfolio contact form go directly to your Gmail inbox.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="border border-[var(--border)] bg-[var(--bg)] p-6 flex flex-col justify-between gap-4">
          <div>
            <span className="text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
              Status
            </span>
            <p className="font-display text-[26px] text-[var(--fg)] mt-1">Active</p>
          </div>
          <p className="text-[13px] text-[var(--muted)] leading-relaxed">
            Your contact form is live and delivering messages to your inbox.
          </p>
        </div>

        <div className="border border-[var(--border)] bg-[var(--bg)] p-6 flex flex-col justify-between gap-4">
          <div>
            <span className="text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
              Email Inbox
            </span>
            <p className="font-display text-[20px] text-[var(--fg)] mt-1.5 break-all">
              zandriebarraba.1305@gmail.com
            </p>
          </div>
          <a
            href="https://mail.google.com/mail/u/0/#search/Z+Andrie+Portfolio"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-[12px] text-[var(--fg)] underline underline-offset-4 hover:opacity-70 transition-opacity"
          >
            <span>Open in Gmail</span>
            <ExternalLink size={12} />
          </a>
        </div>

        <div className="border border-[var(--border)] bg-[var(--bg)] p-6 flex flex-col justify-between gap-4">
          <div>
            <span className="text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
              Phone
            </span>
            <p className="font-display text-[24px] text-[var(--fg)] mt-1 flex items-center gap-2">
              <Phone size={16} strokeWidth={1.6} className="text-[var(--muted)]" />
              <span>+63 928 589 3984</span>
            </p>
          </div>
          <p className="text-[13px] text-[var(--muted)] leading-relaxed">
            Displayed in your Contact section and Resume header.
          </p>
        </div>
      </div>

      <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-10 flex flex-col items-center text-center gap-4">
        <Inbox size={26} strokeWidth={1.5} className="text-[var(--muted)]" />
        <h2 className="font-display text-[28px] text-[var(--fg)]">Direct Email Delivery</h2>
        <p className="text-[14px] text-[var(--muted)] max-w-lg leading-[1.7]">
          Whenever someone reaches out via your portfolio contact form, the message lands directly
          in <strong className="text-[var(--fg)]">zandriebarraba.1305@gmail.com</strong>.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 mt-3">
          <a
            href="https://mail.google.com/"
            target="_blank"
            rel="noreferrer"
            className="px-6 py-2.5 rounded-full bg-[var(--inverse-bg)] text-[var(--inverse-fg)] text-[13px] hover:opacity-85 transition-opacity inline-flex items-center gap-2"
          >
            <Mail size={14} />
            <span>Open Gmail inbox</span>
          </a>
          <a
            href="/#contact"
            target="_blank"
            rel="noreferrer"
            className="px-6 py-2.5 rounded-full border border-[var(--border-strong)] text-[13px] text-[var(--fg)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] hover:border-[var(--inverse-bg)] transition-colors inline-flex items-center gap-1.5"
          >
            <span>View contact form</span>
            <ArrowUpRight size={14} />
          </a>
        </div>
      </div>
    </div>
  );
}
