"use client";

import { useState, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const CONTACT_CHANNELS = [
  {
    label: "Email",
    value: "zandriebarraba.1305@gmail.com",
    href: "mailto:zandriebarraba.1305@gmail.com",
    external: false,
  },
  {
    label: "Phone",
    value: "+63 928 589 3984",
    href: "tel:+639285893984",
    external: false,
  },
  {
    label: "GitHub",
    value: "github.com/ZAndrie",
    href: "https://github.com/ZAndrie",
    external: true,
  },
  {
    label: "LinkedIn",
    value: "in/z-andrie-barraba",
    href: "https://www.linkedin.com/in/z-andrie-barraba-474428401/",
    external: true,
  },
];

export default function Contact() {
  const containerRef = useRef<HTMLElement>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<"idle" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string>("");

  useGSAP(
    () => {
      gsap.fromTo(
        ".gsap-contact-reveal",
        { opacity: 0, y: 20 },
        {
          opacity: 1,
          y: 0,
          duration: 0.75,
          stagger: 0.08,
          ease: "power3.out",
          scrollTrigger: {
            trigger: containerRef.current,
            start: "top 80%",
            once: true,
          },
        }
      );
    },
    { scope: containerRef }
  );

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus("idle");
    setErrorMessage("");

    try {
      const form = e.currentTarget;
      const formData = new FormData(form);
      const name = formData.get("name") as string;
      const email = formData.get("email") as string;
      const message = formData.get("message") as string;

      let success = false;

      try {
        const res = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, message }),
        });
        if (res.ok) success = true;
      } catch {
        // Fallback below
      }

      if (!success) {
        try {
          const fallbackRes = await fetch(
            "https://formsubmit.co/ajax/zandriebarraba.1305@gmail.com",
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
        setErrorMessage("Could not deliver right now—please email directly.");
      }
    } catch (error: unknown) {
      console.error("Network error:", error);
      setSubmitStatus("error");
      setErrorMessage("Network error. Please try again or email directly.");
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setSubmitStatus("idle"), 10000);
    }
  };

  return (
    <section
      ref={containerRef}
      id="contact"
      className="py-24 md:py-32 px-6 md:px-12 bg-[var(--bg)]/85 text-[var(--fg)] border-t border-[var(--border)] relative z-10"
    >
      <div className="max-w-[1440px] mx-auto">
        {/* Index Rule */}
        <div className="gsap-contact-reveal flex items-center justify-between pb-5 mb-12 border-b border-[var(--border)] font-mono text-[11px] tracking-[0.16em] uppercase text-[var(--muted)]">
          <span className="flex items-center gap-2.5">
            <span className="text-[var(--accent)]">07</span>
            <span>/</span>
            <span className="text-[var(--fg)]">Contact</span>
          </span>
          <span className="hidden sm:inline">Direct Inquiries</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left: Editorial Display Headline & Hairline Directory */}
          <div className="lg:col-span-7 flex flex-col gap-8">
            <h2 className="gsap-contact-reveal font-display text-[48px] sm:text-[68px] md:text-[84px] leading-[0.94] tracking-[-0.025em] text-[var(--fg)]">
              Let&apos;s build something{" "}
              <span className="italic text-[var(--muted)]">worth shipping.</span>
            </h2>

            <p className="gsap-contact-reveal text-[15px] sm:text-[16px] text-[var(--muted)] leading-[1.75] max-w-[490px]">
              Open for freelance builds, internships, and collaborative engineering work.
              Send a quick note about what you&apos;re building and I&apos;ll reply promptly.
            </p>

            {/* Hairline Contact Directory */}
            <dl className="gsap-contact-reveal border-t border-[var(--border)] divide-y divide-[var(--border)] max-w-[580px]">
              {CONTACT_CHANNELS.map((item) => (
                <div
                  key={item.label}
                  className="py-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1"
                >
                  <dt className="font-mono text-[10px] tracking-[0.18em] uppercase text-[var(--subtle)]">
                    {item.label}
                  </dt>
                  <dd>
                    <a
                      href={item.href}
                      target={item.external ? "_blank" : undefined}
                      rel={item.external ? "noreferrer" : undefined}
                      className="text-[14px] sm:text-[15px] text-[var(--fg)] hover:text-[var(--accent)] transition-colors inline-flex items-center gap-1.5 break-all"
                    >
                      <span>{item.value}</span>
                      {item.external && (
                        <span className="font-mono text-xs text-[var(--muted)]">↗</span>
                      )}
                    </a>
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Right: Crisp Uncluttered Form */}
          <div className="gsap-contact-reveal lg:col-span-5">
            <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 sm:p-8">
              <div className="pb-5 mb-6 border-b border-[var(--border)]">
                <h3 className="font-display text-[28px] leading-none text-[var(--fg)]">
                  Send a message
                </h3>
                <p className="font-mono text-[10px] tracking-[0.14em] uppercase text-[var(--muted)] mt-2">
                  Usually responds within 24 hours
                </p>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                <label className="flex flex-col gap-2">
                  <span className="font-mono text-[10px] tracking-[0.16em] uppercase text-[var(--muted)]">
                    Name
                  </span>
                  <input
                    type="text"
                    name="name"
                    placeholder="Your name"
                    required
                    className="w-full px-3.5 py-2.5 bg-[var(--bg)] border border-[var(--border)] text-[14px] text-[var(--fg)] placeholder:text-[var(--subtle)] focus:outline-none focus:border-[var(--fg)] transition-colors"
                  />
                </label>

                <label className="flex flex-col gap-2">
                  <span className="font-mono text-[10px] tracking-[0.16em] uppercase text-[var(--muted)]">
                    Email
                  </span>
                  <input
                    type="email"
                    name="email"
                    placeholder="you@domain.com"
                    required
                    className="w-full px-3.5 py-2.5 bg-[var(--bg)] border border-[var(--border)] text-[14px] text-[var(--fg)] placeholder:text-[var(--subtle)] focus:outline-none focus:border-[var(--fg)] transition-colors"
                  />
                </label>

                <label className="flex flex-col gap-2">
                  <span className="font-mono text-[10px] tracking-[0.16em] uppercase text-[var(--muted)]">
                    Message
                  </span>
                  <textarea
                    name="message"
                    placeholder="What are we working on?"
                    required
                    rows={4}
                    className="w-full px-3.5 py-2.5 bg-[var(--bg)] border border-[var(--border)] text-[14px] text-[var(--fg)] placeholder:text-[var(--subtle)] focus:outline-none focus:border-[var(--fg)] transition-colors resize-y min-h-[110px]"
                  />
                </label>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  data-magnetic
                  className="editorial-btn-solid w-full py-3 px-6 font-mono text-[11px] uppercase tracking-[0.18em] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer mt-1"
                >
                  {isSubmitting ? "Sending…" : "Send Message →"}
                </button>

                {submitStatus === "success" && (
                  <p className="font-mono text-[11px] text-[var(--fg)] p-3 border border-[var(--border-strong)] bg-[var(--bg)] text-center">
                    Message received — I&apos;ll get back to you shortly.
                  </p>
                )}
                {submitStatus === "error" && (
                  <p className="font-mono text-[11px] text-[var(--accent)] p-3 border border-[var(--accent)]/40 bg-[var(--bg)] text-center">
                    {errorMessage || "Could not send message. Please email directly."}
                  </p>
                )}
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
