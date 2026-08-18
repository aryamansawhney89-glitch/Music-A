import { useEffect, useState } from "react";
import { Cover } from "../components/Cover";
import { PlaylistCard, Section, StationCard, TrackList } from "../components/Media";
import { CATALOG, RADIO, searchCatalog, searchPlaylists, searchRadio } from "../data/catalog";
import { searchArchive } from "../lib/archive";
import { searchRadioBrowser } from "../lib/radio";
import { searchSongs } from "../lib/songs";
import { searchYoutubeTracks } from "../lib/youtube";
import { useStore } from "../state/store";
import type { ArchiveAlbum, Track } from "../types";

export function SearchView() {
  const { search, localTracks, playlists, go } = useStore();
  const q = search.trim();
  const catalogHits = q ? searchCatalog(q) : CATALOG.slice(0, 8);
  const lists = q ? searchPlaylists(q) : [];
  const radio = q ? searchRadio(q) : RADIO.slice(0, 6);
  const local = q
    ? localTracks.filter((t) => `${t.title} ${t.artist} ${t.album}`.toLowerCase().includes(q.toLowerCase()))
    : [];
  const yours = q
    ? playlists.filter((p) => p.title.toLowerCase().includes(q.toLowerCase()))
    : [];

  const [songs, setSongs] = useState<Track[]>([]);
  const [archive, setArchive] = useState<ArchiveAlbum[]>([]);
  const [moreRadio, setMoreRadio] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!q) {
      setSongs([]);
      setArchive([]);
      setMoreRadio([]);
      setLoading(false);
      return;
    }
    let live = true;
    setLoading(true);
    setSongs([]);
    const t = window.setTimeout(() => {
      Promise.allSettled([
        searchSongs(q),
        searchArchive(q, 8),
        searchRadioBrowser(q, 8),
      ]).then(async ([songRes, archiveRes, radioRes]) => {
        if (!live) return;
        let found = songRes.status === "fulfilled" ? songRes.value : [];
        if (!found.length) {
          const yt = await searchYoutubeTracks(q).catch(() => [] as Track[]);
          if (!live) return;
          found = yt;
        }
        setSongs(found);
        setArchive(archiveRes.status === "fulfilled" ? archiveRes.value : []);
        setMoreRadio(radioRes.status === "fulfilled" ? radioRes.value : []);
        setLoading(false);
      });
    }, 280);
    return () => {
      live = false;
      window.clearTimeout(t);
    };
  }, [q]);

  if (!q) {
    return (
      <div>
        <div className="kicker">Search</div>
        <h1 className="page-title">Any song you can name</h1>
        <p className="lede">
          Type an artist or title. Connect Spotify Premium for full audio with no video. Without it, you get a 30-second preview or a visible YouTube player.
        </p>
        <Section title="Try a station">
          <div className="scroller">
            {RADIO.slice(0, 8).map((s) => (
              <StationCard key={s.id} station={s} />
            ))}
          </div>
        </Section>
        <Section title="Royalty-free on tap">
          <TrackList tracks={catalogHits} />
        </Section>
      </div>
    );
  }

  const empty =
    !songs.length &&
    !catalogHits.length &&
    !lists.length &&
    !radio.length &&
    !local.length &&
    !yours.length &&
    !archive.length &&
    !moreRadio.length &&
    !loading;

  return (
    <div>
      <div className="kicker">Results</div>
      <h1 className="page-title">“{q}”</h1>
      {loading && <p className="note">Searching the catalog…</p>}
      {empty && (
        <div className="empty">
          <h3>Nothing matched</h3>
          <p>Try the full title plus the artist — “Blinding Lights The Weeknd” works better than a fragment.</p>
        </div>
      )}
      {songs.length > 0 && (
        <Section title="Songs">
          <TrackList tracks={songs} />
        </Section>
      )}
      {local.length > 0 && (
        <Section title="Your files">
          <TrackList tracks={local} />
        </Section>
      )}
      {catalogHits.length > 0 && q && (
        <Section title="In Musica’s free library">
          <TrackList tracks={catalogHits} />
        </Section>
      )}
      {(lists.length > 0 || yours.length > 0) && (
        <Section title="Playlists">
          <div className="grid">
            {lists.concat(yours).map((p) => (
              <PlaylistCard key={p.id} playlist={p} />
            ))}
          </div>
        </Section>
      )}
      {(radio.length > 0 || moreRadio.length > 0) && (
        <Section title="Live radio">
          <div className="grid">
            {radio.concat(moreRadio).map((s) => (
              <StationCard key={s.id} station={s} />
            ))}
          </div>
        </Section>
      )}
      {archive.length > 0 && (
        <Section title="Internet Archive">
          <div className="grid">
            {archive.map((a) => (
              <button key={a.identifier} className="card" onClick={() => go({ name: "album", id: a.identifier })}>
                <div className="cover">
                  <Cover src={a.cover} title={a.title} id={a.identifier} />
                </div>
                <div className="card-title">{a.title}</div>
                <div className="card-sub">{a.creator}</div>
              </button>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}
