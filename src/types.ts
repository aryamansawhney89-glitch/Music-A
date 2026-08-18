export type RepeatMode = "off" | "all" | "one";

export type TrackSource = "catalog" | "radio" | "archive" | "local" | "song" | "audius";

export type View =
  | { name: "home" }
  | { name: "search"; q?: string }
  | { name: "browse" }
  | { name: "radio" }
  | { name: "library" }
  | { name: "playlist"; id: string }
  | { name: "album"; id: string }
  | { name: "genre"; id: string };

export interface Track {
  id: string;
  title: string;
  artist: string;
  album?: string;
  genre?: string;
  mood?: string;
  duration?: number;
  cover?: string;
  urls: string[];
  source: TrackSource;
  live?: boolean;
  license?: string;
  year?: string;
  description?: string;
  tags?: string[];
  youtubeId?: string;
  youtubeQuery?: string;
  storeUrl?: string;
  preview?: boolean;
  spotifyUri?: string;
}

export interface Playlist {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  cover: string;
  trackIds: string[];
  kind: "editorial" | "user";
  createdAt?: number;
}

export interface ArchiveAlbum {
  identifier: string;
  title: string;
  creator: string;
  year?: string;
  cover: string;
  downloads?: number;
}

export interface Toast {
  id: number;
  message: string;
}
