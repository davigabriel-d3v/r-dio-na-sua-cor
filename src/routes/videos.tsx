import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Home, Info, ListMusic, Play, Radio, Youtube } from "lucide-react";
import { fetchYouTubeVideos, radioVideoUrl, type RadioYouTubeVideo } from "@/lib/radio-supabase";

export const Route = createFileRoute("/videos")({
  head: () => ({
    meta: [
      { title: "Vídeos | Rádio Assembleia de Deus" },
      { name: "description", content: "Assista aos vídeos publicados pela Rádio Assembleia de Deus." },
    ],
  }),
  component: VideosPage,
});

function getVimeoId(sourceUrl: string | null | undefined): string | null {
  if (!sourceUrl) return null;
  try {
    const url = new URL(sourceUrl.trim());
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    const parts = url.pathname.split("/").filter(Boolean);
    if (host === "vimeo.com" && parts.length === 1 && /^\d+$/.test(parts[0]!)) return parts[0]!;
    if (host === "player.vimeo.com" && parts.length === 2 && parts[0] === "video" && /^\d+$/.test(parts[1]!)) return parts[1]!;
  } catch { /* Ignore malformed URLs and treat them as non-Vimeo. */ }
  return null;
}

function getVimeoPlayerUrl(sourceUrl: string | null | undefined): string | null {
  const id = getVimeoId(sourceUrl);
  return id ? `https://player.vimeo.com/video/${id}` : null;
}

type YouTubePlayer = {
  destroy: () => void;
  loadVideoById: (videoId: string) => void;
  pauseVideo: () => void;
  playVideo: () => void;
};
type YouTubePlayerEvent = { data: number; target: YouTubePlayer };
type YouTubeWindow = Window & {
  YT?: { Player?: new (elementId: string, options: Record<string, unknown>) => YouTubePlayer };
  onYouTubeIframeAPIReady?: () => void;
};

