import type { Metadata } from "next";
import {
  fetchGitHubProjects,
  fetchGitHubExpertise,
  fetchGitHubAffiliates,
  fetchGitHubCertificates,
  type GitHubExpertiseItem,
  type GitHubAffiliateItem,
  type GitHubProject,
  type GitHubCertificate,
} from "@/lib/github";
import ResumeActions from "./ResumeActions";
import { toSafeExternalUrl } from "@/lib/urlSafety";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Resume — Z Andrie",
  description:
    "Curriculum Vitae of Z Andrie — Full-Stack & Creative Developer based in Digos City, Philippines.",
};

const FALLBACK_PROJECTS: Pick<
  GitHubProject,
  "id" | "title" | "category" | "subtitle" | "language" | "projectUrl" | "githubUrl" | "ownership" | "position"
>[] = [
  {
    id: "fallback-1",
    title: "Library Booking System",
    category: "PHP / Blade",
    subtitle: "Full-stack reservation and catalog indexing platform with role-based authentication.",
    language: "Blade",
    githubUrl: "https://github.com/ZAndrie/Library-BookingSystem",
  },
  {
    id: "fallback-2",
    title: "Laptop Borrowing System",
    category: "JavaScript",
    subtitle: "Hardware asset inventory and borrowing management system built for university IT labs.",
    language: "JavaScript",
    githubUrl: "https://github.com/ZAndrie/Laptop-Borrowing-System",
  },
  {
    id: "fallback-3",
    title: "VaxCare",
    category: "TypeScript",
    subtitle: "Clinic immunization tracking and patient scheduling web application.",
    language: "TypeScript",
    githubUrl: "https://github.com/ZAndrie/VaxCare",
  },
  {
    id: "fallback-4",
    title: "Emblemize AI",
    category: "Python / AI",
    subtitle: "Generative brand identity and vector mark synthesis experiment.",
    language: "Python",
    githubUrl: "https://github.com/ZAndrie/EmblemizeAI",
  },
];

function cleanHostLabel(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
}

