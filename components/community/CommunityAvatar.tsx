import styles from "./CommunityFeed.module.css";

const faces = ["🦊", "🐙", "🦝", "🐸", "🐧", "🦥", "🐼", "🦦", "🦄", "🐻", "🐨", "🦉", "🐵", "🐹", "🐱", "🦔", "🐲", "🦖", "🦜"];

export function CommunityAvatar({ username, official = false }: { username: string; official?: boolean }) {
  const seed = Array.from(username.toLowerCase()).reduce((hash, char) => (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0, 0);
  return (
    <span aria-hidden="true" className={styles.avatar} data-tone={official ? 0 : seed % 4} data-official={official || undefined}>
      {official ? "1008" : faces[seed % faces.length]}
    </span>
  );
}
