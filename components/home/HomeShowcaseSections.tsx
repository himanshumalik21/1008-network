import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Coins,
  Compass,
  Cpu,
  Layers,
  Mail,
  Rocket,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";

const communityBenefits = [
  {
    audience: "Domain Founders",
    title: "Validate theses & build your founding team",
    description:
      "Turn firsthand customer and supplier insight into a real business by discussing ideas openly and finding aligned CTOs and operators.",
    points: [
      "Share co-founder requirements directly with builders",
      "Stress-test unit economics and launch plans with peers",
    ],
    href: "/community?pillar=network",
    cta: "Find co-founders",
    icon: Users,
    accent: "bg-[#EDE9FE] text-[#5B21B6] dark:bg-indigo-500/20 dark:text-indigo-300",
  },
  {
    audience: "CTOs & Operators",
    title: "Join serious early-stage companies",
    description:
      "Skip cold outreach and agency filters. Read founder briefs, review real domain context, and connect directly with builders.",
    points: [
      "Discover technical and operational leadership roles",
      "Showcase skills and connect via member profiles",
    ],
    href: "/community/members",
    cta: "Explore members",
    icon: UserCheck,
    accent: "bg-[#CCFBF1] text-[#115E59] dark:bg-teal-500/20 dark:text-teal-300",
  },
  {
    audience: "Angels & Capital",
    title: "Meet operators with ground-level traction",
    description:
      "Engage directly with domain-led ventures, evaluate execution progress in discussions, and connect without broker intermediaries.",
    points: [
      "Follow funding readiness and traction updates",
      "Zero placement cuts or intermediary commissions",
    ],
    href: "/community?pillar=capital",
    cta: "Browse capital threads",
    icon: Coins,
    accent: "bg-[#FFEDD5] text-[#9A3412] dark:bg-amber-500/20 dark:text-amber-300",
  },
  {
    audience: "Project Specialists",
    title: "Take on focused 1–4 week execution sprints",
    description:
      "Help companies solve immediate software, ERP, compliance, supplier, or GTM bottlenecks through direct scoped collaborations.",
    points: [
      "Respond to clear, well-scoped operational needs",
      "Build long-term relationships with active founders",
    ],
    href: "/community?pillar=gigs",
    cta: "View sprints & gigs",
    icon: Briefcase,
    accent: "bg-[#DBEAFE] text-[#1E40AF] dark:bg-sky-500/20 dark:text-sky-300",
  },
] as const;

const studioGates = [
  {
    step: "01",
    phase: "Gate 1 · Validate",
    title: "Blueprint & Feasibility",
    summary: "Prove unit economics and plan operations before heavy spend.",
    deliverables: [
      "Practical financial model & margin structure",
      "Software, supplier & facility roadmap",
      "Entity setup, GST & licensing checklist",
    ],
    icon: Compass,
  },
  {
    step: "02",
    phase: "Gate 2 · Build",
    title: "Systems & Supply Chain",
    summary: "Put production software, ERPs, and audited vendors in place.",
    deliverables: [
      "Core software stack & cloud ERP ledgers",
      "OEM batch manufacturing & supplier terms",
      "Standard Operating Procedures (SOPs)",
    ],
    icon: Cpu,
  },
  {
    step: "03",
    phase: "Gate 3 · Launch",
    title: "Team & First Revenue",
    summary: "Bring in key leaders and close opening customer orders.",
    deliverables: [
      "Vetted CTO, engineering & ops leadership",
      "Commercial rollout & enterprise B2B pilots",
      "Working capital & TReDS invoice readiness",
    ],
    icon: Rocket,
  },
  {
    step: "04",
    phase: "Gate 4 · Transfer",
    title: "Handover & Independence",
    summary: "Transition cleanly to your full-time team with zero lock-in.",
    deliverables: [
      "Full company ownership of code & IP",
      "Permanent team running daily workflows",
      "Clean cap table & angel introductions",
    ],
    icon: Layers,
  },
] as const;

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4338CA]";

