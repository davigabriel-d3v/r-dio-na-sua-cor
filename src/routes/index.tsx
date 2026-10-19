import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { fetchJingles, fetchRadioState, requestLiveKitToken, trackUrl, type RadioJingle } from "@/lib/radio-supabase";
import { Play, Pause, Radio, Clock, Heart, Phone, MessageCircle, Mail } from "lucide-react";

// Coloque aqui o link de transmissão da rádio
const STREAM_URL = "https://stream.zeno.fm/yn65fsaurfhvv";

// Logo enviada para a identidade visual da rádio.
const RADIO_LOGO = "data:image/svg+xml, %3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20280%20260%22%3E%3Cdefs%3E%3CradialGradient%20id%3D%22g%22%20cx%3D%2232%25%22%20cy%3D%2224%25%22%20r%3D%2278%25%22%3E%3Cstop%20stop-color%3D%22%23fff%22%2F%3E%3Cstop%20offset%3D%22.55%22%20stop-color%3D%22%23d7eaf6%22%2F%3E%3Cstop%20offset%3D%22.82%22%20stop-color%3D%22%238ab7d4%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23387da8%22%2F%3E%3C%2FradialGradient%3E%3ClinearGradient%20id%3D%22a%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%23ffe500%22%2F%3E%3Cstop%20offset%3D%22.28%22%20stop-color%3D%22%23ff9c00%22%2F%3E%3Cstop%20offset%3D%22.53%22%20stop-color%3D%22%23e42c79%22%2F%3E%3Cstop%20offset%3D%22.76%22%20stop-color%3D%22%234226a7%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2304b9ef%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22b%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%2300d7ff%22%2F%3E%3Cstop%20offset%3D%22.45%22%20stop-color%3D%22%230077d5%22%2F%3E%3Cstop%20offset%3D%22.8%22%20stop-color%3D%22%235415a0%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%231d0e58%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%22140%22%20cy%3D%22130%22%20r%3D%22124%22%20fill%3D%22%233f7fa5%22%2F%3E%3Ccircle%20cx%3D%22140%22%20cy%3D%22126%22%20r%3D%22118%22%20fill%3D%22url(%23g)%22%20stroke%3D%22%23c5e4f6%22%20stroke-width%3D%225%22%2F%3E%3Cellipse%20cx%3D%22140%22%20cy%3D%22126%22%20rx%3D%22106%22%20ry%3D%22108%22%20fill%3D%22none%22%20stroke%3D%22%23fff%22%20stroke-opacity%3D%22.48%22%20stroke-width%3D%223%22%2F%3E%3Cpath%20d%3D%22M104%20178%20C108%20143%20112%2099%20108%2051%20C107%2035%20111%2025%20120%2026%20C140%2030%20167%2057%20184%2082%20C207%20116%20197%20146%20175%20163%20L151%20181%20C145%20187%20144%20197%20149%20205%20L167%20225%20C143%20229%20119%20218%20105%20202%20C98%20193%2099%20185%20104%20178Z%22%20fill%3D%22url(%23a)%22%2F%3E%3Cpath%20d%3D%22M110%20174%20C121%20145%20129%20105%20126%2057%20C142%2070%20159%2088%20171%20109%20C184%20133%20174%20150%20155%20166%20L137%20182%20C130%20190%20136%20202%20147%20212%20C126%20210%20110%20199%20107%20189Z%22%20fill%3D%22%23e84354%22%20opacity%3D%22.62%22%2F%3E%3Cpath%20d%3D%22M44%20147%20C57%20134%2077%20131%20102%20137%20L163%20154%20C190%20161%20211%20179%20225%20198%20C233%20209%20224%20221%20210%20226%20C187%20235%20163%20220%20144%20208%20L81%20173%20C67%20166%2051%20166%2043%20175%20C35%20184%2043%20197%2059%20203%20C83%20211%20106%20197%20127%20184%20L158%20164%20C175%20153%20190%20134%20183%20111%20C195%20127%20195%20149%20179%20169%20C159%20193%20125%20216%2094%20221%20C64%20226%2035%20210%2028%20189%20C23%20172%2030%20157%2044%20147Z%22%20fill%3D%22url(%23b)%22%2F%3E%3Cpath%20d%3D%22M41%20157%20C58%20142%2078%20145%20101%20152%20L151%20170%20C172%20177%20192%20191%20208%20211%20C190%20211%20173%20201%20156%20190%20L82%20159%20C65%20152%2050%20155%2041%20166Z%22%20fill%3D%22%2312c7f3%22%20opacity%3D%22.95%22%2F%3E%3Ccircle%20cx%3D%22140%22%20cy%3D%22126%22%20r%3D%22118%22%20fill%3D%22none%22%20stroke%3D%22%23fff%22%20stroke-opacity%3D%22.6%22%20stroke-width%3D%222%22%2F%3E%3C%2Fsvg%3E";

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

