import { InfinityLoader } from "@/components/brand/InfinityLoader";

export default function MemberProfileLoading() {
  return (
    <div data-community-board className="grid min-h-[100dvh] w-full place-items-center bg-[#f6f7fa] px-4 text-[#172442] dark:bg-[#101320] dark:text-[#edf0fa]">
      <InfinityLoader size="lg" layout="center" showLabel label="Loading profile & posts…" />
    </div>
  );
}
