"use client";

import { useEffect, useState } from "react";
import type { Page, Report } from "@/lib/community/shared";
import { api, errorText } from "./client";
import styles from "./CommunityFeed.module.css";

export function Moderation({ onWebsitePosts }: { onWebsitePosts: () => void }) {
  const [items, setItems] = useState<Report[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [importNotice, setImportNotice] = useState("");

  async function load(cursor?: string, signal?: AbortSignal) {
    setBusy(true);
    setError("");
    try {
      const data = await api<Page<Report>>({ query: { view: "reports", ...(cursor && { cursor }) }, signal });
      setItems(previous => cursor ? [...previous, ...data.items] : data.items);
      setNext(data.next);
    } catch (error) {
      if (!signal?.aborted) setError(errorText(error));
    } finally {
      if (!signal?.aborted) setBusy(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    void load(undefined, controller.signal);
    return () => controller.abort();
  }, []);

  async function resolve(id: string, decision: "dismiss" | "hide" | "suspend") {
    setBusy(true);
    setError("");
    try {
      await api({ payload: { action: "resolveReport", id, decision } });
      await load();
    } catch (error) {
      setError(errorText(error));
      setBusy(false);
    }
  }

  async function importWebsitePosts() {
    setBusy(true);
    setError("");
    setImportNotice("");
    try {
      const { added } = await api<{ added: number }>({ payload: { action: "addWebsitePosts" } });
      setImportNotice(added ? `Added ${added} starter posts to the members-only board.` : "The website starter posts are already on the board.");
      if (added) onWebsitePosts();
    } catch (error) {
      setError(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  return <section className={styles.composer} aria-labelledby="moderation-heading">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 id="moderation-heading" className="text-lg font-bold">Reports to review</h2>
      <button type="button" className={styles.action} disabled={busy} onClick={() => void importWebsitePosts()}>Add website starter posts</button>
    </div>
    {importNotice && <p role="status" className={`mt-3 text-sm ${styles.success}`}>{importNotice}</p>}
    {error && <p role="alert" className={`mt-3 text-sm ${styles.error}`}>{error}</p>}
    {busy && <p role="status" className={`mt-3 text-sm ${styles.muted}`}>Loading reports…</p>}
    {!busy && !error && items.length === 0 && <p className={`mt-3 text-sm ${styles.muted}`}>No open reports.</p>}
    <ul className="mt-3 space-y-3">
      {items.map(report => <li key={report.id} className={`rounded-xl border  p-3 ${styles.line}`}>
        <p className={`text-xs font-semibold ${styles.muted}`}>{report.reason} · {report.target} by @{report.username}</p>
        <p className="mt-1 break-words text-sm font-semibold">{report.title}</p>
        <p className={`mt-1 whitespace-pre-wrap break-words text-sm ${styles.muted}`}>{report.body}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={styles.action} disabled={busy} onClick={() => void resolve(report.id, "dismiss")}>Dismiss</button>
          <button type="button" className={styles.action} disabled={busy} onClick={() => void resolve(report.id, "hide")}>Hide content</button>
          <button type="button" className={styles.action} disabled={busy} onClick={() => {
            if (window.confirm(`Hide this content and suspend @${report.username} for seven days?`)) void resolve(report.id, "suspend");
          }}>Hide and suspend</button>
        </div>
      </li>)}
    </ul>
    {next && <button type="button" className={styles.action} disabled={busy} onClick={() => void load(next)}>More reports</button>}
  </section>;
}
