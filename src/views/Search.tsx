import { useEffect, useState } from "react";
import { Cover } from "../components/Cover";
import { PlaylistCard, Section, StationCard, TrackList } from "../components/Media";
import { CATALOG, RADIO, searchCatalog, searchPlaylists, searchRadio } from "../data/catalog";
import { searchArchive } from "../lib/archive";
import { searchRadioBrowser } from "../lib/radio";
import { useStore } from "../state/store";
import type { ArchiveAlbum, Track } from "../types";

export function SearchView() {
  const { search, localTracks, playlists, go } = useStore();
  const q = search.trim();
  const songs = q ? searchCatalog(q) : CATALOG.slice(0, 8);
  const lists = q ? searchPlaylists(q) : [];
  const radio = q ? searchRadio(q) : RADIO.slice(0, 6);
  const local = q
    ? localTracks.filter((t) => `${t.title} ${t.artist} ${t.album}`.toLowerCase().includes(q.toLowerCase()))
    : [];
  const yours = q
    ? playlists.filter((p) => p.title.toLowerCase().includes(q.toLowerCase()))
    : [];

  const [archive, setArchive] = useState<ArchiveAlbum[]>([]);
  const [moreRadio, setMoreRadio] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!q) {
      setArchive([]);
      setMoreRadio([]);
      return;
    }
    let live = true;
    setLoading(true);
    const t = window.setTimeout(() => {
      Promise.allSettled([searchArchive(q, 12), searchRadioBrowser(q, 10)]).then(([a, r]) => {
        if (!live) return;
        setArchive(a.status === "fulfilled" ? a.value : []);
        setMoreRadio(r.status === "fulfilled" ? r.value : []);
        setLoading(false);
      });
    }, 320);
    return () => {
      live = false;
      window.clearTimeout(t);
    };
  }, [q]);

  if (!q) {
    return (
      <div>
        <div className="kicker">Search</div>
        <h1 className="page-title">Find something to put on</h1>
        <p className="lede">Tracks from Mixkit, live radio, your files, and the Internet Archive.</p>
        <Section title="Try a station">
          <div className="scroller">
            {RADIO.slice(0, 8).map((s) => (
              <StationCard key={s.id} station={s} />
            ))}
          </div>
        </Section>
        <Section title="Popular free tracks">
          <TrackList tracks={songs} />
        </Section>
      </div>
    );
  }

  const empty =
    !songs.length && !lists.length && !radio.length && !local.length && !yours.length && !archive.length && !moreRadio.length && !loading;

  return (
    <div>
      <div className="kicker">Results</div>
      <h1 className="page-title">“{q}”</h1>
      {loading && <p className="note">Looking through radio and the Archive…</p>}
      {empty && (
        <div className="empty">
          <h3>Nothing matched</h3>
          <p>Try “jazz”, “ambient”, or an artist name. You can also drop your own files onto the app.</p>
        </div>
      )}
      {local.length > 0 && (
        <Section title="Your files">
          <TrackList tracks={local} />
        </Section>
      )}
      {songs.length > 0 && (
        <Section title="Songs">
          <TrackList tracks={songs} />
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
