import { useState, type ReactNode } from "react";
import { PLAYLISTS } from "../data/catalog";
import { getYoutubeKey, setYoutubeKey } from "../lib/youtube";
import { useStore } from "../state/store";
import { CompassIcon, GearIcon, HomeIcon, LibraryIcon, PlusIcon, RadioIcon, SearchIcon } from "./icons";

export function Sidebar() {
  const { view, go, playlists, createPlaylist } = useStore();
  const item = (name: typeof view.name, label: string, icon: ReactNode) => (
    <button className={`nav-btn ${view.name === name ? "active" : ""}`} onClick={() => go({ name } as never)}>
      {icon}
      {label}
    </button>
  );

  return (
    <aside className="sidebar">
      <div className="brand">
        <img src="/brand/logo.png" alt="" />
        <div className="brand-name">
          mus<em>ica</em>
        </div>
      </div>
      <nav className="nav">
        {item("home", "Home", <HomeIcon />)}
        {item("search", "Search", <SearchIcon />)}
        {item("browse", "Browse", <CompassIcon />)}
        {item("radio", "Radio", <RadioIcon />)}
        {item("library", "Your library", <LibraryIcon />)}
      </nav>
      <div className="side-label">
        Playlists
        <button
          className="icon-btn"
          aria-label="New playlist"
          onClick={() => {
            const p = createPlaylist("Untitled playlist");
            go({ name: "playlist", id: p.id });
          }}
        >
          <PlusIcon size={16} />
        </button>
      </div>
      <div className="side-scroll">
        {PLAYLISTS.map((p) => (
          <button
            key={p.id}
            className={`pl-link ${view.name === "playlist" && view.id === p.id ? "active" : ""}`}
            onClick={() => go({ name: "playlist", id: p.id })}
          >
            {p.title}
          </button>
        ))}
        {playlists.map((p) => (
          <button
            key={p.id}
            className={`pl-link ${view.name === "playlist" && view.id === p.id ? "active" : ""}`}
            onClick={() => go({ name: "playlist", id: p.id })}
          >
            {p.title}
          </button>
        ))}
      </div>
    </aside>
  );
}

export function TopBar() {
  const { search, setSearch, go, view, toast } = useStore();
  const [settings, setSettings] = useState(false);
  const [key, setKey] = useState(getYoutubeKey);
  return (
    <header className="topbar">
      <label className="search">
        <SearchIcon size={18} />
        <input
          value={search}
          placeholder="Search any song or artist…"
          onChange={(e) => {
            setSearch(e.target.value);
            if (view.name !== "search") go({ name: "search" });
          }}
          onFocus={() => {
            if (view.name !== "search") go({ name: "search" });
          }}
        />
      </label>
      <div className="chip">Search any song</div>
      <button className="icon-btn" aria-label="Settings" onClick={() => setSettings(true)}>
        <GearIcon />
      </button>
      {settings && (
        <div className="modal-back" onClick={() => setSettings(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Playback</h3>
            <p className="note">
              Songs play through YouTube’s official player. A free YouTube Data API key makes matches more reliable.
              Without one, Musica still searches public indexes for a video ID — it never rips audio.
            </p>
            <label className="field">
              YouTube Data API key
              <input
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="Optional · AIza…"
                autoComplete="off"
              />
            </label>
            <div className="row-actions">
              <button
                className="btn primary sm"
                onClick={() => {
                  setYoutubeKey(key);
                  setSettings(false);
                  toast(key.trim() ? "Saved YouTube API key" : "Using public search only");
                }}
              >
                Save
              </button>
              <button className="btn ghost sm" onClick={() => setSettings(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

export function MobileNav() {
  const { view, go } = useStore();
  const tabs = [
    { name: "home" as const, label: "Home", icon: <HomeIcon size={18} /> },
    { name: "search" as const, label: "Search", icon: <SearchIcon size={18} /> },
    { name: "radio" as const, label: "Radio", icon: <RadioIcon size={18} /> },
    { name: "library" as const, label: "Library", icon: <LibraryIcon size={18} /> },
  ];
  return (
    <nav className="mobile-nav">
      {tabs.map((t) => (
        <button key={t.name} className={view.name === t.name ? "active" : ""} onClick={() => go({ name: t.name })}>
          {t.icon}
          {t.label}
        </button>
      ))}
    </nav>
  );
}
