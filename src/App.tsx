import { useEffect, useRef, useState } from "react";
import { MobileNav, Sidebar, TopBar } from "./components/Chrome";
import { NowPlaying, PlayerBar, QueueDrawer, Toasts } from "./components/Player";
import { StoreProvider, useStore } from "./state/store";
import { AlbumView, PlaylistView } from "./views/Collection";
import { Browse, GenreView } from "./views/Browse";
import { Home } from "./views/Home";
import { Library } from "./views/Library";
import { RadioView } from "./views/Radio";
import { SearchView } from "./views/Search";

function Router() {
  const { view } = useStore();
  switch (view.name) {
    case "home":
      return <Home />;
    case "search":
      return <SearchView />;
    case "browse":
      return <Browse />;
    case "radio":
      return <RadioView />;
    case "library":
      return <Library />;
    case "playlist":
      return <PlaylistView id={view.id} />;
    case "album":
      return <AlbumView id={view.id} />;
    case "genre":
      return <GenreView id={view.id} />;
    default:
      return <Home />;
  }
}

function Keys() {
  const { toggle, next, prev, seek, progress, current, setNowOpen, nowOpen, go, toggleLike } = useStore();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const typing = tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement)?.isContentEditable;
      if (e.key === "/" && !typing) {
        e.preventDefault();
        go({ name: "search" });
        document.querySelector<HTMLInputElement>(".search input")?.focus();
        return;
      }
      if (typing) return;
      if (e.key === " " || e.code === "Space") {
        e.preventDefault();
        toggle();
      } else if (e.key === "ArrowRight") {
        seek(progress + 5);
      } else if (e.key === "ArrowLeft") {
        seek(progress - 5);
      } else if (e.key === "n" || e.key === "N") {
        next();
      } else if (e.key === "p" || e.key === "P") {
        prev();
      } else if (e.key === "f" || e.key === "F") {
        setNowOpen(!nowOpen);
      } else if ((e.key === "l" || e.key === "L") && current) {
        toggleLike(current);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle, next, prev, seek, progress, current, setNowOpen, nowOpen, go, toggleLike]);
  return null;
}

function DropLayer() {
  const { importFiles } = useStore();
  const [over, setOver] = useState(false);
  useEffect(() => {
    let depth = 0;
    const hasFiles = (e: DragEvent) => Boolean(e.dataTransfer?.types.includes("Files"));
    const enter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth += 1;
      setOver(true);
    };
    const overEv = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
    };
    const leave = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setOver(false);
    };
    const drop = (e: DragEvent) => {
      e.preventDefault();
      depth = 0;
      setOver(false);
      if (e.dataTransfer?.files?.length) void importFiles(e.dataTransfer.files);
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragover", overEv);
    window.addEventListener("dragleave", leave);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragover", overEv);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("drop", drop);
    };
  }, [importFiles]);
  if (!over) return null;
  return (
    <div className="drop-mask">
      <div>Drop music to add it to your library</div>
    </div>
  );
}

function YoutubeDock() {
  const { usingYoutube, nowOpen } = useStore();
  const wrapRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap || document.getElementById("yt-dock")) return;
    const host = document.createElement("div");
    host.id = "yt-dock";
    wrap.appendChild(host);
  }, []);
  return (
    <div
      id="yt-dock-wrap"
      ref={wrapRef}
      className={`yt-dock${usingYoutube ? " on" : ""}${nowOpen ? " stage" : ""}`}
    />
  );
}

function Shell() {
  return (
    <div className="app">
      <Sidebar />
      <div className="stage">
        <TopBar />
        <main className="content">
          <Router />
        </main>
      </div>
      <YoutubeDock />
      <PlayerBar />
      <MobileNav />
      <NowPlaying />
      <QueueDrawer />
      <Toasts />
      <DropLayer />
      <Keys />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
