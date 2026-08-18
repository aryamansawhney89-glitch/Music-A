import type { Track } from "../types";

interface RbStation {
  stationuuid: string;
  name: string;
  url_resolved?: string;
  url?: string;
  favicon?: string;
  tags?: string;
  country?: string;
  bitrate?: number;
  codec?: string;
  homepage?: string;
}

const RB_HOSTS = [
  "https://de2.api.radio-browser.info",
  "https://fi1.api.radio-browser.info",
  "https://de1.api.radio-browser.info",
];

async function rbFetch(path: string): Promise<RbStation[]> {
  let last: Error | undefined;
  for (const host of RB_HOSTS) {
    try {
      const res = await fetch(`${host}${path}`, {
        headers: { "User-Agent": "Musica/1.0", Accept: "application/json" },
      });
      if (!res.ok) throw new Error(String(res.status));
      return (await res.json()) as RbStation[];
    } catch (err) {
      last = err as Error;
    }
  }
  throw last ?? new Error("radio-browser unavailable");
}

function toTrack(s: RbStation): Track | null {
  const url = s.url_resolved || s.url;
  if (!url) return null;
  return {
    id: `rb-${s.stationuuid}`,
    title: (s.name || "Station").trim(),
    artist: s.country || "Live radio",
    album: "Live Radio",
    cover: s.favicon || undefined,
    urls: [url],
    source: "radio",
    live: true,
    license: s.homepage || "Community radio",
    tags: s.tags ? s.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
    genre: s.tags?.split(",")[0],
    description: [s.country, s.codec, s.bitrate ? `${s.bitrate} kbps` : ""]
      .filter(Boolean)
      .join(" · "),
  };
}

export async function searchRadioBrowser(query: string, limit = 24): Promise<Track[]> {
  const q = query.trim();
  const path = q
    ? `/json/stations/search?name=${encodeURIComponent(q)}&limit=${limit}&hidebroken=true&order=clickcount&reverse=true`
    : `/json/stations/topclick/${limit}`;
  const rows = await rbFetch(path);
  return rows.map(toTrack).filter((t): t is Track => Boolean(t));
}
