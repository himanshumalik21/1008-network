import Link from "next/link";
import { ArrowRight, BookOpen, Briefcase, Coins, MessageSquare, Settings2, Users } from "lucide-react";
import { pillars, type Post } from "@/lib/community/shared";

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

export function DesignTemplateHome({ initialPosts }: { initialPosts: Post[] }) {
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
              Public community for founders, operators &amp; investors
            </p>
            <h1 id="home-title" className="mt-6 max-w-[17ch] text-[clamp(2.5rem,6.2vw,5rem)] font-bold leading-[1.04] tracking-[-0.055em]">
              Turn industry expertise into{" "}
              <span className="bg-gradient-to-r from-[#4338CA] to-[#006B59] bg-clip-text text-transparent">
                an operating business.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-700 sm:text-lg">
              1008 Network brings together domain founders, co-founders, investors, and execution specialists in one open community to discuss, connect, and build real companies.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/community?auth=signup"
                className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#4338CA] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#3730A3] ${focusRing}`}
              >
                Join the Community <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              <Link
                href="/community"
                className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-[#0A2540] transition-colors hover:bg-slate-50 ${focusRing}`}
              >
                Browse Live Discussions
              </Link>
            </div>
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

      {initialPosts.length > 0 && (
        <section aria-labelledby="live-community-heading" className="mx-auto max-w-7xl px-4 pt-12 sm:px-8 sm:pt-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#4338CA]">Live on 1008 Community</p>
              <h2 id="live-community-heading" className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                Recent Discussions
              </h2>
            </div>
            <Link
              href="/community"
              className={`inline-flex items-center gap-1.5 text-sm font-semibold text-[#4338CA] hover:underline ${focusRing}`}
            >
              Open full discussion board <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {initialPosts.map((post) => {
              const pillarName = pillars.find(p => p.id === post.pillar)?.name ?? post.pillar;
              return (
                <Link
                  key={post.id}
                  href={`/community/post/${post.id}`}
                  className={`flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-[#635BFF] ${focusRing}`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="rounded-md bg-[#EDE9FE] px-2 py-0.5 font-semibold text-[#4338CA]">{pillarName}</span>
                      <span className="font-medium text-slate-500">@{post.username}</span>
                    </div>
                    <h3 className="mt-2.5 line-clamp-2 text-lg font-bold text-[#0A2540]">{post.title}</h3>
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600">{post.body}</p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" /> {post.commentCount} replies
                    </span>
                    <span className="text-[#4338CA]">Read &amp; reply →</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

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

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 md:col-span-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#007F6C]">About 1008 Network</p>
            <h2 className="mt-1 text-xl font-bold">Operational Co-Building, Founder Matching &amp; Community Trust</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Learn about the 1008 Founder Covenant, why we reject upfront agency retainers, and how our Venture Studio model helps domain experts build independent businesses from feasibility to handover.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/about" className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#0A2540] px-4 py-2 text-sm font-semibold text-white hover:bg-[#193F63] ${focusRing}`}>
                Read Company Profile <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/contact" className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#0A2540] hover:bg-slate-50 ${focusRing}`}>
                Contact Us
              </Link>
            </div>
          </div>

          <Link
            href="/knowledge"
            className={`group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 transition-colors hover:border-indigo-300 ${focusRing}`}
          >
            <div>
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-3 text-lg font-bold">Playbooks &amp; Research</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Practical guides on startup validation, co-founder equity, and real business opportunities across India.
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#4338CA]">
              Browse playbooks <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </span>
          </Link>
        </div>
      </section>
    </div>
  );
}