export function HomeShowcaseSections() {
  return (
    <>
      {/* About 1008 Network — Community Member Benefits (RedditInc-inspired clean editorial grid) */}
      <section
        id="about"
        aria-labelledby="about-heading"
        className="border-t border-slate-200 bg-white px-4 py-12 transition-colors dark:border-slate-800/80 dark:bg-[#0B101B] sm:px-6 sm:py-16 lg:px-8 lg:py-20"
      >
        <div className="mx-auto max-w-7xl space-y-10">
          <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end lg:gap-12">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#4338CA] dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                  About 1008 Network
                </span>
                <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
                  Delhi NCR · Pan-India
                </span>
              </div>
              <h2
                id="about-heading"
                className="mt-4 text-3xl font-bold tracking-tight text-[#0A2540] dark:text-white sm:text-4xl lg:leading-[1.15]"
              >
                Why builders join the 1008 Community.
              </h2>
            </div>

            <div className="space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300 sm:text-base">
              <p>
                Based in Delhi NCR and operating across India, 1008 Network connects people who understand an industry deeply with the co-founders, investors, and specialists who help turn that knowledge into a lasting company.
              </p>
              <p>
                In Indian tradition, <strong className="font-semibold text-[#0A2540] dark:text-white">1008</strong> evokes completeness—reflecting our focus on seeing ventures through from an early problem to an independent, founder-run business.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {communityBenefits.map((benefit) => {
              const Icon = benefit.icon;
              return (
                <div
                  key={benefit.audience}
                  className="flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 transition-colors hover:border-indigo-300 dark:border-slate-800 dark:bg-[#111827] dark:hover:border-indigo-500/50 sm:p-6"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${benefit.accent}`}>
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {benefit.audience}
                      </span>
                    </div>
                    <h3 className="mt-4 text-lg font-bold tracking-tight text-[#0A2540] dark:text-white">
                      {benefit.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {benefit.description}
                    </p>
                    <ul className="mt-4 space-y-2 border-t border-slate-200/80 pt-3.5 dark:border-slate-800">
                      {benefit.points.map((point) => (
                        <li
                          key={point}
                          className="flex items-start gap-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300"
                        >
                          <CheckCircle2
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#007F6C] dark:text-[#2DD4BF]"
                            aria-hidden="true"
                          />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href={benefit.href}
                    className={`mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#4338CA] hover:underline dark:text-indigo-400 ${focusRing}`}
                  >
                    {benefit.cta} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 dark:border-slate-800 dark:bg-[#111827] sm:flex-row sm:items-center sm:p-6">
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#0A2540] dark:text-white sm:text-base">
                Free to join. Built for high-signal founder and operator discussions.
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
                Browse active threads across all four pillars or create your member profile in under a minute.
              </p>
            </div>
            <div className="flex w-full flex-wrap gap-3 sm:w-auto sm:shrink-0">
              <Link
                href="/community?auth=signup"
                className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#4338CA] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#3730A3] sm:flex-initial ${focusRing}`}
              >
                Join Community <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/community"
                className={`inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#0A2540] transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 sm:flex-initial ${focusRing}`}
              >
                Browse Discussions
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Venture Studio — Same Light/Dark Theme as Remaining Sections */}
      <section
        id="venture-studio"
        aria-labelledby="venture-studio-heading"
        className="border-t border-slate-200 bg-[#F8FAFC] px-4 py-12 transition-colors dark:border-slate-800/80 dark:bg-[#090D16] sm:px-6 sm:py-16 lg:px-8 lg:py-20"
      >
        <div className="mx-auto max-w-7xl space-y-10">
          {/* Header Split + Zero-Retainer Partnership Card */}
          <div className="grid gap-8 lg:grid-cols-[1.2fr_minmax(0,25rem)] lg:items-start lg:gap-10">
            <div className="min-w-0 space-y-4">
              <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#007F6C] dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-[#2DD4BF]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                1008 Venture Studio · Direct Co-Building Arm
              </span>
              <h2
                id="venture-studio-heading"
                className="text-3xl font-bold tracking-tight text-[#0A2540] dark:text-white sm:text-4xl"
              >
                Hands-on operational co-building for shared equity.
              </h2>
              <p className="text-sm font-semibold text-[#4338CA] dark:text-indigo-300 sm:text-base">
                A direct partnership with 1008 Network, separate from the open Community.
              </p>
              <p className="max-w-2xl text-sm leading-relaxed text-slate-700 dark:text-slate-300 sm:text-base">
                We work alongside selected founders to validate unit economics, engineer production software and supplier operations, and bring the first product or service to market. Studio partnerships align incentives through shared equity and agreed milestones—with zero upfront consulting retainers and complete company ownership of IP and systems.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#111827] sm:p-6">
              <h3 className="text-lg font-bold text-[#0A2540] dark:text-white">
                Partner with 1008 Venture Studio
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Tell us what you’re building, where the business stands today, and which operational bottlenecks you want to solve together.
              </p>
              <div className="mt-5 flex flex-col gap-2.5">
                <a
                  href="mailto:join@1008.network?subject=Venture%20Studio%20Partnership"
                  className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#4338CA] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#3730A3] ${focusRing}`}
                >
                  <Mail aria-hidden="true" className="h-4 w-4 shrink-0" />
                  Email join@1008.network
                </a>
                <Link
                  href="/contact"
                  className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#0A2540] transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 ${focusRing}`}
                >
                  Submit Studio Inquiry <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* How Studio Co-Building Works — 4 Execution Gates (All 4 visible at a glance) */}
          <div className="space-y-4">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#4338CA] dark:text-indigo-400">
                  How Studio Co-Building Works
                </p>
                <h3 className="mt-1 text-xl font-bold tracking-tight text-[#0A2540] dark:text-white sm:text-2xl">
                  4 Execution Gates — From Feasibility to Independent Handover
                </h3>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
                Milestone-gated progression • Zero vendor lock-in
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {studioGates.map((gate) => {
                const GateIcon = gate.icon;
                return (
                  <div
                    key={gate.step}
                    className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-indigo-300 dark:border-slate-800 dark:bg-[#111827] dark:hover:border-indigo-500/50 sm:p-6"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 rounded-lg bg-[#EDE9FE] px-2.5 py-1 font-mono text-xs font-bold text-[#4338CA] dark:bg-indigo-500/20 dark:text-indigo-300">
                        {gate.phase}
                      </span>
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        <GateIcon className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>

                    <h4 className="mt-4 text-lg font-bold tracking-tight text-[#0A2540] dark:text-white">
                      {gate.title}
                    </h4>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {gate.summary}
                    </p>

                    <ul className="mt-4 space-y-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                      {gate.deliverables.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300"
                        >
                          <CheckCircle2
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#007F6C] dark:text-[#2DD4BF]"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
