import { useMemo, useState, type ReactNode } from "react";
import { PLAYLISTS } from "../data/catalog";
import {
  beginSpotifyLogin,
  getSpotifyClientId,
  logoutSpotify,
  redirectUri,
  setSpotifyClientId,
} from "../lib/spotify";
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
  const { search, setSearch, go, view, toast, spotifyReady, spotifyPremium, spotifyName, refreshSpotify } = useStore();
  const [settings, setSettings] = useState(false);
  const [clientId, setClientId] = useState(getSpotifyClientId);
  const redirect = useMemo(() => (typeof window === "undefined" ? "" : redirectUri()), [settings]);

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
      <button className={`chip ${spotifyPremium ? "ok" : ""}`} onClick={() => setSettings(true)}>
        {spotifyPremium ? `Spotify · ${spotifyName || "Premium"}` : "Connect Spotify for full audio"}
      </button>
      <button className="icon-btn" aria-label="Settings" onClick={() => setSettings(true)}>
        <GearIcon />
      </button>
      {settings && (
        <div className="modal-back" onClick={() => setSettings(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Full audio</h3>
            <p className="note">
              Commercial songs can’t be ripped as hidden MP3s. Connect{" "}
              <strong>Spotify Premium</strong> and Musica plays the official audio stream — no video.
            </p>
            <ol className="steps">
              <li>
                Create an app at{" "}
                <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noreferrer">
                  developer.spotify.com/dashboard
                </a>
              </li>
              <li>
                Add this Redirect URI exactly:
                <code className="uri">{redirect}</code>
              </li>
              <li>Paste the Client ID, save, then connect.</li>
            </ol>
            <label className="field">
              Spotify Client ID
              <input
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                placeholder="From your Spotify dashboard"
                autoComplete="off"
              />
            </label>
            {spotifyReady && (
              <p className="note">
                Signed in as {spotifyName || "Spotify"}
                {spotifyPremium ? " · Premium" : " · Free accounts only get previews"}
              </p>
            )}
            <div className="row-actions">
              <button
                className="btn primary sm"
                onClick={() => {
                  setSpotifyClientId(clientId);
                  void beginSpotifyLogin().catch((err: Error) => toast(err.message));
                }}
              >
                {spotifyReady ? "Reconnect" : "Connect Spotify"}
              </button>
              {spotifyReady && (
                <button
                  className="btn ghost sm"
                  onClick={() => {
                    logoutSpotify();
                    void refreshSpotify();
                    toast("Disconnected Spotify");
                  }}
                >
                  Disconnect
                </button>
              )}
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
