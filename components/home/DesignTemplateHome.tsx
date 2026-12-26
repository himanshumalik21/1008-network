import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { ArrowRight, Briefcase, Coins, Settings2, Users } from "lucide-react";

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
            <Link
              href="/community"
              className={`mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#4338CA] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#3730A3] ${focusRing}`}
            >
              Access Community <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>

          <div className="relative mx-auto flex w-full max-w-[460px] flex-col justify-center sm:max-w-[500px] lg:max-w-none">
            <div aria-hidden="true" className="pointer-events-none absolute -inset-3 -z-10 rounded-[36px] bg-gradient-to-tr from-indigo-400/20 via-teal-300/10 to-teal-300/20 blur-2xl" />
            <div className="relative isolate h-[320px] w-full overflow-hidden rounded-[24px] border border-zinc-200 bg-slate-100 shadow-xl sm:h-[380px] sm:rounded-[32px] md:h-[440px] lg:h-[500px]">
              <video
                src="/videos/hero_video.mp4"
                autoPlay
                loop
                muted
                playsInline
                preload="auto"
                aria-label="1008 Network community overview video"
                className="h-full w-full object-cover object-[55%_center]"
              />
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/20 to-transparent" />
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/35 to-transparent" />
            </div>
          </div>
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
        <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-2 lg:gap-8">
          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6 sm:p-8">
            <h2 id="about-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">About 1008 Network</h2>
            <p className="mt-4 leading-relaxed text-slate-700">
              Based in Delhi NCR and working across India, 1008 Network connects people who know an industry with the co-founders, investors, and specialists who can help them build a company in it.
            </p>
            <p className="mt-4 leading-relaxed text-slate-700">
              In Indian tradition, 1008 evokes completeness. We chose the name to reflect our commitment to seeing a venture through from the first customer problem to a business its founding team can run.
            </p>
          </div>

          <div id="venture-studio" className="rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-teal-50 p-6 sm:p-8">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Venture Studio</h2>
            <p className="mt-4 leading-relaxed text-slate-700">
              We work alongside selected founders to validate the business, build the software and supplier operations, and bring the first product or service to market.
            </p>
            <p className="mt-4 leading-relaxed text-slate-700">
              Studio partnerships align incentives through shared equity and agreed milestones, with zero upfront consulting retainers. The venture owns its intellectual property and receives its systems and operating processes at handover.
            </p>
            <Link href="/contact" className={`mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg font-semibold text-[#4338CA] hover:underline ${focusRing}`}>
              Contact us <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
