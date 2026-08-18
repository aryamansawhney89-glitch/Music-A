import { coverStyle } from "../lib/format";
import type { Track } from "../types";

export function Cover({
  src,
  title,
  id,
  className = "",
}: {
  src?: string;
  title?: string;
  id?: string;
  className?: string;
}) {
  const letter = (title || "M").trim().charAt(0).toUpperCase();
  const fallback = (
    <div className={`cover-gen ${className}`.trim()} style={coverStyle(id || title || "m")}>
      <span>{letter}</span>
    </div>
  );
  if (!src) return fallback;
  return (
    <div className={`cover-gen ${className}`.trim()} style={{ background: "#1a1a22" }}>
      <img
        src={src}
        alt=""
        onError={(e) => {
          const img = e.currentTarget;
          img.style.display = "none";
          const parent = img.parentElement;
          if (parent && !parent.querySelector("[data-fallback]")) {
            const mark = document.createElement("span");
            mark.dataset.fallback = "1";
            mark.textContent = letter;
            parent.appendChild(mark);
            Object.assign(parent.style, coverStyle(id || title || "m"));
          }
        }}
      />
    </div>
  );
}

export function TrackCover({ track, className }: { track: Track; className?: string }) {
  return <Cover src={track.cover} title={track.title} id={track.id} className={className} />;
}
