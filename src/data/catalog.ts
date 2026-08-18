import type { Playlist, Track } from "../types";

function mixkit(id: number, slug: string, extra: string[] = []): string[] {
  return [
    `https://assets.mixkit.co/music/preview/mixkit-${slug}.mp3`,
    `https://assets.mixkit.co/music/${id}/${id}.mp3`,
    `https://assets.mixkit.co/music/${id}/${id}-preview.mp3`,
    ...extra,
  ];
}

function song(
  numericId: number,
  slug: string,
  title: string,
  artist: string,
  genre: string,
  duration: number,
  mood?: string,
): Track {
  return {
    id: `mix-${numericId}`,
    title,
    artist,
    album: "Mixkit Free Music",
    genre,
    mood,
    duration,
    urls: mixkit(numericId, slug),
    source: "catalog",
    license: "Mixkit Music Free License",
  };
}

export const CATALOG: Track[] = [
  song(130, "tech-house-vibes-130", "Tech House Vibes", "Alejandro Magaña", "Electronica", 102, "night"),
  song(132, "hazy-after-hours-132", "Hazy After Hours", "Alejandro Magaña", "Electronica", 127, "night"),
  song(135, "sleepy-cat-135", "Sleepy Cat", "Alejandro Magaña", "Downtempo", 119, "focus"),
  song(127, "valley-sunset-127", "Valley Sunset", "Alejandro Magaña", "Ambient", 134, "golden"),
  song(139, "spirit-in-the-woods-139", "Spirit in the Woods", "Alejandro Magaña", "Ambient", 140, "focus"),
  song(623, "deep-urban-623", "Deep Urban", "Eugenio Mininni", "House", 289, "night"),
  song(738, "hip-hop-02-738", "Hip Hop 02", "Lily J", "Hip Hop", 115, "pulse"),
  song(580, "sun-and-his-daughter-580", "Sun and His Daughter", "Eugenio Mininni", "World", 168, "morning"),
  song(443, "serene-view-443", "Serene View", "Arulo", "Chillout", 114, "focus"),
  song(493, "beautiful-dream-493", "Beautiful Dream", "Diego Nava", "Jazz", 97, "sunday"),
  song(371, "cat-walk-371", "Cat Walk", "Arulo", "House", 124, "pulse"),
  song(400, "cbpd-400", "C.B.P.D", "Arulo", "Hip Hop", 99, "night"),
  song(676, "epical-drums-01-676", "Epical Drums 01", "Grigoriy Nuzhny", "Cinematic", 106, "pulse"),
  song(32, "driving-ambition-32", "Driving Ambition", "Ahjay Stelino", "Cinematic", 102, "morning"),
  song(34, "raising-me-higher-34", "Raising Me Higher", "Ahjay Stelino", "Cinematic", 110, "morning"),
  song(46, "getting-ready-46", "Getting Ready", "Ahjay Stelino", "Cinematic", 98, "morning"),
  song(897, "a-very-happy-christmas-897", "A Very Happy Christmas", "Michael Ramir C.", "Folk", 130, "sunday"),
  song(11, "just-kidding-11", "Just Kidding", "Ahjay Stelino", "Folk", 92, "sunday"),
  song(837, "life-is-a-dream-837", "Life is a Dream", "Michael Ramir C.", "Ambient", 148, "golden"),
  song(138, "forest-treasure-138", "Forest Treasure", "Alejandro Magaña", "Ambient", 136, "focus"),
  song(522, "relaxing-in-nature-522", "Relaxing in Nature", "Astrofreq", "Ambient", 150, "focus"),
  song(31, "dreaming-big-31", "Dreaming Big", "Ahjay Stelino", "Cinematic", 104, "morning"),
  song(238, "hollowness-238", "Hollowness", "Eugenio Mininni", "Ambient", 142, "night"),
  song(466, "games-worldbeat-466", "Games Worldbeat", "Bernardo R.", "World", 107, "sunday"),
  song(250, "island-beat-250", "Island Beat", "Arulo", "R&B", 102, "golden"),
  song(51, "sports-highlights-51", "Sports Highlights", "Ahjay Stelino", "Rock", 96, "pulse"),
  song(134, "deep-techno-ambience-134", "Deep Techno Ambience", "Alejandro Magaña", "Techno", 123, "night"),
  song(162, "minimal-techno-01-162", "Minimal Techno 01", "Alejandro Magaña", "Techno", 124, "pulse"),
  song(160, "minimal-emotion-160", "Minimal Emotion", "Alejandro Magaña", "Techno", 120, "night"),
  song(117, "machine-drum-vibes-117", "Machine Drum Vibes", "Alejandro Magaña", "Techno", 132, "pulse"),
  song(133, "dub-techno-groove-133", "Dub Techno Groove", "Alejandro Magaña", "Techno", 102, "night"),
  song(201, "swish-swed-201", "Swish Swed", "Arulo", "Tech House", 144, "pulse"),
  song(123, "slow-trance-morning-123", "Slow Trance Morning", "Alejandro Magaña", "House", 116, "morning"),
  song(1050, "a-love-affair-1050", "A Love Affair", "Michael Ramir C.", "Hip Hop", 106, "sunday"),
  song(677, "epical-drums-02-677", "Epical Drums 02", "Grigoriy Nuzhny", "Cinematic", 123, "pulse"),
  song(331, "bridge-nubbin-331", "Bridge Nubbin", "Ahjay Stelino", "Cinematic", 118, "golden"),
];

