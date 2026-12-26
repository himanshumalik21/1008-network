import styles from "./CommunityFeed.module.css";

const faces = ["🦊", "🐙", "🦝", "🐸", "🐧", "🦥", "🐼", "🦦", "🦄", "🐻", "🐨", "🦉", "🐵", "🐹", "🐱", "🦔", "🐲", "🦖", "🦜"];

const largeToneClasses = [
  "bg-[#eeebff] text-[#4932bb] dark:bg-[#302655] dark:text-[#c2b5ff]",
  "bg-[#e6f2eb] text-[#0f6a54] dark:bg-[#23463a] dark:text-[#91e7c2]",
  "bg-[#f9e7d6] text-[#9a3412] dark:bg-[#54382c] dark:text-[#fdba74]",
  "bg-[#deecfa] text-[#1e40af] dark:bg-[#293e58] dark:text-[#93c5fd]",
] as const;

export function CommunityAvatar({
  username,
  official = false,
  size = "md",
}: {
  username: string;
  official?: boolean;
  size?: "md" | "xl";
}) {
  const seed = Array.from(username.toLowerCase()).reduce(
    (hash, char) => (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0,
    0
  );
  const tone = official ? 0 : seed % 4;
  const glyph = official ? "1008" : faces[seed % faces.length];

  if (size === "xl") {
    return (
      <span
        aria-hidden="true"
        className={`inline-grid h-20 w-20 shrink-0 place-items-center rounded-full ring-4 ring-indigo-50 dark:ring-indigo-950/60 ${
          official ? "text-base font-extrabold tracking-tight" : "text-4xl leading-none"
        } ${largeToneClasses[tone]}`}
      >
        {glyph}
      </span>
    );
  }

  return (
    <span aria-hidden="true" className={styles.avatar} data-tone={tone} data-official={official || undefined}>
      {glyph}
    </span>
  );
}
