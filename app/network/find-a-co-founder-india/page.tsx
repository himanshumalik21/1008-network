import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Handshake,
  Scale,
  ShieldCheck,
  TrendingUp,
  Users,
} from "lucide-react";

export default function FindCoFounderIndiaPage() {
  return (
    <div className="pt-12 pb-20 sm:pt-16 bg-[#FDFDFE] min-h-screen">
      {/* 1. Hero Header */}
      <section className="relative py-14 sm:py-20 overflow-hidden border-b border-[#E6E8EB] bg-[#F6F9FC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center space-y-5">
          <div className="inline-flex items-center gap-2 flex-wrap justify-center">
            <span className="text-xs font-mono font-bold text-[#635BFF] bg-[#635BFF]/10 px-3 py-1 rounded-full border border-[#635BFF]/20 flex items-center gap-1.5">
              <Handshake className="h-3.5 w-3.5" />
              1008 Co-Founder Matching Guide
            </span>
            <span className="text-xs font-mono font-semibold text-[#008774] bg-[#00D4B2]/10 px-2.5 py-1 rounded-full border border-[#00D4B2]/20">
              India // Gurgaon • Bengaluru • NCR
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#0A2540] max-w-4xl mx-auto">
            Have the domain vision.{" "}
            <br className="hidden sm:inline" />
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-[#635BFF] via-[#00D4B2] to-[#635BFF]">
              Find your Technical CTO or GTM Co-Founder.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-[#425466] max-w-3xl mx-auto leading-relaxed">
            Connect directly with technical CTOs, commercial GTM heads, and founding operators inside the 1008 Network Community.
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-4 text-xs font-mono text-[#627D98]">
            <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-[#059669]" /> Vetted Operators &amp; CTOs</span>
            <span>•</span>
            <span className="flex items-center gap-1.5"><Scale className="h-4 w-4 text-[#635BFF]" /> Milestone Reverse-Vesting Alignment</span>
            <span>•</span>
            <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-[#008774]" /> Zero Recruitment Agency Markup</span>
          </div>
        </div>
      </section>

      {/* 2. Co-Founder Matching Framework + Community Entry */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div>
              <span className="text-xs font-mono font-bold text-[#635BFF] uppercase tracking-wider">
                Why 1008 Co-Founder Matching Works
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0A2540] mt-1">
                Stop pitching cold on LinkedIn. Discuss and partner inside the community.
              </h2>
              <p className="text-sm text-[#425466] leading-relaxed mt-2">
                Most co-founder pairings fail when equity is split on a handshake without milestone gates or aligned execution ownership.
              </p>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-white border border-[#E6E8EB] flex items-start gap-3">
                <span className="p-2 rounded-lg bg-[#635BFF]/10 text-[#635BFF] shrink-0 mt-0.5"><Code2 className="h-5 w-5" /></span>
                <div>
                  <h3 className="font-bold text-sm text-[#0A2540]">Technical Co-Founder (CTO) Track</h3>
                  <p className="text-xs text-[#425466] leading-relaxed mt-0.5">
                    Senior architects and engineering leads ready to own product architecture, full-stack delivery, and engineering hiring.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white border border-[#E6E8EB] flex items-start gap-3">
                <span className="p-2 rounded-lg bg-[#00D4B2]/10 text-[#008774] shrink-0 mt-0.5"><TrendingUp className="h-5 w-5" /></span>
                <div>
                  <h3 className="font-bold text-sm text-[#0A2540]">Commercial &amp; GTM Co-Founder Track</h3>
                  <p className="text-xs text-[#425466] leading-relaxed mt-0.5">
                    B2B sales directors and growth leaders with industry buyer relationships who open real revenue pipelines.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white border border-[#E6E8EB] flex items-start gap-3">
                <span className="p-2 rounded-lg bg-[#059669]/10 text-[#059669] shrink-0 mt-0.5"><Scale className="h-5 w-5" /></span>
                <div>
                  <h3 className="font-bold text-sm text-[#0A2540]">Milestone Equity &amp; Vesting Protection</h3>
                  <p className="text-xs text-[#425466] leading-relaxed mt-0.5">
                    Discuss roles openly first, then formalize with standard 4-year reverse vesting and milestone agreements.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Community CTA Card (Replaces Legacy Form) */}
          <div className="lg:col-span-5 rounded-2xl border border-[#E6E8EB] bg-white p-6 sm:p-8 shadow-sm space-y-5">
            <div className="w-11 h-11 rounded-xl bg-[#EDE9FE] text-[#4338CA] flex items-center justify-center">
              <Users className="h-5 w-5" />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-bold text-[#0A2540]">Post &amp; Connect in the Community</h3>
              <p className="text-sm text-[#425466] leading-relaxed">
                All co-founder introductions and partner briefs now happen directly inside the 1008 Community platform—so builders can discuss theses, view member profiles, and reply in real time.
              </p>
            </div>
            <div className="space-y-3 pt-1">
              <Link
                href="/community?pillar=network&compose=1"
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] text-white text-sm font-semibold transition-colors"
              >
                Post Co-Founder Search <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/community?pillar=network"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0A2540] text-sm font-semibold transition-colors"
              >
                Browse Active Co-Founder Threads
              </Link>
              <Link
                href="/community/members"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#F6F9FC] hover:bg-[#EEF2F6] text-[#425466] text-xs font-semibold transition-colors"
              >
                Explore Member Directory →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. FAQ Section */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-[#E6E8EB]">
        <div className="text-center mb-8 space-y-2">
          <span className="text-xs font-mono font-bold text-[#635BFF] uppercase tracking-wider">Governance &amp; Alignment</span>
          <h3 className="text-2xl font-bold text-[#0A2540]">Frequently Asked Questions by Founders</h3>
        </div>
        <div className="space-y-4">
          <div className="p-5 rounded-2xl bg-white border border-[#E6E8EB]">
            <h4 className="font-bold text-sm text-[#0A2540] mb-1">How do founders and CTOs connect on 1008 Network?</h4>
            <p className="text-xs text-[#425466] leading-relaxed">
              Sign up for a free community member profile, publish your venture brief under Co-Founders &amp; Talent, and engage directly with operators who comment or share their background.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-white border border-[#E6E8EB]">
            <h4 className="font-bold text-sm text-[#0A2540] mb-1">Are there upfront fees to post a co-founder search?</h4>
            <p className="text-xs text-[#425466] leading-relaxed">
              No. Joining the community and posting under Co-Founders &amp; Talent is completely free for builders.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
