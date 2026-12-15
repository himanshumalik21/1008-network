import Link from "next/link";
import { ArrowDown, ArrowRight, BookOpen, Briefcase, Coins, Settings2, Users } from "lucide-react";

const pathways = [
  {
    href: "/studio",
    title: "Outsource Operations",
    description: "Set up software, ERP, suppliers, and operating processes with hands-on support. Selected ventures can apply for a shared-equity build partnership.",
    action: "Explore the Venture Studio",
    icon: Settings2,
    accent: "bg-[#CCFBF1] text-[#115E59]",
  },
  {
    href: "/network",
    title: "Co-Founders & Talent",
    description: "Find a co-founder or an operator to lead a key function, or put your experience to work alongside a founder.",
    action: "Find people or join a venture",
    icon: Users,
    accent: "bg-[#EDE9FE] text-[#5B21B6]",
  },
  {
    href: "/capital",
    title: "Funding & Investors",
    description: "Share your traction and funding needs for consideration, or join the network to meet founders building in your sectors.",
    action: "Explore capital introductions",
    icon: Coins,
    accent: "bg-[#FFEDD5] text-[#9A3412]",
  },
  {
    href: "/gigs",
    title: "Gigs & Sprints",
    description: "Scope a paid project with a clear deliverable and a one-to-four-week timeline, or bring your skills to a sprint.",
    action: "Explore project sprints",
    icon: Briefcase,
    accent: "bg-[#DBEAFE] text-[#1E40AF]",
  },
  {
    href: "/knowledge",
    title: "Playbooks & Research",
    description: "Evaluate business opportunities and work through practical guides on validation, unit economics, and starting up in India.",
    action: "Read the playbooks",
    icon: BookOpen,
    accent: "bg-[#F1F5F9] text-[#334155]",
  },
];

const focusRing = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4338CA]";

export function DesignTemplateHome() {
  return (
    <div className="bg-[#F8FAFC] text-[#0A2540]">
      <section
        aria-labelledby="home-title"
        className="relative isolate overflow-hidden border-b border-slate-200 bg-white px-4 pb-12 pt-24 sm:px-8 sm:pb-16 sm:pt-28"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,#EDE9FE,transparent_54%),radial-gradient(ellipse_at_bottom_left,#CCFBF1,transparent_42%)]"
        />
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-12">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#007F6C]" />
              For founders and business owners in India
            </p>
            <h1 id="home-title" className="mt-6 max-w-[17ch] text-[clamp(2.5rem,6.2vw,5.25rem)] font-bold leading-[1.04] tracking-[-0.055em]">
              Turn industry expertise into{" "}
              <span className="bg-gradient-to-r from-[#4338CA] to-[#006B59] bg-clip-text text-transparent">
                an operating business.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-700 sm:text-lg">
              Find the people and capital partners you need, or work with 1008 to set up
              the software, suppliers, and day-to-day operations your business depends on.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/studio"
                className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0A2540] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#193F63] ${focusRing}`}
              >
                Build with 1008 <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              <a
                href="#pathways"
                className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold transition-colors hover:bg-slate-50 ${focusRing}`}
              >
                Explore the pathways <ArrowDown aria-hidden="true" className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div className="relative mx-auto flex w-full max-w-[460px] flex-col justify-center sm:max-w-[500px] lg:max-w-none">
            <div aria-hidden="true" className="pointer-events-none absolute -inset-3 -z-10 rounded-[36px] bg-gradient-to-tr from-indigo-400/20 via-teal-300/10 to-teal-300/20 blur-2xl" />
            <div className="relative isolate h-[340px] w-full overflow-hidden rounded-[24px] border border-zinc-200 bg-zinc-950 shadow-xl sm:h-[400px] sm:rounded-[32px] md:h-[460px] lg:h-[540px] xl:h-[580px]">
              <video
                src="/videos/hero_video.mp4"
                autoPlay
                loop
                muted
                playsInline
                preload="auto"
                aria-label="1008 Network overview video"
                className="h-full w-full object-cover object-[55%_center]"
              />
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/20 to-transparent" />
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/35 to-transparent" />
            </div>
          </div>
        </div>
      </section>

      <section id="pathways" aria-labelledby="pathways-heading" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-12 sm:px-8 sm:py-16">
        <h2 id="pathways-heading" className="text-3xl font-bold tracking-tight sm:text-4xl">What do you need next?</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {pathways.map(({ href, title, description, action, icon: Icon, accent }) => (
            <Link
              key={href}
              href={href}
              className={`group flex min-w-0 flex-col items-start rounded-3xl border border-slate-200 bg-white p-6 transition-colors hover:border-indigo-300 hover:bg-indigo-50/30 lg:col-span-2 lg:[&:nth-child(-n+2)]:col-span-3 motion-safe:transition-[transform,background-color,border-color,box-shadow] motion-safe:hover:-translate-y-1 motion-safe:hover:shadow-md ${focusRing}`}
            >
              <span className={`grid h-12 w-12 place-items-center rounded-xl ${accent}`}>
                <Icon aria-hidden="true" className="h-6 w-6" />
              </span>
              <h3 className="mt-4 text-xl font-semibold tracking-tight">{title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-700">{description}</p>
              <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#4338CA]">
                {action} <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>

        <div className="relative isolate mt-8 flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_right,#EDE9FE,transparent_65%)]" />
          <div>
            <h3 className="text-xl font-semibold tracking-tight">Need help choosing a pathway?</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">Browse discussions and post what you’re building or where you need support.</p>
          </div>
          <Link href="/community" className={`inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0A2540] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#193F63] ${focusRing}`}>
            Explore the community <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8">
          <aside aria-labelledby="studio-overview" className="rounded-[2rem] border border-white/20 bg-[#0A2540] p-6 text-white shadow-xl sm:p-8">
            <p className="text-sm font-semibold text-[#80ECDA]">1008 Venture Studio</p>
            <h2 id="studio-overview" className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
              From feasibility to handover
            </h2>
            <dl className="mt-6 divide-y divide-white/15">
              <div className="grid grid-cols-[5rem_1fr] gap-4 py-4">
                <dt className="font-semibold text-[#80ECDA]">Plan</dt>
                <dd className="text-sm leading-relaxed text-slate-200">Test feasibility and map the people, systems, and suppliers you need.</dd>
              </div>
              <div className="grid grid-cols-[5rem_1fr] gap-4 py-4">
                <dt className="font-semibold text-[#80ECDA]">Build</dt>
                <dd className="text-sm leading-relaxed text-slate-200">Set up core operations, build the tech, and help bring on key hires.</dd>
              </div>
              <div className="grid grid-cols-[5rem_1fr] gap-4 py-4">
                <dt className="font-semibold text-[#80ECDA]">Hand over</dt>
                <dd className="text-sm leading-relaxed text-slate-200">Give your team the systems and documentation to run the business.</dd>
              </div>
            </dl>
            <p className="mt-4 rounded-xl bg-white/10 px-4 py-3 text-sm leading-relaxed text-slate-100">
              Shared-equity partnerships are available for selected ventures.
            </p>
          </aside>
        </div>
      </section>
    </div>
  );
}
