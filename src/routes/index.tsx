import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { fetchJingles, fetchRadioState, requestLiveKitToken, submitMusicRequest, trackUrl, type RadioJingle } from "@/lib/radio-supabase";
import { Play, Pause, Radio, Clock, Heart, Phone, MessageCircle, Mail, Music2, Home, ListMusic, Info, Headphones } from "lucide-react";

// Coloque aqui o link de transmissão da rádio
const STREAM_URL = "https://stream.zeno.fm/yn65fsaurfhvv";

import radioLogoAsset from "@/assets/radio-logo.png.asset.json";

const RADIO_LOGO = radioLogoAsset.url;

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
  const lastJingleSlot = useRef<number>(Math.floor(Date.now() / (15 * 60_000)));
  const lastAutoJingleId = useRef<string | null>(null);
  const lastBroadcastJingleAt = useRef<string | null>(null);
  const broadcastJingleInitialized = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [aviso, setAviso] = useState("");
  const [requestPerson, setRequestPerson] = useState("");
  const [requestSong, setRequestSong] = useState("");
  const [requestMessage, setRequestMessage] = useState("");
  const [requestStatus, setRequestStatus] = useState("");
  const [requestSending, setRequestSending] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("inicio");

  useEffect(() => {
    const updateActiveSection = () => {
      if (requestOpen) {
        setActiveSection("pedir-musica");
        return;
      }
      const marker = window.scrollY + window.innerHeight * 0.35;
      for (const id of ["contato", "sobre", "programacao"]) {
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

  const [audioSource, setAudioSource] = useState(STREAM_URL);
  const [trackTitle, setTrackTitle] = useState("Rádio ao vivo");
  const [currentRequestAuthor, setCurrentRequestAuthor] = useState("");
  const endedTrackId = useRef<string | null>(null);
  const activeTrackId = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    const syncRadio = async () => {
      try {
        const [{ settings, track }, jingles] = await Promise.all([fetchRadioState(), fetchJingles()]);
        if (!active) return;
        jinglesRef.current = jingles;
        setCurrentRequestAuthor(settings.request_author_track_id && settings.request_author_track_id === track?.id ? (settings.request_author || "") : "");
        const broadcastJingleAt = settings.active_jingle_started_at;
        if (!broadcastJingleInitialized.current) {
          lastBroadcastJingleAt.current = broadcastJingleAt;
          broadcastJingleInitialized.current = true;
        } else if (broadcastJingleAt && broadcastJingleAt !== lastBroadcastJingleAt.current) {
          lastBroadcastJingleAt.current = broadcastJingleAt;
          const broadcastJingle = jingles.find((item) => item.id === settings.active_jingle_id);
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
      const intervalMs = Math.max(1, jingleIntervalRef.current) * 60_000;
      const now = Date.now();
      const currentSlot = Math.floor(now / intervalMs);
      if (!playing || !mainAudio || mainAudio.paused || !overlay || !jinglesEnabledRef.current || jinglesRef.current.length === 0) return;
      if (!overlay.paused && !overlay.ended) return;
      // Alinha os disparos de todos os navegadores aos mesmos limites de tempo.
      if (currentSlot <= lastJingleSlot.current) return;
      lastJingleSlot.current = currentSlot;
      const list = jinglesRef.current;
      if (list.length === 0) return;

      // Sempre avança para a próxima vinheta da lista, sem voltar à primeira
      // em cada sincronização do rádio.
      const previousIndex = list.findIndex((item) => item.id === lastAutoJingleId.current);
      const nextIndex = previousIndex < 0 ? 0 : (previousIndex + 1) % list.length;
      const jingle = list[nextIndex];
      if (!jingle) return;

      overlay.src = trackUrl(jingle.storage_path);
      overlay.currentTime = 0;
      void overlay.play().then(() => {
        lastAutoJingleId.current = jingle.id;
        lastJingleAt.current = Date.now();
      }).catch((error) => {
        console.error("Não foi possível reproduzir a vinheta:", jingle.title, error);
      });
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
            <img src={RADIO_LOGO} alt="Logo da Rádio Assembleia de Deus Tucumã" className="h-10 w-10 shrink-0 object-contain sm:h-12 sm:w-12" />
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
            <img src={RADIO_LOGO} alt="Logo da rádio" className="mx-auto h-32 w-32 max-w-full object-contain sm:h-40 sm:w-40" />
            <div className="mt-6 flex items-center gap-5">
              <button onClick={toggle} aria-label={playing ? "Pausar" : "Ouvir"} className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-flame-gradient text-primary-foreground shadow-glow transition hover:scale-105">
                {playing ? <Pause className="h-9 w-9" /> : <Play className="ml-1 h-9 w-9" />}
              </button>
              <div className="flex-1">
                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Tocando agora</p>
                <p className="font-display text-xl text-primary">{trackTitle}</p>
                {currentRequestAuthor && trackTitle !== "Rádio ao vivo" && trackTitle !== "Transmissão ao vivo" && <p className="mt-1 text-sm font-medium text-muted-foreground">Pedido por: <span className="font-bold text-primary">{currentRequestAuthor}</span></p>}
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
        <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <Heart className="mx-auto h-10 w-10 text-flame-yellow" />
            <p className="mt-4 text-sm font-extrabold uppercase tracking-[0.2em] text-flame-yellow">Conheça a plataforma</p>
            <h2 className="mt-2 font-display text-4xl md:text-5xl">Sobre o aplicativo</h2>
            <p className="mt-5 text-base leading-7 opacity-90 md:text-lg">
              A Rádio Assembleia de Deus Tucumã é uma plataforma criada para aproximar a igreja e os ouvintes,
              compartilhando louvores, mensagens bíblicas e programação cristã. Nosso objetivo é levar a Palavra
              de Deus a mais lares, facilitar o acesso à transmissão e permitir que os ouvintes participem enviando
              pedidos de músicas.
            </p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <article className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm">
              <div className="flex items-center gap-3"><Info className="h-5 w-5 text-flame-yellow" /><h3 className="text-lg font-bold">Versão</h3></div>
              <p className="mt-3 text-sm leading-6 opacity-90">Versão 1.0.0 — edição inicial da plataforma de rádio online.</p>
            </article>
            <article className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm">
              <div className="flex items-center gap-3"><Heart className="h-5 w-5 text-flame-yellow" /><h3 className="text-lg font-bold">Desenvolvimento</h3></div>
              <p className="mt-3 text-sm leading-6 opacity-90">Desenvolvido e mantido pela equipe responsável pela Rádio Assembleia de Deus Tucumã.</p>
            </article>
            <article className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm">
              <div className="flex items-center gap-3"><Radio className="h-5 w-5 text-flame-yellow" /><h3 className="text-lg font-bold">Atualizações recentes</h3></div>
              <p className="mt-3 text-sm leading-6 opacity-90">Navegação inferior com destaque da página selecionada, formulário de pedidos em uma aba deslizante e melhorias de usabilidade em celulares.</p>
            </article>
          </div>
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            <details className="group rounded-2xl border border-white/15 bg-white/10 p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-lg font-bold"><span>Termos de uso</span><span className="text-flame-yellow transition group-open:rotate-45">＋</span></summary>
              <div className="mt-4 space-y-3 text-sm leading-6 opacity-90">
                <p>Ao utilizar esta plataforma, você concorda em usá-la de forma respeitosa e conforme a legislação aplicável.</p>
                <p>Não envie conteúdo ilegal, ofensivo, abusivo ou que viole os direitos de terceiros por meio dos pedidos de música. O envio de um pedido não garante que a música será reproduzida; a seleção depende da programação e da equipe da rádio.</p>
                <p>A transmissão, a programação e as funcionalidades podem ser alteradas, interrompidas ou atualizadas para manutenção e melhorias.</p>
              </div>
            </details>
            <details className="group rounded-2xl border border-white/15 bg-white/10 p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-lg font-bold"><span>Política de privacidade</span><span className="text-flame-yellow transition group-open:rotate-45">＋</span></summary>
              <div className="mt-4 space-y-3 text-sm leading-6 opacity-90">
                <p>O formulário de pedidos solicita seu nome, o nome da música e, opcionalmente, uma mensagem. Essas informações são usadas para receber, organizar e avaliar os pedidos enviados à rádio.</p>
                <p>Evite incluir dados pessoais sensíveis ou informações de terceiros na mensagem. O acesso e o tratamento dos pedidos devem ficar restritos às pessoas responsáveis pela operação da rádio e ocorrer conforme a legislação de proteção de dados aplicável.</p>
                <p>A plataforma utiliza serviços técnicos para disponibilizar o site e a transmissão. Os dados efetivamente armazenados, os prazos de retenção e os canais para solicitar acesso ou exclusão devem ser confirmados com a equipe responsável antes da publicação desta política como versão definitiva.</p>
              </div>
            </details>
            <article className="rounded-2xl border border-white/15 bg-white/10 p-5">
              <div className="flex items-center gap-3"><MessageCircle className="h-5 w-5 text-flame-yellow" /><h3 className="text-lg font-bold">Contato oficial</h3></div>
              <p className="mt-3 text-sm leading-6 opacity-90">Para dúvidas, suporte, privacidade ou informações sobre a programação, entre em contato pelos canais oficiais da rádio.</p>
              <p className="mt-2 text-sm font-semibold text-flame-yellow">Instagram, WhatsApp e e-mail oficiais: confirmar e inserir os contatos da rádio.</p>
            </article>
            <article className="rounded-2xl border border-white/15 bg-white/10 p-5">
              <div className="flex items-center gap-3"><Heart className="h-5 w-5 text-flame-yellow" /><h3 className="text-lg font-bold">Direitos autorais</h3></div>
              <p className="mt-3 text-sm leading-6 opacity-90">© {new Date().getFullYear()} Rádio Assembleia de Deus Tucumã. Todos os direitos reservados.</p>
              <p className="mt-2 text-sm leading-6 opacity-90">A marca e os elementos visuais da rádio pertencem aos seus respectivos titulares. Músicas e demais conteúdos permanecem sob os direitos de seus autores e titulares.</p>
            </article>
          </div>
        </div>
      </section>

      <section id="contato" className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="font-display text-4xl text-primary">Fale com a rádio</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            { icon: MessageCircle, t: "WhatsApp", v: "(94) 91045-646" },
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
                {t === "WhatsApp" && <a href="https://wa.me/559491045646" target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#1fb95a]"><MessageCircle className="h-4 w-4" /> Chamar no WhatsApp</a>}
              </div>
            </div>
          ))}
        </div>
      </section>

      <footer className="bg-deep text-primary-foreground pb-24 md:pb-0">
        <div className="h-1 bg-flame-gradient" />
        <div className="flex flex-col items-center justify-center gap-2 py-8 text-sm opacity-70"><p>© {new Date().getFullYear()} Rádio Assembleia de Deus</p><a href="/admin" className="opacity-70 transition hover:opacity-100">Área administrativa</a></div>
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

      <a href="https://wa.me/559491045646" target="_blank" rel="noopener noreferrer" aria-label="Fale conosco pelo WhatsApp" className="fixed bottom-24 right-4 z-[60] inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 font-bold text-white shadow-xl transition hover:scale-105 hover:bg-[#1fb95a] md:bottom-6 md:right-6"><MessageCircle className="h-6 w-6" /><span className="hidden sm:inline">WhatsApp</span></a>

      <nav aria-label="Navegação principal" className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-[#071438]/95 text-slate-300 shadow-[0_-8px_30px_rgba(0,0,0,0.25)] backdrop-blur-md">
        <div className="mx-auto grid max-w-4xl grid-cols-4">
          <a href="#inicio" aria-current={activeSection === "inicio" ? "page" : undefined} onClick={(e) => { e.preventDefault(); setActiveSection("inicio"); setRequestOpen(false); window.scrollTo({ top: 0, behavior: "smooth" }); }} className={`flex min-h-[76px] flex-col items-center justify-center gap-1.5 px-2 py-3 text-center transition ${activeSection === "inicio" ? "bg-[#ffd400]/15 text-[#ffd400]" : "hover:bg-white/10 hover:text-[#ffd400]"}`}>
            <Home className="h-7 w-7" strokeWidth={2.3} />
            <span className="text-xs font-extrabold sm:text-sm">INÍCIO</span>
          </a>
          <button type="button" aria-current={activeSection === "pedir-musica" ? "page" : undefined} onClick={() => { setActiveSection("pedir-musica"); setRequestStatus(""); setRequestOpen(true); }} className={`flex min-h-[76px] flex-col items-center justify-center gap-1.5 px-2 py-3 text-center transition ${activeSection === "pedir-musica" ? "bg-[#ffd400]/15 text-[#ffd400]" : "hover:bg-white/10 hover:text-[#ffd400]"}`}>
            <ListMusic className="h-7 w-7" strokeWidth={2.3} />
            <span className="text-xs font-extrabold sm:text-sm">PEDIR MÚSICA</span>
          </button>
          <a href="#programacao" aria-current={activeSection === "programacao" ? "page" : undefined} onClick={(e) => { e.preventDefault(); setRequestOpen(false); setActiveSection("programacao"); document.getElementById("programacao")?.scrollIntoView({ behavior: "smooth", block: "start" }); }} className={`flex min-h-[76px] flex-col items-center justify-center gap-1.5 px-2 py-3 text-center transition ${activeSection === "programacao" ? "bg-[#ffd400]/15 text-[#ffd400]" : "hover:bg-white/10 hover:text-[#ffd400]"}`}>
            <Headphones className="h-7 w-7" strokeWidth={2.3} />
            <span className="text-xs font-extrabold sm:text-sm">PROGRAMAÇÃO</span>
          </a>
          <a href="#sobre" aria-current={activeSection === "sobre" || activeSection === "contato" ? "page" : undefined} onClick={(e) => { e.preventDefault(); setRequestOpen(false); setActiveSection("sobre"); document.getElementById("sobre")?.scrollIntoView({ behavior: "smooth", block: "start" }); }} className={`flex min-h-[76px] flex-col items-center justify-center gap-1.5 px-2 py-3 text-center transition ${activeSection === "sobre" || activeSection === "contato" ? "bg-[#ffd400]/15 text-[#ffd400]" : "hover:bg-white/10 hover:text-[#ffd400]"}`}>
            <Info className="h-7 w-7" strokeWidth={2.3} />
            <span className="text-xs font-extrabold sm:text-sm">SOBRE</span>
          </a>
        </div>
      </nav>
    </div>
  );
}
