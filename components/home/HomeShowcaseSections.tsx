"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Cpu,
  Layers,
  Mail,
  Rocket,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

const studioGates = [
  {
    step: "01",
    shortTitle: "Blueprint & Feasibility",
    title: "De-risk unit economics, architecture & setup",
    summary:
      "Validate real customer demand, map unit margins, and establish the technical, manufacturing, and statutory blueprint before heavy capital burn.",
    deliverables: [
      "Practical financial model & milestone capital plan",
      "Software, supplier & facility architecture roadmap",
      "Company setup, GST, licenses & founder agreements",
    ],
    icon: Compass,
  },
  {
    step: "02",
    shortTitle: "Systems & Supply Chain",
    title: "Build production software, ERPs & supplier rails",
    summary:
      "Move straight from plan to working operations — deploying your core digital stack, automated ledgers, and audited vendor workflows.",
    deliverables: [
      "Production software, APIs & cloud ERP infrastructure",
      "Audited OEM batch manufacturing & vendor contracts",
      "Standard Operating Procedures (SOPs) & clean ledgers",
    ],
    icon: Cpu,
  },
  {
    step: "03",
    shortTitle: "Team & First Revenue",
    title: "Place founding operators & close pilot customers",
    summary:
      "Pair domain expertise with vetted technical CTOs or commercial leads and execute initial B2B pilots to prove repeatable revenue.",
    deliverables: [
      "Technical CTO, engineering & operations lead placement",
      "Brand launch, enterprise pilots & opening revenue",
      "Working capital & invoice discounting readiness",
    ],
    icon: Rocket,
  },
  {
    step: "04",
    shortTitle: "Handover & Independence",
    title: "Transition operations to your independent team",
    summary:
      "Zero vendor lock-in. All created codebases, supplier relationships, and trademarks remain cleanly inside your company entity.",
    deliverables: [
      "Complete assignment of IP, repositories & vendor terms",
      "Day-to-day workflows run by your permanent team",
      "Clean cap table & angel/syndicate introductions",
    ],
    icon: Layers,
  },
] as const;

const identityHighlights = [
  {
    title: "Delhi NCR · Pan-India",
    desc: "Grounded in real operational hubs while serving builders across India.",
  },
  {
    title: "Shared Equity Alignment",
    desc: "Zero monthly consulting retainers — aligned to lasting venture outcomes.",
  },
  {
    title: "Founder-Owned IP",
    desc: "Systems, suppliers, and codebases belong directly to the founding company.",
  },
] as const;

