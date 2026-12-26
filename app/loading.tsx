import { InfinityLoader } from "@/components/brand/InfinityLoader";

export default function GlobalLoading() {
  return (
    <div className="grid min-h-[60vh] place-items-center bg-[#F8FAFC] text-[#0A2540] dark:bg-[#090D16] dark:text-slate-100">
      <div className="flex flex-col items-center gap-3">
        <InfinityLoader size="lg" label="Loading 1008 Network" />
      </div>
    </div>
  );
}