export const CATALOG_MAP = Object.fromEntries(CATALOG.map((t) => [t.id, t]));

function soma(
  key: string,
  title: string,
  description: string,
  tags: string[],
): Track {
  return {
    id: `soma-${key}`,
    title,
    artist: "SomaFM",
    album: "Live Radio",
    description,
    cover: `https://somafm.com/img3/${key}-400.jpg`,
    urls: [
      `https://ice4.somafm.com/${key}-128-mp3`,
      `https://ice2.somafm.com/${key}-128-mp3`,
      `https://ice1.somafm.com/${key}-128-mp3`,
      `https://ice6.somafm.com/${key}-128-mp3`,
    ],
    source: "radio",
    live: true,
    license: "Listener-supported radio · somafm.com",
    tags,
    genre: tags[0],
  };
}

export const RADIO: Track[] = [
  soma("groovesalad", "Groove Salad", "A nicely chilled plate of ambient beats and grooves.", ["chill", "downtempo", "ambient"]),
  soma("gsclassic", "Groove Salad Classic", "The classic (early 2000s) version of a nicely chilled plate of ambient/downtempo beats and grooves.", ["chill", "downtempo"]),
  soma("dronezone", "Drone Zone", "Atmospheric textures in beatless space.", ["ambient", "drone", "focus"]),
  soma("deepspaceone", "Deep Space One", "Deep ambient electronic, experimental and space music.", ["ambient", "space"]),
  soma("spacestation", "Space Station Soma", "Tune in, turn on, space out. Spaced-out ambient and mid-tempo electronica.", ["electronica", "space"]),
  soma("lush", "Lush", "Sensuous and mellow female vocals, many with an electronic influence.", ["pop", "electronic", "vocal"]),
  soma("indiepop", "Indie Pop Rocks!", "New and classic favorite indie pop tracks.", ["indie", "pop"]),
  soma("thetrip", "The Trip", "Progressive house / trance. Tip top tunes.", ["house", "trance", "dance"]),
  soma("beatblender", "Beat Blender", "A late night blend of deep-house and downtempo chill.", ["house", "chill"]),
  soma("folkfwd", "Folk Forward", "Indie folk, alt-folk and the occasional folk classics.", ["folk", "indie"]),
  soma("suburbsofgoa", "Suburbs of Goa", "Desi-influenced Asian world beats and beyond.", ["world", "desi"]),
  soma("sonicuniverse", "Sonic Universe", "Transcending the world of jazz with eclectic, avant-garde takes on tradition.", ["jazz", "avant"]),
  soma("defcon", "DEF CON Radio", "Music for Hacking. The DEF CON Year-Round Channel.", ["electronic", "breaks"]),
  soma("metal", "Metal Detector", "From black to doom, prog to sludge, thrash to post, stoner to crossover, punk to industrial.", ["metal"]),
  soma("7soul", "Seven Inch Soul", "Vintage soul tracks from the original 45 RPM vinyl.", ["soul", "vintage"]),
  soma("illstreet", "Illinois Street Lounge", "Classic bachelor pad, playful exotica and vintage music of tomorrow.", ["lounge", "exotica"]),
  soma("u80s", "Underground 80s", "Early 80s UK synthpop and a bit of new wave.", ["80s", "synthpop"]),
  soma("poptron", "PopTron", "Electropop and indie dance rock with sparkle and pop.", ["electropop", "indie"]),
  soma("bootliquor", "Boot Liquor", "Americana, if you have to call it anything.", ["americana", "country"]),
  soma("thistle", "ThistleRadio", "Exploring music from Celtic roots and branches.", ["celtic", "folk"]),
  {
    id: "rp-main",
    title: "Radio Paradise",
    artist: "Radio Paradise",
    album: "Live Radio",
    description: "An eclectic blend of many styles and genres, carefully curated.",
    cover: "/covers/sunday-vinyl.jpg",
    urls: [
      "https://stream.radioparadise.com/aac-320",
      "https://stream.radioparadise.com/mp3-192",
      "https://stream.radioparadise.com/mp3-128",
    ],
    source: "radio",
    live: true,
    license: "Listener-supported radio · radioparadise.com",
    tags: ["eclectic", "rock", "world"],
    genre: "Eclectic",
  },
  {
    id: "kexp",
    title: "KEXP 90.3 FM",
    artist: "KEXP Seattle",
    album: "Live Radio",
    description: "Where the music matters — live from Seattle.",
    cover: "/covers/pulse.jpg",
    urls: [
      "https://kexp-mp3-128.streamguys1.com/kexp128.mp3",
      "https://kexp.streamguys1.com/kexp128.mp3",
    ],
    source: "radio",
    live: true,
    license: "Public radio stream · kexp.org",
    tags: ["indie", "alternative", "live"],
    genre: "Indie",
  },
  {
    id: "fip",
    title: "FIP",
    artist: "Radio France",
    album: "Live Radio",
    description: "Jazz, hip-hop, electronic, world — the legendary French eclectic station.",
    cover: "/covers/after-hours.jpg",
    urls: [
      "https://icecast.radiofrance.fr/fip-hifi.aac",
      "https://icecast.radiofrance.fr/fip-midfi.mp3",
    ],
    source: "radio",
    live: true,
    license: "Radio France public stream",
    tags: ["eclectic", "jazz", "world"],
    genre: "Eclectic",
  },
  {
    id: "ntslive",
    title: "NTS Live 1",
    artist: "NTS",
    album: "Live Radio",
    description: "Infinite music discovery. London and beyond.",
    cover: "/covers/night-drive.jpg",
    urls: [
      "https://stream-relay-geo.ntslive.net/stream",
      "https://stream-mz.ntslive.net/stream",
    ],
    source: "radio",
    live: true,
    license: "NTS public stream · nts.live",
    tags: ["eclectic", "electronic", "global"],
    genre: "Eclectic",
  },
];

