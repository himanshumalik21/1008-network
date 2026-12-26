import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { HomeCommunityAccess } from "./HomeCommunityAccess";
import { HomeShowcaseSections } from "./HomeShowcaseSections";
import { ArrowRight, Briefcase, Coins, Settings2, Users } from "lucide-react";

const pillarCards = [
  {
    id: "network",
    href: "/community?pillar=network",
    title: "Co-Founders & Talent",
    description:
      "Find technical CTOs, commercial GTM leads, and founding operators, or introduce yourself to active ventures.",
    icon: Users,
    accent: "bg-[#EDE9FE] text-[#5B21B6] dark:bg-indigo-500/20 dark:text-indigo-300",
  },
  {
    id: "capital",
    href: "/community?pillar=capital",
    title: "Funding & Investors",
    description:
      "Discuss fundraising readiness, share business opportunities, and connect with angel investors.",
    icon: Coins,
    accent: "bg-[#FFEDD5] text-[#9A3412] dark:bg-amber-500/20 dark:text-amber-300",
  },
  {
    id: "studio",
    href: "/community?pillar=studio",
    title: "Outsource Operations",
    description:
      "Get practical help setting up software, ERPs, suppliers, SOPs, and day-to-day company operations.",
    icon: Settings2,
    accent: "bg-[#CCFBF1] text-[#115E59] dark:bg-teal-500/20 dark:text-teal-300",
  },
  {
    id: "gigs",
    href: "/community?pillar=gigs",
    title: "Gigs & Sprints",
    description:
      "Scope short 1–4 week execution sprints or connect directly with experienced project specialists.",
    icon: Briefcase,
    accent: "bg-[#DBEAFE] text-[#1E40AF] dark:bg-sky-500/20 dark:text-sky-300",
  },
] as const;

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4338CA]";

export function DesignTemplateHome() {
  return (
    <div className="bg-[#F8FAFC] text-[#0A2540] transition-colors dark:bg-[#090D16] dark:text-slate-100">
      <section
        aria-labelledby="home-title"
        className="relative isolate overflow-hidden border-b border-slate-200 bg-white px-4 pb-12 pt-5 transition-colors dark:border-slate-800/80 dark:bg-[#0B101B] sm:px-6 sm:pb-16 sm:pt-7 lg:px-8 lg:pb-20"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,#EDE9FE,transparent_54%),radial-gradient(ellipse_at_bottom_left,#CCFBF1,transparent_42%)] dark:bg-[radial-gradient(ellipse_at_top_right,rgba(99,91,255,0.18),transparent_54%),radial-gradient(ellipse_at_bottom_left,rgba(0,212,178,0.12),transparent_42%)]"
        />

        {/* Top Utility Strip: Brand Logo & System/Light/Dark Toggle */}
        <div className="mx-auto mb-8 flex max-w-7xl items-center justify-between gap-3 sm:mb-12">
          <div role="img" aria-label="1008 Network" className="min-w-0">
            <Logo size="landing" asLink={false} className="max-sm:[&>span]:text-[28px]" />
          </div>
          <ThemeToggle size="sm" className="shrink-0 sm:hidden" />
          <ThemeToggle size="md" className="hidden shrink-0 sm:inline-flex" />
        </div>

        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-12">
          <div className="min-w-0">
            <h1
              id="home-title"
              className="max-w-[18ch] text-[clamp(2.25rem,6vw,4.75rem)] font-bold leading-[1.06] tracking-[-0.045em]"
            >
              Turn industry expertise into{" "}
              <span className="bg-gradient-to-r from-[#4338CA] to-[#006B59] bg-clip-text text-transparent dark:from-[#818CF8] dark:to-[#2DD4BF]">
                an operating business.
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-700 dark:text-slate-300 sm:mt-6 sm:text-lg">
              1008 Network brings together domain founders, co-founders, investors, and execution specialists in one community to discuss, connect, and build real companies.
            </p>
          </div>

          <HomeCommunityAccess />
        </div>
      </section>

      <section id="pillars" aria-labelledby="pillars-heading" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="max-w-2xl">
          <h2 id="pillars-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">
            Four Community Pillars
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 sm:text-base">
            Jump straight into the topic board where your question, need, or expertise belongs.
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {pillarCards.map(({ id, href, title, description, icon: Icon, accent }) => (
            <Link
              key={id}
              href={href}
              className={`group flex min-w-0 flex-col items-start rounded-2xl border border-slate-200 bg-white p-5 transition-all hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-[#111827] dark:hover:border-indigo-500/50 sm:p-6 ${focusRing}`}
            >
              <span className={`grid h-11 w-11 place-items-center rounded-xl ${accent}`}>
                <Icon aria-hidden="true" className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-lg font-semibold tracking-tight">{title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {description}
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#4338CA] dark:text-indigo-400">
                Open topic{" "}
                <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <HomeShowcaseSections />
    </div>
  );
}
