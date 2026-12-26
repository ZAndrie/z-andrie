"use client";

import { useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export default function About() {
  const containerRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.fromTo(
        ".gsap-about-item",
        { opacity: 0, y: 26 },
        {
          opacity: 1,
          y: 0,
          duration: 0.85,
          stagger: 0.12,
          ease: "power3.out",
          clearProps: "transform,opacity",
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

  return (
    <section
      ref={containerRef}
      id="about"
      className="py-24 md:py-40 px-6 md:px-14 bg-transparent text-[var(--fg)] relative z-10"
    >
      <div className="max-w-[1160px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
        {/* Left: Calm Large-Scale Human Introduction */}
        <div className="lg:col-span-6 space-y-7">
          <h2 className="gsap-about-item font-display text-[36px] sm:text-[44px] leading-[1.08] tracking-[-0.025em] text-[var(--fg)]">
            Hi, I&apos;m Z Andrie.
          </h2>

          <p className="gsap-about-item text-[21px] sm:text-[25px] md:text-[27px] leading-[1.42] tracking-[-0.015em] text-[var(--fg)] font-normal">
            I design and develop fast, future-ready web applications for teams and projects
            where usability, clear engineering, and thoughtful design matter equally.
          </p>

          <p className="gsap-about-item text-[14px] sm:text-[15px] leading-[1.75] text-[var(--muted)] max-w-[490px]">
            Based in Digos City, Philippines — studying BS Information Technology and serving
            as an IT Lab Student Assistant at Cor Jesu College while shipping full-stack tools,
            interfaces, and quality-tested software.
          </p>
        </div>

        {/* Right: Fine-Art Monochrome Exhibition Portrait (4:5 darkroom crop) */}
        <div className="gsap-about-item lg:col-span-6 flex lg:justify-end">
          <figure className="w-full max-w-[420px]">
            <div className="p-3 sm:p-4 bg-[var(--bg)]/85 backdrop-blur-[2px] border border-[var(--border)]">
              <div className="relative w-full aspect-[4/5] overflow-hidden bg-[var(--bg-elevated)] group">
                <Image
                  src="/profile.png"
                  alt="Z Andrie portrait"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 420px"
                  className="object-cover object-[18%_50%] grayscale contrast-[1.12] brightness-[0.98] group-hover:scale-[1.02] group-hover:contrast-[1.16] transition-all duration-700 ease-out"
                />
                {/* Subtle darkroom edge falloff to keep focus on subject */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "radial-gradient(ellipse 75% 75% at 48% 46%, transparent 52%, rgba(0, 0, 0, 0.24) 100%)",
                  }}
                />
              </div>
            </div>

            <figcaption className="mt-3 flex items-center justify-between text-[12px] text-[var(--muted)]">
              <span className="font-display italic text-[14px] text-[var(--fg)]/80">
                Z Andrie
              </span>
              <span>Digos City, Philippines</span>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
