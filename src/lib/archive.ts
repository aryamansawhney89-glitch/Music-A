import type { ArchiveAlbum, Track } from "../types";

const SEARCH =
  "https://archive.org/advancedsearch.php";

export async function searchArchive(query: string, rows = 24): Promise<ArchiveAlbum[]> {
  const q = `${query} AND mediatype:(audio)`;
  const url =
    `${SEARCH}?q=${encodeURIComponent(q)}` +
    `&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=year&fl[]=downloads` +
    `&sort[]=downloads desc&rows=${rows}&page=1&output=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Archive search failed");
  const json = await res.json();
  const docs = json?.response?.docs ?? [];
  return docs
    .filter((d: { identifier?: string }) => d.identifier)
    .map((d: { identifier: string; title?: string; creator?: string | string[]; year?: string; downloads?: number }) => ({
      identifier: d.identifier,
      title: d.title || d.identifier,
      creator: Array.isArray(d.creator) ? d.creator[0] : d.creator || "Unknown artist",
      year: d.year,
      cover: `https://archive.org/services/img/${d.identifier}`,
      downloads: d.downloads,
    }));
}

export async function featuredArchive(): Promise<ArchiveAlbum[]> {
  try {
    return await searchArchive("collection:(netlabels OR freemusicarchive)", 16);
  } catch {
    return [];
  }
}

interface IaFile {
  name: string;
  format?: string;
  length?: string;
  size?: string;
}

function scoreFormat(format = ""): number {
  const f = format.toLowerCase();
  if (f.includes("vbr mp3") || f === "mp3") return 100;
  if (f.includes("mp3")) return 90;
  if (f.includes("ogg")) return 70;
  if (f.includes("flac")) return 40;
  if (f.includes("wav") || f.includes("wave")) return 20;
  return 0;
}

function parseLength(length?: string): number | undefined {
  if (!length) return undefined;
  if (/^\d+(\.\d+)?$/.test(length)) return Number(length);
  const parts = length.split(":").map(Number);
  if (parts.some((n) => Number.isNaN(n))) return undefined;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return undefined;
}

export async function loadArchiveAlbum(identifier: string): Promise<{
  title: string;
  creator: string;
  year?: string;
  cover: string;
  description?: string;
  tracks: Track[];
}> {
  const res = await fetch(`https://archive.org/metadata/${identifier}`);
  if (!res.ok) throw new Error("Could not load album");
  const json = await res.json();
  const meta = json.metadata ?? {};
  const title = meta.title || identifier;
  const creator = Array.isArray(meta.creator) ? meta.creator[0] : meta.creator || "Unknown artist";
  const year = meta.year;
  const cover = `https://archive.org/services/img/${identifier}`;
  const files: IaFile[] = json.files ?? [];

  const audio = files
    .filter((f) => scoreFormat(f.format) > 0 && f.name && !f.name.startsWith("_"))
    .sort((a, b) => scoreFormat(b.format) - scoreFormat(a.format));

  const seen = new Set<string>();
  const tracks: Track[] = [];
  for (const file of audio) {
    const stem = file.name.replace(/\.[^.]+$/, "");
    if (seen.has(stem)) continue;
    seen.add(stem);
    const encoded = file.name.split("/").map(encodeURIComponent).join("/");
    tracks.push({
      id: `ia-${identifier}-${stem}`,
      title: stem.replace(/[_]+/g, " "),
      artist: creator,
      album: title,
      year,
      duration: parseLength(file.length),
      cover,
      urls: [
        `https://archive.org/cors/${identifier}/${encoded}`,
        `https://archive.org/download/${identifier}/${encoded}`,
      ],
      source: "archive",
      license: meta.licenseurl || "Internet Archive",
    });
    if (tracks.length >= 40) break;
  }

  return {
    title,
    creator,
    year,
    cover,
    description: typeof meta.description === "string" ? meta.description.replace(/<[^>]+>/g, "") : undefined,
    tracks,
  };
}
