"use client";

import Link from "next/link";

export default function ResumeActions() {
  return (
    <div className="print:hidden max-w-[920px] mx-auto mb-8 flex flex-wrap items-center justify-between gap-4">
      <Link
        href="/"
        className="text-[13px] text-[var(--muted)] hover:text-[var(--fg)] transition-colors inline-flex items-center gap-1.5"
      >
        <span aria-hidden="true">←</span>
        <span>Back to portfolio</span>
      </Link>

      <div className="flex items-center gap-4">
        <a
          href="mailto:zandriebarraba.1305@gmail.com"
          className="text-[13px] text-[var(--muted)] hover:text-[var(--fg)] underline underline-offset-4 transition-colors"
        >
          Email directly
        </a>
        <button
          type="button"
          onClick={() => window.print()}
          data-magnetic
          className="pill-cta !py-2.5 !px-5 text-[13px] cursor-pointer"
        >
          Print / Save PDF
        </button>
      </div>
    </div>
  );
}