export function HomeShowcaseSections() {
  const [activeGate, setActiveGate] = useState(0);
  const prefersReducedMotion = useReducedMotion();
  const currentGate = studioGates[activeGate];
  const GateIcon = currentGate.icon;

  return (
    <>
      {/* Redesigned About 1008 Network with HD Mascot Avatar */}
      <section
        id="about"
        aria-labelledby="about-heading"
        className="relative overflow-hidden border-t border-slate-200 bg-white px-4 py-14 transition-colors dark:border-slate-800/80 dark:bg-[#0B101B] sm:px-8 sm:py-20"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 -z-0 h-80 w-80 rounded-full bg-[#635BFF]/[0.07] blur-3xl dark:bg-[#635BFF]/15"
        />

        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] lg:gap-14">
          {/* Mascot Showcase Card (RedditInc / Muse inspired) */}
          <motion.div
            initial={prefersReducedMotion ? undefined : { opacity: 0, y: 18 }}
            whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="mx-auto w-full max-w-[400px] lg:mx-0"
          >
            <div className="group relative rounded-[32px] border border-slate-200/90 bg-gradient-to-br from-[#EEF2FF] via-white to-[#CCFBF1]/70 p-3 shadow-xl shadow-indigo-950/[0.06] dark:border-white/10 dark:from-[#19203A] dark:via-[#111827] dark:to-[#0D2B2A] dark:shadow-black/50">
              <div className="relative aspect-square overflow-hidden rounded-[20px] bg-slate-100 dark:bg-slate-900">
                <Image
                  src="/images/home/1008-mascot.jpg"
                  alt="1008 Network mascot avatar wearing a sleek translucent indigo visor and glowing infinity emblem"
                  width={800}
                  height={800}
                  priority={false}
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0A2540]/70 via-[#0A2540]/20 to-transparent"
                />
                <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 rounded-2xl border border-white/25 bg-[#0A2540]/75 px-3.5 py-2.5 text-white backdrop-blur-md">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold tracking-wide text-[#8FF3E0]">
                      1008 BUILDER AVATAR
                    </p>
                    <p className="truncate text-[11px] text-slate-200">
                      Co-founders · Capital · Execution
                    </p>
                  </div>
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15 text-[#8FF3E0]">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Editorial Narrative & Trust Cards */}
          <div className="min-w-0 space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#4338CA] dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                About 1008 Network
              </span>
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
                Delhi NCR · Operating Pan-India
              </span>
            </div>

            <h2
              id="about-heading"
              className="text-3xl font-extrabold tracking-tight text-[#0A2540] dark:text-white sm:text-4xl lg:leading-[1.15]"
            >
              Built for{" "}
              <span className="bg-gradient-to-r from-[#4338CA] to-[#008774] bg-clip-text text-transparent dark:from-[#818CF8] dark:to-[#2DD4BF]">
                completeness
              </span>
              —from first industry insight to a founder-owned business.
            </h2>

            <div className="grid gap-4 text-base leading-relaxed text-slate-700 dark:text-slate-300 sm:grid-cols-2 sm:gap-6">
              <p>
                Based in Delhi NCR and working across India, 1008 Network connects people who know an industry deeply with the co-founders, investors, and execution specialists who can help them build a company in it.
              </p>
              <p>
                In Indian tradition, <strong className="font-semibold text-[#0A2540] dark:text-white">1008</strong> evokes completeness. We chose the name to reflect our commitment to seeing a venture through from the first customer problem to a business its founding team can run independently.
              </p>
            </div>

            <div className="grid gap-3 pt-1 sm:grid-cols-3">
              {identityHighlights.map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-900/70"
                >
                  <p className="text-sm font-bold text-[#0A2540] dark:text-white">{item.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/community"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#4338CA] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#3730A3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4338CA]"
              >
                Explore Community <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              <Link
                href="/community/members"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#0A2540] transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4338CA] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <Users aria-hidden="true" className="h-4 w-4" />
                Browse Members
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Redesigned Venture Studio Section */}
      <section
        id="venture-studio"
        aria-labelledby="venture-studio-heading"
        className="border-t border-slate-200 bg-[#F8FAFC] px-4 py-14 transition-colors dark:border-slate-800/80 dark:bg-[#090D16] sm:px-8 sm:py-20"
      >
        <div className="mx-auto max-w-7xl overflow-hidden rounded-[32px] border border-slate-800/90 bg-[#080E1E] bg-[radial-gradient(ellipse_at_top_right,#2B3471_0%,transparent_55%),radial-gradient(ellipse_at_bottom_left,#0E3A38_0%,transparent_48%)] p-6 text-white shadow-2xl shadow-slate-950/25 sm:p-10 lg:p-12">
          {/* Top Overview + Direct Partnership Card */}
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-start">
            <div className="space-y-4">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#00D4B2]/35 bg-[#00D4B2]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#8FF3E0]">
                1008 Venture Studio · Direct Co-Building Arm
              </span>
              <h2
                id="venture-studio-heading"
                className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[2.6rem] lg:leading-[1.12]"
              >
                Venture Studio: hands-on operational co-building for shared equity.
              </h2>
              <p className="max-w-2xl text-sm font-semibold text-[#8FF3E0] sm:text-base">
                A direct partnership with 1008 Network, separate from the open Community.
              </p>
              <p className="max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                We partner alongside selected founders to validate unit economics, engineer production software and supplier operations, and take the first product or service to market. Studio partnerships align through shared equity and agreed milestones — with zero upfront consulting retainers and full company ownership of IP and systems.
              </p>
            </div>

            <div className="rounded-[24px] border border-white/15 bg-white/[0.06] p-6 backdrop-blur-md">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8FF3E0]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Zero-Retainer Alignment
              </div>
              <h3 className="mt-2 text-xl font-bold text-white">Partner with 1008 Network</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Tell us what you&apos;re building, your industry background, and the operational bottlenecks you want to solve together.
              </p>
              <div className="mt-5 flex flex-col gap-2.5">
                <a
                  href="mailto:join@1008.network?subject=Venture%20Studio%20Partnership"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#0A2540] transition-colors hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
                  <Mail aria-hidden="true" className="h-4 w-4 shrink-0" />
                  Email join@1008.network
                </a>
                <Link
                  href="/contact"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
                  Submit Studio Inquiry <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* 4-Gate Interactive Execution Blueprint */}
          <div className="mt-10 border-t border-white/10 pt-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-300">
                How Studio Co-Building Works — 4 Execution Gates
              </p>
              <span className="text-xs text-slate-400">Select a gate to inspect deliverables</span>
            </div>

            <div
              role="tablist"
              aria-label="Venture Studio execution gates"
              className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4"
            >
              {studioGates.map((gate, idx) => {
                const selected = idx === activeGate;
                return (
                  <button
                    key={gate.step}
                    type="button"
                    role="tab"
                    id={`studio-tab-${gate.step}`}
                    aria-selected={selected}
                    aria-controls={`studio-panel-${gate.step}`}
                    onClick={() => setActiveGate(idx)}
                    className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                      selected
                        ? "border-[#00D4B2]/70 bg-white/[0.12] shadow-lg shadow-black/20"
                        : "border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]"
                    }`}
                  >
                    <span className="font-mono text-xs font-bold text-[#8FF3E0]">
                      GATE {gate.step}
                    </span>
                    <span className="mt-1 text-sm font-bold text-white">
                      {gate.shortTitle}
                    </span>
                  </button>
                );
              })}
            </div>

            <div
              role="tabpanel"
              id={`studio-panel-${currentGate.step}`}
              aria-labelledby={`studio-tab-${currentGate.step}`}
              className="mt-4 grid gap-6 rounded-2xl border border-white/10 bg-white/[0.04] p-5 sm:p-6 lg:grid-cols-[1.1fr_1fr] lg:items-center"
            >
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#8FF3E0]">
                  <GateIcon className="h-4 w-4" aria-hidden="true" />
                  <span>Gate {currentGate.step} · {currentGate.shortTitle}</span>
                </div>
                <h3 className="text-xl font-bold text-white">{currentGate.title}</h3>
                <p className="text-sm leading-relaxed text-slate-300">{currentGate.summary}</p>
              </div>

              <ul className="space-y-2.5">
                {currentGate.deliverables.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-slate-200">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#00D4B2]"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
