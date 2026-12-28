"use client";

import { useState, useRef, useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const OWNER_EMAIL = "zandriebarraba.1305@gmail.com";
const GMAIL_COMPOSE_URL = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
  OWNER_EMAIL
)}&su=${encodeURIComponent("Project Inquiry")}`;

const PROJECT_TYPE_OPTIONS = [
  "Web App / Full-Stack",
  "Portfolio / Landing Page",
  "UI / UX Redesign",
  "Maintenance / Consultation",
  "Collaboration / Other",
] as const;

const TIMELINE_OPTIONS = [
  "Flexible / No rush",
  "Within 2–4 weeks",
  "1–2 months",
  "3+ months",
] as const;

function MinimalSelectField({
  name,
  placeholder,
  value,
  options,
  open,
  onToggle,
  onSelect,
}: {
  name: string;
  placeholder: string;
  value: string;
  options: readonly string[];
  open: boolean;
  onToggle: () => void;
  onSelect: (next: string) => void;
}) {
  return (
    <div className="relative">
      <input type="hidden" name={name} value={value} />
      <button
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={placeholder}
        onClick={onToggle}
        className={`w-full py-3 pr-6 bg-transparent border-b text-left text-[16px] sm:text-[14px] flex items-center justify-between gap-2 focus:outline-none transition-colors cursor-pointer ${
          open ? "border-[var(--footer-fg)]" : "border-[var(--footer-border)]"
        } ${value ? "text-[var(--footer-fg)]" : "text-[var(--footer-muted)]"}`}
      >
        <span className="truncate">{value || placeholder}</span>
        <span
          aria-hidden="true"
          className={`shrink-0 text-[11px] text-[var(--footer-muted)] transition-transform duration-250 ${
            open ? "rotate-180" : "rotate-0"
          }`}
        >
          ↓
        </span>
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={placeholder}
          data-lenis-prevent
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 rounded-[14px] bg-[var(--footer-bg)] border border-[var(--footer-border)] shadow-[0_18px_40px_rgba(0,0,0,0.45)] py-1.5 max-h-[220px] overflow-y-auto overscroll-contain"
        >
          {value && (
            <li role="option" aria-selected={false}>
              <button
                type="button"
                onClick={() => onSelect("")}
                className="w-full px-4 py-2 text-left text-[12px] text-[var(--footer-muted)] hover:text-[var(--footer-fg)] hover:bg-white/5 transition-colors cursor-pointer"
              >
                Clear selection
              </button>
            </li>
          )}
          {options.map((opt) => {
            const isSelected = value === opt;
            return (
              <li key={opt} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => onSelect(opt)}
                  className={`w-full px-4 py-2.5 text-left text-[13px] transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                    isSelected
                      ? "bg-white/10 text-[var(--footer-fg)]"
                      : "text-[var(--footer-fg)]/80 hover:text-[var(--footer-fg)] hover:bg-white/5"
                  }`}
                >
                  <span className="truncate">{opt}</span>
                  {isSelected && (
                    <span aria-hidden="true" className="text-[11px] opacity-80">
                      ✓
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function Contact() {
  const [formOpen, setFormOpen] = useState(false);
  const [formHighlighted, setFormHighlighted] = useState(false);
  const [projectTypeVal, setProjectTypeVal] = useState("");
  const [timelineVal, setTimelineVal] = useState("");
  const [openPicker, setOpenPicker] = useState<"projectType" | "timeline" | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<"idle" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const sectionRef = useRef<HTMLElement>(null);
  const pickersRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!openPicker) return;
    const onPointerDown = (e: MouseEvent) => {
      if (pickersRef.current && !pickersRef.current.contains(e.target as Node)) {
        setOpenPicker(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenPicker(null);
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [openPicker]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Snappy curtain mask rise for the giant inverted headline
        gsap.fromTo(
          ".gsap-contact-title",
          { clipPath: "inset(0 0 100% 0)", y: 36, opacity: 0.25 },
          {
            clipPath: "inset(0 0 0% 0)",
            y: 0,
            opacity: 1,
            duration: 0.55,
            ease: "power3.out",
            clearProps: "transform,opacity,clipPath",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 96%",
              once: true,
            },
          }
        );

        gsap.fromTo(
          ".gsap-contact-item",
          { opacity: 0.2, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.45,
            stagger: 0.04,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 96%",
              once: true,
            },
          }
        );
      });

      // Desktop-only 1:1 vertical depth separation between CTA headline and form
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".gsap-contact-cta-plane",
          { y: 26 },
          {
            y: -14,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          }
        );
      });
    },
    { scope: sectionRef }
  );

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
      const projectType = String(formData.get("projectType") || "").trim();
      const timeline = String(formData.get("timeline") || "").trim();
      const message = String(formData.get("message") || "").trim();
      const website = String(formData.get("website") || "");

      let success = false;
      let shouldFallback = false;
      let apiError = "";

      try {
        const res = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, projectType, timeline, message, website }),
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
                ...(projectType ? { project_type: projectType } : {}),
                ...(timeline ? { timeline } : {}),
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
        setProjectTypeVal("");
        setTimelineVal("");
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
      ref={sectionRef}
      id="contact"
      className="pt-20 sm:pt-28 md:pt-36 pb-16 sm:pb-20 px-5 sm:px-6 md:px-14 bg-[var(--footer-bg)]/90 backdrop-blur-[1px] text-[var(--footer-fg)] relative z-10"
    >
      <div className="max-w-[1160px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
          {/* Left: Bold Inverted Call to Action & Direct Contacts */}
          <div className="gsap-contact-cta-plane lg:col-span-7 will-change-transform">
            <h2 className="gsap-contact-title font-display text-[clamp(2.4rem,8vw,5.2rem)] leading-[0.98] tracking-[-0.03em] uppercase text-[var(--footer-fg)]">
              Let&apos;s start!
            </h2>

            <p className="gsap-contact-item text-[15px] sm:text-[16px] text-[var(--footer-muted)] leading-relaxed mt-4 max-w-[490px]">
              Have an idea, freelance build, or collaboration in mind? Reach out anytime—I&apos;d
              love to hear from you.
            </p>

            <div className="gsap-contact-item mt-8 sm:mt-9 flex flex-wrap items-center gap-4">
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

              <div className="gsap-contact-item">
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

              <div className="gsap-contact-item">
                <input
                  type="email"
                  name="email"
                  placeholder="Email address"
                  maxLength={254}
                  required
                  className="w-full py-3 bg-transparent border-b border-[var(--footer-border)] text-[16px] sm:text-[14px] text-[var(--footer-fg)] placeholder:text-[var(--footer-muted)] focus:outline-none focus:border-[var(--footer-fg)] transition-colors"
                />
              </div>

              <div
                ref={pickersRef}
                className="gsap-contact-item grid grid-cols-1 sm:grid-cols-2 gap-6"
              >
                <MinimalSelectField
                  name="projectType"
                  placeholder="Project type (optional)"
                  value={projectTypeVal}
                  options={PROJECT_TYPE_OPTIONS}
                  open={openPicker === "projectType"}
                  onToggle={() =>
                    setOpenPicker((curr) => (curr === "projectType" ? null : "projectType"))
                  }
                  onSelect={(next) => {
                    setProjectTypeVal(next);
                    setOpenPicker(null);
                  }}
                />

                <MinimalSelectField
                  name="timeline"
                  placeholder="Timeline (optional)"
                  value={timelineVal}
                  options={TIMELINE_OPTIONS}
                  open={openPicker === "timeline"}
                  onToggle={() =>
                    setOpenPicker((curr) => (curr === "timeline" ? null : "timeline"))
                  }
                  onSelect={(next) => {
                    setTimelineVal(next);
                    setOpenPicker(null);
                  }}
                />
              </div>

              <div className="gsap-contact-item">
                <textarea
                  name="message"
                  placeholder="Tell me briefly about your project..."
                  maxLength={4000}
                  required
                  rows={3}
                  className="w-full py-3 bg-transparent border-b border-[var(--footer-border)] text-[16px] sm:text-[14px] text-[var(--footer-fg)] placeholder:text-[var(--footer-muted)] focus:outline-none focus:border-[var(--footer-fg)] transition-colors resize-y min-h-[84px]"
                />
              </div>

              <div className="gsap-contact-item pt-2 flex items-center justify-between gap-4">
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
