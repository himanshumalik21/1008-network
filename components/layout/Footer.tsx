import React from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { Mail } from "lucide-react";
import { LinkedInIcon } from "@/components/brand/LinkedInIcon";
import { InstagramIcon, FacebookIcon } from "@/components/brand/SocialIcons";

export function Footer() {
  return (
    <footer className="bg-[#F8FAFC] dark:bg-[#0B101B] border-t border-[#E2E8F0] dark:border-slate-800/80 text-[#0A2540] dark:text-slate-100 pt-12 pb-10 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 lg:gap-12 pb-10 border-b border-[#E2E8F0] dark:border-slate-800/80">
          <div className="col-span-2 space-y-3">
            <Logo size="md" />
            <p className="text-sm text-[#475569] dark:text-slate-400 font-medium leading-relaxed max-w-sm">
              A community connecting founders, operators, investors, and specialists across India to build enduring businesses.
            </p>
            <div className="pt-2 flex flex-col gap-2.5 text-xs text-[#64748B] dark:text-slate-400">
              <a
                href="mailto:join@1008.network"
                className="inline-flex items-center gap-2 text-[#475569] dark:text-slate-300 hover:text-[#635BFF] dark:hover:text-[#818CF8] transition-colors font-medium"
              >
                <Mail className="h-3.5 w-3.5 text-[#635BFF] dark:text-[#818CF8]" />
                <span>join@1008.network</span>
              </a>
              <div className="flex items-center gap-3 pt-1">
                <a
                  href="https://www.linkedin.com/company/1008-network/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#475569] dark:text-slate-300 hover:text-[#0A66C2] transition-colors font-medium"
                  title="LinkedIn"
                >
                  <LinkedInIcon className="h-4 w-4 text-[#0A66C2]" />
                  <span>LinkedIn</span>
                </a>
                <span>•</span>
                <a
                  href="https://www.instagram.com/1008_network/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#475569] dark:text-slate-300 hover:text-[#E4405F] transition-colors font-medium"
                  title="Instagram"
                >
                  <InstagramIcon className="h-4 w-4 text-[#E4405F]" />
                  <span>Instagram</span>
                </a>
                <span>•</span>
                <a
                  href="https://www.facebook.com/share/1BpxN8G7VM/?mibextid=wwXIfr"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#475569] dark:text-slate-300 hover:text-[#1877F2] transition-colors font-medium"
                  title="Facebook"
                >
                  <FacebookIcon className="h-4 w-4 text-[#1877F2]" />
                  <span>Facebook</span>
                </a>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs uppercase tracking-wider text-[#0A2540] dark:text-slate-200 font-bold">Community</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/community" className="text-[#64748B] dark:text-slate-400 hover:text-[#635BFF] dark:hover:text-[#818CF8] transition-colors">Discussion feed</Link></li>
              <li><Link href="/community?pillar=network" className="text-[#64748B] dark:text-slate-400 hover:text-[#635BFF] dark:hover:text-[#818CF8] transition-colors">Co-Founders & Talent</Link></li>
              <li><Link href="/community?pillar=capital" className="text-[#64748B] dark:text-slate-400 hover:text-[#635BFF] dark:hover:text-[#818CF8] transition-colors">Funding & Investors</Link></li>
              <li><Link href="/community?pillar=studio" className="text-[#64748B] dark:text-slate-400 hover:text-[#635BFF] dark:hover:text-[#818CF8] transition-colors">Outsource Operations</Link></li>
              <li><Link href="/community?pillar=gigs" className="text-[#64748B] dark:text-slate-400 hover:text-[#635BFF] dark:hover:text-[#818CF8] transition-colors">Gigs & Sprints</Link></li>
              <li><Link href="/community/members" className="text-[#64748B] dark:text-slate-400 hover:text-[#635BFF] dark:hover:text-[#818CF8] transition-colors">Member directory</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs uppercase tracking-wider text-[#0A2540] dark:text-slate-200 font-bold">Company</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/#about" className="text-[#64748B] dark:text-slate-400 hover:text-[#635BFF] dark:hover:text-[#818CF8] transition-colors">About 1008 Network</Link></li>
              <li><Link href="/#venture-studio" className="text-[#64748B] dark:text-slate-400 hover:text-[#635BFF] dark:hover:text-[#818CF8] transition-colors">Venture Studio</Link></li>
              <li><Link href="/contact" className="text-[#64748B] dark:text-slate-400 hover:text-[#635BFF] dark:hover:text-[#818CF8] transition-colors">Contact</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs uppercase tracking-wider text-[#0A2540] dark:text-slate-200 font-bold">Legal</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/privacy" className="text-[#64748B] dark:text-slate-400 hover:text-[#635BFF] dark:hover:text-[#818CF8] transition-colors">Privacy</Link></li>
              <li><Link href="/terms" className="text-[#64748B] dark:text-slate-400 hover:text-[#635BFF] dark:hover:text-[#818CF8] transition-colors">Terms</Link></li>
              <li><Link href="/terms#regulatory-disclaimer" className="text-[#64748B] dark:text-slate-400 hover:text-[#635BFF] dark:hover:text-[#818CF8] transition-colors">Disclaimer</Link></li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#64748B] dark:text-slate-400">
          <div>© {new Date().getFullYear()} 1008 Network (1008.network). All rights reserved.</div>
          <div className="flex w-full sm:w-auto items-center justify-between sm:justify-end gap-4">
            <span>Delhi NCR • Operating Pan-India</span>
            <ThemeToggle size="sm" />
          </div>
        </div>
      </div>
    </footer>
  );
}
