import { InfinityLoader } from "@/components/brand/InfinityLoader";

export default function GlobalLoading() {
  return (
    <div className="grid min-h-[100dvh] w-full place-items-center bg-[#F8FAFC] px-4 text-[#0A2540] dark:bg-[#090D16] dark:text-slate-100">
      <InfinityLoader size="lg" layout="center" showLabel label="Loading 1008 Network…" />
    </div>
  );
}
