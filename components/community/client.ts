export const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#4338CA] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3730A3] disabled:opacity-50";
export const secondary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 disabled:opacity-50";
export const input = "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 placeholder:text-slate-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus-visible:outline-indigo-400";
export const panel = "rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function api<T>(options: { query?: Record<string, string>; payload?: Record<string, unknown>; signal?: AbortSignal }): Promise<T> {
  const path = options.query ? `/api/community?${new URLSearchParams(options.query)}` : "/api/community";
  const response = await fetch(path, {
    signal: options.signal,
    cache: "no-store",
    ...(options.payload && {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(options.payload),
    }),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) throw new ApiError(response.status, body?.error ?? "Could not connect to the community. Try again.");
  return body as T;
}

export const errorText = (error: unknown) => error instanceof Error ? error.message : "Something went wrong. Try again.";
