import React from "react";
import Link from "next/link";
import { Badge } from "@/components/brand/Badge";
import { Button } from "@/components/ui/Button";
import { StudioSprintTimeline } from "@/components/home/StudioSprintTimeline";
import { PersonaMatrix } from "@/components/home/PersonaMatrix";
import { ComparisonSection } from "@/components/home/ComparisonSection";
import { PillarFAQ } from "@/components/ui/PillarFAQ";
import { studioFaqs } from "@/data/faqs";
import { LinkedInIcon } from "@/components/brand/LinkedInIcon";
import {
  ArrowRight,
  Briefcase,
  Building2,
  Coins,
  Settings2,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

export default function AboutPage() {
  const founderPromises = [
    {
      icon: <Sparkles className="h-5 w-5 text-[#635BFF]" />,
      title: "Zero Upfront Consulting Retainers",
      desc: "We reject monthly agency retainers that drain early runway. Our incentives align through shared equity and milestone upside.",
    },
    {
      icon: <Building2 className="h-5 w-5 text-[#00A389]" />,
      title: "Hands-On Operational Execution",
      desc: "We don't stop at slide decks. We help build production software, audit suppliers, deploy cloud ERPs, and establish operational SOPs.",
    },
    {
      icon: <Users className="h-5 w-5 text-[#059669]" />,
      title: "Co-Founder & Talent Matchmaking",
      desc: "Through our open community, domain founders connect directly with technical CTOs, GTM leaders, and operations managers.",
    },
    {
      icon: <ShieldCheck className="h-5 w-5 text-[#FF7043]" />,
      title: "Venture-Owned IP & Clear Handover",
      desc: "We build founder independence, not vendor lock-in. Venture codebases, trademarks, and contracts belong to your company.",
    },
  ];

  const pillarsSummary = [
    {
      icon: <Users className="h-5 w-5 text-[#5B21B6]" />,
      title: "Co-Founders & Talent",
      desc: "Connect domain founders with technical co-founders, commercial leads, and founding operators.",
      href: "/community?pillar=network",
    },
    {
      icon: <Coins className="h-5 w-5 text-[#9A3412]" />,
      title: "Funding & Investors",
      desc: "Discuss capital readiness, unit economics, and introduce ventures directly to angel investors.",
      href: "/community?pillar=capital",
    },
    {
      icon: <Settings2 className="h-5 w-5 text-[#115E59]" />,
      title: "Outsource Operations",
      desc: "Coordinate production systems, supplier setup, and shared-equity Venture Studio co-building.",
      href: "/community?pillar=studio",
    },
    {
      icon: <Briefcase className="h-5 w-5 text-[#1E40AF]" />,
      title: "Gigs & Sprints",
      desc: "Scope 1–4 week execution sprints and collaborate directly with specialized operators.",
      href: "/community?pillar=gigs",
    },
  ];

  return (
    <div className="pt-28 pb-16 bg-white">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        {/* Header */}
        <div className="space-y-4 text-center">
          <Badge variant="indigo" size="md">About 1008 Network</Badge>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0A2540] font-sans leading-tight">
            Helping builders turn industry expertise into enduring companies.
          </h1>
          <p className="text-base sm:text-lg text-[#425466] max-w-2xl mx-auto leading-relaxed">
            1008 Network is a public founder and operator community in India alongside a hands-on Venture Studio execution arm—connecting domain experts with co-founders, capital partners, outsourced operations, and specialized sprints.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Button href="/community?auth=signup" variant="primary" size="md" rightIcon={<ArrowRight className="h-4 w-4" />}>
              Join the Community
            </Button>
            <Button href="/contact" variant="secondary" size="md">
              Contact Us
            </Button>
          </div>
        </div>

        {/* Four Community Pillars */}
        <div className="space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0A2540]">How 1008 Community Works</h2>
            <p className="text-sm text-[#627D98]">
              Instead of fragmented intake queues, members participate openly across four focused pillars.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {pillarsSummary.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="p-5 rounded-2xl bg-[#F8FAFC] border border-[#E6E8EB] hover:border-[#635BFF] transition-colors space-y-2 block"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="p-2 rounded-xl bg-white border border-[#E2E8F0]">{item.icon}</span>
                    <h3 className="font-bold text-base text-[#0A2540]">{item.title}</h3>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#635BFF]" aria-hidden="true" />
                </div>
                <p className="text-xs sm:text-sm text-[#425466] leading-relaxed">{item.desc}</p>
              </Link>
            ))}
          </div>
        </div>

        {/* The 1008 Founder Covenant */}
        <div className="space-y-6">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0A2540]">The 1008 Network Founder Covenant</h2>
            <p className="text-xs sm:text-sm text-[#627D98]">
              Four principles designed to protect founder runway, accelerate execution, and build real ownership.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {founderPromises.map((p, idx) => (
              <div key={idx} className="p-5 rounded-2xl bg-[#F8FAFC] border border-[#E6E8EB] space-y-2.5 shadow-2xs">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-white border border-[#E2E8F0] shadow-2xs">{p.icon}</div>
                  <h3 className="font-bold text-sm text-[#0A2540]">{p.title}</h3>
                </div>
                <p className="text-xs text-[#425466] leading-relaxed pl-1">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Why 1008? Brand Story */}
        <div id="why-1008" className="rounded-3xl bg-[#0A2540] text-white p-8 sm:p-10 space-y-6 relative overflow-hidden border border-[#1E293B] shadow-xl">
          <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-[#635BFF]/20 via-[#00D4B2]/15 to-transparent blur-[90px] pointer-events-none" />
          <div className="relative z-10 space-y-4">
            <div className="inline-flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-white/10 text-[#00D4B2] text-xs font-mono font-bold uppercase tracking-wider border border-white/15">
                The Brand Story
              </span>
              <span className="text-xs text-[#94A3B8] font-mono">Why 1008?</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white">
              The Meaning Behind <span className="bg-clip-text text-transparent bg-gradient-to-r from-[#635BFF] via-[#00D4B2] to-[#38BDF8]">1008</span>
            </h2>
            <p className="text-sm sm:text-base text-[#CBD5E1] leading-relaxed">
              In Indian tradition and classical mathematics, <strong>108</strong>—and its elevated order <strong>1008</strong>—represents <em>completeness, rigorous discipline, and wholeness</em>. It signifies seeing a commitment through to the end, leaving nothing half-built.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-white/[0.05] border border-white/10 space-y-2">
                <div className="text-2xl font-extrabold text-[#635BFF] font-mono">1</div>
                <div className="text-sm font-bold text-white">The Domain Originator</div>
                <p className="text-xs text-[#94A3B8] leading-relaxed">The singular vision, deep industry knowledge, ambition, and initial spark brought by the founder.</p>
              </div>
              <div className="p-4 rounded-xl bg-white/[0.05] border border-white/10 space-y-2">
                <div className="text-2xl font-extrabold text-[#00D4B2] font-mono">00</div>
                <div className="text-sm font-bold text-white">The Operational Core</div>
                <p className="text-xs text-[#94A3B8] leading-relaxed">The digital software systems and physical ground operations built from scratch with zero shortcuts.</p>
              </div>
              <div className="p-4 rounded-xl bg-white/[0.05] border border-white/10 space-y-2">
                <div className="text-2xl font-extrabold text-[#FF7043] font-mono">8 (∞)</div>
                <div className="text-sm font-bold text-white">Compounding Scale</div>
                <p className="text-xs text-[#94A3B8] leading-relaxed">The multiplier of enduring enterprise value, positive unit cash flows, and long-term founder ownership.</p>
              </div>
            </div>
            <div className="pt-2 text-xs sm:text-sm text-[#94A3B8] border-t border-white/10 italic">
              &ldquo;You bring the 1 (domain expertise and market opportunity). 1008 helps build the 008 (the systems, operations, and compounding scale around it).&rdquo;
            </div>
          </div>
        </div>

        {/* Operational Philosophy */}
        <div className="rounded-2xl bg-[#F6F9FC] border border-[#E6E8EB] p-6 sm:p-8 space-y-3">
          <h2 className="text-xl font-bold text-[#0A2540]">Our Operational Philosophy</h2>
          <p className="text-sm text-[#425466] leading-relaxed">
            The most successful companies are often built by professionals with deep domain expertise—people who know customers, suppliers, and bottlenecks firsthand. Launching requires execution capabilities they may not want to build alone: software architecture, ERPs, supplier contracts, compliance, and initial hiring. 1008 pairs an open founder community with an operational co-building arm.
          </p>
        </div>
      </div>

      {/* Consolidated Venture Studio Execution Model */}
      <div id="venture-studio" className="mt-16 scroll-mt-24">
        <StudioSprintTimeline />
        <PersonaMatrix />
        <ComparisonSection />
        <PillarFAQ
          items={studioFaqs}
          badge="Studio Execution & Equity"
          badgeVariant="indigo"
          title="Venture Studio & Platform FAQs"
          description="How our milestone-based operational build partnership, Day-1 IP assignment, and shared-equity structure work."
        />
      </div>

      {/* Bottom CTAs */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <div className="p-8 rounded-2xl bg-[#F6F9FC] border border-[#E6E8EB] flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center sm:text-left">
            <div className="text-lg font-bold text-[#0A2540]">Ready to connect or discuss a venture thesis?</div>
            <p className="text-xs text-[#627D98]">Join our open discussion board or reach our Delhi NCR team confidentially.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="https://www.linkedin.com/company/1008-network/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#E6E8EB] text-xs font-semibold text-[#0A2540] hover:text-[#0A66C2] transition-all shadow-xs"
            >
              <LinkedInIcon className="h-3.5 w-3.5 text-[#0A66C2]" />
              <span>LinkedIn</span>
            </a>
            <Button href="/community?auth=signup" variant="primary" size="md" rightIcon={<ArrowRight className="h-4 w-4" />}>
              Join Community
            </Button>
            <Button href="/contact" variant="secondary" size="md">
              Contact Us
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
