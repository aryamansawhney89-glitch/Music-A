import { parseFilename } from "./format";

export interface AudioTags {
  title: string;
  artist: string;
  album?: string;
  genre?: string;
  cover?: string;
}

function synchsafe(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] & 0x7f) << 21) |
    ((bytes[offset + 1] & 0x7f) << 14) |
    ((bytes[offset + 2] & 0x7f) << 7) |
    (bytes[offset + 3] & 0x7f)
  );
}

function u32(bytes: Uint8Array, offset: number): number {
  return (
    (bytes[offset] << 24) |
    (bytes[offset + 1] << 16) |
    (bytes[offset + 2] << 8) |
    bytes[offset + 3]
  ) >>> 0;
}

function decodeText(enc: number, data: Uint8Array): string {
  try {
    if (enc === 0) return new TextDecoder("latin1").decode(data).replace(/\0+$/, "").trim();
    if (enc === 1) return new TextDecoder("utf-16").decode(data).replace(/\0+$/, "").trim();
    if (enc === 2) return new TextDecoder("utf-16be").decode(data).replace(/\0+$/, "").trim();
    return new TextDecoder("utf-8").decode(data).replace(/\0+$/, "").trim();
  } catch {
    return new TextDecoder().decode(data).replace(/\0+$/, "").trim();
  }
}

function decodeApic(data: Uint8Array): string | undefined {
  if (data.length < 4) return undefined;
  const enc = data[0];
  let i = 1;
  while (i < data.length && data[i] !== 0) i++;
  const mime = new TextDecoder("latin1").decode(data.slice(1, i)) || "image/jpeg";
  i += 1;
  if (i >= data.length) return undefined;
  i += 1;
  if (enc === 0 || enc === 3) {
    while (i < data.length && data[i] !== 0) i++;
    i += 1;
  } else {
    while (i + 1 < data.length && !(data[i] === 0 && data[i + 1] === 0)) i += 2;
    i += 2;
  }
  const img = data.slice(Math.min(i, data.length));
  if (!img.length) return undefined;
  const blob = new Blob([img], { type: mime.split(";")[0] || "image/jpeg" });
  return URL.createObjectURL(blob);
}

export async function readAudioTags(file: File): Promise<AudioTags> {
  const fallback = parseFilename(file.name);
  const base: AudioTags = {
    title: fallback.title,
    artist: fallback.artist || "You",
  };

  try {
    const head = new Uint8Array(await file.slice(0, 10).arrayBuffer());
    if (head.length < 10 || String.fromCharCode(head[0], head[1], head[2]) !== "ID3") {
      return base;
    }
    const ver = head[3];
    const size = synchsafe(head, 6);
    const tag = new Uint8Array(await file.slice(0, Math.min(10 + size, 2_000_000)).arrayBuffer());
    let offset = 10;
    if (head[5] & 0x40) {
      if (tag.length < 14) return base;
      const ext = ver === 4 ? synchsafe(tag, 10) : u32(tag, 10);
      offset += ext;
    }

    const out = { ...base };
    while (offset + 10 < tag.length) {
      const id = String.fromCharCode(tag[offset], tag[offset + 1], tag[offset + 2], tag[offset + 3]);
      if (!/^[A-Z0-9]{4}$/.test(id)) break;
      const frameSize = ver === 4 ? synchsafe(tag, offset + 4) : u32(tag, offset + 4);
      const dataStart = offset + 10;
      const dataEnd = dataStart + frameSize;
      if (frameSize <= 0 || dataEnd > tag.length) break;
      const data = tag.slice(dataStart, dataEnd);

      if (id === "TIT2" && data.length > 1) out.title = decodeText(data[0], data.slice(1)) || out.title;
      if (id === "TPE1" && data.length > 1) out.artist = decodeText(data[0], data.slice(1)) || out.artist;
      if (id === "TALB" && data.length > 1) out.album = decodeText(data[0], data.slice(1));
      if (id === "TCON" && data.length > 1) out.genre = decodeText(data[0], data.slice(1));
      if (id === "APIC" && !out.cover) out.cover = decodeApic(data);

      offset = dataEnd;
    }
    return out;
  } catch {
    return base;
  }
}

export function readDuration(file: File): Promise<number | undefined> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    const done = (value?: number) => {
      URL.revokeObjectURL(url);
      resolve(value);
    };
    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      const d = audio.duration;
      done(Number.isFinite(d) ? d : undefined);
    };
    audio.onerror = () => done(undefined);
    setTimeout(() => done(undefined), 8000);
    audio.src = url;
  });
}