const programas = [
  { hora: "05:00", nome: "Madrugada de Oração", desc: "Comece o dia em comunhão com Deus." },
  { hora: "08:00", nome: "Louvor da Manhã", desc: "Os melhores hinos e louvores." },
  { hora: "12:00", nome: "Palavra ao Meio-Dia", desc: "Estudo bíblico e reflexão." },
  { hora: "15:00", nome: "Hora da Família", desc: "Músicas e mensagens para o lar." },
  { hora: "19:00", nome: "Culto ao Vivo", desc: "Transmissão direto da igreja." },
  { hora: "22:00", nome: "Noite de Adoração", desc: "Louvores para encerrar o dia." },
];

function Index() {
  const audio = useRef<HTMLAudioElement>(null);
  const jingleAudio = useRef<HTMLAudioElement>(null);
  const liveRoomRef = useRef<any>(null);
  const liveAudioElementsRef = useRef<HTMLAudioElement[]>([]);
  const liveEnabledRef = useRef(false);
  const jinglesRef = useRef<RadioJingle[]>([]);
  const jinglesEnabledRef = useRef(false);
  const jingleIntervalRef = useRef(15);
  const lastJingleAt = useRef(Date.now());
  const nextJingleIndex = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [aviso, setAviso] = useState("");
  const [audioSource, setAudioSource] = useState(STREAM_URL);
  const [trackTitle, setTrackTitle] = useState("Rádio ao vivo");
  const endedTrackId = useRef<string | null>(null);
  const activeTrackId = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    const syncRadio = async () => {
      try {
        const [{ settings, track }, jingles] = await Promise.all([fetchRadioState(), fetchJingles()]);
        if (!active) return;
        jinglesRef.current = jingles;
        jinglesEnabledRef.current = settings.jingles_enabled;
        jingleIntervalRef.current = settings.jingle_interval_minutes || 15;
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
            audio.current?.pause();
            if (jingleAudio.current) jingleAudio.current.pause();
            setTrackTitle("Transmissão ao vivo");
          } catch (liveError) {
            console.error("Não foi possível conectar à transmissão ao vivo", liveError);
          }
        } else if (!settings.live_enabled && liveRoomRef.current) {
          try { await liveRoomRef.current.disconnect(); } catch {}
          liveRoomRef.current = null;
          liveAudioElementsRef.current.forEach((element) => element.remove());
          liveAudioElementsRef.current = [];
          if (playing && audio.current) void audio.current.play().catch(() => {});
        }
        if (settings.live_enabled) {
          setTrackTitle("Transmissão ao vivo");
        } else if (!settings.custom_mode) {
          endedTrackId.current = null;
          setAudioSource(STREAM_URL);
          setTrackTitle("Rádio ao vivo");
        } else if (track && endedTrackId.current !== track.id) {
          activeTrackId.current = track.id;
          endedTrackId.current = null;
          setAudioSource(trackUrl(track.storage_path));
          setTrackTitle(track.title);
        } else if (!track) {
          setAudioSource(STREAM_URL);
          setTrackTitle("Rádio ao vivo");
        }
      } catch {
        // Se o Supabase estiver indisponível, a transmissão ao vivo continua como alternativa.
      }
    };
    void syncRadio();
    const interval = window.setInterval(() => void syncRadio(), 10000);
    const jingleScheduler = window.setInterval(() => {
      const mainAudio = audio.current;
      const overlay = jingleAudio.current;
      if (!playing || !mainAudio || mainAudio.paused || !overlay || !jinglesEnabledRef.current || jinglesRef.current.length === 0) return;
      if (!overlay.paused && !overlay.ended) return;
      if (Date.now() - lastJingleAt.current < Math.max(1, jingleIntervalRef.current) * 60000) return;
      const list = jinglesRef.current;
      const jingle = list[nextJingleIndex.current % list.length];
      nextJingleIndex.current += 1;
      overlay.src = trackUrl(jingle.storage_path);
      overlay.currentTime = 0;
      void overlay.play().then(() => { lastJingleAt.current = Date.now(); }).catch(() => {});
    }, 1000);
    return () => { active = false; window.clearInterval(interval); window.clearInterval(jingleScheduler); };
  }, [playing]);

  useEffect(() => {
    if (playing && audio.current) {
      void audio.current.play().catch(() => setPlaying(false));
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
    if (!STREAM_URL || !audio.current) {
      setAviso("Transmissão em breve!");
      return;
    }
    if (playing) { audio.current.pause(); if (jingleAudio.current) jingleAudio.current.pause(); liveAudioElementsRef.current.forEach((element) => element.pause()); setPlaying(false); }
    else { try { if (!liveEnabledRef.current) await audio.current.play(); else liveAudioElementsRef.current.forEach((element) => void element.play().catch(() => {})); lastJingleAt.current = Date.now(); setPlaying(true); } catch { setAviso("Não foi possível conectar."); } }
  };

  return (
    <div className="min-h-screen">
      <audio ref={audio} src={audioSource} preload="none" onEnded={handleAudioEnded} />
      <audio ref={jingleAudio} preload="none" aria-hidden="true" />
      <header className="sticky top-0 z-20 border-b bg-card/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <img src={RADIO_LOGO} alt="Logo da Rádio Assembleia de Deus Tucumã" className="h-12 w-12 shrink-0 object-contain" />
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="truncate text-sm font-extrabold uppercase tracking-wide sm:text-base">ASSEMBLÉIA DE DEUS TUCUMÃ</span>
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" role="img" aria-label="Verificado" className="h-6 w-6 shrink-0">
                <path fill="#1689ff" stroke="#1689ff" strokeWidth="1.5" strokeLinejoin="round" d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/>
                <path d="m16 9-5.5 5.5L8 12" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
          </div>
          <nav className="hidden gap-8 text-sm font-bold text-primary md:flex">
            <a href="#programacao">Programação</a>
            <a href="#sobre">Sobre</a>
            <a href="#contato">Contato</a>
          </nav>
          <button onClick={toggle} className="flex items-center gap-2 rounded-full bg-flame-gradient px-5 py-2 text-sm font-bold text-primary-foreground shadow-glow">
            <Radio className="h-4 w-4" /> Ao vivo
          </button>
        </div>
      </header>

      <section className="bg-deep-gradient text-primary-foreground">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 md:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/20 px-3 py-1 text-xs font-bold uppercase tracking-widest">
              <span className="h-2 w-2 animate-pulse rounded-full bg-flame" /> No ar agora
            </span>
            <h1 className="mt-6 font-display text-5xl leading-tight md:text-6xl">
              Rádio <span className="text-flame-gradient">Assembleia</span> de Deus
            </h1>
            <p className="mt-5 max-w-md text-lg opacity-80">
              Louvores, pregações e a Palavra de Deus 24 horas por dia, onde você estiver.
            </p>
          </div>

          <div className="rounded-3xl bg-card p-8 text-foreground shadow-glow">
            <img src={RADIO_LOGO} alt="Logo da rádio" className="mx-auto h-40 w-40 object-contain" />
            <div className="mt-6 flex items-center gap-5">
              <button onClick={toggle} aria-label={playing ? "Pausar" : "Ouvir"} className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-flame-gradient text-primary-foreground shadow-glow transition hover:scale-105">
                {playing ? <Pause className="h-9 w-9" /> : <Play className="ml-1 h-9 w-9" />}
              </button>
              <div className="flex-1">
                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Tocando agora</p>
                <p className="font-display text-xl text-primary">{trackTitle}</p>
                <div className="mt-2 flex h-8 items-end gap-1">
                  {Array.from({ length: 18 }).map((_, i) => (
                    <span key={i} className={`w-1.5 rounded-full bg-blue-gradient ${playing ? "animate-eq" : "h-2"}`} style={{ height: "100%", animationDelay: `${(i % 6) * 0.12}s`, transform: playing ? undefined : "scaleY(0.25)" }} />
                  ))}
                </div>
              </div>
            </div>
            {aviso && <p className="mt-4 text-center text-sm font-semibold text-flame">{aviso}</p>}
          </div>
        </div>
        <div className="h-2 bg-flame-gradient" />
      </section>

      <section id="programacao" className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="font-display text-4xl text-primary">Programação</h2>
        <p className="mt-2 text-muted-foreground">De segunda a domingo, sempre com você.</p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {programas.map((p) => (
            <div key={p.nome} className="group rounded-2xl border bg-card p-6 transition hover:-translate-y-1 hover:shadow-glow">
              <div className="flex items-center gap-2 text-sm font-bold text-sky">
                <Clock className="h-4 w-4" /> {p.hora}
              </div>
              <h3 className="mt-3 font-display text-xl text-primary">{p.nome}</h3>
              <p className="mt-1 text-muted-foreground">{p.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="sobre" className="bg-blue-gradient text-primary-foreground">
        <div className="mx-auto flex max-w-4xl flex-col items-center px-5 py-20 text-center">
          <Heart className="h-10 w-10 text-flame-yellow" />
          <h2 className="mt-4 font-display text-4xl">Levando a Palavra a todos os lares</h2>
          <p className="mt-5 text-lg opacity-90">
            A Rádio Assembleia de Deus nasceu para espalhar o Evangelho através do louvor e da pregação,
            alcançando vidas e fortalecendo a fé de cada ouvinte.
          </p>
        </div>
      </section>

      <section id="contato" className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="font-display text-4xl text-primary">Fale com a rádio</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            { icon: MessageCircle, t: "WhatsApp", v: "(00) 00000-0000" },
            { icon: Phone, t: "Telefone", v: "(00) 0000-0000" },
            { icon: Mail, t: "E-mail", v: "contato@radioad.com.br" },
          ].map(({ icon: Icon, t, v }) => (
            <div key={t} className="flex items-center gap-4 rounded-2xl border bg-card p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-flame-gradient text-primary-foreground">
                <Icon className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-bold text-muted-foreground">{t}</p>
                <p className="font-bold text-primary">{v}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <footer className="bg-deep text-primary-foreground">
        <div className="h-1 bg-flame-gradient" />
        <div className="flex flex-col items-center justify-center gap-2 py-8 text-sm opacity-70"><p>© {new Date().getFullYear()} Rádio Assembleia de Deus</p><a href="/admin" className="opacity-70 transition hover:opacity-100">Área administrativa</a></div>
      </footer>
    </div>
  );
}
