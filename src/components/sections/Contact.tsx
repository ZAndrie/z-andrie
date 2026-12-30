"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowUpRight, Loader2 } from "lucide-react";
import ScrubHeading from "@/components/ui/ScrubHeading";

const OWNER_EMAIL = "zandriebarraba.1305@gmail.com";
const GMAIL_COMPOSE_URL = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
  OWNER_EMAIL
)}&su=${encodeURIComponent("Project Inquiry")}`;

const INPUT_CLASS =
  "w-full rounded-xl bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--border-strong)] px-4 py-3 text-[15px] sm:text-[14px] text-[var(--fg)] placeholder:text-[var(--subtle)] focus:outline-none focus:border-[var(--fg)] focus:ring-2 focus:ring-[var(--fg)]/10 transition-all";
const LABEL_CLASS =
  "block font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)] mb-2";

const SOCIAL_LINKS = [
  { name: "GitHub", href: "https://github.com/ZAndrie" },
  { name: "LinkedIn", href: "https://www.linkedin.com/in/z-andrie-barraba-474428401/" },
  { name: "Instagram", href: "https://www.instagram.com/4ndr_eiiz/" },
  { name: "Wattpad", href: "https://www.wattpad.com/user/RexSkyler" },
];

export default function Contact() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<"idle" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [localTime, setLocalTime] = useState<string>("PHT (GMT+8)");
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const updateClock = () => {
      try {
        const formatted = new Date().toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
          timeZone: "Asia/Manila",
        });
        setLocalTime(`${formatted} PHT (GMT+8)`);
      } catch {
        setLocalTime("PHT (GMT+8)");
      }
    };

    updateClock();
    const timer = window.setInterval(updateClock, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus("idle");
    setErrorMessage("");

    try {
      const form = e.currentTarget;
      const formData = new FormData(form);
      const name = String(formData.get("name") || "").trim();
      const email = String(formData.get("email") || "").trim();
      const service = String(formData.get("service") || "").trim();
      const rawMessage = String(formData.get("message") || "").trim();
      const website = String(formData.get("website") || "");
      const message = service ? `[${service}]\n\n${rawMessage}` : rawMessage;

      let success = false;
      let shouldFallback = false;
      let apiError = "";

      try {
        const res = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, message, website }),
        });
        if (res.ok) {
          success = true;
        } else {
          const data = await res.json().catch(() => ({}));
          if (res.status === 503 && data?.code === "NOT_CONFIGURED") {
            shouldFallback = true;
          } else {
            apiError =
              typeof data?.error === "string"
                ? data.error
                : "Please check your details and try again.";
          }
        }
      } catch {
        shouldFallback = true;
      }

      if (!success && shouldFallback && !website) {
        try {
          const fallbackRes = await fetch(`https://formsubmit.co/ajax/${OWNER_EMAIL}`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify({
              name,
              email,
              message,
              _subject: `New Portfolio Inquiry from ${name}`,
              _template: "table",
            }),
          });
          if (fallbackRes.ok) success = true;
        } catch {
          // Offline or blocked
        }
      }

      if (success) {
        setSubmitStatus("success");
        form.reset();
      } else {
        setSubmitStatus("error");
        setErrorMessage(apiError || "Could not deliver right now—please email directly.");
      }
    } catch {
      setSubmitStatus("error");
      setErrorMessage("Network error. Please try again or email directly.");
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setSubmitStatus("idle"), 10000);
    }
  };

  return (
    <section
      id="contact"
      className="py-20 sm:py-28 md:py-36 px-5 sm:px-8 md:px-14 bg-transparent text-[var(--fg)] relative z-10 overflow-x-clip"
    >
      <div className="max-w-[920px] mx-auto flex flex-col gap-12 sm:gap-16">
        {/* Centered Oversized Scroll-Scrubbed Studio Statement */}
        <div className="text-center flex flex-col items-center gap-4">
          <p className="editorial-kicker text-[var(--muted)]">09 · Inquiries</p>
          <ScrubHeading
            text="NEED SOMETHING BUILT?"
            className="text-[clamp(2.25rem,6vw,4.75rem)] text-center"
          />
          <p className="text-[15px] sm:text-[16px] text-[var(--muted)] max-w-[520px] leading-relaxed">
            Have a web application, freelance build, or technical collaboration in mind? Send a
            brief below and I&apos;ll get back within 24 hours.
          </p>
        </div>

        {/* Modern Elevated Studio Project Brief Card */}
        <form
          id="project-brief"
          onSubmit={handleSubmit}
          className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--card-shadow)] p-6 sm:p-8 md:p-10 flex flex-col gap-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border)]">
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--fg)]">
              Tell me about your project
            </span>
            <span className="px-3 py-1 rounded-full bg-[var(--bg)] border border-[var(--border)] font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
              Replies within 24h
            </span>
          </div>

          {/* Hidden honeypot field */}
          <div className="sr-only" aria-hidden="true">
            <label htmlFor="contact-website">Website</label>
            <input
              id="contact-website"
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="contact-name" className={LABEL_CLASS}>
                Your Name *
              </label>
              <input
                ref={nameInputRef}
                id="contact-name"
                type="text"
                name="name"
                placeholder="Jane Santos"
                maxLength={120}
                required
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="contact-email" className={LABEL_CLASS}>
                Email Address *
              </label>
              <input
                id="contact-email"
                type="email"
                name="email"
                placeholder="jane@company.com"
                maxLength={254}
                required
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor="contact-service" className={LABEL_CLASS}>
              Project Type
            </label>
            <select
              id="contact-service"
              name="service"
              defaultValue="Full-Stack Web Application"
              className={`${INPUT_CLASS} cursor-pointer`}
            >
              <option value="Full-Stack Web Application">Full-Stack Web Application</option>
              <option value="UI/UX & Interface Design">UI/UX &amp; Interface Design</option>
              <option value="Quality Assurance & Audit">Quality Assurance &amp; Audit</option>
              <option value="Collaboration / Other">Collaboration / Other</option>
            </select>
          </div>

          <div>
            <label htmlFor="contact-message" className={LABEL_CLASS}>
              Project Details *
            </label>
            <textarea
              id="contact-message"
              name="message"
              placeholder="Goals, timeline, or links to reference..."
              maxLength={4000}
              required
              rows={4}
              className={`${INPUT_CLASS} resize-y min-h-[110px]`}
            />
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-studio-primary disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting && <Loader2 size={14} className="animate-spin" />}
              <span>{isSubmitting ? "Sending..." : "Send project inquiry"}</span>
            </button>

            <a
              href={GMAIL_COMPOSE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-studio-ghost"
            >
              <span>Email directly</span>
              <ArrowUpRight size={14} />
            </a>
          </div>

          {submitStatus === "success" && (
            <p className="p-3.5 rounded-xl border border-[var(--fg)] bg-[var(--bg)] text-[13px] text-[var(--fg)]">
              Inquiry received — thank you for reaching out. I&apos;ll be in touch shortly.
            </p>
          )}
          {submitStatus === "error" && (
            <p className="p-3.5 rounded-xl border border-red-500/70 bg-[var(--bg)] text-[13px] text-red-500">
              {errorMessage}
            </p>
          )}
        </form>

        {/* Clean Hairline Studio Directory Rows (Privacy-Preserving) */}
        <div className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)] text-[14px]">
          <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
              Availability
            </span>
            <span className="inline-flex items-center gap-2 text-[var(--fg)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--fg)] animate-pulse" />
              Open for freelance &amp; select collaborations
            </span>
          </div>

          <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
              Résumé
            </span>
            <Link
              href="/resume"
              className="inline-flex items-center gap-1.5 text-[var(--fg)] hover:opacity-70 transition-opacity underline underline-offset-4"
            >
              <span>View CV / Resume</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>

          <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
              Socials
            </span>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {SOCIAL_LINKS.map((s) => (
                <a
                  key={s.name}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--fg)] hover:opacity-65 transition-opacity"
                >
                  {s.name}
                </a>
              ))}
            </div>
          </div>

          <div className="py-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-center justify-between sm:justify-start sm:gap-6">
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
                Based in
              </span>
              <span className="text-[var(--fg)]">Digos City, Philippines</span>
            </div>

            <div className="flex items-center justify-between sm:justify-end sm:gap-6">
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
                Local time
              </span>
              <span suppressHydrationWarning className="font-mono text-[12px] text-[var(--fg)] tabular-nums">
                {localTime}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
