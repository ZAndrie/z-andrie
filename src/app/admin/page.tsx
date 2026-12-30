import Link from "next/link";
import {
  FolderKanban,
  FileText,
  ArrowUpRight,
  Award,
  Mail,
  Briefcase,
  Users,
} from "lucide-react";
import {
  fetchGitHubProjects,
  fetchGitHubCertificates,
  fetchGitHubBlogPosts,
  fetchGitHubExpertise,
  fetchGitHubAffiliates,
  fetchGitHubMessages,
} from "@/lib/github";

import { requireAdminPage } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  await requireAdminPage();
  const [projects, certificates, blogPosts, expertise, affiliates, messages] = await Promise.all([
    fetchGitHubProjects(undefined, true, true),
    fetchGitHubCertificates(undefined, true),
    fetchGitHubBlogPosts(undefined, true, true),
    fetchGitHubExpertise(undefined, true),
    fetchGitHubAffiliates(undefined, true, false),
    fetchGitHubMessages(undefined, true),
  ]);

  const unreadMessages = messages.filter((m) => m.status === "unread").length;

  const cards = [
    {
      num: "01",
      title: "Projects",
      desc: "Create, edit, reorder, hide, or delete featured work and showcase entries.",
      count: String(projects.length).padStart(2, "0"),
      unit: "projects",
      href: "/admin/projects",
      action: "Manage projects",
      icon: FolderKanban,
    },
    {
      num: "02",
      title: "Expertise",
      desc: "Skills, education, and work experience displayed across your portfolio and resume.",
      count: String(expertise.length).padStart(2, "0"),
      unit: "entries",
      href: "/admin/expertise",
      action: "Manage expertise",
      icon: Briefcase,
    },
    {
      num: "03",
      title: "Affiliates",
      desc: "Organizational roles, positions, and institutional affiliations.",
      count: String(affiliates.length).padStart(2, "0"),
      unit: "affiliations",
      href: "/admin/affiliates",
      action: "Manage affiliates",
      icon: Users,
    },
    {
      num: "04",
      title: "Credentials",
      desc: "Academic honors, diplomas, and verified certificates.",
      count: String(certificates.length).padStart(2, "0"),
      unit: "records",
      href: "/admin/certificates",
      action: "Manage credentials",
      icon: Award,
    },
    {
      num: "05",
      title: "Devlogs",
      desc: "Create, edit, publish, draft, or remove articles and cover images.",
      count: String(blogPosts.length).padStart(2, "0"),
      unit: "articles",
      href: "/admin/blog",
      action: "Manage devlogs",
      icon: FileText,
    },
    {
      num: "06",
      title: "Messages",
      desc: "Contact form inquiries forwarded to Gmail and tracked in your inbox log.",
      count: String(messages.length).padStart(2, "0"),
      unit: unreadMessages > 0 ? `${unreadMessages} unread` : "inquiries",
      href: "/admin/messages",
      action: "Manage inbox",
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
            Full Create, Read, Update, and Delete management for every section of your portfolio
            and resume.
          </p>
        </div>

        <Link
          href="/"
          target="_blank"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[var(--border-strong)] text-[13px] text-[var(--fg)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] hover:border-[var(--inverse-bg)] transition-colors shrink-0 self-start md:self-auto"
        >
          <span>View live portfolio</span>
          <ArrowUpRight size={14} />
        </Link>
      </div>

      {/* Editorial Grid of Workspace Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.num}
              href={card.href}
              className="group rounded-2xl border border-[var(--border)] hover:border-[var(--fg)] bg-[var(--surface)] shadow-[var(--card-shadow)] p-7 flex flex-col justify-between transition-colors"
            >
              <div>
                <div className="flex items-center justify-between text-[12px] text-[var(--muted)] mb-6">
                  <span className="font-mono tabular-nums">{card.num}</span>
                  <Icon
                    size={16}
                    strokeWidth={1.6}
                    className="text-[var(--muted)] group-hover:text-[var(--fg)] transition-colors"
                  />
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