export const RADIO_MAP = Object.fromEntries(RADIO.map((t) => [t.id, t]));

export const PLAYLISTS: Playlist[] = [
  {
    id: "night-drive",
    title: "Night Drive",
    subtitle: "Neon, rain, low BPM",
    description: "City lights smeared across the windshield. House, haze, and a little danger.",
    cover: "/covers/night-drive.jpg",
    trackIds: ["mix-132", "mix-130", "mix-623", "mix-371", "mix-400", "mix-134", "mix-133", "mix-238"],
    kind: "editorial",
  },
  {
    id: "morning-light",
    title: "Morning Light",
    subtitle: "Open the windows",
    description: "Coffee steam, dust in a sunbeam, the first good decision of the day.",
    cover: "/covers/morning-light.jpg",
    trackIds: ["mix-580", "mix-34", "mix-46", "mix-31", "mix-32", "mix-123", "mix-11"],
    kind: "editorial",
  },
  {
    id: "deep-focus",
    title: "Deep Focus",
    subtitle: "Heads-down hours",
    description: "Beatless air and soft pulse for the work that needs you quiet.",
    cover: "/covers/deep-focus.jpg",
    trackIds: ["mix-135", "mix-127", "mix-139", "mix-443", "mix-522", "mix-138", "mix-837"],
    kind: "editorial",
  },
  {
    id: "after-hours",
    title: "After Hours",
    subtitle: "The club after the club",
    description: "Amber lamps, a last drink, music that knows your name.",
    cover: "/covers/after-hours.jpg",
    trackIds: ["mix-493", "mix-132", "mix-238", "mix-1050", "mix-400", "mix-160"],
    kind: "editorial",
  },
  {
    id: "golden-hour",
    title: "Golden Hour",
    subtitle: "Long shadows",
    description: "The part of the day that makes everything look expensive.",
    cover: "/covers/golden-hour.jpg",
    trackIds: ["mix-580", "mix-127", "mix-837", "mix-250", "mix-331", "mix-443"],
    kind: "editorial",
  },
  {
    id: "rain-study",
    title: "Rain Study",
    subtitle: "Window, lamp, notebook",
    description: "Soft weather for reading, writing, and staying in.",
    cover: "/covers/rain-study.jpg",
    trackIds: ["mix-135", "mix-139", "mix-127", "mix-138", "mix-522", "mix-238"],
    kind: "editorial",
  },
  {
    id: "pulse",
    title: "Pulse",
    subtitle: "Move a little",
    description: "Kick drums, ambition, and the good kind of restless.",
    cover: "/covers/pulse.jpg",
    trackIds: ["mix-130", "mix-738", "mix-371", "mix-51", "mix-676", "mix-162", "mix-201", "mix-117"],
    kind: "editorial",
  },
  {
    id: "sunday-vinyl",
    title: "Sunday Vinyl",
    subtitle: "Slow and analog",
    description: "Records on walnut. A second cup. No plans that survive the first side.",
    cover: "/covers/sunday-vinyl.jpg",
    trackIds: ["mix-493", "mix-466", "mix-11", "mix-580", "mix-1050", "mix-897", "mix-250"],
    kind: "editorial",
  },
];

