import { useEffect, useState } from "react";
import { Cover } from "../components/Cover";
import { PlaylistCard, Section, StationCard, TrackList } from "../components/Media";
import { CATALOG, RADIO, searchCatalog, searchPlaylists, searchRadio } from "../data/catalog";
import { searchAudius } from "../lib/audius";
import { searchArchive } from "../lib/archive";
import { searchRadioBrowser } from "../lib/radio";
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

  const [freeTracks, setFreeTracks] = useState<Track[]>([]);
  const [archive, setArchive] = useState<ArchiveAlbum[]>([]);
  const [moreRadio, setMoreRadio] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!q) {
      setFreeTracks([]);
      setArchive([]);
      setMoreRadio([]);
      setLoading(false);
      return;
    }
    let live = true;
    setLoading(true);
    setFreeTracks([]);
    const t = window.setTimeout(() => {
      Promise.allSettled([searchAudius(q), searchArchive(q, 8), searchRadioBrowser(q, 8)]).then(
        ([audiusRes, archiveRes, radioRes]) => {
          if (!live) return;
          setFreeTracks(audiusRes.status === "fulfilled" ? audiusRes.value : []);
          setArchive(archiveRes.status === "fulfilled" ? archiveRes.value : []);
          setMoreRadio(radioRes.status === "fulfilled" ? radioRes.value : []);
          setLoading(false);
        },
      );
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
        <h1 className="page-title">Free music, full tracks</h1>
        <p className="lede">
          Search Audius, live radio, and the Internet Archive. No account. Artists who upload here meant for you to
          press play.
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
    !freeTracks.length &&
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
      {loading && <p className="note">Searching free catalogs…</p>}
      {empty && (
        <div className="empty">
          <h3>Nothing free matched</h3>
          <p>
            Chart hits usually aren’t here — those need a licensed service. Try an independent artist, a genre like
            “lofi”, or drop your own files onto the app.
          </p>
        </div>
      )}
      {freeTracks.length > 0 && (
        <Section title="Free full tracks">
          <TrackList tracks={freeTracks} />
        </Section>
      )}
      {local.length > 0 && (
        <Section title="Your files">
          <TrackList tracks={local} />
        </Section>
      )}
      {catalogHits.length > 0 && q && (
        <Section title="In Musica’s library">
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
