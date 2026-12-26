import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { HomeCommunityAccess } from "./HomeCommunityAccess";
import { ArrowRight, Briefcase, Coins, Mail, Settings2, Users } from "lucide-react";

const pillarCards = [
  {
    id: "network",
    href: "/community?pillar=network",
    title: "Co-Founders & Talent",
    description: "Find technical CTOs, commercial GTM leads, and founding operators, or introduce yourself to active ventures.",
    icon: Users,
    accent: "bg-[#EDE9FE] text-[#5B21B6]",
  },
  {
    id: "capital",
    href: "/community?pillar=capital",
    title: "Funding & Investors",
    description: "Discuss fundraising readiness, share business opportunities, and connect with angel investors.",
    icon: Coins,
    accent: "bg-[#FFEDD5] text-[#9A3412]",
  },
  {
    id: "studio",
    href: "/community?pillar=studio",
    title: "Outsource Operations",
    description: "Get practical help setting up software, ERPs, suppliers, SOPs, and day-to-day company operations.",
    icon: Settings2,
    accent: "bg-[#CCFBF1] text-[#115E59]",
  },
  {
    id: "gigs",
    href: "/community?pillar=gigs",
    title: "Gigs & Sprints",
    description: "Scope short 1–4 week execution sprints or connect directly with experienced project specialists.",
    icon: Briefcase,
    accent: "bg-[#DBEAFE] text-[#1E40AF]",
  },
] as const;

const focusRing = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4338CA]";

export function DesignTemplateHome() {
  return (
    <div className="bg-[#F8FAFC] text-[#0A2540]">
      <section
        aria-labelledby="home-title"
        className="relative isolate overflow-hidden border-b border-slate-200 bg-white px-4 py-12 sm:px-8 sm:py-16 lg:py-20"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,#EDE9FE,transparent_54%),radial-gradient(ellipse_at_bottom_left,#CCFBF1,transparent_42%)]"
        />
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-12">
          <div>
            <div role="img" aria-label="1008 Network">
              <Logo size="landing" asLink={false} />
            </div>
            <h1 id="home-title" className="mt-6 max-w-[17ch] text-[clamp(2.5rem,6.2vw,5rem)] font-bold leading-[1.04] tracking-[-0.055em]">
              Turn industry expertise into{" "}
              <span className="bg-gradient-to-r from-[#4338CA] to-[#006B59] bg-clip-text text-transparent">
                an operating business.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-700 sm:text-lg">
              1008 Network brings together domain founders, co-founders, investors, and execution specialists in one community to discuss, connect, and build real companies.
            </p>
          </div>

          <HomeCommunityAccess />
        </div>
      </section>

      <section id="pillars" aria-labelledby="pillars-heading" className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
        <div className="max-w-2xl">
          <h2 id="pillars-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">Four Community Pillars</h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            Jump straight into the topic board where your question, need, or expertise belongs.
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {pillarCards.map(({ id, href, title, description, icon: Icon, accent }) => (
            <Link
              key={id}
              href={href}
              className={`group flex min-w-0 flex-col items-start rounded-2xl border border-slate-200 bg-white p-6 transition-all hover:border-indigo-300 hover:shadow-md ${focusRing}`}
            >
              <span className={`grid h-11 w-11 place-items-center rounded-xl ${accent}`}>
                <Icon aria-hidden="true" className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-lg font-semibold tracking-tight">{title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{description}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#4338CA]">
                Open topic <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section id="about" aria-labelledby="about-heading" className="border-t border-slate-200 bg-white px-4 py-12 sm:px-8 sm:py-16">
        <div className="mx-auto max-w-7xl">
          <h2 id="about-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">About 1008 Network</h2>
          <div className="mt-4 grid max-w-5xl gap-4 leading-relaxed text-slate-700 md:grid-cols-2 md:gap-8">
            <p>
              Based in Delhi NCR and working across India, 1008 Network connects people who know an industry with the co-founders, investors, and specialists who can help them build a company in it.
            </p>
            <p>
              In Indian tradition, 1008 evokes completeness. We chose the name to reflect our commitment to seeing a venture through from the first customer problem to a business its founding team can run.
            </p>
          </div>
        </div>
      </section>

      <section id="venture-studio" aria-labelledby="venture-studio-heading" className="border-t border-slate-200 bg-white px-4 py-12 sm:px-8 sm:py-16">
        <div className="mx-auto grid max-w-7xl gap-8 rounded-3xl bg-[#0A2540] bg-[radial-gradient(ellipse_at_top_right,#2B3471,transparent_60%)] p-6 text-white sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-center">
          <div>
            <h2 id="venture-studio-heading" className="text-3xl font-bold tracking-tight sm:text-4xl">Venture Studio</h2>
            <p className="mt-3 max-w-2xl font-semibold text-[#8FF3E0]">
              A direct partnership with 1008 Network, separate from the Community.
            </p>
            <p className="mt-4 max-w-2xl leading-relaxed text-slate-200">
              We work alongside selected founders to validate the business, build the software and supplier operations, and bring the first product or service to market.
            </p>
            <p className="mt-4 max-w-2xl leading-relaxed text-slate-200">
              Studio partnerships align incentives through shared equity and agreed milestones, with zero upfront consulting retainers. The venture owns its intellectual property and receives its systems and operating processes at handover.
            </p>
          </div>

          <div className="rounded-2xl border border-white/20 bg-white/10 p-5 sm:p-6">
            <h3 className="text-xl font-bold">Partner with 1008 Network</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">
              Tell us what you’re building, where you are today, and what you’d like to build with us.
            </p>
            <a
              href="mailto:join@1008.network?subject=Venture%20Studio%20Partnership"
              className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[#0A2540] transition-colors hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              <Mail aria-hidden="true" className="h-4 w-4 shrink-0" />
              Email join@1008.network
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