export default async function ResumePage() {
  const [projects, expertise, affiliates, certificates] = await Promise.all([
    fetchGitHubProjects().catch(() => [] as GitHubProject[]),
    fetchGitHubExpertise().catch(() => [] as GitHubExpertiseItem[]),
    fetchGitHubAffiliates(undefined, false, false).catch(() => [] as GitHubAffiliateItem[]),
    fetchGitHubCertificates().catch(() => [] as GitHubCertificate[]),
  ]);

  const experienceItems = expertise.filter((item) => item.category === "experience");
  const educationItems = expertise.filter((item) => item.category === "education");
  const skillItems = expertise.filter((item) => !item.category || item.category === "skills");

  const selectedProjects =
    projects && projects.length > 0 ? projects : FALLBACK_PROJECTS;

  const displayedExperience: GitHubExpertiseItem[] =
    experienceItems.length > 0
      ? experienceItems
      : [
          {
            id: "exp-default-sa",
            category: "experience",
            title: "IT Lab Student Assistant",
            subtitle: "Cor Jesu College · Computing Facilities & Technical Support",
            year: "2023 — 2027",
            percentage: "100%",
            bullets: [
              "Maintain university computer laboratories, manage hardware asset inventories, and assist students with software and workstation troubleshooting.",
            ],
          },
        ];

  const displayedEducation: GitHubExpertiseItem[] =
    educationItems.length > 0
      ? educationItems
      : [
          {
            id: "edu-default-bsit",
            category: "education",
            title: "BS Information Technology",
            subtitle: "Cor Jesu College · Software & Full-Stack Systems",
            year: "2023 — 2027",
            percentage: "100%",
          },
          {
            id: "edu-default-shs",
            category: "education",
            title: "Senior High School — TVL / ICT",
            subtitle: "Cor Jesu College · Information & Communications Technology",
            year: "2021 — 2023",
            percentage: "100%",
          },
          {
            id: "edu-default-jhs",
            category: "education",
            title: "Junior High School",
            subtitle: "Digos City National High School",
            year: "2017 — 2021",
            percentage: "100%",
          },
        ];

  return (
    <div className="resume-page relative z-10 min-h-screen pt-24 sm:pt-28 md:pt-32 pb-20 sm:pb-24 px-4 sm:px-8 md:px-14 print:p-0 print:min-h-0">
      <ResumeActions />

      <article className="resume-sheet max-w-[920px] mx-auto rounded-[22px] bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] px-5 py-8 sm:px-12 sm:py-14 md:px-16 md:py-16 text-[var(--fg)] print:bg-white print:text-[#111111] print:border-0 print:rounded-none print:shadow-none print:p-0 print:max-w-none">
        {/* ── MASTHEAD ── */}
        <header className="pb-8 border-b border-[var(--border)] print:border-[#cccccc] flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--muted)] print:text-[#555555] mb-2">
              Curriculum Vitae
            </p>
            <h1 className="font-display text-[38px] sm:text-[54px] leading-[0.98] tracking-[-0.03em] text-[var(--fg)] print:text-[#111111]">
              Z Andrie
            </h1>
            <p className="font-display italic text-[18px] sm:text-[21px] text-[var(--muted)] print:text-[#444444] mt-1.5">
              Full-Stack &amp; Creative Developer
            </p>
          </div>

          <address className="not-italic text-[13px] leading-[1.7] text-[var(--muted)] print:text-[#333333] md:text-right space-y-0.5 break-words">
            <p className="text-[var(--fg)] print:text-[#111111] font-medium">
              Digos City, Philippines
            </p>
            <p>
              <a
                href="mailto:zandriebarraba.1305@gmail.com"
                className="hover:text-[var(--fg)] transition-colors"
              >
                zandriebarraba.1305@gmail.com
              </a>
            </p>
            <p>
              <a
                href="tel:+639285893984"
                className="hover:text-[var(--fg)] transition-colors"
              >
                +63 928 589 3984
              </a>
            </p>
            <p className="flex flex-wrap md:justify-end gap-x-4 gap-y-1 pt-0.5">
              <a
                href="https://github.com/ZAndrie"
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-4 hover:text-[var(--fg)] transition-colors"
              >
                github.com/ZAndrie
              </a>
              <span aria-hidden="true" className="hidden sm:inline opacity-40">
                ·
              </span>
              <a
                href="https://www.linkedin.com/in/z-andrie-barraba-474428401/"
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-4 hover:text-[var(--fg)] transition-colors"
              >
                LinkedIn
              </a>
              <span aria-hidden="true" className="hidden sm:inline opacity-40">
                ·
              </span>
              <a
                href="https://z-andrie.vercel.app"
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-4 hover:text-[var(--fg)] transition-colors"
              >
                z-andrie.vercel.app
              </a>
            </p>
          </address>
        </header>

        {/* ── 01 PROFILE ── */}
        <section className="py-8 border-b border-[var(--border)] print:border-[#dddddd] grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8">
          <h2 className="md:col-span-3 text-[12px] uppercase tracking-[0.14em] text-[var(--muted)] print:text-[#555555] pt-1">
            01 · Profile
          </h2>
          <p className="md:col-span-9 text-[15px] leading-[1.75] text-[var(--fg)]/90 print:text-[#222222]">
            BS Information Technology student and IT Lab Student Assistant at Cor Jesu College
            focused on building fast, maintainable full-stack web applications, clear user
            interfaces, and reliable software tested across real-world workflows.
          </p>
        </section>

        {/* ── 02 EXPERIENCE ── */}
        <section className="py-8 border-b border-[var(--border)] print:border-[#dddddd] grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8">
          <h2 className="md:col-span-3 text-[12px] uppercase tracking-[0.14em] text-[var(--muted)] print:text-[#555555] pt-1">
            02 · Experience
          </h2>
          <div className="md:col-span-9 space-y-6">
            {displayedExperience.map((item) => {
              const bullets =
                item.bullets && item.bullets.length > 0
                  ? item.bullets
                  : item.desc
                  ? [item.desc]
                  : [];

              return (
                <div key={item.id} className="break-inside-avoid">
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                    <h3 className="font-display text-[22px] leading-[1.15] text-[var(--fg)] print:text-[#111111]">
                      {item.title}
                    </h3>
                    <span className="text-[12px] tabular-nums text-[var(--muted)] print:text-[#555555]">
                      {item.year}
                    </span>
                  </div>
                  {(item.subtitle || item.institution) && (
                    <p className="text-[13px] text-[var(--muted)] print:text-[#444444] mt-1">
                      {item.subtitle || item.institution}
                    </p>
                  )}
                  {bullets.length > 0 && (
                    <ul className="mt-2.5 space-y-1.5 text-[14px] leading-[1.68] text-[var(--fg)]/85 print:text-[#222222] list-disc pl-4">
                      {bullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* ── 03 SELECTED PROJECTS ── */}
        <section className="py-8 border-b border-[var(--border)] print:border-[#dddddd] grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8">
          <h2 className="md:col-span-3 text-[12px] uppercase tracking-[0.14em] text-[var(--muted)] print:text-[#555555] pt-1">
            03 · Selected Works
          </h2>
          <div className="md:col-span-9 space-y-5">
            {selectedProjects.map((project) => {
              const link = toSafeExternalUrl(project.projectUrl) || toSafeExternalUrl(project.githubUrl);
              return (
                <div key={project.id} className="break-inside-avoid">
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                    <h3 className="font-display text-[21px] leading-[1.18] text-[var(--fg)] print:text-[#111111]">
                      {link ? (
                        <a
                          href={link}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:italic transition-all"
                        >
                          {project.title}
                        </a>
                      ) : (
                        project.title
                      )}
                    </h3>
                    <span className="text-[12px] text-[var(--muted)] print:text-[#555555]">
                      {project.ownership === "collaborator" ? "Collaborator" : "Owner"}
                      {project.position ? ` · ${project.position}` : ""}
                      {project.category || project.language
                        ? ` · ${project.category || project.language}`
                        : ""}
                    </span>
                  </div>
                  {project.subtitle && (
                    <p className="text-[14px] leading-[1.65] text-[var(--fg)]/80 print:text-[#2b2b2b] mt-1">
                      {project.subtitle}
                    </p>
                  )}
                  {link && (
                    <a
                      href={link}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block text-[12px] text-[var(--muted)] hover:text-[var(--fg)] print:text-[#444444] mt-1 underline underline-offset-4"
                    >
                      {cleanHostLabel(link)}
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* ── 04 TECHNICAL EXPERTISE ── */}
        <section className="py-8 border-b border-[var(--border)] print:border-[#dddddd] grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8">
          <h2 className="md:col-span-3 text-[12px] uppercase tracking-[0.14em] text-[var(--muted)] print:text-[#555555] pt-1">
            04 · Skills
          </h2>
          <div className="md:col-span-9 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
            {skillItems.map((skill) => (
              <div key={skill.id} className="break-inside-avoid">
                <h3 className="font-display text-[19px] leading-[1.2] text-[var(--fg)] print:text-[#111111]">
                  {skill.title}
                </h3>
                {(skill.subtitle || (skill.tags && skill.tags.length > 0)) && (
                  <p className="text-[13px] leading-[1.6] text-[var(--muted)] print:text-[#444444] mt-1">
                    {skill.tags && skill.tags.length > 0
                      ? skill.tags.join(" · ")
                      : skill.subtitle}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* ── 05 EDUCATION ── */}
        <section className="py-8 border-b border-[var(--border)] print:border-[#dddddd] grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8">
          <h2 className="md:col-span-3 text-[12px] uppercase tracking-[0.14em] text-[var(--muted)] print:text-[#555555] pt-1">
            05 · Education
          </h2>
          <div className="md:col-span-9 space-y-5">
            {displayedEducation.map((edu) => (
              <div key={edu.id} className="break-inside-avoid">
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                  <h3 className="font-display text-[21px] leading-[1.18] text-[var(--fg)] print:text-[#111111]">
                    {edu.title}
                  </h3>
                  <span className="text-[12px] tabular-nums text-[var(--muted)] print:text-[#555555]">
                    {edu.year}
                  </span>
                </div>
                {(edu.subtitle || edu.institution) && (
                  <p className="text-[13px] text-[var(--muted)] print:text-[#444444] mt-1">
                    {edu.subtitle || edu.institution}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* ── AFFILIATIONS (Live from affiliates/affiliates.json) ── */}
        {affiliates.length > 0 && (
          <section className="py-8 border-b border-[var(--border)] print:border-[#dddddd] grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8">
            <h2 className="md:col-span-3 text-[12px] uppercase tracking-[0.14em] text-[var(--muted)] print:text-[#555555] pt-1">
              06 · Affiliations
            </h2>
            <div className="md:col-span-9 space-y-5">
              {affiliates.map((aff) => (
                <div key={aff.id} className="break-inside-avoid">
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                    <h3 className="font-display text-[21px] leading-[1.18] text-[var(--fg)] print:text-[#111111]">
                      {aff.position}
                    </h3>
                    <span className="text-[12px] tabular-nums text-[var(--muted)] print:text-[#555555]">
                      {aff.period}
                    </span>
                  </div>
                  <p className="text-[13px] text-[var(--muted)] print:text-[#444444] mt-1">
                    {aff.organization}
                    {aff.location ? ` · ${aff.location}` : ""}
                  </p>
                  {aff.description && (
                    <p className="text-[14px] leading-[1.65] text-[var(--fg)]/80 print:text-[#2b2b2b] mt-1.5">
                      {aff.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── CREDENTIALS ── */}
        {certificates.length > 0 && (
          <section className="pt-8 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8">
            <h2 className="md:col-span-3 text-[12px] uppercase tracking-[0.14em] text-[var(--muted)] print:text-[#555555] pt-1">
              {affiliates.length > 0 ? "07 · Credentials" : "06 · Credentials"}
            </h2>
            <div className="md:col-span-9 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
              {certificates.map((cert) => (
                <div key={cert.id} className="break-inside-avoid">
                  <p className="text-[14px] font-medium leading-[1.4] text-[var(--fg)] print:text-[#111111]">
                    {cert.title}
                  </p>
                  <p className="text-[12px] text-[var(--muted)] print:text-[#555555] mt-0.5">
                    {cert.issuer}
                    {cert.date ? ` · ${cert.date}` : ""}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </article>
    </div>
  );
}
