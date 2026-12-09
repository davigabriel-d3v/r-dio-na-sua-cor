import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { Moon, Sun, Play, Pause, Radio, Heart } from "lucide-react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { PushNotificationOptIn } from "@/components/RadioPushNotifications";
import { recordRadioPresence, fetchRadioSiteStatus, fetchFakeBugStatus } from "@/lib/radio-supabase";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link to="/" className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  const errorMessage = error instanceof Error ? error.message : String(error);
  const isChunkLoadError = /failed to fetch dynamically imported module|importing a module script failed|loading chunk [\\w-]+ failed/i.test(errorMessage);

  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  // Após uma publicação, uma aba pode manter o HTML antigo apontando para
  // um arquivo JS que já não existe. Faz uma única recarga automática para
  // buscar o HTML e os nomes de arquivos da versão atual, sem criar loop.
  useEffect(() => {
    if (!isChunkLoadError || typeof window === "undefined") return;
    const retryKey = "radio-admin-chunk-reload";
    try {
      if (window.sessionStorage.getItem(retryKey) !== "1") {
        window.sessionStorage.setItem(retryKey, "1");
        window.location.reload();
      }
    } catch {
      // Se o armazenamento estiver bloqueado, mantém a tela de erro e permite recarga manual.
    }
  }, [isChunkLoadError]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">This page didn't load</h1>
        <p className="mt-2 text-sm text-muted-foreground">Something went wrong on our end. You can try refreshing or head back home.</p>
        <details className="mt-4 rounded-lg border border-border bg-card p-3 text-left">
          <summary className="cursor-pointer text-xs font-semibold text-muted-foreground">Technical details</summary>
          <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-words text-xs text-foreground">{error instanceof Error ? error.message : String(error)}</pre>
        </details>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button onClick={() => { router.invalidate(); reset(); }} className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">Try again</button>
          <a href="/" className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent">Go home</a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Archivo+Black&family=Nunito+Sans:wght@400;600;700&display=swap" },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "apple-touch-icon", type: "image/png", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/manifest.json" },
      { name: "theme-color", content: "#f97316" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head><HeadContent /></head>
      <body>{children}<Scripts /></body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  // A aplicação chegou a montar com sucesso; limpa a trava da tentativa de recuperação.
  useEffect(() => {
    try { window.sessionStorage.removeItem("radio-admin-chunk-reload"); } catch {}
  }, []);
  const [persistentYouTubeId, setPersistentYouTubeId] = useState("");
  const [radioIsPlaying, setRadioIsPlaying] = useState(false);
  const [radioHasSource, setRadioHasSource] = useState(false);
  const [persistentTrackTitle, setPersistentTrackTitle] = useState("Rádio ao vivo");
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    if (typeof window === "undefined") return "light";
    try { return window.localStorage.getItem("radio-site-theme") === "dark" ? "dark" : "light"; } catch { return "light"; }
  });
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.style.colorScheme = theme;
    try { window.localStorage.setItem("radio-site-theme", theme); } catch {}
  }, [theme]);
  useEffect(() => {
    const readVideo = () => { try { setPersistentYouTubeId(window.localStorage.getItem("radio_persistent_youtube_id") || ""); } catch { setPersistentYouTubeId(""); } };
    readVideo(); window.addEventListener("radio-youtube-source-change", readVideo);
    return () => window.removeEventListener("radio-youtube-source-change", readVideo);
  }, []);
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  // O elemento de áudio fica montado na raiz para sobreviver à navegação entre rotas.
  useEffect(() => {
    const player = document.getElementById("radio-main-audio") as HTMLAudioElement | null;
    if (!player) return;
    const sync = () => {
      setRadioIsPlaying(!player.paused && !player.ended);
      setRadioHasSource(Boolean(player.currentSrc || player.src));
    };
    const syncTitle = () => {
      try { setPersistentTrackTitle(window.localStorage.getItem("radio_current_track_title") || "Rádio ao vivo"); } catch {}
    };
    sync(); syncTitle();
    const events = ["playing", "pause", "ended", "emptied", "loadedmetadata"] as const;
    events.forEach((event) => player.addEventListener(event, sync));
    window.addEventListener("radio-track-title-change", syncTitle);
    let mediaPositionTimer: number | undefined;
    const updateMediaSession = () => {
      if (!("mediaSession" in navigator)) return;
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: persistentTrackTitle || "Rádio ao vivo",
          artist: "Rádio Assembleia de Deus Marabá",
          album: "Biblioteca musical e transmissão ao vivo",
        });
        navigator.mediaSession.playbackState = player.paused ? "paused" : "playing";
        if (Number.isFinite(player.duration) && player.duration > 0 && "setPositionState" in navigator.mediaSession) {
          navigator.mediaSession.setPositionState({
            duration: player.duration,
            playbackRate: player.playbackRate || 1,
            position: Math.min(player.currentTime || 0, player.duration),
          });
        }
      } catch {}
    };
    if ("mediaSession" in navigator) {
      try {
        navigator.mediaSession.setActionHandler("play", () => {
          player.muted = false;
          void player.play().catch((error) => console.warn("[radio-media-session] Não foi possível retomar:", error));
        });
        navigator.mediaSession.setActionHandler("pause", () => player.pause());
        navigator.mediaSession.setActionHandler("seekbackward", (details) => {
          if (Number.isFinite(player.duration)) player.currentTime = Math.max(0, player.currentTime - (details.seekOffset || 10));
        });
        navigator.mediaSession.setActionHandler("seekforward", (details) => {
          if (Number.isFinite(player.duration)) player.currentTime = Math.min(player.duration, player.currentTime + (details.seekOffset || 10));
        });
        updateMediaSession();
        mediaPositionTimer = window.setInterval(updateMediaSession, 1000);
      } catch {}
    }
    events.forEach((event) => player.addEventListener(event, updateMediaSession));
    return () => {
      if (mediaPositionTimer !== undefined) window.clearInterval(mediaPositionTimer);
      events.forEach((event) => player.removeEventListener(event, sync));
      events.forEach((event) => player.removeEventListener(event, updateMediaSession));
      window.removeEventListener("radio-track-title-change", syncTitle);
    };
  }, [persistentTrackTitle]);

  const togglePersistentRadio = () => {
    const player = document.getElementById("radio-main-audio") as HTMLAudioElement | null;
    if (!player) return;
    if (player.paused) {
      player.muted = false;
      player.preload = "auto";
      void player.play().catch((error) => console.warn("[radio-playback] O navegador bloqueou a retomada:", error));
    } else {
      player.pause();
    }
  };

  // O status é consultado no Supabase para que a regra valha para todos os visitantes.
  // O modo Bug fake bloqueia todas as rotas públicas, preservando somente /admin.
  useEffect(() => {
    if (typeof window === "undefined") return;
    let active = true;
    const enforceSiteStatus = async () => {
      try {
        const [fakeBugEnabled, status] = await Promise.all([fetchFakeBugStatus(), fetchRadioSiteStatus()]);
        if (!active) return;
        const currentPath = window.location.pathname;
        if (fakeBugEnabled && currentPath !== "/admin") {
          window.location.replace("/pagina-nao-encontrada");
          return;
        }
        if (status === "vencido" && currentPath !== "/admin" && currentPath !== "/renovar") {
          window.location.replace("/renovar");
        } else if (status === "lancado" && currentPath === "/renovar") {
          // Não redireciona automaticamente de /renovar; o visitante pode sair por conta própria.
        }
      } catch (error) {
        console.warn("[radio-site-status] Não foi possível consultar o status:", error);
      }
    };
    void enforceSiteStatus();
    const handleStatusChange = () => void enforceSiteStatus();
    window.addEventListener("radio-site-status-change", handleStatusChange);
    window.addEventListener("focus", handleStatusChange);
    return () => {
      active = false;
      window.removeEventListener("radio-site-status-change", handleStatusChange);
      window.removeEventListener("focus", handleStatusChange);
    };
  }, [pathname]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let visitorId = window.sessionStorage.getItem("radio_visitor_id");
    if (!visitorId) {
      visitorId = typeof window.crypto?.randomUUID === "function"
        ? window.crypto.randomUUID()
        : `visitor-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
      window.sessionStorage.setItem("radio_visitor_id", visitorId);
    }
    const sendHeartbeat = () => {
      const currentPath = window.location.pathname;
      void recordRadioPresence(visitorId!, currentPath).catch((error: unknown) => {
        console.warn("[radio-presence] Não foi possível atualizar a presença:", error);
      });
    };
    sendHeartbeat();
    const interval = window.setInterval(sendHeartbeat, 25_000);
    const handleVisibility = () => { if (document.visibilityState === "visible") sendHeartbeat(); };
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", sendHeartbeat);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", sendHeartbeat);
    };
  }, [pathname]);

  return (
    <QueryClientProvider client={queryClient}>
      <audio id="radio-main-audio" preload="auto" playsInline />
      <PushNotificationOptIn />
      <button
        type="button"
        onClick={() => setTheme((current) => current === "dark" ? "light" : "dark")}
        aria-label={theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro"}
        title={theme === "dark" ? "Tema claro" : "Tema escuro"}
        className="fixed right-4 top-[4.5rem] z-[100] inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card/95 p-0 text-foreground shadow-md backdrop-blur transition hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {theme === "dark" ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
      </button>
      {persistentYouTubeId && <div className="fixed bottom-[11rem] right-3 z-[80] sm:bottom-40 w-44 overflow-hidden rounded-xl border border-white/20 bg-[#071438] p-1.5 shadow-2xl sm:bottom-4 sm:right-4 sm:w-64">
        <div className="flex items-center justify-between gap-2 px-1 pb-1 text-[10px] font-bold text-white"><span>RÁDIO · YOUTUBE</span>
          <button type="button" aria-label="Fechar player do YouTube" onClick={() => { try { window.localStorage.removeItem("radio_persistent_youtube_id"); } catch {} setPersistentYouTubeId(""); }} className="rounded px-1 hover:bg-white/10">Fechar ×</button></div>
        <div className="aspect-video overflow-hidden rounded-lg"><iframe key={persistentYouTubeId} src={"https://www.youtube-nocookie.com/embed/" + persistentYouTubeId + "?autoplay=1&playsinline=1&rel=0&enablejsapi=1"} title="Player persistente da rádio" allow="autoplay; encrypted-media; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen className="h-full w-full border-0" /></div></div>}
      {pathname !== "/" && radioHasSource && <div className="fixed bottom-24 right-3 z-[90] flex max-w-[calc(100vw-1.5rem)] items-center gap-3 rounded-2xl border border-white/15 bg-[#071438]/95 px-3 py-2.5 text-white shadow-2xl backdrop-blur sm:bottom-5 sm:right-5 sm:px-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-400 text-[#071438]"><Radio className="h-5 w-5" /></div>
        <div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-wider text-white/60">Rádio Assembleia</p><p className="max-w-[42vw] truncate text-sm font-extrabold sm:max-w-52">{persistentTrackTitle}</p></div>
        <button type="button" onClick={togglePersistentRadio} aria-label={radioIsPlaying ? "Pausar rádio" : "Ouvir rádio"} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-lg">{radioIsPlaying ? <Pause className="h-5 w-5" /> : <Play className="ml-0.5 h-5 w-5" />}</button>
      </div>}
      <Link to="/doacoes" aria-label="Faça uma doação via Pix" title="Faça uma doação" className="fixed bottom-4 right-4 z-[95] sm:bottom-24 inline-flex min-h-14 items-center gap-2 rounded-full bg-rose-300 px-5 py-3 font-extrabold text-[#071438] shadow-xl transition hover:scale-105 hover:bg-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"><Heart className="h-6 w-6" fill="currentColor" /><span>DOAR</span></Link>
      <Outlet />
    </QueryClientProvider>
  );
}
