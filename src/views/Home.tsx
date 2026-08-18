import { useEffect, useState } from "react";
import { PlaylistCard, Section, StationCard, TrackCard } from "../components/Media";
import { CATALOG, PLAYLISTS, RADIO, greeting } from "../data/catalog";
import { trendingAudius } from "../lib/audius";
import { featuredArchive } from "../lib/archive";
import { useStore } from "../state/store";
import type { ArchiveAlbum, Track } from "../types";
import { Cover } from "../components/Cover";

export function Home() {
  const { playIds, recents, go } = useStore();
  const { hello, line } = greeting();
  const featured = PLAYLISTS[0];
  const [archive, setArchive] = useState<ArchiveAlbum[]>([]);
  const [trending, setTrending] = useState<Track[]>([]);

  useEffect(() => {
    let live = true;
    featuredArchive()
      .then((rows) => {
        if (live) setArchive(rows);
      })
      .catch(() => undefined);
    trendingAudius()
      .then((rows) => {
        if (live) setTrending(rows);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  return (
    <div>
      <div className="hero">
        <div className="hero-bg" style={{ backgroundImage: `url(${featured.cover})` }} />
        <div className="hero-copy">
          <div className="kicker">{hello}</div>
          <h1>{featured.title}</h1>
          <p className="lede">
            {line} {featured.description}
          </p>
          <div className="row-actions">
            <button className="btn primary" onClick={() => playIds(featured.trackIds)}>
              Play mix
            </button>
            <button className="btn ghost" onClick={() => go({ name: "playlist", id: featured.id })}>
              Open playlist
            </button>
          </div>
        </div>
      </div>

      {recents.length > 0 && (
        <Section title="Jump back in">
          <div className="scroller">
            {recents.slice(0, 12).map((t) => (
              <TrackCard key={t.id} track={t} context={recents} />
            ))}
          </div>
        </Section>
      )}

      <Section title="Put this on" action="Browse" onAction={() => go({ name: "browse" })}>
        <div className="scroller">
          {PLAYLISTS.map((p) => (
            <PlaylistCard key={p.id} playlist={p} />
          ))}
        </div>
      </Section>

      {trending.length > 0 && (
        <Section title="Trending on Audius">
          <div className="scroller">
            {trending.map((t) => (
              <TrackCard key={t.id} track={t} context={trending} />
            ))}
          </div>
        </Section>
      )}

      <Section title="Live right now" action="All radio" onAction={() => go({ name: "radio" })}>
        <div className="scroller">
          {RADIO.slice(0, 10).map((s) => (
            <StationCard key={s.id} station={s} />
          ))}
        </div>
      </Section>

      <Section title="Royalty-free, actually good">
        <div className="scroller">
          {CATALOG.slice(0, 12).map((t) => (
            <TrackCard key={t.id} track={t} context={CATALOG} />
          ))}
        </div>
      </Section>

      {archive.length > 0 && (
        <Section title="From the Archive">
          <div className="scroller">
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
