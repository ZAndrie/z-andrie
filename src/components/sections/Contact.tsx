"use client";

import { useState, useRef } from "react";

const OWNER_EMAIL = "zandriebarraba.1305@gmail.com";
const GMAIL_COMPOSE_URL = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
  OWNER_EMAIL
)}&su=${encodeURIComponent("Project Inquiry")}`;

export default function Contact() {
  const [formOpen, setFormOpen] = useState(false);
  const [formHighlighted, setFormHighlighted] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<"idle" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const nameInputRef = useRef<HTMLInputElement>(null);

  const handleStartProject = () => {
    const isDesktop =
      typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches;

    if (isDesktop) {
      nameInputRef.current?.focus();
      setFormHighlighted(true);
      setTimeout(() => setFormHighlighted(false), 1200);
      return;
    }

    const nextOpen = !formOpen;
    setFormOpen(nextOpen);
    if (nextOpen) {
      requestAnimationFrame(() => {
        nameInputRef.current?.focus();
        nameInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    }
  };

  const handleCopyEmail = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(OWNER_EMAIL);
      } else {
        const temp = document.createElement("textarea");
        temp.value = OWNER_EMAIL;
        temp.setAttribute("readonly", "");
        temp.style.position = "fixed";
        temp.style.opacity = "0";
        document.body.appendChild(temp);
        temp.select();
        document.execCommand("copy");
        document.body.removeChild(temp);
      }
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      window.open(GMAIL_COMPOSE_URL, "_blank", "noopener,noreferrer");
    }
  };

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
      const message = String(formData.get("message") || "").trim();
      const website = String(formData.get("website") || "");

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
          const fallbackRes = await fetch(
            `https://formsubmit.co/ajax/${OWNER_EMAIL}`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
              },
              body: JSON.stringify({
                name,
                email,
                message,
                _subject: `New Portfolio Message from ${name}`,
                _template: "table",
              }),
            }
          );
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
      className="pt-20 sm:pt-28 md:pt-36 pb-16 sm:pb-20 px-5 sm:px-6 md:px-14 bg-[var(--footer-bg)]/90 backdrop-blur-[1px] text-[var(--footer-fg)] relative z-10"
    >
      <div className="max-w-[1160px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
          {/* Left: Bold Inverted Call to Action & Direct Contacts */}
          <div className="lg:col-span-7">
            <h2 className="font-display text-[clamp(2.4rem,8vw,5.2rem)] leading-[0.98] tracking-[-0.03em] uppercase text-[var(--footer-fg)]">
              Let&apos;s start!
            </h2>

            <p className="text-[15px] sm:text-[16px] text-[var(--footer-muted)] leading-relaxed mt-4 max-w-[490px]">
              Have an idea, freelance build, or collaboration in mind? Reach out anytime—I&apos;d
              love to hear from you.
            </p>

            <div className="mt-8 sm:mt-9 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={handleStartProject}
                data-magnetic
                className="pill-cta-inverted min-h-[46px] cursor-pointer"
              >
                <span className="hidden lg:inline">Start a project</span>
                <span className="lg:hidden">
                  {formOpen ? "Hide inquiry form" : "Start a project"}
                </span>
              </button>

              <a
                href={GMAIL_COMPOSE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center text-[14px] text-[var(--footer-fg)]/80 hover:text-[var(--footer-fg)] underline underline-offset-4 transition-colors px-2"
              >
                Email directly ↗
              </a>
            </div>

            <div className="mt-8 sm:mt-10 flex flex-wrap items-center gap-x-8 gap-y-1 text-[14px] text-[var(--footer-fg)]">
              <a
                href="tel:+639285893984"
                className="min-h-[44px] inline-flex items-center hover:opacity-70 transition-opacity"
              >
                +63 928 589 3984
              </a>
              <button
                type="button"
                onClick={handleCopyEmail}
                title="Copy email address"
                className="min-h-[44px] inline-flex items-center gap-2 hover:opacity-75 transition-opacity break-all text-left cursor-pointer"
              >
                <span>{OWNER_EMAIL}</span>
                <span className="text-[11px] uppercase tracking-[0.1em] text-[var(--footer-muted)]">
                  {copiedEmail ? "Copied" : "Copy"}
                </span>
              </button>
            </div>
          </div>

          {/* Right: Clean Minimalist Inquiry Form (always visible on desktop, toggled on mobile) */}
          <div className={`lg:col-span-5 ${formOpen ? "block" : "hidden lg:block"}`}>
            <form onSubmit={handleSubmit} className="flex flex-col gap-6">
              {/* Hidden honeypot field to filter automated spam bots */}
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

              <div>
                <input
                  ref={nameInputRef}
                  type="text"
                  name="name"
                  placeholder="Your name"
                  maxLength={120}
                  required
                  className={`w-full py-3 bg-transparent border-b text-[16px] sm:text-[14px] text-[var(--footer-fg)] placeholder:text-[var(--footer-muted)] focus:outline-none focus:border-[var(--footer-fg)] transition-colors duration-300 ${
                    formHighlighted
                      ? "border-[var(--footer-fg)]"
                      : "border-[var(--footer-border)]"
                  }`}
                />
              </div>

              <div>
                <input
                  type="email"
                  name="email"
                  placeholder="Email address"
                  maxLength={254}
                  required
                  className="w-full py-3 bg-transparent border-b border-[var(--footer-border)] text-[16px] sm:text-[14px] text-[var(--footer-fg)] placeholder:text-[var(--footer-muted)] focus:outline-none focus:border-[var(--footer-fg)] transition-colors"
                />
              </div>

              <div>
                <textarea
                  name="message"
                  placeholder="Tell me briefly about your project..."
                  maxLength={4000}
                  required
                  rows={3}
                  className="w-full py-3 bg-transparent border-b border-[var(--footer-border)] text-[16px] sm:text-[14px] text-[var(--footer-fg)] placeholder:text-[var(--footer-muted)] focus:outline-none focus:border-[var(--footer-fg)] transition-colors resize-y min-h-[84px]"
                />
              </div>

              <div className="pt-2 flex items-center justify-between gap-4">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  data-magnetic
                  className="pill-cta-inverted disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? "Sending…" : "Send message"}
                </button>
                <span className="text-[12px] text-[var(--footer-muted)]">
                  Replies within 24h
                </span>
              </div>

              {submitStatus === "success" && (
                <p className="text-[13px] text-[var(--footer-fg)] pt-1">
                  Message received — I&apos;ll be in touch shortly.
                </p>
              )}
              {submitStatus === "error" && (
                <p className="text-[13px] text-[var(--footer-muted)] pt-1">
                  {errorMessage}
                </p>
              )}
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
