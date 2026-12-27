import Link from "next/link";
import {
  FolderKanban,
  FileText,
  ArrowUpRight,
  Award,
  Mail,
  Briefcase,
  Users,
  GitBranch,
} from "lucide-react";
import {
  fetchGitHubProjects,
  fetchGitHubCertificates,
  fetchGitHubBlogPosts,
  fetchGitHubExpertise,
  fetchGitHubAffiliates,
} from "@/lib/github";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const [projects, certificates, blogPosts, expertise, affiliates] = await Promise.all([
    fetchGitHubProjects(),
    fetchGitHubCertificates(),
    fetchGitHubBlogPosts(),
    fetchGitHubExpertise(),
    fetchGitHubAffiliates(undefined, true, false),
  ]);

  const cards = [
    {
      num: "01",
      title: "Projects",
      desc: "Manage live GitHub repositories, custom showcase entries, and public visibility.",
      count: String(projects.length).padStart(2, "0"),
      unit: "projects",
      href: "/admin/projects",
      action: "Manage projects",
      icon: FolderKanban,
    },
    {
      num: "02",
      title: "Expertise",
      desc: "Skill pillars, academic milestones, and career trajectory stored in expertise.json.",
      count: String(expertise.length).padStart(2, "0"),
      unit: "entries",
      href: "/admin/expertise",
      action: "Manage expertise",
      icon: Briefcase,
    },
    {
      num: "03",
      title: "Affiliates",
      desc: "Organizational roles, officer positions, and affiliations in affiliates.json.",
      count: String(affiliates.length).padStart(2, "0"),
      unit: "affiliations",
      href: "/admin/affiliates",
      action: "Manage affiliates",
      icon: Users,
    },
    {
      num: "04",
      title: "Credentials",
      desc: "Verified academic honors, diplomas, and industry certificates.",
      count: String(certificates.length).padStart(2, "0"),
      unit: "records",
      href: "/admin/certificates",
      action: "Manage credentials",
      icon: Award,
    },
    {
      num: "05",
      title: "Devlogs",
      desc: "Engineering writeups, project notes, and published articles.",
      count: String(blogPosts.length).padStart(2, "0"),
      unit: "articles",
      href: "/admin/blog",
      action: "Manage devlogs",
      icon: FileText,
    },
    {
      num: "06",
      title: "Messages",
      desc: "Contact form relay routing inquiries directly to your verified Gmail inbox.",
      count: "Live",
      unit: "email relay",
      href: "/admin/messages",
      action: "View relay details",
      icon: Mail,
    },
  ];

  return (
    <div className="flex flex-col gap-10">
      {/* Header */}
      <div className="pb-6 border-b border-[var(--border)] flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-[12px] uppercase tracking-[0.14em] text-[var(--muted)] mb-2">
            Overview
          </p>
          <h1 className="font-display text-[38px] sm:text-[46px] leading-[1.04] tracking-[-0.025em] text-[var(--fg)]">
            Portfolio Workspace
          </h1>
          <p className="text-[14px] text-[var(--muted)] leading-[1.7] max-w-xl mt-2">
            All sections sync directly with{" "}
            <code className="font-mono text-[12px] text-[var(--fg)] bg-[var(--bg-elevated)] px-1.5 py-0.5 border border-[var(--border)]">
              ZAndrie/portfolio-contents
            </code>{" "}
            on GitHub. Every edit commits to <code className="font-mono text-[12px]">main</code>.
          </p>
        </div>

        <a
          href="https://github.com/ZAndrie/portfolio-contents"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[var(--border-strong)] text-[13px] text-[var(--fg)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] hover:border-[var(--inverse-bg)] transition-colors shrink-0 self-start md:self-auto"
        >
          <GitBranch size={14} />
          <span>Open contents repo</span>
          <ArrowUpRight size={14} />
        </a>
      </div>

      {/* Editorial Grid of Workspace Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.num}
              href={card.href}
              className="group border border-[var(--border)] hover:border-[var(--fg)] bg-[var(--bg)] p-7 flex flex-col justify-between transition-colors"
            >
              <div>
                <div className="flex items-center justify-between text-[12px] text-[var(--muted)] mb-6">
                  <span className="font-mono tabular-nums">{card.num}</span>
                  <Icon size={16} strokeWidth={1.6} className="text-[var(--muted)] group-hover:text-[var(--fg)] transition-colors" />
                </div>

                <h2 className="font-display text-[28px] leading-[1.1] tracking-[-0.02em] text-[var(--fg)] group-hover:italic transition-all">
                  {card.title}
                </h2>
                <p className="text-[13px] text-[var(--muted)] leading-[1.65] mt-2.5">
                  {card.desc}
                </p>
              </div>

              <div className="mt-8 pt-5 border-t border-[var(--border)] flex items-baseline justify-between gap-4">
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-[32px] leading-none text-[var(--fg)] tabular-nums">
                    {card.count}
                  </span>
                  <span className="text-[12px] text-[var(--muted)]">{card.unit}</span>
                </div>

                <span className="inline-flex items-center gap-1 text-[12px] text-[var(--fg)] group-hover:translate-x-0.5 transition-transform">
                  <span>{card.action}</span>
                  <ArrowUpRight size={13} />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