function VideosPage() {
  const [videos, setVideos] = useState<RadioYouTubeVideo[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const wasRadioPlaying = useRef(false);
  const radioAudio = useRef<HTMLAudioElement | null>(null);
  const playerRef = useRef<YouTubePlayer | null>(null);
  const selectedIdRef = useRef<string | null>(null);
  const selected = videos.find(video => video.id === selectedId) ?? videos[0] ?? null;
  selectedIdRef.current = selected?.id ?? null;

  const resumeRadio = useCallback(() => {
    const audio = radioAudio.current;
    const shouldResume = wasRadioPlaying.current;
    wasRadioPlaying.current = false;
    if (!audio || !shouldResume) return;
    void audio.play().catch(() => setError("O navegador bloqueou a retomada automática da rádio. Use o botão Ouvir rádio para continuar."));
  }, []);

  const startRadio = useCallback(() => {
    // Explicitly choosing the radio stops the video so both audio sources never overlap.
    wasRadioPlaying.current = false;
    playerRef.current?.pauseVideo();
    const audio = radioAudio.current;
    if (audio) {
      void audio.play()
        .then(() => setError(""))
        .catch(() => setError("Não foi possível iniciar a rádio. Volte à página inicial e toque em Ouvir."));
    }
  }, []);

  useEffect(() => {
    let active = true;
    radioAudio.current = document.getElementById("radio-main-audio") as HTMLAudioElement | null;
    void fetchYouTubeVideos()
      .then(items => {
        if (!active) return;
        setVideos(items);
        setSelectedId(items[0]?.id ?? null);
        const audio = radioAudio.current;
        // Pause only when a video is actually available, preserving the previous state.
        if (items.length && audio && !audio.paused) {
          wasRadioPlaying.current = true;
          audio.pause();
        }
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Não foi possível carregar os vídeos.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  // Create exactly one YouTube player for this page and clean it up on navigation.
  useEffect(() => {
    if (!selected || selected.video_type === "upload" || !selected.youtube_id || Boolean(getVimeoId(selected.source_url))) return;
    let disposed = false;
    const w = window as YouTubeWindow;
    const previousReady = w.onYouTubeIframeAPIReady;

    const initPlayer = () => {
      if (disposed || !w.YT?.Player || playerRef.current) return;
      try {
        const latestSelected = videos.find(video => video.id === selectedIdRef.current) ?? selected;
        playerRef.current = new w.YT.Player("youtube-featured-player", {
          width: "100%",
          height: "100%",
          videoId: latestSelected.youtube_id,
          playerVars: { autoplay: 0, rel: 0, playsinline: 1, origin: window.location.origin },
          events: {
            onStateChange: (event: YouTubePlayerEvent) => {
              if (event.data === 1) {
                const audio = radioAudio.current;
                if (audio && !audio.paused) {
                  wasRadioPlaying.current = true;
                  audio.pause();
                }
              }
              if (event.data === 0) resumeRadio();
            },
            onError: (event: YouTubePlayerEvent) => {
              if ([2, 5, 100, 101, 150, 153].includes(event.data)) {
                setError("Este vídeo está privado, foi removido ou não permite incorporação. Escolha outro vídeo da lista.");
                resumeRadio();
              }
            },
          },
        });
      } catch (reason) {
        console.warn("Não foi possível conectar os eventos do player do YouTube.", reason);
      }
    };

    const handleApiReady = () => {
      // Do not invoke another component’s global callback: it may initialize a second player.
      initPlayer();
    };

    if (w.YT?.Player) initPlayer();
    else {
      w.onYouTubeIframeAPIReady = handleApiReady;
      let script = document.querySelector<HTMLScriptElement>('script[src="https://www.youtube.com/iframe_api"]');
      if (!script) {
        script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        script.async = true;
        document.head.appendChild(script);
      }
    }

    return () => {
      disposed = true;
      if (w.onYouTubeIframeAPIReady === handleApiReady) w.onYouTubeIframeAPIReady = previousReady;
      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, [selected?.video_type, selected?.source_url, resumeRadio]);

  // Change the existing player instead of creating duplicate players/event listeners.
  useEffect(() => {
    if (!selected || selected.video_type === "upload" || !selected.youtube_id || Boolean(getVimeoId(selected.source_url)) || !playerRef.current) return;
    try {
      playerRef.current.loadVideoById(selected.youtube_id);
    } catch (reason) {
      console.warn("Não foi possível trocar o vídeo no player do YouTube.", reason);
      setError("Não foi possível abrir este vídeo agora. Tente novamente ou use Abrir no YouTube.");
    }
  }, [selected?.youtube_id, selected?.video_type]);

  const playVideo = (video: RadioYouTubeVideo) => {
    const audio = radioAudio.current;
    if (audio && !audio.paused) {
      wasRadioPlaying.current = true;
      audio.pause();
    }
    setError("");
    if (video.id === selectedId) playerRef.current?.playVideo();
    else setSelectedId(video.id);
  };

  return (
    <main className="min-h-screen bg-background pb-28 text-foreground">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-bold text-primary"><ArrowLeft className="h-4 w-4" /> Voltar à rádio</Link>
          <div className="flex items-center gap-2 font-bold"><Radio className="h-5 w-5 text-primary" /> Rádio Assembleia de Deus</div>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-5 py-8 sm:py-12">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Youtube className="h-6 w-6" /></div>
          <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">Conteúdo em vídeo</p><h1 className="font-display text-3xl text-primary sm:text-4xl">Vídeos da rádio</h1><p className="mt-1 text-sm text-muted-foreground">Assista aos vídeos selecionados pela nossa equipe.</p></div>
        </div>
        {loading ? <div className="rounded-2xl border p-8 text-center text-muted-foreground">Carregando vídeos…</div> : videos.length === 0 ? <div className="rounded-2xl border bg-card p-10 text-center"><Youtube className="mx-auto h-10 w-10 text-muted-foreground" /><h2 className="mt-4 text-xl font-bold">Nenhum vídeo publicado ainda</h2><p className="mt-2 text-sm text-muted-foreground">Volte em breve para conferir os próximos vídeos.</p></div> :
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.7fr)_minmax(280px,1fr)]">
            <section className="min-w-0">
              {selected && <article className="overflow-hidden rounded-2xl border bg-card shadow-sm"><div className="aspect-video bg-black">{getVimeoPlayerUrl(selected.source_url) ? <iframe key={selected.id} src={getVimeoPlayerUrl(selected.source_url)!} title={selected.title} className="h-full w-full border-0" allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /> : selected.video_type === "upload" && selected.storage_path ? <video key={selected.id} controls playsInline preload="metadata" className="h-full w-full" src={radioVideoUrl(selected.storage_path)} onPlay={() => { const audio = radioAudio.current; if (audio && !audio.paused) { wasRadioPlaying.current = true; audio.pause(); } }} onEnded={resumeRadio} onError={() => setError("Não foi possível reproduzir este arquivo de vídeo. Confira o formato ou tente novamente.")} /> : <div id="youtube-featured-player" className="h-full w-full" />}</div><div className="p-5 sm:p-6"><h2 className="text-xl font-extrabold sm:text-2xl">{selected.title}</h2>{selected.description && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{selected.description}</p>}{selected.video_type === "upload" && selected.storage_path && <a className="mt-4 inline-flex text-sm font-bold text-primary underline" href={radioVideoUrl(selected.storage_path)} target="_blank" rel="noopener noreferrer">Abrir arquivo de vídeo em outra aba</a>}{selected.video_type !== "upload" && selected.source_url && <a className="mt-4 inline-flex text-sm font-bold text-primary underline" href={selected.source_url.includes("player.vimeo.com/video/") ? `https://vimeo.com/${selected.source_url.match(/player\.vimeo\.com\/video\/(\d+)/)?.[1] ?? ""}` : selected.source_url} target="_blank" rel="noopener noreferrer">{getVimeoId(selected.source_url) ? "Abrir no Vimeo" : "Abrir no YouTube"}</a>}</div></article>}
              <div className="mt-5 rounded-xl border bg-card p-4"><p className="text-sm text-muted-foreground">Ao iniciar um vídeo, a transmissão da rádio será pausada. Ao terminar, o site tentará retomá-la se ela estava tocando antes.</p><button type="button" onClick={startRadio} className="mt-3 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">Ouvir rádio</button></div>
              {error && <p role="status" aria-live="polite" className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm">{error}</p>}
            </section>
            <aside className="space-y-3"><h2 className="text-lg font-extrabold">Todos os vídeos <span className="text-sm font-normal text-muted-foreground">({videos.length})</span></h2>{videos.map((video, index) => <button key={video.id} type="button" onClick={() => { const vimeoId = getVimeoId(video.source_url); if (vimeoId) { window.open(`https://vimeo.com/${vimeoId}`, "_blank", "noopener,noreferrer"); return; } playVideo(video); }} className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition hover:border-primary/50 hover:bg-primary/5 ${selected?.id === video.id ? "border-primary bg-primary/5" : "bg-card"}`}><span className="relative flex aspect-video w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-primary">{getVimeoId(video.source_url) ? <span className="px-2 text-center text-xs font-bold">VIMEO</span> : video.video_type === "upload" ? <span className="px-2 text-center text-xs font-bold">VÍDEO ENVIADO</span> : <img loading="lazy" src={`https://i.ytimg.com/vi/${video.youtube_id}/hqdefault.jpg`} alt="" className="h-full w-full object-cover" />}<Play className="absolute h-7 w-7 fill-white text-white drop-shadow" /></span><span className="min-w-0"><span className="block text-sm font-bold leading-5">{index === 0 ? "★ " : ""}{video.title}</span>{video.description && <span className="mt-1 block line-clamp-2 text-xs leading-5 text-muted-foreground">{video.description}</span>}</span></button>)}</aside>
          </div>}
      </div>
      <nav aria-label="Navegação principal" className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-[#071438]/95 text-slate-300 shadow-[0_-8px_30px_rgba(0,0,0,0.25)] backdrop-blur-md"><div className="mx-auto grid max-w-4xl grid-cols-4"><Link to="/" className="flex min-h-[68px] flex-col items-center justify-center gap-1 text-xs font-extrabold hover:text-[#ffd400]"><Home className="h-6 w-6" />INÍCIO</Link><a href="/?pedido=1" className="flex min-h-[68px] flex-col items-center justify-center gap-1 text-xs font-extrabold hover:text-[#ffd400]"><ListMusic className="h-6 w-6" />PEDIR MÚSICA</a><Link to="/videos" className="flex min-h-[68px] flex-col items-center justify-center gap-1 text-xs font-extrabold text-[#ffd400]"><Youtube className="h-6 w-6" />VÍDEOS</Link><Link to="/sobre" className="flex min-h-[68px] flex-col items-center justify-center gap-1 text-xs font-extrabold hover:text-[#ffd400]"><Info className="h-6 w-6" />SOBRE</Link></div></nav>
    </main>
  );
}