export const PLAYLIST_MAP = Object.fromEntries(PLAYLISTS.map((p) => [p.id, p]));

export const GENRES = [
  { id: "electronica", title: "Electronica", color: "#6d5cff" },
  { id: "ambient", title: "Ambient", color: "#3d7a8c" },
  { id: "house", title: "House", color: "#c45c8a" },
  { id: "hip hop", title: "Hip Hop", color: "#d9773a" },
  { id: "jazz", title: "Jazz", color: "#b0892e" },
  { id: "cinematic", title: "Cinematic", color: "#6b7280" },
  { id: "chillout", title: "Chillout", color: "#4f8f7a" },
  { id: "techno", title: "Techno", color: "#7c3aed" },
  { id: "world", title: "World", color: "#c2410c" },
  { id: "folk", title: "Folk", color: "#78855a" },
  { id: "rock", title: "Rock", color: "#9f1239" },
  { id: "r&b", title: "R&B", color: "#9d4edd" },
];

export function tracksByGenre(genre: string): Track[] {
  const g = genre.toLowerCase();
  return CATALOG.filter((t) => (t.genre ?? "").toLowerCase() === g);
}

export function searchCatalog(q: string): Track[] {
  const n = q.trim().toLowerCase();
  if (!n) return [];
  return CATALOG.filter((t) =>
    [t.title, t.artist, t.genre, t.album, t.mood].some((s) => s?.toLowerCase().includes(n)),
  );
}

export function searchRadio(q: string): Track[] {
  const n = q.trim().toLowerCase();
  if (!n) return RADIO;
  return RADIO.filter((t) =>
    [t.title, t.artist, t.description, t.genre, ...(t.tags ?? [])].some((s) =>
      s?.toLowerCase().includes(n),
    ),
  );
}

export function searchPlaylists(q: string): Playlist[] {
  const n = q.trim().toLowerCase();
  if (!n) return [];
  return PLAYLISTS.filter((p) =>
    [p.title, p.subtitle, p.description].some((s) => s?.toLowerCase().includes(n)),
  );
}

export function greeting(now = new Date()): { hello: string; line: string } {
  const h = now.getHours();
  if (h < 5) return { hello: "Still up", line: "The quiet hours have better taste." };
  if (h < 12) return { hello: "Good morning", line: "Slow start. Good taste." };
  if (h < 17) return { hello: "Good afternoon", line: "What is the afternoon for?" };
  if (h < 21) return { hello: "Good evening", line: "The night is a good listener." };
  return { hello: "Good night", line: "One more record before the lights." };
}
