"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, MessageSquare } from "lucide-react";
import { pillars, type Page, type Pillar, type Post } from "@/lib/community/shared";

export function PillarDiscussions({ pillar }: { pillar: Pillar }) {
  const meta = pillars.find(p => p.id === pillar);
  const [items, setItems] = useState<Post[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/community?pillar=${encodeURIComponent(pillar)}&sort=active&limit=3`, { signal: controller.signal })
      .then(res => (res.ok ? res.json() : null))
      .then((data: Page<Post> | null) => {
        if (!controller.signal.aborted && data?.items?.length) {
          setItems(data.items.slice(0, 3));
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [pillar]);

  if (items.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8" aria-labelledby={`community-${pillar}-heading`}>
      <div className="rounded-3xl border border-[#E6E8EB] bg-[#F8FAFC] p-6 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#635BFF]">1008 Community · {meta?.name}</p>
            <h2 id={`community-${pillar}-heading`} className="mt-1 text-2xl font-bold tracking-tight text-[#0A2540]">
              Recent Public Discussions
            </h2>
          </div>
          <Link
            href={`/community?pillar=${pillar}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4338CA] hover:underline"
          >
            Browse all discussions <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {items.map(post => (
            <Link
              key={post.id}
              href={`/community/post/${post.id}`}
              className="flex flex-col justify-between rounded-2xl border border-[#E6E8EB] bg-white p-5 transition-colors hover:border-[#635BFF]"
            >
              <div>
                <p className="text-xs font-semibold text-[#64748B]">@{post.username}</p>
                <h3 className="mt-1.5 line-clamp-2 text-base font-bold text-[#0A2540]">{post.title}</h3>
                <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#425466]">{post.body}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold text-[#64748B]">
                <span className="inline-flex items-center gap-1">
                  <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" /> {post.commentCount} replies
                </span>
                <span className="text-[#4338CA]">Read thread →</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
