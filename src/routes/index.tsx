import { createFileRoute, Link } from "@tanstack/react-router";
import RadioPublicationsFeed from "@/components/RadioPublicationsFeed";
import Reveal from "@/components/Reveal";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { fetchJingles, fetchRadioState, fetchSponsors, fetchRadioUpdates, requestLiveKitToken, submitMusicRequest, trackUrl, getRadioSession, isRadioAdmin, type RadioJingle, type RadioSponsor, type RadioUpdate, fetchYouTubeVideos, type RadioYouTubeVideo, fetchRadioPrograms, advanceRadioPlaylist, type RadioProgram } from "@/lib/radio-supabase";
import { resolvePlaybackTarget, sameMediaSource, mediaPlaybackErrorMessage } from "@/lib/radio-playback-core";
import { Play, Pause, Radio, Clock, Heart, MessageCircle, Music2, Home, ListMusic, Info, Download, Newspaper, Youtube, Share2, Volume2, VolumeX, ExternalLink } from "lucide-react";

// Coloque aqui o link de transmissão da rádio
const STREAM_URL = "https://stm15.xcast.com.br:10704/stream";

import radioLogoAsset from "@/assets/radio-logo.png.asset.json";

const RADIO_LOGO = "/logo-512.png";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Rádio Assembleia de Deus — Ao vivo" },
      { name: "description", content: "Ouça a Rádio Assembleia de Deus ao vivo: louvores, pregações e programas que edificam sua vida 24 horas por dia." },
      { property: "og:title", content: "Rádio Assembleia de Deus — Ao vivo" },
      { property: "og:description", content: "Louvores, pregações e programas 24 horas por dia." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const audio = useRef<HTMLAudioElement>(null);
  const jingleAudio = useRef<HTMLAudioElement>(null);
  const liveRoomRef = useRef<any>(null);
  const liveAudioElementsRef = useRef<HTMLAudioElement[]>([]);
  const liveEnabledRef = useRef(false);
  const resumeRadioAfterLiveRef = useRef(false);
  const jinglesRef = useRef<RadioJingle[]>([]);
  const jinglesEnabledRef = useRef(false);
  const jingleIntervalRef = useRef(15);
  const lastJingleSlot = useRef<number>(Math.floor(Date.now() / (15 * 60_000)));
  const lastAutoJingleId = useRef<string | null>(null);
  const autoJingleIndex = useRef(0);
  const autoJingleOrderKey = useRef("");
  const lastBroadcastJingleAt = useRef<string | null>(null);
  const broadcastJingleInitialized = useRef(false);
  const [playing, setPlaying] = useState(() => typeof document !== "undefined" && !((document.getElementById("radio-main-audio") as HTMLAudioElement | null)?.paused ?? true));
  const [isConnecting, setIsConnecting] = useState(false);
  const [aviso, setAviso] = useState("");
  const [volume, setVolume] = useState(80);
  // Refs keep the long-lived sync/scheduler loop independent from React renders.
  const playingRef = useRef(playing);
  const volumeRef = useRef(volume);
  playingRef.current = playing;
  volumeRef.current = volume;
  const [requestPerson, setRequestPerson] = useState("");
  const [requestSong, setRequestSong] = useState("");
  const [requestMessage, setRequestMessage] = useState("");
  const [requestStatus, setRequestStatus] = useState("");
  const [requestSending, setRequestSending] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("inicio");
  const [sponsors, setSponsors] = useState<RadioSponsor[]>([]);
  const [activeSponsor, setActiveSponsor] = useState(0);
  const [radioUpdates, setRadioUpdates] = useState<RadioUpdate[]>([]);
  const [showAdminLink, setShowAdminLink] = useState(false);
  const [youtubeVideos, setYoutubeVideos] = useState<RadioYouTubeVideo[]>([]);
  const [programas, setProgramas] = useState<RadioProgram[]>([]);

  useEffect(() => {
    let active = true;
    const checkAdminAccess = async () => {
      const session = getRadioSession();
      if (!session?.user?.id || !session.access_token) {
        if (active) setShowAdminLink(false);
        return;
      }
      try {
        const allowed = await isRadioAdmin(session.user.id, session.access_token);
        if (active) setShowAdminLink(allowed);
      } catch {
        if (active) setShowAdminLink(false);
      }
    };
    void checkAdminAccess();
    const onStorage = () => void checkAdminAccess();
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onStorage);
    return () => {
      active = false;
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onStorage);
    };
  }, []);

  useEffect(() => {
    if (sponsors.length < 2) {
      setActiveSponsor(0);
      return;
    }
    const timer = window.setInterval(() => {
      setActiveSponsor((current) => (current + 1) % sponsors.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [sponsors.length]);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("pedido") === "1") {
      setRequestStatus("");
      setRequestOpen(true);
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const loadSponsors = async () => {
      try {
        const list = await fetchSponsors();
        if (active) setSponsors(list);
      } catch (error) {
        console.error("Não foi possível carregar os patrocinadores:", error);
      }
    };
    void loadSponsors();
    const interval = window.setInterval(() => void loadSponsors(), 60000);
    return () => { active = false; window.clearInterval(interval); };
  }, []);


  useEffect(() => {
    let active = true;
    const loadRadioUpdates = async () => {
      try {
        const list = await fetchRadioUpdates();
        if (active) setRadioUpdates(list);
      } catch (error) {
        console.error("Não foi possível carregar as novidades:", error);
      }
    };
    void loadRadioUpdates();
    const interval = window.setInterval(() => void loadRadioUpdates(), 60000);
    return () => { active = false; window.clearInterval(interval); };
  }, []);

  useEffect(() => {
    let active = true;
    const loadVideos = async () => {
      try { const items = await fetchYouTubeVideos(); if (active) setYoutubeVideos(items); }
      catch (error) { console.error("Não foi possível carregar os vídeos do YouTube:", error); }
    };
    void loadVideos();
    const interval = window.setInterval(() => void loadVideos(), 60000);
    return () => { active = false; window.clearInterval(interval); };
  }, []);

  useEffect(() => {
    let active = true;
    const loadPrograms = async () => {
      try { const items = await fetchRadioPrograms(); if (active) setProgramas(items); }
      catch (error) { console.error("Não foi possível carregar a programação:", error); }
    };
    void loadPrograms();
    const interval = window.setInterval(() => void loadPrograms(), 60000);
    return () => { active = false; window.clearInterval(interval); };
  }, []);

  useEffect(() => {
    const updateActiveSection = () => {
      if (requestOpen) {
        setActiveSection("pedir-musica");
        return;
      }
      const marker = window.scrollY + window.innerHeight * 0.35;
      for (const id of ["contato", "programacao"]) {
        const section = document.getElementById(id);
        if (section && marker >= section.offsetTop) {
          setActiveSection(id);
          return;
        }
      }
      setActiveSection("inicio");
    };
    updateActiveSection();
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    return () => window.removeEventListener("scroll", updateActiveSection);
  }, [requestOpen]);
  const handleMusicRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (requestSending) return;
    if (!requestPerson.trim() || !requestSong.trim()) {
      setRequestStatus("Preencha seu nome e o nome da música.");
      return;
    }
    setRequestSending(true);
    setRequestStatus("");
    try {
      await submitMusicRequest(requestPerson, requestSong, requestMessage);
      setRequestStatus("✅ Pedido enviado com sucesso! Obrigado pela sugestão.");
      setRequestPerson("");
      setRequestSong("");
      setRequestMessage("");
    } catch (error) {
      console.error("Falha ao enviar pedido de música:", error);
      setRequestStatus("Não foi possível enviar seu pedido. Confira sua conexão e tente novamente.");
    } finally {
      setRequestSending(false);
    }
  };

  const [audioSource, setAudioSource] = useState(() => typeof document !== "undefined" ? (document.getElementById("radio-main-audio") as HTMLAudioElement | null)?.src || STREAM_URL : STREAM_URL);
  const audioSourceRef = useRef(audioSource);
  audioSourceRef.current = audioSource;
  const [trackTitle, setTrackTitle] = useState("Rádio ao vivo");
  useEffect(() => {
    try { window.localStorage.setItem("radio_current_track_title", trackTitle); } catch {}
    window.dispatchEvent(new Event("radio-track-title-change"));
  }, [trackTitle]);
  const [youtubeMusicId, setYoutubeMusicId] = useState("");
  const youtubeMusicIdRef = useRef(youtubeMusicId);
  youtubeMusicIdRef.current = youtubeMusicId;
  const [currentRequestAuthor, setCurrentRequestAuthor] = useState("");
  const endedTrackId = useRef<string | null>(null);
  const lastPlaybackStartedAt = useRef<string | null>(null);
  const playlistTracksRef = useRef<Array<{ id: string; title: string; storage_path: string }>>([]);
  const playlistIndexRef = useRef(0);
  const playlistEnabledRef = useRef(false);
  const playlistCompletedRef = useRef(false);
  const playlistOrderKeyRef = useRef("");
  const playlistTrackIdRef = useRef<string | null>(null);
  const playlistStartedAtRef = useRef<string | null>(null);
  const playlistAdvancePendingRef = useRef(false);
  const playlistContinueAfterAdvanceRef = useRef(false);
  // Mantém a intenção de reprodução separada do estado "paused" do navegador.
  // Assim, pausas técnicas/interrupções de rede não encerram a playlist.
  const playlistShouldPlayRef = useRef(false);
  const playlistRecoveryInFlightRef = useRef(false);

  // O player principal vive na rota raiz. Os listeners são instalados uma única
  // vez; mudanças de estado não removem/recriam handlers durante a reprodução.
  useEffect(() => {
    const persistentAudio = document.getElementById("radio-main-audio") as HTMLAudioElement | null;
    if (!persistentAudio) return;
    audio.current = persistentAudio;
    persistentAudio.volume = volumeRef.current / 100;
    const initialSource = audioSourceRef.current;
    if (!sameMediaSource(persistentAudio.getAttribute("src") || persistentAudio.src, initialSource)) {
      persistentAudio.src = initialSource;
      persistentAudio.load();
    }

    let retryTimer: number | null = null;
    let retryCount = 0;
    let playlistStallTimer: number | null = null;
    let playlistStallFallbackTimer: number | null = null;
    let playlistStallResumeHandler: (() => void) | null = null;
    const clearRetry = () => {
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      retryTimer = null;
    };
    const clearPlaylistStallRecovery = () => {
      if (playlistStallTimer !== null) window.clearTimeout(playlistStallTimer);
      if (playlistStallFallbackTimer !== null) window.clearTimeout(playlistStallFallbackTimer);
      if (playlistStallResumeHandler) persistentAudio.removeEventListener("loadedmetadata", playlistStallResumeHandler);
      playlistStallTimer = null;
      playlistStallFallbackTimer = null;
      playlistStallResumeHandler = null;
      playlistRecoveryInFlightRef.current = false;
    };
    const schedulePlaylistStallRecovery = () => {
      if (!playlistEnabledRef.current || !playlistShouldPlayRef.current || liveEnabledRef.current
        || playlistAdvancePendingRef.current || playlistContinueAfterAdvanceRef.current
        || !playlistTrackIdRef.current || playlistRecoveryInFlightRef.current || playlistStallTimer !== null) return;
      const stalledTrackId = playlistTrackIdRef.current;
      const stalledSource = audioSourceRef.current;
      const stalledPosition = persistentAudio.currentTime;
      playlistStallTimer = window.setTimeout(() => {
        playlistStallTimer = null;
        const currentSource = persistentAudio.currentSrc || persistentAudio.src;
        if (!playlistEnabledRef.current || !playlistShouldPlayRef.current || liveEnabledRef.current
          || playlistTrackIdRef.current !== stalledTrackId || !sameMediaSource(currentSource, stalledSource)
          || persistentAudio.ended) return;
        const progressed = Math.abs(persistentAudio.currentTime - stalledPosition) > 0.75;
        if (progressed && !persistentAudio.paused) return;
        if (!persistentAudio.paused && persistentAudio.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) return;

        playlistRecoveryInFlightRef.current = true;
        const startedAt = Date.parse(playlistStartedAtRef.current || "");
        const elapsed = Number.isFinite(startedAt)
          ? Math.max(0, (Date.now() - startedAt) / 1000)
          : Math.max(0, persistentAudio.currentTime);
        const duration = Number.isFinite(persistentAudio.duration) ? persistentAudio.duration : 0;
        const resumeAt = duration > 0 ? Math.min(elapsed, Math.max(0, duration - 1)) : elapsed;
        const resumeAfterLoad = () => {
          playlistStallResumeHandler = null;
          if (playlistStallFallbackTimer !== null) window.clearTimeout(playlistStallFallbackTimer);
          playlistStallFallbackTimer = null;
          if (!playlistEnabledRef.current || !playlistShouldPlayRef.current || liveEnabledRef.current
            || playlistTrackIdRef.current !== stalledTrackId || !sameMediaSource(audioSourceRef.current, stalledSource)) {
            playlistRecoveryInFlightRef.current = false;
            return;
          }
          try {
            if (resumeAt > 0) persistentAudio.currentTime = resumeAt;
          } catch {
            // O navegador pode ainda não permitir o seek; a sincronização periódica ajustará a posição.
          }
          void persistentAudio.play().then(() => {
            playingRef.current = true;
            setPlaying(true);
            setIsConnecting(false);
            setAviso("");
          }).catch((error) => {
            console.warn("[radio-playback] Falha ao recuperar faixa após travamento:", error);
            setAviso("A conexão com esta música está instável. Tentando recuperar a reprodução.");
          }).finally(() => {
            playlistRecoveryInFlightRef.current = false;
          });
        };
        playlistStallResumeHandler = resumeAfterLoad;
        persistentAudio.addEventListener("loadedmetadata", resumeAfterLoad, { once: true });
        persistentAudio.pause();
        persistentAudio.src = stalledSource;
        persistentAudio.load();
        playlistStallFallbackTimer = window.setTimeout(() => {
          if (playlistStallResumeHandler) persistentAudio.removeEventListener("loadedmetadata", playlistStallResumeHandler);
          playlistStallResumeHandler = null;
          playlistStallFallbackTimer = null;
          playlistRecoveryInFlightRef.current = false;
          setAviso("A conexão com esta música está instável. Tentando recuperar a reprodução.");
        }, 15000);
      }, 12000);
    };
    const recoverStream = () => {
      if (audioSourceRef.current !== STREAM_URL || !playingRef.current || liveEnabledRef.current || document.visibilityState === "prerender") return;
      clearRetry();
      const delay = Math.min(1500 + retryCount * 1000, 8000);
      retryTimer = window.setTimeout(async () => {
        if (audioSourceRef.current !== STREAM_URL || !playingRef.current || liveEnabledRef.current) return;
        retryCount = Math.min(retryCount + 1, 6);
        try {
          persistentAudio.src = STREAM_URL;
          persistentAudio.load();
          await persistentAudio.play();
          retryCount = 0;
          playingRef.current = true;
          setAviso("");
          setPlaying(true);
        } catch (error) {
          console.warn("[radio-playback] Reconexão automática será tentada novamente:", error);
          recoverStream();
        }
      }, delay);
    };
    // O banco é a fonte única da faixa atual. Um único RPC transacional
    // avança a playlist; todos os ouvintes recebem a mesma faixa e horário.
    const onEnded = () => {
      clearPlaylistStallRecovery();
      const expectedTrackId = playlistTrackIdRef.current || activeTrackId.current;
      if (audioSourceRef.current !== STREAM_URL && playlistEnabledRef.current && expectedTrackId && !playlistAdvancePendingRef.current) {
        playlistAdvancePendingRef.current = true;
        playlistContinueAfterAdvanceRef.current = true;
        void advanceRadioPlaylist(expectedTrackId).catch((error) => {
          playlistContinueAfterAdvanceRef.current = false;
          console.error("[radio-playback] Não foi possível sincronizar o avanço da playlist:", error);
          setAviso("Não foi possível sincronizar a próxima música. Verifique sua conexão.");
        }).finally(() => {
          playlistAdvancePendingRef.current = false;
        });
        return;
      }
      if (audioSourceRef.current !== STREAM_URL) {
        endedTrackId.current = activeTrackId.current;
        audioSourceRef.current = STREAM_URL;
        setAudioSource(STREAM_URL);
        setTrackTitle("Rádio ao vivo");
      } else {
        recoverStream();
      }
    };
    const onStreamError = () => {
      clearPlaylistStallRecovery();
      const source = audioSourceRef.current;
      const mediaError = persistentAudio.error;
      const actualSource = persistentAudio.currentSrc || persistentAudio.src;
      if (mediaError?.code === 1) return;
      if (actualSource && !sameMediaSource(actualSource, source)) return;
      if (source === STREAM_URL) {
        recoverStream();
        return;
      }
      if (!mediaError || mediaError.code === 0) return;
      console.error("[radio-playback] Falha no arquivo personalizado", {
        source: actualSource,
        mediaErrorCode: mediaError.code,
        mediaErrorMessage: mediaError.message,
        readyState: persistentAudio.readyState,
        networkState: persistentAudio.networkState,
      });
      if (playlistEnabledRef.current && playlistTrackIdRef.current && !playlistAdvancePendingRef.current) {
        const skipped = playlistTracksRef.current[playlistIndexRef.current];
        playlistAdvancePendingRef.current = true;
        playlistContinueAfterAdvanceRef.current = true;
        void advanceRadioPlaylist(playlistTrackIdRef.current).then((advanced) => {
          setAviso(advanced
            ? `Não foi possível reproduzir "${skipped?.title || "esta música"}". Pulando para a próxima faixa para todos os ouvintes.`
            : "A playlist já foi atualizada por outro ouvinte. Sincronizando a reprodução.");
        }).catch((error) => {
          playlistContinueAfterAdvanceRef.current = false;
          console.error("[radio-playback] Falha ao pular faixa com erro:", error);
          setAviso("Não foi possível avançar a playlist sincronizada. Verifique sua conexão.");
        }).finally(() => {
          playlistAdvancePendingRef.current = false;
        });
        return;
      }
      playingRef.current = false;
      setIsConnecting(false);
      setPlaying(false);
      setAviso(mediaPlaybackErrorMessage(mediaError.code, true));
    };
    const onStalled = () => {
      if (audioSourceRef.current === STREAM_URL) recoverStream();
      else schedulePlaylistStallRecovery();
    };
    const onWaiting = () => {
      if (audioSourceRef.current !== STREAM_URL) schedulePlaylistStallRecovery();
    };
    const onTimeUpdate = () => {
      if (!persistentAudio.paused && Math.abs(persistentAudio.currentTime) >= 0) clearPlaylistStallRecovery();
    };
    const onPlaying = () => {
      clearPlaylistStallRecovery();
      retryCount = 0;
      if (playlistEnabledRef.current) playlistShouldPlayRef.current = true;
      clearRetry();
      setIsConnecting(false);
      if (!liveEnabledRef.current) {
        playingRef.current = true;
        setPlaying(true);
      }
    };
    const onPause = () => {
      if (persistentAudio.paused) setIsConnecting(false);
      // Ao terminar uma faixa, alguns navegadores disparam "pause" antes de
      // "ended". Não podemos interpretar essa pausa técnica como clique do ouvinte.
      if (playlistEnabledRef.current && (persistentAudio.ended || playlistAdvancePendingRef.current || playlistContinueAfterAdvanceRef.current)) {
        playlistContinueAfterAdvanceRef.current = true;
        return;
      }
      // Uma pausa inesperada durante a playlist não deve ser confundida com
      // uma ação do ouvinte. O watchdog abaixo tenta retomar o mesmo arquivo.
      if (playlistEnabledRef.current && playlistShouldPlayRef.current && !liveEnabledRef.current) {
        return;
      }
      // Ignora o evento pause atrasado que o navegador emite ao trocar de fonte.
      const actualSource = persistentAudio.currentSrc || persistentAudio.src;
      if (!liveEnabledRef.current && persistentAudio.readyState > 0 && sameMediaSource(actualSource, audioSourceRef.current)) {
        playingRef.current = false;
        setPlaying(false);
      }
    };
    persistentAudio.addEventListener("ended", onEnded);
    persistentAudio.addEventListener("error", onStreamError);
    persistentAudio.addEventListener("stalled", onStalled);
    persistentAudio.addEventListener("waiting", onWaiting);
    persistentAudio.addEventListener("timeupdate", onTimeUpdate);
    persistentAudio.addEventListener("playing", onPlaying);
    persistentAudio.addEventListener("pause", onPause);
    // Recupera pausas inesperadas e travamentos de rede sem exigir novo clique.
    // A intenção só é ativada pelo botão Ouvir e desligada por pausa manual.
    const playlistWatchdog = window.setInterval(() => {
      if (!playlistEnabledRef.current || !playlistShouldPlayRef.current || liveEnabledRef.current) return;
      if (playlistAdvancePendingRef.current || playlistContinueAfterAdvanceRef.current || playlistRecoveryInFlightRef.current) return;
      if (!persistentAudio.paused || persistentAudio.ended || document.visibilityState === "prerender") return;
      if (!sameMediaSource(persistentAudio.currentSrc || persistentAudio.src, audioSourceRef.current)) return;
      playlistRecoveryInFlightRef.current = true;
      void persistentAudio.play().then(() => {
        playingRef.current = true;
        setPlaying(true);
        setIsConnecting(false);
        setAviso("");
      }).catch((error) => {
        console.warn("[radio-playback] Não foi possível retomar a playlist automaticamente:", error);
      }).finally(() => {
        playlistRecoveryInFlightRef.current = false;
      });
    }, 4000);
    return () => {
      window.clearInterval(playlistWatchdog);
      clearRetry();
      clearPlaylistStallRecovery();
      persistentAudio.removeEventListener("ended", onEnded);
      persistentAudio.removeEventListener("error", onStreamError);
      persistentAudio.removeEventListener("stalled", onStalled);
      persistentAudio.removeEventListener("waiting", onWaiting);
      persistentAudio.removeEventListener("timeupdate", onTimeUpdate);
      persistentAudio.removeEventListener("playing", onPlaying);
      persistentAudio.removeEventListener("pause", onPause);
    };
  }, []);
  const radioDuckRef = useRef(false);
  const duckRadioForJingle = () => {
    const mainAudio = audio.current;
    if (!mainAudio || radioDuckRef.current) return;
    radioDuckRef.current = true;
    mainAudio.volume = Math.min(volumeRef.current / 100, 0.06);
  };
  const restoreRadioAfterJingle = () => {
    const mainAudio = audio.current;
    if (!mainAudio || !radioDuckRef.current) return;
    radioDuckRef.current = false;
    mainAudio.volume = volumeRef.current / 100;
  };

  useEffect(() => {
    if (audio.current) audio.current.volume = radioDuckRef.current ? Math.min(volume / 100, 0.12) : volume / 100;
    if (jingleAudio.current) jingleAudio.current.volume = 1;
    liveAudioElementsRef.current.forEach((element) => { element.volume = volume / 100; });
  }, [volume]);
  const activeTrackId = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    let syncing = false;
    let cachedJingles: RadioJingle[] = [];
    let lastJinglesFetchAt = 0;
    const syncRadio = async () => {
      if (syncing) return;
      syncing = true;
      try {
        const refreshJingles = Date.now() - lastJinglesFetchAt >= 60_000;
        const [radioState, fetchedJingles] = await Promise.all([
          fetchRadioState(),
          refreshJingles ? fetchJingles() : Promise.resolve(cachedJingles),
        ]);
        if (refreshJingles) {
          cachedJingles = fetchedJingles;
          lastJinglesFetchAt = Date.now();
        }
        const { settings, track, playlistTracks } = radioState;
        const jingles = cachedJingles;
        if (!active) return;
        // A nova ativação no Admin deve permitir tocar novamente a mesma faixa,
        // inclusive quando ela já havia terminado neste navegador.
        const playbackStartedAt = settings.playback_started_at || null;
        if (playbackStartedAt !== lastPlaybackStartedAt.current) {
          lastPlaybackStartedAt.current = playbackStartedAt;
          endedTrackId.current = null;
          playlistCompletedRef.current = false;
        }
        const playlistKey = (settings.playlist_track_ids || []).join("|");
        if (playlistKey !== playlistOrderKeyRef.current) {
          playlistOrderKeyRef.current = playlistKey;
          playlistCompletedRef.current = false;
        }
        playlistTracksRef.current = playlistTracks;
        playlistEnabledRef.current = Boolean(settings.playlist_enabled && playlistTracks.length);
        const serverTrackIndex = playlistTracks.findIndex((item) => item.id === settings.selected_track_id);
        if (playlistEnabledRef.current && serverTrackIndex >= 0) {
          playlistIndexRef.current = serverTrackIndex;
          if (playlistTrackIdRef.current !== settings.selected_track_id) {
            playlistTrackIdRef.current = settings.selected_track_id;
            endedTrackId.current = null;
            playlistCompletedRef.current = false;
          }
          playlistStartedAtRef.current = settings.playback_started_at || null;
        } else if (!playlistEnabledRef.current) {
          playlistTrackIdRef.current = null;
          playlistStartedAtRef.current = null;
          playlistAdvancePendingRef.current = false;
        }
        const orderedJingles = jingles.filter((item) => item.enabled !== false).sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime() || a.id.localeCompare(b.id));
        const orderKey = orderedJingles.map((item) => item.id).join("|");
        if (orderKey !== autoJingleOrderKey.current) {
          autoJingleOrderKey.current = orderKey;
          jinglesRef.current = orderedJingles;
          const lastIndex = orderedJingles.findIndex((item) => item.id === lastAutoJingleId.current);
          autoJingleIndex.current = lastIndex >= 0 ? (lastIndex + 1) % Math.max(orderedJingles.length, 1) : 0;
        } else {
          jinglesRef.current = orderedJingles;
        }
        setCurrentRequestAuthor(settings.request_author_track_id && settings.request_author_track_id === track?.id ? (settings.request_author || "") : "");
        const broadcastJingleAt = settings.active_jingle_started_at;
        if (!broadcastJingleInitialized.current) {
          lastBroadcastJingleAt.current = broadcastJingleAt;
          broadcastJingleInitialized.current = true;
        } else if (broadcastJingleAt && broadcastJingleAt !== lastBroadcastJingleAt.current) {
          lastBroadcastJingleAt.current = broadcastJingleAt;
          const broadcastJingle = jingles.find((item) => item.id === settings.active_jingle_id && item.enabled !== false);
          if (broadcastJingle && jingleAudio.current) {
            jingleAudio.current.src = trackUrl(broadcastJingle.storage_path);
            jingleAudio.current.currentTime = 0;
            void jingleAudio.current.play().catch(() => {
              setAviso("Uma vinheta foi enviada ao ar. Toque em Ouvir para permitir a reprodução no seu dispositivo.");
            });
          }
        }
        jinglesEnabledRef.current = settings.jingles_enabled;
        const nextJingleInterval = settings.jingle_interval_minutes || 15;
        if (jingleIntervalRef.current !== nextJingleInterval) {
          jingleIntervalRef.current = nextJingleInterval;
          lastJingleSlot.current = Math.floor(Date.now() / (nextJingleInterval * 60_000));
        }
        liveEnabledRef.current = settings.live_enabled;
        if (settings.live_enabled && !liveRoomRef.current) {
          try {
            const { serverUrl, token } = await requestLiveKitToken("listener");
            const liveKitUrl = "https://esm.sh/livekit-client@2.15.0";
            const liveKit = await import(/* @vite-ignore */ liveKitUrl);
            const room = new liveKit.Room({ adaptiveStream: true, dynacast: true });
            room.on(liveKit.RoomEvent.TrackSubscribed, (track: any) => {
              if (track.kind === liveKit.Track.Kind.Audio) {
                const element = track.attach() as HTMLAudioElement;
                element.autoplay = true;
                element.style.display = "none";
                document.body.appendChild(element);
                liveAudioElementsRef.current.push(element);
                void element.play().catch(() => {});
              }
            });
            room.on(liveKit.RoomEvent.TrackUnsubscribed, (track: any) => {
              track.detach().forEach((element: HTMLMediaElement) => element.remove());
              liveAudioElementsRef.current = liveAudioElementsRef.current.filter((element) => element.isConnected);
            });
            await room.connect(serverUrl, token);
            liveRoomRef.current = room;
            // Preserve whether the listener had started the radio before live audio pauses it.
            const mainAudio = audio.current;
            resumeRadioAfterLiveRef.current = Boolean(mainAudio && !mainAudio.paused);
            mainAudio?.pause();
            if (jingleAudio.current) jingleAudio.current.pause();
            setTrackTitle("Transmissão ao vivo");
          } catch (liveError) {
            console.error("Não foi possível conectar à transmissão ao vivo", liveError);
          }
        } else if (!settings.live_enabled && liveRoomRef.current) {
          try { await liveRoomRef.current.disconnect(); } catch {}
          liveRoomRef.current = null;
          liveAudioElementsRef.current.forEach((element) => {
            try { element.pause(); } catch {}
            element.remove();
          });
          liveAudioElementsRef.current = [];
          // Resume immediately after the live room is disconnected; don't depend on
          // React's "playing" state, which becomes false when we pause for the live feed.
          const shouldResume = resumeRadioAfterLiveRef.current;
          resumeRadioAfterLiveRef.current = false;
          if (shouldResume && audio.current) {
            void audio.current.play().then(() => setPlaying(true)).catch(() => {
              setAviso("A transmissão ao vivo terminou. Toque em Ouvir para retomar a rádio.");
            });
          }
        }
        const queuedTrack = settings.playlist_enabled && playlistTracks.length
          ? playlistTracks.find((item) => item.id === settings.selected_track_id) || null
          : null;
        const effectiveTrack = queuedTrack || track;
        const playbackSettings = queuedTrack ? { ...settings, selected_track_id: queuedTrack.id } : settings;
        const target = playlistCompletedRef.current && settings.playlist_enabled
          ? { mode: "live" as const, title: "Rádio ao vivo", trackId: null, youtubeId: null, storagePath: null, cacheKey: null }
          : resolvePlaybackTarget(playbackSettings, effectiveTrack);
        // Corrige diferenças de relógio/buffer entre ouvintes enquanto a faixa
        // é a mesma. O relógio do servidor determina o ponto correto da música.
        if (playlistEnabledRef.current && playlistStartedAtRef.current && target.mode === "library" && audio.current) {
          const startedAt = Date.parse(playlistStartedAtRef.current);
          const player = audio.current;
          if (Number.isFinite(startedAt) && sameMediaSource(player.currentSrc || player.src, trackUrl(effectiveTrack?.storage_path || "")) && player.readyState >= 1) {
            const elapsed = Math.max(0, (Date.now() - startedAt) / 1000);
            const duration = Number.isFinite(player.duration) ? player.duration : 0;
            const desired = duration > 0 ? Math.min(elapsed, Math.max(0, duration - 0.5)) : elapsed;
            if (Math.abs(player.currentTime - desired) > 2.5) {
              try { player.currentTime = desired; } catch {}
            }
          }
        }
        if (target.mode === "youtube" && target.youtubeId) {
          // Só reinicializa o modo quando o ID do vídeo realmente muda.
          if (youtubeMusicIdRef.current !== target.youtubeId) {
            if (audio.current && !audio.current.paused) audio.current.pause();
            if (jingleAudio.current && !jingleAudio.current.paused) jingleAudio.current.pause();
            setPlaying(false);
            youtubeMusicIdRef.current = target.youtubeId;
            setYoutubeMusicId(target.youtubeId);
          }
          if (!sameMediaSource(audio.current?.src, STREAM_URL)) setAudioSource(STREAM_URL);
          setTrackTitle(target.title);
        } else if (target.mode === "library" && track && target.trackId && endedTrackId.current !== target.trackId) {
          setYoutubeMusicId("");
          // Use the exact public Storage URL used by the Admin preview. Avoid appending
          // a cache-busting query to audio media URLs, which can cause some browser/
          // Storage combinations to return a response the media decoder cannot read.
          const targetTrackUrl = trackUrl(track.storage_path);
          const currentPlayerSource = audio.current?.currentSrc || audio.current?.src || "";
          // Fonte e faixa só mudam quando a seleção mudou de verdade.
          if (activeTrackId.current !== target.trackId || !sameMediaSource(currentPlayerSource, targetTrackUrl)) {
            activeTrackId.current = target.trackId;
            endedTrackId.current = null;
            setAudioSource(targetTrackUrl);
          }
          setTrackTitle(target.title);
        } else {
          setYoutubeMusicId("");
          if (target.mode === "live") endedTrackId.current = null;
          if (!sameMediaSource(audio.current?.src, STREAM_URL)) setAudioSource(STREAM_URL);
          setTrackTitle(target.mode === "library" ? "Rádio ao vivo" : target.title);
        }
      } catch {
        // Se o Supabase estiver indisponível, a transmissão ao vivo continua como alternativa.
      } finally {
        syncing = false;
      }
    };
    void syncRadio();
    // Detecta o início/fim da transmissão mais rapidamente sem sobrepor consultas.
    const interval = window.setInterval(() => void syncRadio(), 5000);
    const jingleScheduler = window.setInterval(() => {
      const mainAudio = audio.current;
      const overlay = jingleAudio.current;
      const intervalMs = Math.max(1, jingleIntervalRef.current) * 60_000;
      const now = Date.now();
      const currentSlot = Math.floor(now / intervalMs);
      if (!playingRef.current || !mainAudio || mainAudio.paused || !overlay || !jinglesEnabledRef.current || jinglesRef.current.length === 0) return;
      if (!overlay.paused && !overlay.ended) return;
      // Usa os mesmos blocos de horário do cronômetro do painel.
      // Assim, todos os ouvintes seguem o mesmo intervalo ao recarregar a página.
      if (currentSlot <= lastJingleSlot.current) return;
      const list = jinglesRef.current;
      if (list.length === 0) return;

      // Reproduz todas em sequência: a mais antiga primeiro, depois a próxima.
      const nextIndex = autoJingleIndex.current % list.length;
      const jingle = list[nextIndex];
      if (!jingle) return;

      overlay.src = trackUrl(jingle.storage_path);
      overlay.currentTime = 0;
      duckRadioForJingle();
      void overlay.play().then(() => {
        lastAutoJingleId.current = jingle.id;
        autoJingleIndex.current = (nextIndex + 1) % list.length;
        lastJingleSlot.current = currentSlot;
      }).catch((error) => {
        console.error("Não foi possível reproduzir a vinheta:", jingle.title, error);
      });
    }, 1000);
    return () => { active = false; window.clearInterval(interval); window.clearInterval(jingleScheduler); };
  }, []);

  // Guarda a posição da música personalizada para continuar do mesmo ponto
  // após atualizar a página. O áudio permanece no elemento global da raiz.
  useEffect(() => {
    const player = document.getElementById("radio-main-audio") as HTMLAudioElement | null;
    if (!player) return;
    const savePosition = () => {
      const source = player.currentSrc || player.src;
      if (!source || sameMediaSource(source, STREAM_URL)) return;
      try {
        window.localStorage.setItem("radio_custom_playback_state", JSON.stringify({
          source,
          currentTime: Number.isFinite(player.currentTime) ? player.currentTime : 0,
          wasPlaying: !player.paused && !player.ended,
          savedAt: Date.now(),
        }));
      } catch {}
    };
    const saveOnHide = () => savePosition();
    const saveWhenHidden = () => {
      if (document.visibilityState === "hidden") savePosition();
    };
    player.addEventListener("timeupdate", savePosition);
    player.addEventListener("pause", savePosition);
    player.addEventListener("ended", savePosition);
    player.addEventListener("seeking", savePosition);
    window.addEventListener("pagehide", saveOnHide);
    window.addEventListener("beforeunload", saveOnHide);
    document.addEventListener("visibilitychange", saveWhenHidden);
    return () => {
      savePosition();
      player.removeEventListener("timeupdate", savePosition);
      player.removeEventListener("pause", savePosition);
      player.removeEventListener("ended", savePosition);
      player.removeEventListener("seeking", savePosition);
      window.removeEventListener("pagehide", saveOnHide);
      window.removeEventListener("beforeunload", saveOnHide);
      document.removeEventListener("visibilitychange", saveWhenHidden);
    };
  }, []);

  // A troca de fonte é aplicada em um único lugar. Se já havia áudio tocando,
  // tenta retomar a nova faixa sem permitir que um AbortError derrube o player.
  useEffect(() => {
    const player = audio.current ?? (document.getElementById("radio-main-audio") as HTMLAudioElement | null);
    if (!player) return;
    audio.current = player;
    const nextSource = audioSource;
    const currentSource = player.getAttribute("src") || player.src;
    // A transmissão ao vivo é reproduzida pelo player incorporado da XCast.
    // O elemento de áudio local fica reservado para faixas da Biblioteca.
    if (nextSource === STREAM_URL) {
      // Troca de volta para a transmissão ao vivo sem interromper a navegação.
      const currentLiveSource = player.getAttribute("src") || player.src;
      if (!sameMediaSource(currentLiveSource, STREAM_URL)) {
        const shouldResumeLive = (playingRef.current || playlistContinueAfterAdvanceRef.current) && !liveEnabledRef.current;
        player.src = STREAM_URL;
        player.load();
        if (shouldResumeLive) {
          void player.play().then(() => {
            playlistContinueAfterAdvanceRef.current = false;
            playingRef.current = true;
            setPlaying(true);
          }).catch(() => {
            playlistContinueAfterAdvanceRef.current = false;
            playingRef.current = false;
            setPlaying(false);
          });
        }
      }
      return;
    }
    if (sameMediaSource(currentSource, nextSource)) return;
    const shouldResume = (playingRef.current || playlistContinueAfterAdvanceRef.current) && !youtubeMusicIdRef.current && !liveEnabledRef.current;

    // Registra o listener antes de trocar a fonte/carregar. Em arquivos já em
    // cache, loadedmetadata pode chegar muito rápido e não pode ser perdido.
    let restored = false;
    const restoreSavedPosition = () => {
      if (restored) return;
      restored = true;
      player.removeEventListener("loadedmetadata", restoreSavedPosition);
      try {
        // Em playlist, a posição vem do relógio compartilhado do servidor,
        // nunca do localStorage individual deste aparelho.
        if (playlistEnabledRef.current && playlistStartedAtRef.current) {
          const startedAt = Date.parse(playlistStartedAtRef.current);
          if (Number.isFinite(startedAt)) {
            const elapsed = Math.max(0, (Date.now() - startedAt) / 1000);
            const duration = Number.isFinite(player.duration) ? player.duration : 0;
            player.currentTime = duration > 0 ? Math.min(elapsed, Math.max(0, duration - 0.5)) : elapsed;
          }
          return;
        }
        const raw = window.localStorage.getItem("radio_custom_playback_state");
        const saved = raw ? JSON.parse(raw) as { source?: string; currentTime?: number; wasPlaying?: boolean; savedAt?: number } : null;
        if (!saved?.source || !sameMediaSource(saved.source, nextSource)) return;
        const savedTime = Number(saved.currentTime);
        if (!Number.isFinite(savedTime) || savedTime < 0) return;
        const duration = Number.isFinite(player.duration) ? player.duration : 0;
        player.currentTime = duration > 0 ? Math.min(savedTime, Math.max(0, duration - 1)) : savedTime;
        if (saved.wasPlaying) {
          void player.play().then(() => {
            playingRef.current = true;
            setPlaying(true);
          }).catch(() => {
            playingRef.current = false;
            setPlaying(false);
            setAviso("A música foi recuperada do ponto salvo. Toque em Ouvir para continuar.");
          });
        }
      } catch {}
    };
    player.addEventListener("loadedmetadata", restoreSavedPosition);
    player.src = nextSource;
    player.load();
    if (player.readyState >= 1) restoreSavedPosition();

    if (shouldResume) {
      void player.play().then(() => {
        playlistContinueAfterAdvanceRef.current = false;
        playingRef.current = true;
        setPlaying(true);
      }).catch((error) => {
        // load()/troca rápida de fonte pode abortar a primeira tentativa de play().
        // Mantém a intenção de tocar e tenta novamente quando o novo áudio estiver pronto.
        if (error instanceof DOMException && error.name === "AbortError") {
          const retryWhenReady = () => {
            if (!playlistContinueAfterAdvanceRef.current || !sameMediaSource(player.currentSrc || player.src, nextSource)) return;
            void player.play().then(() => {
              playlistContinueAfterAdvanceRef.current = false;
              playingRef.current = true;
              setPlaying(true);
            }).catch((retryError) => {
              if (retryError instanceof DOMException && retryError.name === "AbortError") return;
              playlistContinueAfterAdvanceRef.current = false;
              playingRef.current = false;
              setPlaying(false);
            });
          };
          player.addEventListener("canplay", retryWhenReady, { once: true });
          return;
        }
        playlistContinueAfterAdvanceRef.current = false;
        playingRef.current = false;
        setPlaying(false);
      });
    }
  }, [audioSource]);

  useEffect(() => () => {
    try { void liveRoomRef.current?.disconnect(); } catch {}
    liveAudioElementsRef.current.forEach((element) => element.remove());
  }, []);

  const handleAudioEnded = () => {
    if (audioSource !== STREAM_URL) {
      endedTrackId.current = activeTrackId.current;
      setAudioSource(STREAM_URL);
      setTrackTitle("Rádio ao vivo");
    }
  };

  const toggle = async () => {
    // Resolve o elemento persistente no próprio clique para evitar ref/state desatualizado.
    const player = audio.current ?? (typeof document !== "undefined" ? document.getElementById("radio-main-audio") as HTMLAudioElement | null : null);
    if (!player) {
      setAviso("O reprodutor ainda está carregando. Atualize a página e tente novamente.");
      return;
    }
    audio.current = player;
    // Evita que o elemento persistente fique silenciado ou com volume zerado.
    player.muted = false;
    if (volume <= 0) {
      setVolume(80);
      player.volume = 0.8;
    } else {
      player.volume = Math.min(1, Math.max(0.01, volume / 100));
    }
    // Se a fonte escolhida é YouTube, controle o iframe em vez do áudio da transmissão.
    if (youtubeMusicId) {
      const youtubeFrame = document.querySelector<HTMLIFrameElement>('iframe[title="Player da rádio — música do YouTube"]');
      if (!youtubeFrame?.contentWindow) {
        setAviso("O player do YouTube ainda está carregando. Aguarde alguns segundos e tente novamente.");
        return;
      }
      const command = (func: "playVideo" | "pauseVideo") => youtubeFrame.contentWindow?.postMessage(
        JSON.stringify({ event: "command", func, args: "" }),
        "https://www.youtube-nocookie.com"
      );
      if (playing) {
        command("pauseVideo");
        setPlaying(false);
        setIsConnecting(false);
      } else {
        setAviso("");
        setIsConnecting(true);
        command("playVideo");
        // Reenvia o comando após o iframe terminar a inicialização do player.
        window.setTimeout(() => command("playVideo"), 350);
        window.setTimeout(() => {
          setIsConnecting(false);
          setPlaying(true);
        }, 900);
      }
      return;
    }

    // O estado React pode ficar desatualizado quando o navegador interrompe
    // a mídia ou quando a página volta do segundo plano. O estado real do
    // elemento de áudio é a fonte de verdade para decidir play/pause.
    const isActuallyPlaying = liveEnabledRef.current
      ? liveAudioElementsRef.current.some((element) => !element.paused && !element.ended)
      : !player.paused && !player.ended;
    if (isActuallyPlaying) {
      playlistShouldPlayRef.current = false;
      playlistContinueAfterAdvanceRef.current = false;
      setIsConnecting(false);
      player.pause();
      if (jingleAudio.current) jingleAudio.current.pause();
      liveAudioElementsRef.current.forEach((element) => element.pause());
      setPlaying(false);
      return;
    }

    setAviso("");
    if (playlistEnabledRef.current) playlistShouldPlayRef.current = true;
    setIsConnecting(true);
    try {
      if (liveEnabledRef.current) {
        const tracks = liveAudioElementsRef.current;
        if (!tracks.length) throw new Error("Transmissão ao vivo indisponível");
        await Promise.all(tracks.map((element) => element.play()));
      } else {
        // Garante que o áudio esteja apontando para a fonte selecionada antes de tocar.
        const targetSource = audioSource || STREAM_URL;
        const currentSource = player.currentSrc || player.src;
        if (!currentSource || currentSource !== new URL(targetSource, window.location.href).href || player.error) {
          player.src = targetSource;
          player.load();
        }
        player.preload = "auto";
        player.muted = false;
        player.volume = radioDuckRef.current ? Math.min(volume / 100, 0.12) : Math.min(1, Math.max(0.01, volume / 100));
        // A Promise de play() é a confirmação principal do navegador. Não
        // espere exclusivamente pelo evento "playing", que pode não chegar em
        // alguns streams contínuos mesmo quando play() já foi aceito.
        let playTimeoutId: number | undefined;
        try {
          await Promise.race([
            player.play(),
            new Promise<never>((_, reject) => {
              playTimeoutId = window.setTimeout(
                () => reject(new Error("A transmissão não começou a tocar em 12 segundos.")),
                12000
              );
            }),
          ]);
        } finally {
          if (playTimeoutId !== undefined) window.clearTimeout(playTimeoutId);
        }
      }
      lastJingleSlot.current = Math.floor(Date.now() / (jingleIntervalRef.current * 60_000));
      setPlaying(true);
      setIsConnecting(false);
    } catch (error) {
      setIsConnecting(false);
      setPlaying(false);
      const mediaError = player.error;
      console.error("[radio-playback] Falha ao iniciar a reprodução", {
        error,
        mediaErrorCode: mediaError?.code,
        mediaErrorMessage: mediaError?.message,
        source: player.currentSrc || player.src || audioSource || STREAM_URL,
        readyState: player.readyState,
        networkState: player.networkState,
      });
      setAviso(mediaError
        ? (audioSource !== STREAM_URL
            ? "Não foi possível iniciar esta música personalizada. Tente novamente; se persistir, reenvie o arquivo em MP3."
            : "O link da transmissão não está entregando áudio no momento. Verifique o link de reprodução no painel da rádio.")
        : error instanceof Error && error.message.includes("12 segundos")
          ? "O áudio demorou para responder. Verifique a conexão e tente novamente."
          : "Não foi possível iniciar o áudio. Confira sua conexão e tente novamente.");
    }
  };

  return (
    <div className="min-h-screen">
      <audio ref={jingleAudio} preload="none" aria-hidden="true" onPlay={duckRadioForJingle} onEnded={restoreRadioAfterJingle} onPause={restoreRadioAfterJingle} onError={restoreRadioAfterJingle} />
      <header className="sticky top-0 z-20 animate-slide-down border-b bg-card/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl min-w-0 items-center justify-between gap-2 px-3 py-3 sm:px-5">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-initial sm:gap-3">
            <img src={RADIO_LOGO} alt="Logo da Rádio Assembleia de Deus Tucumã" className="h-9 w-9 shrink-0 object-contain sm:h-12 sm:w-12" />
            <div className="flex min-w-0 items-center gap-1 sm:gap-1.5">
              <span className="min-w-0 text-[10px] font-extrabold uppercase leading-tight tracking-normal text-primary sm:truncate sm:text-base sm:tracking-wide">ASSEMBLÉIA DE DEUS <span className="block sm:inline">TUCUMÃ</span></span>
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" role="img" aria-label="Verificado" className="h-6 w-6 shrink-0">
                <path fill="#1689ff" stroke="#1689ff" strokeWidth="1.5" strokeLinejoin="round" d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/>
                <path d="m16 9-5.5 5.5L8 12" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
          </div>
          <nav className="hidden items-center gap-8 text-sm font-bold text-primary lg:flex">
            <a href="#programacao">Programação</a>
            <Link to="/sobre">Sobre</Link>
            <Link to="/doacoes">Doar</Link>
            <a href="#contato">Contato</a>
            {showAdminLink && <Link to="/admin" className="rounded-full bg-flame-gradient px-5 py-2 font-extrabold text-primary-foreground shadow-glow transition hover:scale-105">Admin</Link>}
          </nav>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {showAdminLink && <Link to="/admin" className="inline-flex items-center justify-center rounded-full border border-primary px-3 py-2 text-xs font-extrabold text-primary transition hover:bg-primary/10 lg:hidden">Admin</Link>}
            <button onClick={() => document.getElementById("radio-player")?.scrollIntoView({ behavior: "smooth", block: "center" })} className="flex shrink-0 items-center gap-1.5 rounded-full bg-flame-gradient px-2.5 py-2 text-xs font-bold text-primary-foreground shadow-glow sm:gap-2 sm:px-5 sm:text-sm">
              <Radio className="h-4 w-4" /> <span className="hidden xs:inline">Ao vivo</span><span className="xs:hidden">Ouvir</span>
            </button>
          </div>
        </div>
      </header>

      <section className="bg-deep-gradient text-primary-foreground">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 sm:gap-10 sm:px-5 sm:py-16 lg:grid-cols-2 lg:gap-12 lg:py-20">
          <div>
            <span className="inline-flex animate-fade-up items-center gap-2 rounded-full border border-primary-foreground/20 px-3 py-1 text-xs font-bold uppercase tracking-widest">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" /> No ar agora
            </span>
            <h1 className="mt-6 animate-fade-up break-words font-display text-4xl leading-tight sm:text-5xl lg:text-6xl" style={{ animationDelay: "120ms" }}>
              Rádio <span className="text-flame-gradient">Assembleia</span> de Deus Tucumã
            </h1>
            <p className="mt-5 max-w-md animate-fade-up text-lg opacity-80" style={{ animationDelay: "240ms" }}>
              Louvores, pregações e a Palavra de Deus 24 horas por dia, onde você estiver.
            </p>
          </div>

          <div id="radio-player" className="min-w-0 animate-scale-in rounded-3xl bg-card p-4 text-foreground shadow-glow sm:p-8" style={{ animationDelay: "180ms" }}>
            <img src={RADIO_LOGO} alt="Logo oficial da Rádio Assembleia de Deus Tucumã" className="mx-auto h-24 w-24 max-w-full animate-float object-contain sm:h-40 sm:w-40" />
            <div className="mt-5 flex min-w-0 flex-col items-stretch gap-3 sm:mt-6 sm:flex-row sm:items-center sm:gap-5">
              <button onClick={toggle} aria-label={playing ? "Pausar" : "Ouvir"} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-flame-gradient text-primary-foreground shadow-glow transition hover:scale-105 sm:h-20 sm:w-20">
                {playing ? <Pause className="h-7 w-7 sm:h-9 sm:w-9" /> : <Play className="ml-1 h-7 w-7 sm:h-9 sm:w-9" />}
              </button>
              <div className="min-w-0 flex-1">
                <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground"><span className={`h-2.5 w-2.5 rounded-full bg-emerald-500 ${playing ? "animate-pulse" : "opacity-40"}`} aria-label={playing ? "Rádio online" : "Rádio offline"} />Tocando agora</p>
                <p className="mt-1 min-w-0 break-words [overflow-wrap:anywhere] font-display text-base leading-snug text-primary sm:text-xl">{trackTitle}</p>
                {isConnecting && <p role="status" aria-live="polite" className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-sm font-bold text-primary"><span>Conectando</span><span className="inline-flex items-center gap-0" aria-label="Conectando"><span aria-hidden="true" className="inline-block font-black text-xl">.</span><span aria-hidden="true" className="inline-block font-black text-xl">.</span><span aria-hidden="true" className="inline-block font-black text-xl" style={{ animation: "pulse 0.65s steps(1, end) infinite" }}>.</span></span></p>}
                {currentRequestAuthor && trackTitle !== "Rádio ao vivo" && trackTitle !== "Transmissão ao vivo" && <p className="mt-1 break-words text-sm font-medium text-muted-foreground">Pedido por: <span className="font-bold text-primary">{currentRequestAuthor}</span></p>}
                {trackTitle !== "Rádio ao vivo" && (
                  <div className="mt-2 flex h-8 max-w-full items-end gap-1 overflow-hidden" aria-hidden="true">
                    {Array.from({ length: 18 }).map((_, i) => (
                      <span key={i} className={`w-1.5 rounded-full bg-blue-gradient ${playing ? "animate-eq" : "h-2"}`} style={{ height: "100%", animationDelay: `${(i % 6) * 0.12}s`, transform: playing ? undefined : "scaleY(0.25)" }} />
                    ))}
                  </div>
                )}
                <div className="mt-4 flex min-w-0 items-center gap-2 sm:gap-3" aria-label="Controle de volume">
                  {volume === 0 ? <VolumeX className="h-5 w-5 shrink-0 text-muted-foreground" /> : <Volume2 className="h-5 w-5 shrink-0 text-muted-foreground" />}
                  <input type="range" min="0" max="100" step="1" value={volume} onChange={(event) => setVolume(Number(event.target.value))} aria-label="Volume da rádio" className="h-2 min-w-0 flex-1 cursor-pointer accent-primary" />
                  <span className="w-10 text-right text-xs font-semibold tabular-nums text-muted-foreground">{volume}%</span>
                </div>
              </div>
            </div>
            {aviso && <p className="mt-4 text-center text-sm font-semibold text-flame">{aviso}</p>}
          </div>
        </div>
        <div className="h-2 bg-flame-gradient" />
      </section>



      {youtubeMusicId && <section aria-label="Música personalizada do YouTube" className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-5 sm:py-8"><div className="mx-auto w-full overflow-hidden rounded-2xl border bg-card p-3 shadow-sm sm:p-5"><p className="mb-3 text-sm font-bold text-primary sm:text-base">Música personalizada do YouTube</p><div className="relative mx-auto w-full max-w-4xl overflow-hidden rounded-xl bg-black" style={{ aspectRatio: "16 / 9" }}><iframe key={youtubeMusicId} src={`https://www.youtube-nocookie.com/embed/${youtubeMusicId}?autoplay=0&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(typeof window !== "undefined" ? window.location.origin : "")}`} title="Player da rádio — música do YouTube" allow="autoplay; encrypted-media; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen className="absolute inset-0 h-full w-full border-0" /></div></div></section>}

      {sponsors.length > 0 && (
        <section aria-labelledby="sponsors-title" className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
          <Reveal>
          <div className="text-center"><p className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">Apoiam nossa rádio</p><h2 id="sponsors-title" className="mt-2 font-display text-3xl text-primary sm:text-4xl">Patrocinadores e apoiadores</h2><p className="mt-2 text-sm text-muted-foreground">Conheça quem fortalece este projeto.</p></div>
          <div className="relative mx-auto mt-8 max-w-4xl overflow-hidden rounded-2xl border bg-card p-3 shadow-sm sm:p-5">
            <div className="flex transition-transform duration-700 ease-in-out motion-reduce:transition-none" style={{ transform: `translateX(-${activeSponsor * 100}%)` }} aria-live="polite">
              {sponsors.map((sponsor) => {
                const banner = <img src={trackUrl(sponsor.image_path)} alt={sponsor.name} loading="lazy" className="mx-auto block h-auto max-h-80 w-full object-contain" />;
                return <article key={sponsor.id} className="w-full min-w-full shrink-0">
                  {sponsor.link_url ? <a href={sponsor.link_url} target="_blank" rel="noopener noreferrer" aria-label={`Visitar ${sponsor.name}`} className="block rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">{banner}</a> : banner}
                  <p className="mt-3 text-center text-sm font-bold text-primary">{sponsor.name}</p>
                </article>;
              })}
            </div>
            {sponsors.length > 1 && <>
              <button type="button" aria-label="Patrocinador anterior" onClick={() => setActiveSponsor((current) => (current - 1 + sponsors.length) % sponsors.length)} className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-background/90 text-primary shadow-md transition hover:bg-background">‹</button>
              <button type="button" aria-label="Próximo patrocinador" onClick={() => setActiveSponsor((current) => (current + 1) % sponsors.length)} className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-background/90 text-primary shadow-md transition hover:bg-background">›</button>
              <div className="mt-4 flex justify-center gap-2">
                {sponsors.map((sponsor, index) => <button key={sponsor.id} type="button" aria-label={`Mostrar patrocinador ${sponsor.name}`} aria-current={activeSponsor === index ? "true" : undefined} onClick={() => setActiveSponsor(index)} className={`h-2.5 rounded-full transition-all ${activeSponsor === index ? "w-6 bg-primary" : "w-2.5 bg-muted-foreground/40 hover:bg-muted-foreground"}`} />)}
              </div>
            </>}
          </div>
          </Reveal>
        </section>
      )}




      <RadioPublicationsFeed />

      <section id="videos" aria-labelledby="youtube-videos-title" className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">Assista e compartilhe</p><h2 id="youtube-videos-title" className="mt-2 font-display text-3xl text-primary sm:text-4xl">Vídeos da rádio</h2><p className="mt-2 text-sm text-muted-foreground">Mensagens, transmissões e conteúdos selecionados pela nossa equipe.</p></div><Link to="/videos" className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground transition hover:opacity-90">Ver todos os vídeos <Youtube className="h-4 w-4" /></Link></div>
        {youtubeVideos.length > 0 ? <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{youtubeVideos.slice(0, 3).map(video => <a key={video.id} href={`/videos?video=${encodeURIComponent(video.id)}`} className="group overflow-hidden rounded-2xl border bg-card shadow-sm transition hover:-translate-y-1 hover:shadow-glow"><div className="relative aspect-video bg-muted"><img src={`https://i.ytimg.com/vi/${video.youtube_id}/hqdefault.jpg`} alt="" loading="lazy" className="h-full w-full object-cover transition group-hover:scale-[1.02]" /><span className="absolute inset-0 flex items-center justify-center bg-black/10 text-white"><span className="rounded-full bg-black/70 p-4"><Play className="h-6 w-6 fill-current" /></span></span></div><div className="p-5"><h3 className="font-display text-xl text-primary">{video.title}</h3>{video.description && <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">{video.description}</p>}</div></a>)}</div> : <div className="mt-8 rounded-2xl border border-dashed bg-card p-8 text-center"><Youtube className="mx-auto h-8 w-8 text-muted-foreground" /><p className="mt-3 font-bold">Novos vídeos em breve</p><p className="mt-1 text-sm text-muted-foreground">Os vídeos publicados pela equipe aparecerão aqui.</p></div>}
      </section>


      <section id="novidades" aria-labelledby="updates-title" className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
        <div className="text-center"><p className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">Fique por dentro</p><h2 id="updates-title" className="mt-2 font-display text-3xl text-primary sm:text-4xl">Novidades/Atualizações</h2><p className="mt-2 text-sm text-muted-foreground">Confira as últimas notícias e atualizações da nossa rádio.</p></div>
        {radioUpdates.length > 0 ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {radioUpdates.map((update) => (
              <article key={update.id} className="overflow-hidden rounded-2xl border bg-card shadow-sm transition hover:-translate-y-1 hover:shadow-glow">
                {update.link_url ? <a href={update.link_url} target="_blank" rel="noopener noreferrer" aria-label={`Saiba mais: ${update.title}`} className="block focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"><img src={trackUrl(update.image_path)} alt={update.title} loading="lazy" className="max-h-72 w-full bg-muted/20 object-contain" /></a> : <img src={trackUrl(update.image_path)} alt={update.title} loading="lazy" className="h-52 w-full object-cover" />}
                <div className="p-5"><h3 className="font-display text-xl text-primary">{update.title}</h3>{update.description && <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{update.description}</p>}{update.link_url && <a href={update.link_url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center font-bold text-primary underline underline-offset-4">Saiba mais ↗</a>}</div>
              </article>
            ))}
          </div>
        ) : (
          <div className="mx-auto mt-8 max-w-2xl rounded-2xl border border-dashed bg-card/50 px-6 py-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary"><Newspaper className="h-6 w-6" /></div>
            <h3 className="mt-4 font-display text-xl text-primary">Em breve, novidades!</h3>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Estamos preparando as próximas atualizações da rádio. Volte em breve para conferir.</p>
          </div>
        )}
      </section>

      <section id="programacao" className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="font-display text-4xl text-primary">Programação</h2>
        <p className="mt-2 text-muted-foreground">De segunda a domingo, sempre com você.</p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {programas.length > 0 ? programas.map((p) => (
            <div key={p.id} className="group rounded-2xl border bg-card p-6 transition hover:-translate-y-1 hover:shadow-glow">
              <div className="flex items-center gap-2 text-sm font-bold text-sky">
                <Clock className="h-4 w-4" /> {p.time_label}
              </div>
              <h3 className="mt-3 font-display text-xl text-primary">{p.title}</h3>
              {p.days && <p className="mt-1 text-xs font-bold text-muted-foreground">{p.days}</p>}
              <p className="mt-1 text-muted-foreground">{p.description}</p>
            </div>
          )) : <p className="col-span-full rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">A programação será atualizada em breve.</p>}
        </div>
      </section>

      <section id="contato" className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="font-display text-4xl text-primary">Fale com a rádio</h2>
        <p className="mt-3 max-w-2xl text-muted-foreground">Para falar com a equipe da Rádio Assembleia de Deus Tucumã, entre em contato pelo nosso WhatsApp oficial.</p>
        <a href="https://wa.me/559491045646" target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-3 font-bold text-white shadow-sm transition hover:bg-[#1fb95a]">
          <MessageCircle className="h-5 w-5" aria-hidden="true" /> Falar pelo WhatsApp
        </a>
      </section>

      <footer className="bg-deep text-primary-foreground pb-24 md:pb-0">
        <div className="h-1 bg-flame-gradient" />
        <div className="flex flex-col items-center justify-center gap-2 py-8 text-sm opacity-70"><p>© {new Date().getFullYear()} Rádio Assembleia de Deus</p></div>
      </footer>

      {requestOpen && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setRequestOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="music-request-title" className="w-full max-w-xl animate-in slide-in-from-bottom duration-300 rounded-t-3xl border bg-card p-5 text-foreground shadow-2xl sm:rounded-3xl sm:p-8">
            <div className="mx-auto mb-5 h-1.5 w-12 rounded-full bg-muted sm:hidden" />
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Music2 className="h-6 w-6" /></div>
                <h2 id="music-request-title" className="font-display text-2xl text-primary">Peça sua música</h2>
                <p className="mt-1 text-sm text-muted-foreground">Preencha os dados para enviar seu pedido à rádio.</p>
              </div>
              <button type="button" aria-label="Fechar formulário" onClick={() => setRequestOpen(false)} className="rounded-full border p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground">✕</button>
            </div>
            <form onSubmit={handleMusicRequest} className="max-h-[72vh] space-y-4 overflow-y-auto pb-1">
              <label className="block text-sm font-semibold">Seu nome
                <input required maxLength={100} value={requestPerson} onChange={(e) => setRequestPerson(e.target.value)} className="mt-2 w-full rounded-xl border bg-background px-4 py-3 font-normal" placeholder="Como podemos chamar você?" />
              </label>
              <label className="block text-sm font-semibold">Nome da música
                <input required maxLength={150} value={requestSong} onChange={(e) => setRequestSong(e.target.value)} className="mt-2 w-full rounded-xl border bg-background px-4 py-3 font-normal" placeholder="Nome da música ou do cantor" />
              </label>
              <label className="block text-sm font-semibold">Mensagem <span className="font-normal text-muted-foreground">(opcional)</span>
                <textarea maxLength={1000} rows={3} value={requestMessage} onChange={(e) => setRequestMessage(e.target.value)} className="mt-2 w-full resize-y rounded-xl border bg-background px-4 py-3 font-normal" placeholder="Deixe um recado ou uma dedicatória..." />
              </label>
              <button type="submit" disabled={requestSending} className="w-full rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground transition hover:opacity-90 disabled:opacity-60">{requestSending ? "Enviando pedido..." : "Enviar pedido de música"}</button>
              {requestStatus && <div role="status" aria-live="polite" className={`rounded-xl border p-3 text-sm font-semibold ${requestStatus.startsWith("✅") ? "border-emerald-300 bg-emerald-50 text-emerald-800" : "border-amber-300 bg-amber-50 text-amber-900"}`}>{requestStatus}</div>}
            </form>
          </section>
        </div>
      )}

      

      <nav aria-label="Navegação principal" className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-[#071438]/95 text-slate-300 shadow-[0_-8px_30px_rgba(0,0,0,0.25)] backdrop-blur-md">
        <div className="mx-auto grid max-w-5xl grid-cols-6">
          <a href="#inicio" aria-current={activeSection === "inicio" ? "page" : undefined} onClick={(e) => { e.preventDefault(); setActiveSection("inicio"); setRequestOpen(false); window.scrollTo({ top: 0, behavior: "smooth" }); }} className={`flex min-h-[76px] flex-col items-center justify-center gap-1.5 px-2 py-3 text-center transition ${activeSection === "inicio" ? "bg-[#ffd400]/15 text-[#ffd400]" : "hover:bg-white/10 hover:text-[#ffd400]"}`}>
            <Home className="h-7 w-7" strokeWidth={2.3} />
            <span className="text-xs font-extrabold sm:text-sm">INÍCIO</span>
          </a>
          <button type="button" aria-current={activeSection === "pedir-musica" ? "page" : undefined} onClick={() => { setActiveSection("pedir-musica"); setRequestStatus(""); setRequestOpen(true); }} className={`flex min-h-[76px] flex-col items-center justify-center gap-1.5 px-2 py-3 text-center transition ${activeSection === "pedir-musica" ? "bg-[#ffd400]/15 text-[#ffd400]" : "hover:bg-white/10 hover:text-[#ffd400]"}`}>
            <ListMusic className="h-7 w-7" strokeWidth={2.3} />
            <span className="text-xs font-extrabold sm:text-sm">PEDIR MÚSICA</span>
          </button>
          <Link to="/dowloads" className="flex min-h-[76px] flex-col items-center justify-center gap-1.5 px-2 py-3 text-center transition hover:bg-white/10 hover:text-[#ffd400]">
            <Download className="h-7 w-7" strokeWidth={2.3} />
            <span className="text-xs font-extrabold sm:text-sm">BAIXAR</span>
          </Link>
          <Link to="/videos" className="flex min-h-[76px] flex-col items-center justify-center gap-1.5 px-1 py-3 text-center transition hover:bg-white/10 hover:text-[#ffd400]">
            <Youtube className="h-7 w-7" strokeWidth={2.3} />
            <span className="text-[10px] font-extrabold sm:text-sm">VÍDEOS</span>
          </Link>
          <Link to="/sobre" className="flex min-h-[76px] flex-col items-center justify-center gap-1.5 px-2 py-3 text-center transition hover:bg-white/10 hover:text-[#ffd400]">
            <Info className="h-7 w-7" strokeWidth={2.3} />
            <span className="text-xs font-extrabold sm:text-sm">SOBRE</span>
          </Link>
          <Link to="/compartilhar" className="flex min-h-[76px] flex-col items-center justify-center gap-1.5 px-1 py-3 text-center transition hover:bg-white/10 hover:text-[#ffd400]">
            <Share2 className="h-7 w-7" strokeWidth={2.3} />
            <span className="text-[10px] font-extrabold sm:text-sm">COMPARTILHAR</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
