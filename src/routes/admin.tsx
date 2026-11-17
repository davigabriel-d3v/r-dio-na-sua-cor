import { createFileRoute } from "@tanstack/react-router";
import { RadioPublicationsAdmin } from "@/components/RadioPublicationsAdmin";
import { RadioPushAdmin } from "@/components/RadioPushNotifications";
import PlaybackModeSelector from "@/components/PlaybackModeSelector";
import { Component, useCallback, useEffect, useRef, useState, type ErrorInfo, type FormEvent, type ReactNode } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, AudioLines, Bell, CheckCircle2, Clock, CloudUpload, LayoutDashboard, LogOut, Mic, MicOff, Music2, Pencil, Play, Radio, Settings2, Trash2, MessageCircle, RefreshCw, Volume2, Handshake, ImagePlus, UserPlus, ShieldCheck, Newspaper, Users, Globe, Youtube, CalendarClock, Database, Bug } from "lucide-react";
import {
  deleteTrack,
  deleteJingle,
  fetchJingles,
  fetchMusicRequests,
  markMusicRequestRead,
  deleteMusicRequest,
  fetchRadioState,
  fetchTracks,
  getRadioSession,
  saveRadioSession,
  saveTrackOrder,
  renameTrack,
  renameJingle,
  setJingleEnabled,
  signIn,
  trackUrl,
  updateRadioSettings,
  uploadTrack,
  uploadJingle,
  requestLiveKitToken,
  type MusicRequest,
  type RadioJingle,
  type RadioSession,
  type RadioTrack,
  fetchAdminSponsors,
  uploadSponsor,
  deleteSponsor,
  type RadioSponsor,
  fetchAdminRadioUpdates,
  uploadRadioUpdate,
  deleteRadioUpdate,
  type RadioUpdate,
  isRadioAdmin,
  createRadioUser,
  fetchRadioUsers,
  updateRadioUserRole,
  deleteRadioUser,
  type RadioManagedUser,
  fetchRadioVisitors,
  type RadioVisitorPresence,
  fetchRadioSimulatedListeners,
  addRadioSimulatedListener,
  removeRadioSimulatedListener,
  type RadioSimulatedListener,
  fetchAdminYouTubeVideos, saveYouTubeVideo, deleteYouTubeVideo, saveYouTubeVideoOrder, extractYouTubeId,
  type RadioYouTubeVideo,
  uploadRadioApp,
  radioAppDownloadUrl,
  deleteRadioApp,
  fetchAdminRadioPrograms,
  saveRadioProgram,
  deleteRadioProgram,
  type RadioProgram,
  fetchRadioLibrarySections,
  fetchRadioSiteStatus,
  fetchFakeBugStatus,
  saveFakeBugStatus,
  fetchRadioRenewalInfo,
  fetchRadioDatabaseUsage,
  type RadioDatabaseUsage,
  saveRadioRenewalDate,
  saveRadioSiteStatus,
  createRadioLibrarySection,
  deleteRadioLibrarySection,
  renameRadioLibrarySection,
  reorderRadioLibrarySections,
  moveTrackToSection,
  type RadioLibrarySection,
} from "@/lib/radio-supabase";

const STREAM_URL = "https://stream.zeno.fm/yn65fsaurfhvv";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Administração da Rádio Assembleia de Deus" }] }),
  component: AdminPage,
});

type JinglesBoundaryProps = { children: ReactNode };
type JinglesBoundaryState = { failed: boolean; message: string };

class JinglesErrorBoundary extends Component<JinglesBoundaryProps, JinglesBoundaryState> {
  state: JinglesBoundaryState = { failed: false, message: "" };
  static getDerivedStateFromError(error: unknown): JinglesBoundaryState {
    return { failed: true, message: error instanceof Error ? error.message : "Erro inesperado ao abrir a seção de vinhetas." };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[admin/vinhetas] Falha ao renderizar:", error, info.componentStack);
  }
  render() {
    if (this.state.failed) return <section role="alert" className="rounded-2xl border border-red-300 bg-card p-6"><h2 className="text-xl font-bold">Erro ao abrir Vinhetas</h2><p className="mt-2 text-sm text-muted-foreground">O restante do painel continua disponível. Detalhe técnico:</p><pre className="mt-3 overflow-auto whitespace-pre-wrap rounded-lg bg-muted p-3 text-xs">{this.state.message}</pre><button type="button" onClick={() => this.setState({ failed: false, message: "" })} className="mt-4 rounded-xl bg-primary px-4 py-2 font-bold text-primary-foreground">Tentar novamente</button></section>;
    return this.props.children;
  }
}



function readAdminPreference(key: string): string | null {
  try { return typeof window === "undefined" ? null : window.localStorage.getItem(key); }
  catch { return null; }
}

function writeAdminPreference(key: string, value: string): void {
  try { window.localStorage.setItem(key, value); } catch {
    console.warn("[admin] Não foi possível salvar a preferência local:", key);
  }
}


function createStoredZip(files: { name: string; data: Uint8Array }[]): Blob {
  const encoder = new TextEncoder();
  const crc32 = (bytes: Uint8Array) => {
    let crc = 0xffffffff;
    for (const byte of bytes) {
      crc ^= byte;
      for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (-(crc & 1) & 0xedb88320);
    }
    return (crc ^ 0xffffffff) >>> 0;
  };
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;
  const u16 = (view: DataView, at: number, value: number) => view.setUint16(at, value, true);
  const u32 = (view: DataView, at: number, value: number) => view.setUint32(at, value, true);
  for (const file of files) {
    const name = encoder.encode(file.name);
    const crc = crc32(file.data);
    const local = new Uint8Array(30 + name.length + file.data.length);
    const lv = new DataView(local.buffer);
    u32(lv, 0, 0x04034b50); u16(lv, 4, 20); u16(lv, 6, 0x0800);
    u16(lv, 8, 0); u16(lv, 10, 0); u16(lv, 12, 0);
    u32(lv, 14, crc); u32(lv, 18, file.data.length); u32(lv, 22, file.data.length);
    u16(lv, 26, name.length); u16(lv, 28, 0);
    local.set(name, 30); local.set(file.data, 30 + name.length);
    localParts.push(local);
    const central = new Uint8Array(46 + name.length);
    const cv = new DataView(central.buffer);
    u32(cv, 0, 0x02014b50); u16(cv, 4, 20); u16(cv, 6, 20); u16(cv, 8, 0x0800);
    u16(cv, 10, 0); u16(cv, 12, 0); u16(cv, 14, 0);
    u32(cv, 16, crc); u32(cv, 20, file.data.length); u32(cv, 24, file.data.length);
    u16(cv, 28, name.length); u16(cv, 30, 0); u16(cv, 32, 0);
    u16(cv, 34, 0); u16(cv, 36, 0); u32(cv, 38, 0); u32(cv, 42, offset);
    central.set(name, 46); centralParts.push(central);
    offset += local.length;
  }
  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  u32(ev, 0, 0x06054b50); u16(ev, 4, 0); u16(ev, 6, 0);
  u16(ev, 8, files.length); u16(ev, 10, files.length);
  u32(ev, 12, centralSize); u32(ev, 16, offset); u16(ev, 20, 0);
  return new Blob([...localParts, ...centralParts, end], { type: "application/zip" });
}

function AdminPage() {
  const [session, setSession] = useState<RadioSession | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tracks, setTracks] = useState<RadioTrack[]>([]);
  const [downloadingLibrary, setDownloadingLibrary] = useState(false);
  const [libraryDownloadProgress, setLibraryDownloadProgress] = useState({ current: 0, total: 0 });
  const [librarySections, setLibrarySections] = useState<RadioLibrarySection[]>([]);
  const [newLibrarySectionName, setNewLibrarySectionName] = useState("");
  const [editingLibrarySectionId, setEditingLibrarySectionId] = useState<string | null>(null);
  const [editingLibrarySectionName, setEditingLibrarySectionName] = useState("");
  const [draggedLibrarySectionId, setDraggedLibrarySectionId] = useState<string | null>(null);
  const [draggedTrackId, setDraggedTrackId] = useState<string | null>(null);
  const [activeLibrarySection, setActiveLibrarySection] = useState<string>("all");
  const [jingles, setJingles] = useState<RadioJingle[]>([]);
  const [jinglesLoading, setJinglesLoading] = useState(false);
  const [downloadingJingles, setDownloadingJingles] = useState(false);
  const [jingleDownloadProgress, setJingleDownloadProgress] = useState({ current: 0, total: 0 });
  const [jingleProgress, setJingleProgress] = useState<Record<string, { current: number; duration: number }>>({});
  const [jingleTitle, setJingleTitle] = useState("");
  const [jingleFile, setJingleFile] = useState<File | null>(null);
  const [jinglesEnabled, setJinglesEnabled] = useState(false);
  const [jingleInterval, setJingleInterval] = useState(15);
  const [jingleCountdown, setJingleCountdown] = useState(15 * 60);
  const [selectedTrack, setSelectedTrack] = useState("");
  const [playlistTrackIds, setPlaylistTrackIds] = useState<string[]>([]);
  const [draggedPlaylistTrackId, setDraggedPlaylistTrackId] = useState<string | null>(null);
  const [playbackStartedAt, setPlaybackStartedAt] = useState<string | null>(null);
  const [trackDuration, setTrackDuration] = useState(0);
  const [trackElapsed, setTrackElapsed] = useState(0);
  const [previewTrackId, setPreviewTrackId] = useState<string | null>(null);
  const progressAudioRef = useRef<HTMLAudioElement | null>(null);
  const [customMode, setCustomMode] = useState(false);
  const [youtubeMusicUrl, setYoutubeMusicUrl] = useState("");
  const [showPlaybackSettings, setShowPlaybackSettings] = useState(false);
  const [showYoutubeListWarning, setShowYoutubeListWarning] = useState(false);
  // Keep the first render identical on server and browser. Browser preferences
  // are restored after hydration to avoid a server/client markup mismatch.
  const [libraryDefault, setLibraryDefault] = useState(false);
  const [useLibrarySections, setUseLibrarySections] = useState(true);
  const [playbackSource, setPlaybackSource] = useState<"uploaded" | "youtube">("uploaded");
  const [activePlaybackSource, setActivePlaybackSource] = useState<"uploaded" | "youtube">("uploaded");
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [activeSection, setActiveSection] = useState<"overview" | "renewal" | "playback" | "library" | "jingles" | "vozpraja" | "live" | "requests" | "sponsors" | "updates" | "publications" | "visitors" | "access" | "videos" | "sharing" | "programming" | "content" | "site" | "notifications">("overview");
  const [preferencesReady, setPreferencesReady] = useState(false);
  const [liveBroadcasting, setLiveBroadcasting] = useState(false);
  const [liveBusy, setLiveBusy] = useState(false);
  const [liveMessage, setLiveMessage] = useState("");
  const [musicRequests, setMusicRequests] = useState<MusicRequest[]>([]);
  const [requestAuthor, setRequestAuthor] = useState("");
  const [requestShortcutSong, setRequestShortcutSong] = useState("");
  const [sponsors, setSponsors] = useState<RadioSponsor[]>([]);
  const [sponsorName, setSponsorName] = useState("");
  const [sponsorLink, setSponsorLink] = useState("");
  const [sponsorFile, setSponsorFile] = useState<File | null>(null);
  const [radioUpdates, setRadioUpdates] = useState<RadioUpdate[]>([]);
  const [updateTitle, setUpdateTitle] = useState("");
  const [updateDescription, setUpdateDescription] = useState("");
  const [updateLink, setUpdateLink] = useState("");
  const [updateFile, setUpdateFile] = useState<File | null>(null);
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserRole, setNewUserRole] = useState<"admin" | "user">("user");
  const [managedUsers, setManagedUsers] = useState<RadioManagedUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editingUserRole, setEditingUserRole] = useState<"admin" | "user">("user");
  const [savingUserRole, setSavingUserRole] = useState(false);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  const [radioVisitors, setRadioVisitors] = useState<RadioVisitorPresence[]>([]);
  const [visitorsLoading, setVisitorsLoading] = useState(false);
  const [visitorClock, setVisitorClock] = useState(() => new Date());
  const [simulatedListeners, setSimulatedListeners] = useState<RadioSimulatedListener[]>([]);
  const [fakeListenersOpen, setFakeListenersOpen] = useState(false);
  const [fakeListenersTab, setFakeListenersTab] = useState<"listeners" | "site" | "bug">("listeners");
  const [siteStatusSectionOpen, setSiteStatusSectionOpen] = useState(false);
  const [fakeBugEnabled, setFakeBugEnabled] = useState(false);
  const [fakeBugSaving, setFakeBugSaving] = useState(false);
  const [siteStatus, setSiteStatus] = useState<"lancado" | "vencido">("lancado");
  const [renewalDate, setRenewalDate] = useState("");
  const [renewalSaving, setRenewalSaving] = useState(false);
  const [databaseUsage, setDatabaseUsage] = useState<RadioDatabaseUsage | null>(null);
  const [databaseUsageLoading, setDatabaseUsageLoading] = useState(false);
  const [databaseUsageError, setDatabaseUsageError] = useState("");
  const [fakeListenersPin, setFakeListenersPin] = useState("");
  const [fakeListenersUnlocked, setFakeListenersUnlocked] = useState(false);
  const [fakeListenersPinError, setFakeListenersPinError] = useState("");
  const [fakeListenersRefreshSpinning, setFakeListenersRefreshSpinning] = useState(false);
  const openFakeListeners = () => { setFakeListenersOpen(true); setFakeListenersUnlocked(false); setFakeListenersTab("listeners"); setFakeListenersPin(""); setFakeListenersPinError(""); };
  const handleOpenFakeListeners = () => { openFakeListeners(); setFakeListenersRefreshSpinning(true); window.setTimeout(() => setFakeListenersRefreshSpinning(false), 700); };
  const closeFakeListeners = () => { setFakeListenersOpen(false); setFakeListenersUnlocked(false); setFakeListenersPin(""); setFakeListenersPinError(""); };
  const unlockFakeListeners = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); if (fakeListenersPin === "2240") { setFakeListenersUnlocked(true); setFakeListenersPinError(""); } else { setFakeListenersPinError("PIN incorreto. Tente novamente."); setFakeListenersPin(""); } };
  const fakeListeners = simulatedListeners.length;
  const refreshSimulatedListeners = async (token: string) => setSimulatedListeners(await fetchRadioSimulatedListeners(token));
  const changeFakeListeners = async (delta: number) => {
    if (!session) return;
    try {
      if (delta > 0) await addRadioSimulatedListener(session.access_token);
      else if (simulatedListeners.length > 0) await removeRadioSimulatedListener(simulatedListeners[simulatedListeners.length - 1]!.id, session.access_token);
      await refreshSimulatedListeners(session.access_token);
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível atualizar os ouvintes."); }
  };
  const [youtubeVideos, setYoutubeVideos] = useState<RadioYouTubeVideo[]>([]);
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [youtubeTitle, setYoutubeTitle] = useState("");
  const [youtubeDescription, setYoutubeDescription] = useState("");
  const [editingYoutubeId, setEditingYoutubeId] = useState<string | null>(null);
  const [appFile, setAppFile] = useState<File | null>(null);
  const [appPublished, setAppPublished] = useState(false);
  const [appStatusLoading, setAppStatusLoading] = useState(false);
  const [radioPrograms, setRadioPrograms] = useState<RadioProgram[]>([]);
  const [programId, setProgramId] = useState<string | null>(null);
  const [programTime, setProgramTime] = useState("08:00");
  const [programTitle, setProgramTitle] = useState("");
  const [programDescription, setProgramDescription] = useState("");
  const [programDays, setProgramDays] = useState("Todos os dias");
  const [programPublished, setProgramPublished] = useState(true);
  const [siteFrameVersion, setSiteFrameVersion] = useState(0);
  const [mainText, setMainText] = useState("AO VIVO");

  useEffect(() => {
    const savedSection = readAdminPreference("radio-admin-active-section");
    const validSections = ["overview", "renewal", "playback", "library", "jingles", "vozpraja", "live", "requests", "sponsors", "updates", "publications", "visitors", "access", "videos", "sharing", "programming", "content", "site", "notifications"];
    if (validSections.includes(savedSection || "")) setActiveSection(savedSection as typeof activeSection);
    setLibraryDefault(readAdminPreference("radio-playback-library-default") === "true");
    setUseLibrarySections(readAdminPreference("radio-playback-use-library-sections") !== "false");
    setPreferencesReady(true);
  }, []);

  useEffect(() => {
    if (!preferencesReady) return;
    writeAdminPreference("radio-admin-active-section", activeSection);
  }, [activeSection, preferencesReady]);

  useEffect(() => {
    if (!message && !error) return;
    const timeout = window.setTimeout(() => {
      setMessage("");
      setError("");
    }, 5000);
    return () => window.clearTimeout(timeout);
  }, [message, error]);

  useEffect(() => {
    if (!session || activeSection !== "videos") return;
    void refreshYouTubeVideos();
  }, [session?.access_token, activeSection]);

  useEffect(() => {
    if (!session || activeSection !== "requests") return;
    void refreshMusicRequests();
    const interval = window.setInterval(() => {
      void refreshMusicRequests();
    }, 20000);
    return () => window.clearInterval(interval);
  }, [session?.access_token, activeSection]);
  useEffect(() => {
    const interval = window.setInterval(() => setVisitorClock(new Date()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const refreshDatabaseUsage = useCallback(async () => {
    if (!session) return;
    setDatabaseUsageLoading(true);
    setDatabaseUsageError("");
    try {
      setDatabaseUsage(await fetchRadioDatabaseUsage(session.access_token));
    } catch (e) {
      setDatabaseUsageError(e instanceof Error ? e.message : "Não foi possível consultar o banco de dados.");
    } finally {
      setDatabaseUsageLoading(false);
    }
  }, [session?.access_token]);

  useEffect(() => {
    if (activeSection !== "renewal" || !session) return;
    void refreshDatabaseUsage();
  }, [activeSection, refreshDatabaseUsage, session]);

  useEffect(() => {
    if (!session || (activeSection !== "visitors" && activeSection !== "overview")) return;
    let mounted = true;
    const refreshVisitors = async () => {
      try {
        const [visitors, simulated] = await Promise.all([fetchRadioVisitors(session.access_token), fetchRadioSimulatedListeners(session.access_token)]);
        if (mounted) { setRadioVisitors(visitors); setSimulatedListeners(simulated); }
      } catch (e) {
        if (mounted) setError(e instanceof Error ? e.message : "Não foi possível carregar os visitantes conectados.");
      } finally {
        if (mounted) setVisitorsLoading(false);
      }
    };
    setVisitorsLoading(true);
    void refreshVisitors();
    const interval = window.setInterval(() => void refreshVisitors(), 15000);
    return () => { mounted = false; window.clearInterval(interval); };
  }, [session?.access_token, activeSection]);


  const downloadAllJingles = async () => {
    if (downloadingJingles || jingles.length === 0) return;
    setDownloadingJingles(true);
    setJingleDownloadProgress({ current: 0, total: jingles.length });
    setError("");
    setMessage("Preparando o download das vinhetas...");
    try {
      const usedNames = new Set<string>();
      const entries = jingles.map((jingle, index) => {
        const originalExtension = jingle.storage_path.split(".").pop()?.toLowerCase();
        const extension = originalExtension && /^[a-z0-9]{2,5}$/.test(originalExtension) ? originalExtension : "mp3";
        const base = (jingle.title || `Vinheta-${index + 1}`)
          .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-zA-Z0-9 _-]/g, "").trim().replace(/\s+/g, "-").slice(0, 100) || `Vinheta-${index + 1}`;
        let filename = `${base}.${extension}`;
        let duplicate = 2;
        while (usedNames.has(filename.toLowerCase())) filename = `${base}-${duplicate++}.${extension}`;
        usedNames.add(filename.toLowerCase());
        return { jingle, name: `Vinhetas/${filename}` };
      });

      const files: { name: string; data: Uint8Array }[] = new Array(entries.length);
      let nextIndex = 0;
      let completed = 0;
      let firstError: Error | null = null;
      const worker = async () => {
        while (true) {
          const index = nextIndex++;
          if (index >= entries.length || firstError) return;
          const { jingle, name } = entries[index]!;
          try {
            const response = await fetch(trackUrl(jingle.storage_path));
            if (!response.ok) throw new Error(`Não foi possível baixar “${jingle.title}” (HTTP ${response.status}).`);
            files[index] = { name, data: new Uint8Array(await response.arrayBuffer()) };
            completed++;
            setJingleDownloadProgress({ current: completed, total: entries.length });
            setMessage(`Baixando vinhetas: ${completed} de ${entries.length}...`);
          } catch (error) {
            firstError = error instanceof Error ? error : new Error(`Falha ao baixar “${jingle.title}”.`);
            return;
          }
        }
      };

      await Promise.all(Array.from({ length: Math.min(5, entries.length) }, () => worker()));
      if (firstError) throw firstError;

      setMessage("Downloads concluídos. Montando o arquivo ZIP...");
      const zip = createStoredZip(files);
      const url = URL.createObjectURL(zip);
      const link = document.createElement("a");
      link.href = url;
      link.download = "Vinhetas-da-radio.zip";
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 120_000);
      setMessage(`Arquivo pronto! ${files.length} vinheta(s) reunidas em Vinhetas-da-radio.zip.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível baixar todas as vinhetas.");
      setMessage("");
    } finally {
      setDownloadingJingles(false);
    }
  };

  const downloadAllLibraryTracks = async () => {
    if (downloadingLibrary || tracks.length === 0) return;
    setDownloadingLibrary(true);
    setLibraryDownloadProgress({ current: 0, total: tracks.length });
    setError("");
    setMessage("Preparando o download da biblioteca...");
    try {
      // Reserva os nomes antes das requisições para manter a ordem e evitar duplicados.
      const usedNames = new Set<string>();
      const entries = tracks.map((track, index) => {
        const originalExtension = track.storage_path.split(".").pop()?.toLowerCase();
        const extension = originalExtension && /^[a-z0-9]{2,5}$/.test(originalExtension) ? originalExtension : "mp3";
        const base = (track.title || `Musica-${index + 1}`)
          .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-zA-Z0-9 _-]/g, "").trim().replace(/\s+/g, "-").slice(0, 100) || `Musica-${index + 1}`;
        let filename = `${base}.${extension}`;
        let duplicate = 2;
        while (usedNames.has(filename.toLowerCase())) filename = `${base}-${duplicate++}.${extension}`;
        usedNames.add(filename.toLowerCase());
        return { track, name: `Biblioteca/${filename}` };
      });

      const files: { name: string; data: Uint8Array }[] = new Array(entries.length);
      let nextIndex = 0;
      let completed = 0;
      let firstError: Error | null = null;
      const worker = async () => {
        while (true) {
          const index = nextIndex++;
          if (index >= entries.length || firstError) return;
          const { track, name } = entries[index]!;
          try {
            const response = await fetch(trackUrl(track.storage_path));
            if (!response.ok) throw new Error(`Não foi possível baixar “${track.title}” (HTTP ${response.status}).`);
            files[index] = { name, data: new Uint8Array(await response.arrayBuffer()) };
            completed++;
            setLibraryDownloadProgress({ current: completed, total: entries.length });
            setMessage(`Baixando músicas: ${completed} de ${entries.length}...`);
          } catch (error) {
            firstError = error instanceof Error ? error : new Error(`Falha ao baixar “${track.title}”.`);
            return;
          }
        }
      };

      // Baixa vários arquivos ao mesmo tempo, em vez de esperar um por um.
      await Promise.all(Array.from({ length: Math.min(5, entries.length) }, () => worker()));
      if (firstError) throw firstError;

      setMessage("Downloads concluídos. Montando o arquivo ZIP...");
      const zip = createStoredZip(files);
      const url = URL.createObjectURL(zip);
      const link = document.createElement("a");
      link.href = url;
      link.download = "Biblioteca-de-musicas.zip";
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 120_000);
      setMessage(`Arquivo pronto! ${files.length} música(s) reunidas em Biblioteca-de-musicas.zip.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível baixar todas as músicas.");
      setMessage("");
    } finally {
      setDownloadingLibrary(false);
    }
  };

  const liveRoomRef = useRef<any>(null);
  const liveTrackRef = useRef<any>(null);

  useEffect(() => {
    if (!session || activeSection !== "jingles") return;
    let cancelled = false;
    setJinglesLoading(true);
    fetchJingles(session.access_token)
      .then((items) => { if (!cancelled) setJingles(items); })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? `Não foi possível atualizar as vinhetas: ${e.message}` : "Não foi possível atualizar as vinhetas.");
      })
      .finally(() => { if (!cancelled) setJinglesLoading(false); });
    return () => { cancelled = true; };
  }, [session?.access_token, activeSection]);

  useEffect(() => {
    if (activeSection !== "jingles") return;
    const updateCountdown = () => {
      const intervalMs = Math.max(1, jingleInterval) * 60_000;
      const now = Date.now();
      const nextSlot = (Math.floor(now / intervalMs) + 1) * intervalMs;
      setJingleCountdown(Math.max(0, Math.ceil((nextSlot - now) / 1000)));
    };
    updateCountdown();
    const timer = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(timer);
  }, [activeSection, jingleInterval, jinglesEnabled]);

  const loadAdminData = async (activeSession: RadioSession) => {
    if (!(await isRadioAdmin(activeSession.user.id, activeSession.access_token))) {
      saveRadioSession(null);
      setSession(null);
      throw new Error("Esta conta não tem permissão de administrador para acessar o painel.");
    }
    // Carregar as vinhetas separadamente: uma falha na tabela/consulta de
    // vinhetas não deve impedir a abertura de todo o painel administrativo.
    const [trackList, radioState, requests, sponsorList, updateList, librarySectionList] = await Promise.all([fetchTracks(activeSession.access_token), fetchRadioState(), fetchMusicRequests(activeSession.access_token), fetchAdminSponsors(activeSession.access_token), fetchAdminRadioUpdates(activeSession.access_token), fetchRadioLibrarySections(activeSession.access_token)]);
    setTracks(trackList);
    setLibrarySections(librarySectionList);
    // As vinhetas são carregadas somente ao abrir sua seção, sem bloquear o login/painel.\n    setMusicRequests(requests);
    setSponsors(sponsorList);
    setRadioUpdates(updateList);
    setJinglesEnabled(radioState.settings.jingles_enabled);
    setJingleInterval(radioState.settings.jingle_interval_minutes || 15);
    setSelectedTrack(radioState.settings.selected_track_id || "");
    setPlaylistTrackIds(radioState.settings.playlist_track_ids || []);
    setPlaybackStartedAt(radioState.settings.playback_started_at || null);
    setCustomMode(radioState.settings.custom_mode);
    setYoutubeMusicUrl(radioState.settings.youtube_video_url || "");
    const savedSource = radioState.settings.youtube_video_url ? "youtube" : "uploaded";
    setPlaybackSource(savedSource);
    setActivePlaybackSource(savedSource);
    setLiveBroadcasting(radioState.settings.live_enabled);
    setMainText(radioState.settings.main_text?.trim() || "AO VIVO");
    setRequestAuthor(radioState.settings.request_author || "");
    try { const renewal = await fetchRadioRenewalInfo(); setSiteStatus(renewal.status); setRenewalDate(renewal.expires_at || ""); } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível carregar o status do site."); }
    try { setFakeBugEnabled(await fetchFakeBugStatus()); } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível consultar o modo Bug fake."); }
  };

  useEffect(() => {
    if (activeSection !== "access" || !session) return;
    let cancelled = false;
    setUsersLoading(true);
    fetchRadioUsers(session.access_token)
      .then((users) => { if (!cancelled) setManagedUsers(users); })
      .catch((e: unknown) => { if (!cancelled) setError(e instanceof Error ? e.message : "Erro ao carregar usuários."); })
      .finally(() => { if (!cancelled) setUsersLoading(false); });
    return () => { cancelled = true; };
  }, [activeSection, session]);

  useEffect(() => {
    const existing = getRadioSession();
    if (existing) {
      setSession(existing);
      loadAdminData(existing).catch((e: unknown) => setError(e instanceof Error ? e.message : "Erro ao carregar painel."));
    }
  }, []);

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const loggedIn = await signIn(email, password);
      setSession(loggedIn);
      await loadAdminData(loggedIn);
      setMessage("Acesso administrativo confirmado.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível entrar.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (event: FormEvent) => {
    event.preventDefault();
    if (!session || !file) {
      setError("Escolha um arquivo de áudio.");
      return;
    }
    if (!/\.mp3$/i.test(file.name)) {
      setError("Para tocar no Chrome, Safari, Firefox e Edge, envie a música em MP3 padrão. Converta o arquivo para MP3 antes de enviá-lo.");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setError("O arquivo deve ter no máximo 50 MB.");
      return;
    }
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const uploaded = await uploadTrack(file, title, session.access_token, session.user.id);
      const destinationSectionId = activeLibrarySection === "all" || activeLibrarySection === "none" ? null : activeLibrarySection;
      if (destinationSectionId) await moveTrackToSection(uploaded.id, destinationSectionId, session.access_token);
      const categorizedUpload = { ...uploaded, section_id: destinationSectionId };
      const nextTracks = [categorizedUpload, ...tracks];
      setTracks(nextTracks);
      // Uploadar apenas adiciona o arquivo à biblioteca; não seleciona nem inicia a reprodução.
      setTitle("");
      setFile(null);
      const input = document.getElementById("audio-file") as HTMLInputElement | null;
      if (input) input.value = "";
      setMessage("Áudio enviado para a Biblioteca. Ele não foi colocado no ar automaticamente.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao enviar o arquivo.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!session) return;
    let active = true;
    setAppStatusLoading(true);
    fetch(radioAppDownloadUrl(), { method: "HEAD", cache: "no-store" })
      .then((response) => { if (active) setAppPublished(response.ok); })
      .catch(() => { if (active) setAppPublished(false); })
      .finally(() => { if (active) setAppStatusLoading(false); });
    return () => { active = false; };
  }, [session?.access_token]);

  const handleAppDelete = async () => {
    if (!session || loading) return;
    if (!window.confirm("Tem certeza que deseja apagar a versão atual do aplicativo?")) return;
    setLoading(true); setError(""); setMessage("");
    try {
      await deleteRadioApp(session.access_token);
      setAppPublished(false); setAppFile(null);
      const input = document.getElementById("radio-app-file") as HTMLInputElement | null;
      if (input) input.value = "";
      setMessage("Versão atual excluída. Agora você pode enviar a nova versão.");
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível excluir o APK."); }
    finally { setLoading(false); }
  };

  const handleAppUpload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!session || !appFile) { setError("Selecione o arquivo APK da rádio."); return; }
    if (appPublished) { setError("Apague a versão atual antes de enviar outra."); return; }
    setLoading(true); setError(""); setMessage("");
    try {
      await uploadRadioApp(appFile, session.access_token);
      setAppPublished(true);
      setAppFile(null);
      const input = document.getElementById("radio-app-file") as HTMLInputElement | null;
      if (input) input.value = "";
      setMessage("Aplicativo publicado! O botão da página /bio já pode baixar o APK.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível publicar o aplicativo.");
    } finally { setLoading(false); }
  };

  const moveTrack = async (trackId: string, direction: -1 | 1) => {
    if (!session || loading) return;
    const currentIndex = tracks.findIndex((track) => track.id === trackId);
    const nextIndex = currentIndex + direction;
    if (currentIndex < 0 || nextIndex < 0 || nextIndex >= tracks.length) return;
    const previousTracks = tracks;
    const reordered = [...tracks];
    const a = reordered[currentIndex]!;
    const b = reordered[nextIndex]!;
    reordered[currentIndex] = b;
    reordered[nextIndex] = a;
    setTracks(reordered);
    setLoading(true);
    setError("");
    setMessage("");
    try {
      await saveTrackOrder(reordered, session.access_token);
      setMessage("Ordem da biblioteca salva.");
    } catch (e) {
      setTracks(previousTracks);
      setError(e instanceof Error ? e.message : "Não foi possível salvar a ordem das músicas.");
    } finally {
      setLoading(false);
    }
  };

  const savePlaylist = async (start = false) => {
    if (!session) return;
    const validIds = playlistTrackIds.filter((id) => tracks.some((track) => track.id === id));
    if (!validIds.length) { setError("Selecione pelo menos uma música para montar a playlist."); return; }
    setLoading(true); setError(""); setMessage("");
    try {
      await updateRadioSettings({
        playlist_track_ids: validIds,
        playlist_enabled: start,
        ...(start ? {
          custom_mode: true,
          selected_track_id: validIds[0]!,
          youtube_video_url: null,
          playback_started_at: new Date().toISOString(),
        } : {}),
      }, session.access_token);
      if (start) {
        setSelectedTrack(validIds[0]!);
        setCustomMode(true);
        setPlaybackSource("uploaded");
        setActivePlaybackSource("uploaded");
        setPlaybackStartedAt(new Date().toISOString());
      }
      setMessage(start ? "Playlist iniciada! As músicas tocarão em sequência automaticamente." : "Playlist salva com sucesso.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível salvar a playlist.");
    } finally { setLoading(false); }
  };

  const togglePlaylistTrack = (trackId: string) => {
    setPlaylistTrackIds((current) => current.includes(trackId) ? current.filter((id) => id !== trackId) : [...current, trackId]);
  };

  const clearPlaylistSelection = async () => {
    if (!session || loading || playlistTrackIds.length === 0) return;
    setLoading(true); setError(""); setMessage("");
    try {
      await updateRadioSettings({ playlist_track_ids: [], playlist_enabled: false }, session.access_token);
      setPlaylistTrackIds([]);
      setMessage("Todas as músicas foram removidas da seleção da playlist.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível limpar a seleção da playlist.");
    } finally {
      setLoading(false);
    }
  };

  const chooseTrack = async (trackId: string) => {
    if (trackId && youtubeMusicUrl.trim()) { setShowYoutubeListWarning(true); return; }
    if (!session) return;
    const clearingSelection = !trackId;
    setSelectedTrack(trackId);
    setError("");
    setMessage("");
    try {
      const currentState = await fetchRadioState();
      if (!requestShortcutSong) setRequestAuthor(!clearingSelection && currentState.settings.request_author_track_id === trackId ? (currentState.settings.request_author || "") : "");
      await updateRadioSettings({
        selected_track_id: trackId || null,
        ...(customMode && playbackSource === "uploaded" ? { playback_started_at: clearingSelection ? null : new Date().toISOString() } : {}),
        ...(clearingSelection ? { request_author: null, request_author_track_id: null } : {}),
      }, session.access_token);
      setMessage(clearingSelection ? "Seleção de música removida." : "Música selecionada.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível atualizar a seleção da música.");
    }
  };

  const saveRequestAuthor = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!session) return;
    if (!selectedTrack) {
      setError("Selecione a música que está tocando antes de cadastrar quem pediu.");
      return;
    }
    setLoading(true); setError(""); setMessage("");
    try {
      await updateRadioSettings({
        request_author: requestAuthor.trim() || null,
        request_author_track_id: requestAuthor.trim() ? selectedTrack : null,
      }, session.access_token);
      setMessage(requestAuthor.trim() ? "Autor do pedido salvo e vinculado à música selecionada." : "Autor do pedido removido.");
      setRequestShortcutSong("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível salvar o autor do pedido.");
    } finally { setLoading(false); }
  };

  const clearRequestAuthor = async () => {
    if (!session) return;
    setLoading(true); setError(""); setMessage("");
    try {
      await updateRadioSettings({ request_author: null, request_author_track_id: null }, session.access_token);
      setRequestAuthor("");
      setMessage("Nome de quem pediu foi apagado.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível apagar o nome.");
    } finally { setLoading(false); }
  };

  const switchPlaybackSource = (source: "uploaded" | "youtube") => {
    if (source === "uploaded" && youtubeMusicUrl.trim()) { setShowYoutubeListWarning(true); return; }
    if (source === playbackSource) return;
    setError("");
    setMessage("");
    // A seleção é apenas uma preparação local: não altera a fonte ativa no banco
    // e não interrompe a música que os ouvintes estão escutando.
    setPlaybackSource(source);
    if (source === "uploaded") {
      setMessage(selectedTrack
        ? "Biblioteca selecionada e áudio pronto. A música atual continua tocando até você ativar a música personalizada."
        : "Biblioteca selecionada. Escolha um áudio; a música atual continuará tocando enquanto isso.");
    } else {
      setMessage(youtubeMusicUrl.trim() && extractYouTubeId(youtubeMusicUrl)
        ? "YouTube selecionado e link pronto. A música atual continua tocando até você ativar a música personalizada."
        : "YouTube selecionado. Salve um link válido; a música atual continuará tocando enquanto isso.");
    }
  };

  useEffect(() => {
    if (!session) return;
    let active = true;
    const syncPlaybackClock = async () => {
      try {
        const { settings } = await fetchRadioState();
        if (!active) return;
        setPlaybackStartedAt(settings.playback_started_at || null);
      } catch { /* Mantém a última posição conhecida se houver falha de rede. */ }
    };
    void syncPlaybackClock();
    const poll = window.setInterval(() => void syncPlaybackClock(), 3000);
    const clock = window.setInterval(() => {
      if (!playbackStartedAt || !trackDuration) { setTrackElapsed(0); return; }
      setTrackElapsed(Math.min(trackDuration, Math.max(0, (Date.now() - new Date(playbackStartedAt).getTime()) / 1000)));
    }, 500);
    return () => { active = false; window.clearInterval(poll); window.clearInterval(clock); };
  }, [session?.access_token, playbackStartedAt, trackDuration]);

  useEffect(() => {
    setTrackDuration(0);
    setTrackElapsed(0);
    const track = tracks.find((item) => item.id === selectedTrack);
    if (!track) return;
    const probe = new Audio();
    progressAudioRef.current = probe;
    probe.preload = "metadata";
    probe.src = trackUrl(track.storage_path);
    const onMetadata = () => { if (Number.isFinite(probe.duration)) setTrackDuration(probe.duration); };
    probe.addEventListener("loadedmetadata", onMetadata);
    probe.load();
    return () => { probe.removeEventListener("loadedmetadata", onMetadata); probe.pause(); probe.removeAttribute("src"); };
  }, [selectedTrack, tracks]);

  const formatPlaybackTime = (seconds: number) => {
    const safe = Math.max(0, Math.floor(seconds || 0));
    return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
  };

  const toggleMode = async () => {
    if (!session) return;
    const next = !(customMode && playbackSource === activePlaybackSource);
    setLoading(true);
    setError("");
    try {
      if (next && playbackSource === "uploaded" && youtubeMusicUrl.trim()) { setShowYoutubeListWarning(true); return; }
      if (next && playbackSource === "uploaded" && !selectedTrack) throw new Error("Selecione uma música baixada na biblioteca antes de ativar a reprodução.");
      if (next && playbackSource === "youtube" && !youtubeMusicUrl.trim()) throw new Error("Cole e salve um link do YouTube antes de ativar a reprodução.");
      // Mantém as fontes mutuamente exclusivas no banco. Um link antigo do YouTube
      // não pode continuar tendo prioridade sobre a música escolhida na Biblioteca.
      const playbackSettings = playbackSource === "youtube"
        ? {
            custom_mode: next,
            youtube_video_url: next ? youtubeMusicUrl.trim() || null : null,
            selected_track_id: next ? null : selectedTrack || null,
            playback_started_at: next ? new Date().toISOString() : null,
          }
        : {
            custom_mode: next,
            youtube_video_url: null,
            selected_track_id: selectedTrack || null,
            playback_started_at: next ? new Date().toISOString() : null,
          };
      await updateRadioSettings(playbackSettings, session.access_token);
      setCustomMode(next);
      if (next) setActivePlaybackSource(playbackSource);
      setMessage(next ? (playbackSource === "youtube" ? "Reprodução ativada usando o player do YouTube. Os ouvintes podem precisar apertar Play no vídeo." : "Reprodução ativada usando a música selecionada na biblioteca.") : "Modo personalizado desligado. O site voltará à transmissão ao vivo.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível alterar o modo.");
    } finally {
      setLoading(false);
    }
  };


  const startLiveBroadcast = async () => {
    if (!session || liveBusy || liveBroadcasting) return;
    setLiveBusy(true);
    setLiveMessage("Preparando o microfone…");
    let pendingRoom: any = null;
    let pendingMicrophone: any = null;
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Este navegador não permite acesso ao microfone. Abra o site em HTTPS e use uma versão atualizada do Chrome, Edge ou Firefox.");
      }

      // Cria e mantém a mesma faixa de áudio durante toda a transmissão. Antes,
      // o app pedia permissão, encerrava a faixa e tentava abrir outro microfone depois.
      const liveKitUrl = "https://esm.sh/livekit-client@2.15.0";
      setLiveMessage("Preparando conexão e microfone…");
      // Carrega o SDK e solicita as credenciais em paralelo para reduzir o tempo até o ar.
      const [liveKit, credentials] = await Promise.all([
        import(/* @vite-ignore */ liveKitUrl),
        requestLiveKitToken("broadcaster", session.access_token),
      ]);
      const { serverUrl, token } = credentials;
      if (!serverUrl || !token) throw new Error("O LiveKit não retornou os dados de conexão. Confira LIVEKIT_URL, LIVEKIT_API_KEY e LIVEKIT_API_SECRET nos secrets do Supabase.");
      pendingMicrophone = await liveKit.createLocalAudioTrack({
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      });
      liveTrackRef.current = pendingMicrophone;

      setLiveMessage("Conectando à transmissão…");
      if (!serverUrl || !token) throw new Error("O LiveKit não retornou os dados de conexão. Confira LIVEKIT_URL, LIVEKIT_API_KEY e LIVEKIT_API_SECRET nos secrets do Supabase.");
      pendingRoom = new liveKit.Room({ adaptiveStream: true, dynacast: true });
      liveRoomRef.current = pendingRoom;
      await Promise.race([
        pendingRoom.connect(serverUrl, token),
        new Promise((_, reject) => setTimeout(() => reject(new Error("A conexão demorou demais. Verifique a internet e tente novamente.")), 15000)),
      ]);

      setLiveMessage("Conectado! Ativando seu microfone…");
      await pendingRoom.localParticipant.publishTrack(pendingMicrophone);
      if (pendingMicrophone.isMuted) {
        await pendingMicrophone.unmute();
      }
      await updateRadioSettings({ live_enabled: true }, session.access_token);
      setLiveBroadcasting(true);
      setLiveMessage("Você está AO VIVO. Microfone conectado e voz publicada para os ouvintes.");
    } catch (e) {
      try { pendingMicrophone?.stop(); } catch {}
      try { await pendingRoom?.disconnect(); } catch {}
      liveRoomRef.current = null;
      liveTrackRef.current = null;
      const raw = e instanceof Error ? e.message : String(e || "");
      const message = /permission|denied|notallowed/i.test(raw)
        ? "O navegador bloqueou o microfone. Clique no cadeado ao lado do endereço do site, permita o microfone e tente novamente."
        : /notfound|device|microphone/i.test(raw)
          ? "Não encontrei um microfone disponível. Conecte ou selecione um microfone e tente novamente."
          : /failed to fetch|network|load failed|timed out|demorou demais/i.test(raw)
            ? "Não consegui conectar à transmissão. Confira a internet e tente novamente."
            : raw || "Não foi possível iniciar a transmissão.";
      setLiveMessage(message);
    } finally {
      setLiveBusy(false);
    }
  };

  const stopLiveBroadcast = async () => {
    if (!session || liveBusy) return;
    setLiveBusy(true);
    setLiveMessage("");
    let cleanupError = "";
    try {
      if (liveTrackRef.current) {
        try { await liveRoomRef.current?.localParticipant?.unpublishTrack(liveTrackRef.current); } catch {}
        try { liveTrackRef.current.stop(); } catch {}
      }
      try { await liveRoomRef.current?.disconnect(); } catch {}
      liveRoomRef.current = null;
      liveTrackRef.current = null;
      await updateRadioSettings({ live_enabled: false }, session.access_token);
      setLiveBroadcasting(false);
      setLiveMessage("Transmissão encerrada. A programação automática será retomada.");
    } catch (e) {
      cleanupError = e instanceof Error ? e.message : "Não foi possível salvar o encerramento.";
      // A sala foi encerrada localmente mesmo se o salvamento da configuração falhar.
      setLiveBroadcasting(false);
      setLiveMessage("O microfone foi desconectado, mas não consegui atualizar o status no servidor. " + cleanupError);
    } finally {
      setLiveBusy(false);
    }
  };

  useEffect(() => () => {
    try { liveTrackRef.current?.stop(); } catch {}
    try { void liveRoomRef.current?.disconnect(); } catch {}
  }, []);

  const handleJingleUpload = async (event: FormEvent) => {
    event.preventDefault();
    if (!session || !jingleFile) { setError("Escolha um arquivo de vinheta."); return; }
    if (!/\.mp3$/i.test(jingleFile.name)) { setError("Para tocar no Chrome, Safari, Firefox e Edge, envie a vinheta em MP3 padrão."); return; }
    if (jingleFile.size > 50 * 1024 * 1024) { setError("A vinheta deve ter no máximo 50 MB."); return; }
    setLoading(true); setError(""); setMessage("");
    try {
      const uploaded = await uploadJingle(jingleFile, jingleTitle, session.access_token, session.user.id);
      setJingles((current) => [uploaded, ...current]);
      setJingleTitle(""); setJingleFile(null);
      const input = document.getElementById("jingle-file") as HTMLInputElement | null;
      if (input) input.value = "";
      setMessage("Vinheta enviada com sucesso.");
    } catch (e) { setError(e instanceof Error ? e.message : "Falha ao enviar vinheta."); }
    finally { setLoading(false); }
  };

  const handleSponsorUpload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!session || !sponsorFile) { setError("Escolha a imagem ou o banner do patrocinador."); return; }
    if (!sponsorFile.type.startsWith("image/") && !/\.(png|jpe?g|gif|webp|avif|bmp|svg|tiff?|ico|heic|heif|jfif|pjpeg|pjp)$/i.test(sponsorFile.name)) { setError("Escolha um arquivo de imagem válido."); return; }
    if (sponsorFile.size > 10 * 1024 * 1024) { setError("A imagem deve ter no máximo 10 MB."); return; }
    if (!sponsorName.trim()) { setError("Informe o nome do patrocinador ou apoiador."); return; }
    if (sponsorLink.trim() && !sponsorLink.trim().toLowerCase().startsWith("https://") && !sponsorLink.trim().toLowerCase().startsWith("http://")) { setError("O link deve começar com https:// ou http://."); return; }
    setLoading(true); setError(""); setMessage("");
    try {
      const created = await uploadSponsor(sponsorFile, sponsorName, sponsorLink, session.access_token, session.user.id);
      setSponsors((current) => [created, ...current]);
      setSponsorName(""); setSponsorLink(""); setSponsorFile(null);
      const input = document.getElementById("sponsor-image") as HTMLInputElement | null;
      if (input) input.value = "";
      setMessage("Patrocinador cadastrado! O banner já pode aparecer na página da rádio.");
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível cadastrar o patrocinador."); }
    finally { setLoading(false); }
  };

  const removeSponsor = async (sponsor: RadioSponsor) => {
    if (!session || loading || !window.confirm(`Excluir o patrocinador “${sponsor.name}”?`)) return;
    setLoading(true); setError(""); setMessage("");
    try {
      await deleteSponsor(sponsor, session.access_token);
      setSponsors((current) => current.filter((item) => item.id !== sponsor.id));
      setMessage("Patrocinador excluído.");
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível excluir o patrocinador."); }
    finally { setLoading(false); }
  };


  const handleRadioUpdateUpload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!session || !updateFile) { setError("Escolha uma imagem para a novidade."); return; }
    if (!updateFile.type.startsWith("image/") && !/\.(png|jpe?g|gif|webp|avif|bmp|svg|tiff?|ico|heic|heif|jfif|pjpeg|pjp)$/i.test(updateFile.name)) { setError("Escolha um arquivo de imagem válido."); return; }
    if (updateFile.size > 10 * 1024 * 1024) { setError("A imagem deve ter no máximo 10 MB."); return; }
    if (!updateTitle.trim()) { setError("Informe o título da novidade."); return; }
    if (updateLink.trim() && !/^https?:\/\//i.test(updateLink.trim())) { setError("O link deve começar com https:// ou http://."); return; }
    setLoading(true); setError(""); setMessage("");
    try {
      const created = await uploadRadioUpdate(updateFile, updateTitle, updateDescription, updateLink, session.access_token, session.user.id);
      setRadioUpdates((current) => [created, ...current]);
      setUpdateTitle(""); setUpdateDescription(""); setUpdateLink(""); setUpdateFile(null);
      const input = document.getElementById("radio-update-image") as HTMLInputElement | null;
      if (input) input.value = "";
      setMessage("Novidade publicada com sucesso!");
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível publicar a novidade."); }
    finally { setLoading(false); }
  };

  const removeRadioUpdate = async (update: RadioUpdate) => {
    if (!session || loading || !window.confirm(`Excluir a novidade “${update.title}”?`)) return;
    setLoading(true); setError(""); setMessage("");
    try {
      await deleteRadioUpdate(update, session.access_token);
      setRadioUpdates((current) => current.filter((item) => item.id !== update.id));
      setMessage("Novidade excluída.");
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível excluir a novidade."); }
    finally { setLoading(false); }
  };


  const refreshRadioPrograms = async () => {
    if (!session) return;
    try { setRadioPrograms(await fetchAdminRadioPrograms(session.access_token)); }
    catch (e) { setError(e instanceof Error ? e.message : "Não foi possível carregar a programação."); }
  };

  const resetProgramForm = () => {
    setProgramId(null);
    setProgramTime("08:00");
    setProgramTitle("");
    setProgramDescription("");
    setProgramDays("Todos os dias");
    setProgramPublished(true);
  };

  const editRadioProgram = (program: RadioProgram) => {
    setProgramId(program.id);
    setProgramTime(program.time_label);
    setProgramTitle(program.title);
    setProgramDescription(program.description);
    setProgramDays(program.days);
    setProgramPublished(program.is_published);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submitRadioProgram = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!session || loading) return;
    if (!programTitle.trim()) { setError("Informe o nome do programa."); return; }
    setLoading(true); setError(""); setMessage("");
    try {
      const saved = await saveRadioProgram({
        ...(programId ? { id: programId } : {}),
        time_label: programTime.trim(),
        title: programTitle.trim(),
        description: programDescription.trim(),
        days: programDays.trim() || "Todos os dias",
        is_published: programPublished,
        sort_order: programId ? (radioPrograms.find((p) => p.id === programId)?.sort_order ?? radioPrograms.length + 1) : radioPrograms.length + 1,
      }, session.access_token);
      setRadioPrograms((current) => programId ? current.map((p) => p.id === saved.id ? saved : p) : [...current, saved].sort((a,b) => a.sort_order - b.sort_order));
      resetProgramForm();
      setMessage(programId ? "Programação atualizada." : "Programa cadastrado.");
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível salvar a programação."); }
    finally { setLoading(false); }
  };

  const toggleRadioProgram = async (program: RadioProgram) => {
    if (!session || loading) return;
    setLoading(true); setError(""); setMessage("");
    try {
      const saved = await saveRadioProgram({ id: program.id, time_label: program.time_label, title: program.title, description: program.description, days: program.days, is_published: !program.is_published, sort_order: program.sort_order }, session.access_token);
      setRadioPrograms((current) => current.map((p) => p.id === saved.id ? saved : p));
      setMessage(saved.is_published ? "Programa publicado no site." : "Programa retirado da publicação pública.");
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível alterar a publicação."); }
    finally { setLoading(false); }
  };

  const removeRadioProgram = async (program: RadioProgram) => {
    if (!session || loading || !window.confirm(`Excluir o programa “${program.title}” da programação?`)) return;
    setLoading(true); setError(""); setMessage("");
    try {
      await deleteRadioProgram(program.id, session.access_token);
      setRadioPrograms((current) => current.filter((p) => p.id !== program.id));
      if (programId === program.id) resetProgramForm();
      setMessage("Programa excluído.");
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível excluir o programa."); }
    finally { setLoading(false); }
  };

  const refreshYouTubeVideos = async () => {
    if (!session) return;
    setLoading(true);
    try { setYoutubeVideos(await fetchAdminYouTubeVideos(session.access_token)); }
    catch (e) { setError(e instanceof Error ? e.message : "Não foi possível carregar os vídeos."); }
    finally { setLoading(false); }
  };

  const submitYouTubeVideo = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!session || loading) return;
    if (!youtubeTitle.trim()) { setError("Informe um título para o vídeo."); return; }
    const youtubeId = extractYouTubeId(youtubeUrl);
    if (!youtubeId) { setError("Preencha um link válido do YouTube."); return; }
    setLoading(true); setError(""); setMessage("");
    try {
      let saved: RadioYouTubeVideo;
      const existing = editingYoutubeId ? youtubeVideos.find(v => v.id === editingYoutubeId) : undefined;
      saved = await saveYouTubeVideo({
        ...(editingYoutubeId ? { id: editingYoutubeId } : {}),
        youtube_id: youtubeId!,
        source_url: youtubeUrl.trim(),
        title: youtubeTitle.trim(), description: youtubeDescription.trim(),
        is_published: true, sort_order: existing?.sort_order ?? youtubeVideos.length + 1,
      }, session.access_token);
      setYoutubeVideos(current => editingYoutubeId ? current.map(v => v.id === saved.id ? saved : v) : [...current, saved].sort((a, b) => a.sort_order - b.sort_order));
      setYoutubeUrl(""); setYoutubeTitle(""); setYoutubeDescription(""); setEditingYoutubeId(null);
      setMessage(editingYoutubeId ? "Vídeo atualizado." : "Vídeo publicado com sucesso.");
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível salvar o vídeo."); }
    finally { setLoading(false); }
  };

  const editYouTubeVideo = (video: RadioYouTubeVideo) => {
    setEditingYoutubeId(video.id); setYoutubeUrl(video.source_url ?? ""); setYoutubeTitle(video.title); setYoutubeDescription(video.description);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const removeYouTubeVideo = async (video: RadioYouTubeVideo) => {
    if (!session || loading) return;
    if (!video || typeof video.id !== "string" || !video.id.trim() || video.id === "undefined" || video.id === "null") {
      setError("Não foi possível identificar este vídeo. Atualize a página e tente novamente.");
      return;
    }
    if (!window.confirm(`Excluir o vídeo “${video.title}”?`)) return;
    setLoading(true); setError(""); setMessage("");
    try {
      await deleteYouTubeVideo(video, session.access_token);
      setYoutubeVideos(current => current.filter(v => v.id !== video.id));
      setMessage("Vídeo excluído.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível excluir o vídeo.");
    } finally { setLoading(false); }
  };

  const moveYouTubeVideo = async (videoId: string, direction: -1 | 1) => {
    if (!session || loading) return;
    const from = youtubeVideos.findIndex(v => v.id === videoId);
    const to = from + direction;
    if (from < 0 || to < 0 || to >= youtubeVideos.length) return;
    const next = [...youtubeVideos]; [next[from], next[to]] = [next[to]!, next[from]!];
    setLoading(true); setError("");
    try { await saveYouTubeVideoOrder(next, session.access_token); setYoutubeVideos(next.map((v, index) => ({ ...v, sort_order: index + 1 }))); setMessage("Ordem dos vídeos atualizada."); }
    catch (e) { setError(e instanceof Error ? e.message : "Não foi possível reorganizar os vídeos."); }
    finally { setLoading(false); }
  };

  const refreshMusicRequests = async () => {
    if (!session) return;
    try { setMusicRequests(await fetchMusicRequests(session.access_token)); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Não foi possível atualizar os pedidos."); }
  };

  const toggleMusicRequestRead = async (item: MusicRequest) => {
    if (!session || loading) return;
    setLoading(true); setError("");
    try { await markMusicRequestRead(item.id, !item.is_read, session.access_token); setMusicRequests((current) => current.map((request) => request.id === item.id ? { ...request, is_read: !item.is_read } : request)); setMessage(item.is_read ? "Pedido marcado como novo." : "Pedido marcado como lido."); }
    catch (e) { setError(e instanceof Error ? e.message : "Não foi possível atualizar o pedido."); }
    finally { setLoading(false); }
  };

  const removeMusicRequest = async (item: MusicRequest) => {
    if (!session || loading || !window.confirm("Excluir este pedido de música?")) return;
    setLoading(true); setError("");
    try { await deleteMusicRequest(item.id, session.access_token); setMusicRequests((current) => current.filter((request) => request.id !== item.id)); setMessage("Pedido excluído."); }
    catch (e) { setError(e instanceof Error ? e.message : "Não foi possível excluir o pedido."); }
    finally { setLoading(false); }
  };

  const saveJingleSettings = async (enabled: boolean, interval: number) => {
    if (!session) return;
    setLoading(true); setError(""); setMessage("");
    try {
      await updateRadioSettings({ jingles_enabled: enabled, jingle_interval_minutes: interval }, session.access_token);
      setJinglesEnabled(enabled); setJingleInterval(interval);
      setMessage(enabled ? `Vinhetas ativadas. Uma vinheta tocará aproximadamente a cada ${interval} minutos enquanto o áudio estiver tocando.` : "Vinhetas automáticas desativadas.");
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível salvar as configurações."); }
    finally { setLoading(false); }
  };

  const editTrackTitle = async (track: RadioTrack) => {
    if (!session || loading) return;
    const value = window.prompt("Novo título da música:", track.title);
    if (value === null) return;
    const title = value.trim();
    if (!title) { setError("O título da música não pode ficar vazio."); return; }
    setLoading(true); setError(""); setMessage("");
    try {
      const updated = await renameTrack(track.id, title, session.access_token);
      setTracks((current) => current.map((item) => item.id === track.id ? { ...item, ...updated } : item));
      setMessage("Título da música atualizado.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível editar o título da música.");
    } finally { setLoading(false); }
  };

  const editJingleTitle = async (jingle: RadioJingle) => {
    if (!session || loading) return;
    const value = window.prompt("Novo título da vinheta:", jingle.title);
    if (value === null) return;
    const title = value.trim();
    if (!title) { setError("O título da vinheta não pode ficar vazio."); return; }
    setLoading(true); setError(""); setMessage("");
    try {
      const updated = await renameJingle(jingle.id, title, session.access_token);
      setJingles((current) => current.map((item) => item.id === jingle.id ? { ...item, ...updated } : item));
      setMessage("Título da vinheta atualizado.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível editar o título da vinheta.");
    } finally { setLoading(false); }
  };

  const playJingleForEveryone = async (jingle: RadioJingle) => {
    if (!session || loading) return;
    setLoading(true); setError(""); setMessage("");
    try {
      await updateRadioSettings({
        active_jingle_id: jingle.id,
        active_jingle_started_at: new Date().toISOString(),
      }, session.access_token);
      setMessage(`Comando enviado: "${jingle.title}" vai tocar nos ouvintes conectados que estiverem com a rádio aberta.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível transmitir a vinheta.");
    } finally {
      setLoading(false);
    }
  };

  const removeJingle = async (jingle: RadioJingle) => {
    if (!session || !window.confirm(`Excluir a vinheta "${jingle.title}"?`)) return;
    setLoading(true); setError(""); setMessage("");
    try {
      await deleteJingle(jingle, session.access_token);
      setJingles((current) => current.filter((item) => item.id !== jingle.id));
      setMessage("Vinheta excluída.");
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível excluir a vinheta."); }
    finally { setLoading(false); }
  };

  const removeTrack = async (track: RadioTrack) => {
    if (!session || !window.confirm(`Excluir "${track.title}" permanentemente?`)) return;
    setLoading(true);
    setError("");
    try {
      if (selectedTrack === track.id) {
        await updateRadioSettings({ selected_track_id: null, custom_mode: false }, session.access_token);
        setSelectedTrack("");
        setCustomMode(false);
      }
      await deleteTrack(track, session.access_token);
      setTracks((current) => current.filter((item) => item.id !== track.id));
      setMessage("Áudio excluído.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível excluir o áudio.");
    } finally {
      setLoading(false);
    }
  };

  const saveMainText = async () => {
    if (!session || loading) return;
    const cleanText = mainText.trim();
    if (!cleanText) { setError("Informe o texto principal."); return; }
    setLoading(true); setError(""); setMessage("");
    try {
      await updateRadioSettings({ main_text: cleanText }, session.access_token);
      setMainText(cleanText);
      setMessage("Texto principal atualizado no site.");
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível salvar o texto principal."); }
    finally { setLoading(false); }
  };

  const logout = () => {
    saveRadioSession(null);
    setSession(null);
    setTracks([]);
    setError("");
    setMessage("Sessão encerrada.");
  };

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="border-b border bg-card">
        <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between px-5 py-4">
          <a href="/" className="inline-flex items-center gap-2 text-sm font-bold text-primary"><ArrowLeft className="h-4 w-4" /> Voltar para a rádio</a>
          {session && <button onClick={logout} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-bold"><LogOut className="h-4 w-4" /> Sair</button>}
        </div>
      </header>
      {fakeListenersOpen && session && <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) closeFakeListeners(); }}>
<section role="dialog" aria-modal="true" aria-labelledby="fake-listeners-title" className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border bg-card text-foreground shadow-2xl">
<header className="flex items-start justify-between gap-4 border-b p-5 sm:p-7"><div className="flex items-start gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Settings2 className="h-5 w-5" /></span><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">Ferramentas administrativas</p><h2 id="fake-listeners-title" className="mt-1 text-xl font-extrabold sm:text-2xl">{fakeListenersUnlocked ? "Gerenciar painel" : "Acesso protegido"}</h2><p className="mt-1 text-sm text-muted-foreground">Ouvintes de demonstração e configurações do site.</p></div></div><button type="button" onClick={closeFakeListeners} className="rounded-xl border px-3 py-2 text-xl hover:bg-muted" aria-label="Fechar">×</button></header>
{!fakeListenersUnlocked ? <div className="mx-auto w-full max-w-md p-6 sm:p-8"><div className="rounded-2xl border bg-muted/30 p-5"><div className="mb-4 flex items-center gap-2 text-sm font-bold"><ShieldCheck className="h-5 w-5 text-primary" /> Confirme sua autorização</div><p className="mb-5 text-sm text-muted-foreground">Digite o PIN administrativo para acessar as ferramentas.</p><form onSubmit={unlockFakeListeners} className="space-y-4"><label className="block text-sm font-semibold">PIN de acesso<input autoFocus required type="password" inputMode="numeric" maxLength={4} value={fakeListenersPin} onChange={(event) => { setFakeListenersPin(event.target.value.replace(/\D/g, "").slice(0, 4)); setFakeListenersPinError(""); }} className="mt-2 w-full rounded-xl border bg-background px-4 py-3 text-center text-xl tracking-[0.5em]" placeholder="••••" /></label>{fakeListenersPinError && <p role="alert" className="text-sm font-medium text-red-600">{fakeListenersPinError}</p>}<button type="submit" className="w-full rounded-xl bg-primary px-4 py-3 font-bold text-primary-foreground">Acessar ferramentas</button></form></div></div> : <>
<nav className="grid grid-cols-3 gap-2 border-b bg-muted/20 p-3 sm:p-4"><button type="button" onClick={() => setFakeListenersTab("listeners")} className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-bold ${fakeListenersTab === "listeners" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted"}`}><Users className="h-4 w-4" /> Ouvintes simulados</button><button type="button" onClick={() => setFakeListenersTab("site")} className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-bold ${fakeListenersTab === "site" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted"}`}><Globe className="h-4 w-4" /> Status e vencimento</button><button type="button" onClick={() => setFakeListenersTab("bug")} className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-bold ${fakeListenersTab === "bug" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted"}`}><Bug className="h-4 w-4" /> Bug fake</button></nav>
<div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-7">
{fakeListenersTab === "listeners" ? <div className="space-y-5"><div><h3 className="text-lg font-extrabold">Ouvintes simulados</h3><p className="mt-1 text-sm text-muted-foreground">Adicione ou remova ouvintes de demonstração. Cada um recebe um código exclusivo compartilhado entre os dispositivos do painel.</p></div>
<div className="grid gap-3 sm:grid-cols-2"><div className="rounded-2xl border bg-muted/30 p-5"><p className="text-sm text-muted-foreground">Total de ouvintes simulados</p><p className="mt-2 text-4xl font-extrabold text-primary tabular-nums">{fakeListeners}</p><p className="mt-1 text-xs text-muted-foreground">Somados aos visitantes online no Dashboard</p></div><div className="flex flex-col justify-center gap-3 rounded-2xl border p-4"><button type="button" onClick={() => { void changeFakeListeners(1); }} disabled={fakeListeners >= 10000} className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 font-bold text-primary-foreground disabled:opacity-50"><UserPlus className="h-4 w-4" /> Adicionar ouvinte</button><button type="button" onClick={() => { void changeFakeListeners(-1); }} disabled={fakeListeners <= 0} className="flex items-center justify-center gap-2 rounded-xl border px-4 py-3 font-bold hover:bg-muted disabled:opacity-50"><Trash2 className="h-4 w-4" /> Remover último</button></div></div>
<div className="overflow-hidden rounded-2xl border"><div className="flex items-center justify-between border-b bg-muted/30 px-4 py-3"><div><h4 className="font-bold">Lista de códigos</h4><p className="text-xs text-muted-foreground">Identificadores dos ouvintes criados</p></div><span className="rounded-full bg-muted px-3 py-1 text-xs font-bold">{fakeListeners} total</span></div>{simulatedListeners.length ? <div className="max-h-64 divide-y overflow-y-auto">{simulatedListeners.map((listener) => <div key={listener.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm"><span className="font-mono font-bold">{listener.code.replace(/^OUV-/, "")}</span><span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-700">Simulado</span></div>)}</div> : <div className="px-4 py-10 text-center"><Users className="mx-auto h-8 w-8 text-muted-foreground/50" /><p className="mt-2 text-sm font-semibold">Nenhum ouvinte simulado</p><p className="mt-1 text-xs text-muted-foreground">Adicione o primeiro usando o botão acima.</p></div>}</div></div> : fakeListenersTab === "site" ? <div className="space-y-5"><div><h3 className="text-lg font-extrabold">Status e vencimento do site</h3><p className="mt-1 text-sm text-muted-foreground">Configure separadamente a disponibilidade do site e a renovação da hospedagem.</p></div>
<section className="rounded-2xl border p-4 sm:p-5"><div className="flex items-center gap-2"><Globe className="h-5 w-5 text-primary" /><h4 className="font-bold">Status de publicação</h4></div><p className="mt-1 text-sm text-muted-foreground">Escolha como o site será apresentado aos visitantes.</p><div className="mt-4 grid grid-cols-2 gap-3"><button type="button" onClick={() => { if (!session) return; void saveRadioSiteStatus("lancado", session.access_token).then(() => { setSiteStatus("lancado"); window.localStorage.setItem("radio-site-status", "lancado"); window.dispatchEvent(new Event("radio-site-status-change")); setMessage("Status do site salvo como Lançado para todos os visitantes."); }).catch((e: unknown) => setError(e instanceof Error ? e.message : "Não foi possível salvar o status.")); }} className={`rounded-xl border px-3 py-3 text-sm font-bold ${siteStatus === "lancado" ? "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300" : "hover:bg-muted"}`}>✓ Lançado</button><button type="button" onClick={() => { if (!session) return; void saveRadioSiteStatus("vencido", session.access_token).then(() => { setSiteStatus("vencido"); window.localStorage.setItem("radio-site-status", "vencido"); window.dispatchEvent(new Event("radio-site-status-change")); setMessage("Status do site salvo como Vencido para todos os visitantes."); }).catch((e: unknown) => setError(e instanceof Error ? e.message : "Não foi possível salvar o status.")); }} className={`rounded-xl border px-3 py-3 text-sm font-bold ${siteStatus === "vencido" ? "border-red-500 bg-red-50 text-red-800 dark:bg-red-950/30 dark:text-red-300" : "hover:bg-muted"}`}>Vencido</button></div><p className="mt-3 text-xs text-muted-foreground">Status atual: <strong>{siteStatus === "lancado" ? "Lançado" : "Vencido"}</strong></p></section>
<section className="rounded-2xl border p-4 sm:p-5"><div className="flex items-center gap-2"><CalendarClock className="h-5 w-5 text-primary" /><h4 className="font-bold">Data de vencimento</h4></div><p className="mt-1 text-sm text-muted-foreground">Defina a data de vencimento da hospedagem e manutenção.</p><form className="mt-4 space-y-3" onSubmit={async (event) => { event.preventDefault(); if (!session) return; setRenewalSaving(true); try { await saveRadioRenewalDate(renewalDate || null, session.access_token); setMessage("Data de vencimento da hospedagem e manutenção salva."); } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível salvar a data."); } finally { setRenewalSaving(false); } }}><label className="block text-sm font-semibold">Vencimento<input type="date" value={renewalDate} onChange={(event) => setRenewalDate(event.target.value)} className="mt-2 w-full rounded-xl border bg-background px-4 py-3" /></label><p className="text-xs leading-5 text-muted-foreground">Ao salvar uma data, a automação de vencimento é reativada. Se definir manualmente o status como Lançado, ele permanece assim até salvar uma nova data.</p><button disabled={renewalSaving} className="w-full rounded-xl bg-primary px-4 py-3 font-bold text-primary-foreground disabled:opacity-50">{renewalSaving ? "Salvando..." : "Salvar data de vencimento"}</button></form></section></div> : <div className="space-y-5"><div><h3 className="text-lg font-extrabold">Bug fake</h3><p className="mt-1 text-sm text-muted-foreground">Ative uma tela 404 simulada para bloquear o acesso às páginas públicas sem afetar o painel administrativo.</p></div><section className="rounded-2xl border p-4 sm:p-5"><div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2"><Bug className="h-5 w-5 text-primary" /><h4 className="font-bold">Bloqueio geral do site</h4></div><span className={fakeBugEnabled ? "rounded-full bg-red-500/10 px-3 py-1 text-xs font-bold text-red-600" : "rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-700"}>{fakeBugEnabled ? "Ativado" : "Desativado"}</span></div><p className="mt-3 text-sm leading-6 text-muted-foreground">Quando ativado, qualquer endereço do site será direcionado para a página 404. A rota /admin continua disponível para que você possa entrar e desativar o modo. O painel exige autenticação e validação de administrador.</p><button type="button" disabled={fakeBugSaving} onClick={async () => { if (!session) return; setFakeBugSaving(true); try { const nextValue = !fakeBugEnabled; await saveFakeBugStatus(nextValue, session.access_token); setFakeBugEnabled(nextValue); window.dispatchEvent(new Event("radio-site-status-change")); setMessage(nextValue ? "Bug fake ativado. As páginas públicas agora exibem 404." : "Bug fake desativado. O site voltou a ficar disponível."); } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível alterar o Bug fake."); } finally { setFakeBugSaving(false); } }} className={fakeBugEnabled ? "mt-5 w-full rounded-xl border border-red-500 px-4 py-3 font-bold text-red-600 hover:bg-red-500/10 disabled:opacity-50" : "mt-5 w-full rounded-xl bg-primary px-4 py-3 font-bold text-primary-foreground disabled:opacity-50"}>{fakeBugSaving ? "Salvando..." : fakeBugEnabled ? "Desativar Bug fake" : "Ativar Bug fake"}</button></section></div>}
</div></>}
<footer className="flex items-center justify-between gap-3 border-t bg-muted/20 px-5 py-3"><p className="text-xs text-muted-foreground">As alterações são aplicadas conforme cada ação é salva.</p><button type="button" onClick={closeFakeListeners} className="rounded-xl border px-4 py-2 text-sm font-bold hover:bg-muted">Fechar</button></footer>
</section></div>}
      <div className="mx-auto w-full max-w-[1600px] px-5 py-7 md:px-8 md:py-9">
        <div className="mb-8 flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm"><Radio className="h-7 w-7" /></div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">Rádio Assembleia de Deus</p>
            <h1 className="font-display text-3xl text-primary md:text-4xl">Painel administrativo</h1>
          </div>
        </div>

        {(error || message) && (
          <div className="pointer-events-none fixed right-4 top-4 z-[100] w-[calc(100%-2rem)] max-w-md space-y-2" aria-live="polite">
            {error && <div role="alert" className="pointer-events-auto flex items-start gap-3 rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-semibold text-red-800 shadow-xl"><span aria-hidden="true">⚠️</span><span className="flex-1">{error}</span><button type="button" onClick={() => setError("")} className="rounded px-1 text-lg leading-none" aria-label="Fechar notificação">×</button></div>}
            {message && <div role="status" className="pointer-events-auto flex items-start gap-3 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800 shadow-xl"><span aria-hidden="true">✓</span><span className="flex-1">{message}</span><button type="button" onClick={() => setMessage("")} className="rounded px-1 text-lg leading-none" aria-label="Fechar notificação">×</button></div>}
          </div>
        )}

        {!session ? (
          <section className="max-w-lg rounded-2xl border border bg-card p-6 shadow-sm md:p-8">
            <h2 className="text-xl font-bold">Entrar como administrador</h2>
            <p className="mt-2 text-sm text-muted-foreground">Use o e-mail e a senha de um usuário criado no Supabase e autorizado para administrar a rádio.</p>
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <label className="block text-sm font-semibold">E-mail
                <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border bg-card px-4 py-3 outline-none focus:ring-2 focus:ring-primary" placeholder="admin@exemplo.com" />
              </label>
              <label className="block text-sm font-semibold">Senha
                <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border bg-card px-4 py-3 outline-none focus:ring-2 focus:ring-primary" placeholder="Sua senha" />
              </label>
              <button disabled={loading} className="w-full rounded-xl bg-primary px-4 py-3 font-bold text-primary-foreground disabled:opacity-60">{loading ? "Verificando acesso..." : "Entrar no painel"}</button>
            </form>
            <p className="mt-4 text-xs text-muted-foreground">O painel é restrito: somente contas cadastradas como administradoras podem gerenciar os áudios.</p>
          </section>
        ) : (
          <div className="grid min-w-0 gap-4 lg:gap-6 lg:grid-cols-[230px_minmax(0,1fr)] xl:grid-cols-[270px_minmax(0,1fr)]">
            <aside className="min-h-0 rounded-2xl border border bg-card p-3 shadow-xl lg:sticky lg:top-4 lg:h-[calc(100dvh-2rem)] lg:self-start lg:overflow-y-auto overscroll-contain">
              <p className="px-3 pb-3 pt-2 text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">Menu de edição</p>
              <nav aria-label="Categorias administrativas" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-1">
                {([
                  { id: "overview", label: "Dashboard", detail: "Indicadores e atalhos", icon: LayoutDashboard },
                  { id: "renewal", label: "Renovação", detail: "Vencimento e pagamento", icon: CalendarClock },
                  { id: "playback", label: "Reprodução", detail: "Ao vivo ou música", icon: Radio },
                  { id: "library", label: "Biblioteca", detail: "Selecionar ou excluir", icon: Music2 },
                                    { id: "jingles", label: "Vinhetas", detail: "Chamadas automáticas", icon: AudioLines },
                  { id: "vozpraja", label: "VozPraJá", detail: "VozEstudio Essencial", icon: Volume2 },
                  { id: "live", label: "Ao vivo", detail: "Falar com ouvintes", icon: Mic },
                  { id: "notifications", label: "Notificações", detail: "Avisos nos dispositivos", icon: Bell },
                  { id: "requests", label: "Pedidos de música", detail: `${musicRequests.filter((request) => !request.is_read).length} não lido(s)`, icon: MessageCircle },
                  { id: "sponsors", label: "Patrocinadores", detail: `${sponsors.length} cadastrado(s)`, icon: Handshake },
                  { id: "updates", label: "Novidades/Atualizações", detail: `${radioUpdates.length} publicada(s)`, icon: Newspaper },
                  { id: "programming", label: "Programação", detail: `${radioPrograms.filter((p) => p.is_published).length} publicada(s)`, icon: CalendarClock },
                  { id: "videos", label: "Vídeos do YouTube", detail: `${youtubeVideos.length} cadastrado(s)`, icon: Youtube },
                  { id: "publications", label: "Publicações da rádio", detail: "Notícias, eventos e plantão", icon: Newspaper },
                  { id: "visitors", label: "Pessoas conectadas", detail: `${radioVisitors.length + simulatedListeners.length} online`, icon: Users },
                  { id: "access", label: "Acesso +", detail: "Criar contas e permissões", icon: UserPlus },
                  { id: "sharing", label: "Compartilhamento", detail: "Link da rádio e aplicativo", icon: Globe },
                  { id: "content", label: "Conteúdo do site", detail: "Texto principal do player", icon: Pencil },
                  { id: "site", label: "Site dentro do painel", detail: "Navegue pelo site sem sair do admin", icon: Globe },
                ] as const).map((item) => {
                  const Icon = item.icon;
                  const selected = activeSection === item.id;
                  if (item.id === "renewal") {
                    return (
                      <button key={item.id} type="button" onClick={() => setActiveSection(item.id)}
                        aria-current={selected ? "page" : undefined}
                        className={`group flex min-w-0 items-center gap-3 rounded-2xl border border-emerald-500/70 bg-emerald-100 px-3 py-3 text-left text-foreground transition-colors hover:bg-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${selected ? "ring-2 ring-emerald-500 ring-offset-1" : ""}`}>
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600/10 text-emerald-700"><Icon className="h-5 w-5" /></span>
                        <span className="min-w-0 flex-1"><span className="block text-sm font-bold">{item.label}</span><span className="block text-xs text-muted-foreground">{item.detail}</span></span>
                        <ArrowLeft className="h-4 w-4 shrink-0 rotate-180 transition-transform group-hover:translate-x-0.5" />
                      </button>
                    );
                  }
                  if (item.id === "vozpraja") {
                    return (
                      <a key={item.id} href="https://vozpraja.aurorastudio.app/" target="_blank" rel="noopener noreferrer"
                        className="group flex min-w-0 items-center gap-3 rounded-2xl border border-blue-600/70 bg-blue-100 px-3 py-3 text-left text-foreground transition-colors hover:bg-blue-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600/10"><img src="/vozpraja-icon.svg" alt="Ícone VozPraJá" className="h-7 w-7 object-contain" /></span>
                        <span className="min-w-0 flex-1"><span className="block text-sm font-bold">{item.label}</span><span className="block text-xs text-muted-foreground">{item.detail}</span></span>
                        <ArrowLeft className="h-4 w-4 shrink-0 rotate-180 transition-transform group-hover:translate-x-0.5" />
                      </a>
                    );
                  }
                  return (
                    <button key={item.id} type="button" onClick={() => setActiveSection(item.id)}
                      aria-current={selected ? "page" : undefined}
                      className={`flex min-w-0 items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors ${selected ? "bg-primary text-primary-foreground shadow-sm" : "text-foreground hover:bg-muted"}`}>
                      {item.id === "site" ? (
                        <img src="/favicon.svg" alt="" className="h-10 w-10 shrink-0 rounded-xl object-cover" />
                      ) : (
                        <Icon className="h-5 w-5 shrink-0" />
                      )}
                      <span className="min-w-0"><span className="block text-sm font-bold">{item.label}</span><span className={`${(item.id === "videos" || item.id === "visitors") ? "block" : "hidden md:block"} text-xs ${selected ? "opacity-80" : "text-muted-foreground"}`}>{item.detail}</span></span>
                    </button>
                  );
                })}
              </nav>
            </aside>

            <div className="min-w-0 space-y-6">


              {activeSection === "notifications" && session && <RadioPushAdmin accessToken={session.access_token} />}

              {activeSection === "content" && (
                <section className="max-w-3xl rounded-2xl border bg-card p-6 shadow-sm md:p-8">
                  <div className="mb-6 flex items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Pencil className="h-6 w-6" /></div>
                    <div><h2 className="text-xl font-bold">Conteúdo do site</h2><p className="mt-1 text-sm text-muted-foreground">Personalize o texto principal exibido no player da página pública quando a rádio estiver ao vivo.</p></div>
                  </div>
                  <label className="block text-sm font-semibold">Texto principal
                    <input type="text" maxLength={80} value={mainText} onChange={event => setMainText(event.target.value)} placeholder="AO VIVO" className="mt-2 w-full rounded-xl border bg-background px-4 py-3 font-normal" />
                  </label>
                  <p className="mt-2 text-xs text-muted-foreground">Padrão: AO VIVO. O texto aparece para todos os visitantes.</p>
                  <div className="mt-5 flex flex-wrap items-center gap-3"><button type="button" disabled={loading} onClick={() => void saveMainText()} className="rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground disabled:opacity-50">{loading ? "Salvando..." : "Salvar texto principal"}</button><span className="text-sm text-muted-foreground">Prévia: <strong className="text-foreground">{mainText.trim() || "AO VIVO"}</strong></span></div>
                </section>
              )}

              {activeSection === "site" && (
                <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-card p-4 md:p-5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Globe className="h-5 w-5" /></div>
                      <div><h2 className="font-bold">Biblioteca Musical</h2><p className="text-sm text-muted-foreground">Acesse a Biblioteca Musical dentro do painel; o menu administrativo continua disponível ao lado.</p></div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => setSiteFrameVersion(v => v + 1)} className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold hover:bg-muted"><RefreshCw className="h-4 w-4" />Atualizar site</button>
                      <a href="https://biblioteca-musical-three.vercel.app/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-primary px-3 py-2 text-sm font-bold text-primary-foreground hover:opacity-90"><Globe className="h-4 w-4" />Abrir em nova aba</a>
                    </div>
                  </div>
                  <div className="bg-muted/30 p-2 md:p-3">
                    <iframe key={siteFrameVersion} src="https://biblioteca-musical-three.vercel.app/" title="Biblioteca Musical" className="h-[calc(100dvh-190px)] min-h-[620px] w-full rounded-xl border bg-background" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
                  </div>
                </section>
              )}

              {activeSection === "programming" && (
                <div className="space-y-6">
                  <section className="rounded-2xl border bg-card p-6 md:p-8">
                    <div className="flex items-start gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><CalendarClock className="h-6 w-6" /></div>
                      <div><h2 className="text-xl font-bold">Gerenciar programação da rádio</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Edite os programas já cadastrados, adicione novos, publique ou retire programas do site. As alterações aparecem na seção Programação da página inicial.</p></div>
                    </div>
                    <form onSubmit={submitRadioProgram} className="mt-6 space-y-4 rounded-xl border p-4 md:p-5">
                      <h3 className="font-bold">{programId ? "Editar programa" : "Cadastrar programa"}</h3>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block text-sm font-semibold">Horário<input type="text" maxLength={40} value={programTime} onChange={e => setProgramTime(e.target.value)} placeholder="08:00 ou 08:00–10:00" className="mt-2 w-full rounded-xl border bg-background px-4 py-3 font-normal" /></label>
                        <label className="block text-sm font-semibold">Dias<input type="text" maxLength={100} value={programDays} onChange={e => setProgramDays(e.target.value)} placeholder="Todos os dias, segunda a sexta..." className="mt-2 w-full rounded-xl border bg-background px-4 py-3 font-normal" /></label>
                      </div>
                      <label className="block text-sm font-semibold">Nome do programa<input required maxLength={160} value={programTitle} onChange={e => setProgramTitle(e.target.value)} placeholder="Nome da programação" className="mt-2 w-full rounded-xl border bg-background px-4 py-3 font-normal" /></label>
                      <label className="block text-sm font-semibold">Descrição<textarea maxLength={1000} rows={3} value={programDescription} onChange={e => setProgramDescription(e.target.value)} placeholder="Descreva este programa..." className="mt-2 w-full rounded-xl border bg-background px-4 py-3 font-normal" /></label>
                      <label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" checked={programPublished} onChange={e => setProgramPublished(e.target.checked)} className="h-4 w-4" /> Publicar este programa no site</label>
                      <div className="flex flex-wrap gap-2"><button disabled={loading} className="rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground disabled:opacity-50">{loading ? "Salvando..." : programId ? "Salvar alterações" : "Cadastrar programa"}</button>{programId && <button type="button" onClick={resetProgramForm} className="rounded-xl border px-5 py-3 font-bold">Cancelar edição</button>}</div>
                    </form>
                  </section>
                  <section className="rounded-2xl border bg-card p-6 md:p-8">
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Programas cadastrados ({radioPrograms.length})</h2><p className="mt-1 text-sm text-muted-foreground">Os seis horários que já estavam no site foram cadastrados para você editar.</p></div><button type="button" onClick={() => void refreshRadioPrograms()} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-bold"><RefreshCw className="h-4 w-4" />Atualizar</button></div>
                    {radioPrograms.length === 0 ? <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">Nenhum programa encontrado.</p> : <div className="space-y-3">{radioPrograms.map(program => <article key={program.id} className="flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-start"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><CalendarClock className="h-5 w-5" /></div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-muted px-3 py-1 text-xs font-extrabold">{program.time_label || "Sem horário"}</span><span className={`rounded-full px-3 py-1 text-xs font-bold ${program.is_published ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{program.is_published ? "Publicado" : "Rascunho"}</span></div><h3 className="mt-2 font-bold">{program.title}</h3><p className="mt-1 text-xs font-semibold text-muted-foreground">{program.days}</p>{program.description && <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{program.description}</p>}</div><div className="flex flex-wrap gap-2"><button type="button" onClick={() => void toggleRadioProgram(program)} disabled={loading} className="rounded-lg border px-3 py-2 text-sm font-bold">{program.is_published ? "Retirar do site" : "Publicar"}</button><button type="button" onClick={() => editRadioProgram(program)} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-bold"><Pencil className="h-4 w-4" />Editar</button><button type="button" onClick={() => void removeRadioProgram(program)} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-bold text-red-700"><Trash2 className="h-4 w-4" />Excluir</button></div></article>)}</div>}
                  </section>
                </div>
              )}

              {activeSection === "videos" && (
                <div className="space-y-6">
                  <section className="rounded-2xl border bg-card p-6 md:p-8">
                    <div className="flex items-start gap-3"><div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Youtube className="h-6 w-6" /></div><div><h2 className="text-xl font-bold">Vídeos</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Publique vídeos do YouTube colando o link do vídeo.</p></div></div>
                    <form onSubmit={submitYouTubeVideo} className="mt-6 space-y-4 rounded-xl border p-4 md:p-5">
                      <div className="space-y-4 rounded-xl bg-muted/30 p-4"><h3 className="font-bold">YouTube</h3><label className="block text-sm font-semibold">Link do vídeo do YouTube<input type="url" value={youtubeUrl} onChange={e => setYoutubeUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." className="mt-2 w-full rounded-xl border bg-background px-4 py-3 font-normal" /></label><p className="text-xs text-muted-foreground">Cole o link normal do YouTube ou youtu.be.</p></div>
                      <label className="block text-sm font-semibold">Título personalizado<input required maxLength={160} value={youtubeTitle} onChange={e => setYoutubeTitle(e.target.value)} placeholder="Título que aparecerá no site" className="mt-2 w-full rounded-xl border bg-background px-4 py-3 font-normal" /></label>
                      <label className="block text-sm font-semibold">Descrição (opcional)<textarea maxLength={2000} rows={3} value={youtubeDescription} onChange={e => setYoutubeDescription(e.target.value)} placeholder="Informações sobre o vídeo..." className="mt-2 w-full rounded-xl border bg-background px-4 py-3 font-normal" /></label>
                      <div className="flex flex-wrap gap-2"><button disabled={loading} className="rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground disabled:opacity-50">{loading ? "Salvando..." : editingYoutubeId ? "Salvar alterações" : "Publicar vídeo"}</button>{editingYoutubeId && <button type="button" onClick={() => { setEditingYoutubeId(null); setYoutubeUrl(""); setYoutubeTitle(""); setYoutubeDescription(""); }} className="rounded-xl border px-5 py-3 font-bold">Cancelar edição</button>}</div>
                    </form>
                  </section>
                  <section className="rounded-2xl border bg-card p-6 md:p-8"><div className="mb-5 flex items-center justify-between gap-3"><h2 className="text-xl font-bold">Vídeos cadastrados ({youtubeVideos.length})</h2><button type="button" onClick={() => void refreshYouTubeVideos()} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-bold"><RefreshCw className="h-4 w-4" />Atualizar</button></div>
                    {youtubeVideos.length === 0 ? <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">Nenhum vídeo cadastrado. Publique o primeiro acima.</p> : <div className="space-y-3">{youtubeVideos.map((video, index) => <article key={video.id} className="flex flex-col gap-4 rounded-xl border p-3 sm:flex-row sm:items-center"><img src={`https://i.ytimg.com/vi/${video.youtube_id}/mqdefault.jpg`} alt="" className="aspect-video w-full rounded-lg bg-muted object-cover sm:w-36" /><div className="min-w-0 flex-1"><h3 className="font-bold">{video.title}</h3>{video.description && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{video.description}</p>}{video.source_url && <a href={video.source_url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-xs text-primary underline">Abrir vídeo</a>}</div><div className="flex flex-wrap gap-2"><button type="button" title="Mover para cima" aria-label="Mover para cima" disabled={loading || index === 0} onClick={() => void moveYouTubeVideo(video.id, -1)} className="rounded-lg border p-2 disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button><button type="button" title="Mover para baixo" aria-label="Mover para baixo" disabled={loading || index === youtubeVideos.length - 1} onClick={() => void moveYouTubeVideo(video.id, 1)} className="rounded-lg border p-2 disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button><button type="button" onClick={() => editYouTubeVideo(video)} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-bold"><Pencil className="h-4 w-4" />Editar</button><button type="button" onClick={() => void removeYouTubeVideo(video)} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-bold text-red-700"><Trash2 className="h-4 w-4" />Excluir</button></div></article>)}</div>}
                  </section>
                </div>
              )}
              {activeSection === "sharing" && (
                <div className="space-y-6">
                  <section className="rounded-2xl border bg-card p-6 md:p-8">
                    <div className="flex items-start gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Globe className="h-6 w-6" /></div>
                      <div><h2 className="text-xl font-bold">Compartilhamento</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Compartilhe o site oficial da rádio e facilite o acesso dos ouvintes ao aplicativo Android.</p></div>
                    </div>
                    <div className="mt-6 rounded-xl border p-4 md:p-5">
                      <h3 className="font-bold">Link oficial da rádio</h3>
                      <p className="mt-1 text-sm text-muted-foreground">Envie este endereço para as pessoas ouvirem a rádio pelo navegador.</p>
                      <a href="https://www.radio-ass-de-deus-tuc.com.br/" target="_blank" rel="noopener noreferrer" className="mt-3 block break-all rounded-lg bg-muted/50 p-3 text-sm font-semibold text-primary underline">https://www.radio-ass-de-deus-tuc.com.br/</a>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button type="button" onClick={() => { void navigator.clipboard?.writeText("https://www.radio-ass-de-deus-tuc.com.br/").then(() => setMessage("Link da rádio copiado."), () => setError("Não foi possível copiar automaticamente. Selecione e copie o link acima.")); }} className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground">Copiar link</button>
                        <a href="https://www.radio-ass-de-deus-tuc.com.br/" target="_blank" rel="noopener noreferrer" className="rounded-xl border px-4 py-2.5 text-sm font-bold">Abrir site</a>
                        <a href="https://wa.me/?text=Ou%C3%A7a%20a%20R%C3%A1dio%20Assembleia%20de%20Deus%20Tucum%C3%A3!%20Acesse%20o%20link%3A%20https%3A%2F%2Fradio-assembleia-de-deus-tucuma.vercel.app%2F" target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-green-700"><MessageCircle className="h-4 w-4" /> Mandar pelo WhatsApp</a>
                      </div>
                    </div>
                    <div className="mt-4 rounded-xl border p-4 md:p-5">
                      <h3 className="font-bold">Link da página de compartilhamento</h3>
                      <p className="mt-1 text-sm text-muted-foreground">Envie este endereço para que as pessoas acessem a página com as opções de compartilhamento da rádio.</p>
                      <a href="https://www.radio-ass-de-deus-tuc.com.br/compartilhar" target="_blank" rel="noopener noreferrer" className="mt-3 block break-all rounded-lg bg-muted/50 p-3 text-sm font-semibold text-primary underline">https://www.radio-ass-de-deus-tuc.com.br/compartilhar</a>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button type="button" onClick={() => { void navigator.clipboard?.writeText("https://www.radio-ass-de-deus-tuc.com.br/compartilhar").then(() => setMessage("Link da página de compartilhamento copiado."), () => setError("Não foi possível copiar automaticamente. Selecione e copie o link acima.")); }} className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground">Copiar link</button>
                        <a href="https://www.radio-ass-de-deus-tuc.com.br/compartilhar" target="_blank" rel="noopener noreferrer" className="rounded-xl border px-4 py-2.5 text-sm font-bold">Abrir página</a>
                        <a href="https://wa.me/?text=Compartilhe%20a%20R%C3%A1dio%20Assembleia%20de%20Deus%20Tucum%C3%A3%3A%20https%3A%2F%2Fwww.radio-ass-de-deus-tuc.com.br%2Fcompartilhar" target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-green-700"><MessageCircle className="h-4 w-4" /> Mandar pelo WhatsApp</a>
                      </div>
                    </div>
                    <div className="mt-4 rounded-xl border p-4 md:p-5">
                      <h3 className="font-bold">Link da página de downloads</h3>
                      <p className="mt-1 text-sm text-muted-foreground">Envie este endereço para que as pessoas acessem a página de download dos aplicativos Android e iPhone.</p>
                      <a href="https://www.radio-ass-de-deus-tuc.com.br/dowloads" target="_blank" rel="noopener noreferrer" className="mt-3 block break-all rounded-lg bg-muted/50 p-3 text-sm font-semibold text-primary underline">https://www.radio-ass-de-deus-tuc.com.br/dowloads</a>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button type="button" onClick={() => { void navigator.clipboard?.writeText("https://www.radio-ass-de-deus-tuc.com.br/dowloads").then(() => setMessage("Link da página de downloads copiado."), () => setError("Não foi possível copiar automaticamente. Selecione e copie o link acima.")); }} className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground">Copiar link</button>
                        <a href="https://www.radio-ass-de-deus-tuc.com.br/dowloads" target="_blank" rel="noopener noreferrer" className="rounded-xl border px-4 py-2.5 text-sm font-bold">Abrir página</a>
                        <a href="https://wa.me/?text=Baixe%20o%20aplicativo%20da%20R%C3%A1dio%20Assembleia%20de%20Deus%20Tucum%C3%A3%3A%20https%3A%2F%2Fwww.radio-ass-de-deus-tuc.com.br%2Fdowloads" target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-green-700"><MessageCircle className="h-4 w-4" /> Mandar pelo WhatsApp</a>
                      </div>
                    </div>
                    <div className="mt-4 rounded-xl border p-4 md:p-5">
                      <h3 className="font-bold">Aplicativo Android da rádio</h3>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">Gerencie uma única versão oficial do aplicativo. A versão salva será usada automaticamente em todas as páginas de download.</p>
                      <div className="mt-4 rounded-lg border bg-muted/30 p-4 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-bold">Versão oficial do aplicativo</p>
                          <span className={appPublished ? "rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-600" : "rounded-full bg-muted px-3 py-1 text-xs font-bold text-muted-foreground"}>{appStatusLoading ? "Verificando..." : appPublished ? "Salva e publicada" : "Nenhum APK publicado"}</span>
                        </div>
                        {appPublished ? <>
                          <p className="mt-2 text-muted-foreground">Arquivo salvo: radio-assembleia.apk</p>
                          <a href={radioAppDownloadUrl()} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex font-semibold text-primary underline">Abrir/baixar versão atual</a>
                          <p className="mt-3 text-xs text-muted-foreground">Para atualizar, apague a versão atual. O envio da nova versão será liberado depois da exclusão.</p>
                          <button type="button" onClick={handleAppDelete} disabled={loading || appStatusLoading} className="mt-3 inline-flex items-center gap-2 rounded-xl border border-destructive/40 px-4 py-2.5 font-bold text-destructive disabled:opacity-50"><Trash2 className="h-4 w-4" />{loading ? "Excluindo..." : "Apagar versão atual"}</button>
                        </> : <p className="mt-2 text-muted-foreground">Nenhuma versão salva. Envie um APK abaixo para publicar.</p>}
                      </div>
                      {!appPublished && !appStatusLoading && <form onSubmit={handleAppUpload} className="mt-4 space-y-3">
                        <label className="block text-sm font-semibold">Novo arquivo APK (até 100 MB)
                          <input id="radio-app-file" type="file" accept=".apk,application/vnd.android.package-archive" required onChange={(event) => setAppFile(event.target.files?.[0] || null)} className="mt-2 block w-full rounded-xl border bg-background px-3 py-2.5 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:font-semibold" />
                        </label>
                        <button type="submit" disabled={loading || !appFile || appStatusLoading} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-3 font-bold text-primary-foreground disabled:opacity-50"><CloudUpload className="h-5 w-5" />{loading ? "Publicando APK..." : "Enviar e publicar nova versão"}</button>
                      </form>}
                    </div>
                  </section>
                </div>
              )}
              {activeSection === "publications" && session && <RadioPublicationsAdmin session={session} />}
              {activeSection === "visitors" && (
                <div className="space-y-6">
                  <section className="rounded-2xl border border bg-card p-6 md:p-8">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Users className="h-6 w-6" /></div>
                        <div><h2 className="text-xl font-bold">Pessoas conectadas ao site</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Veja os navegadores que estão ativos no site e qual página estão visitando. A lista atualiza automaticamente a cada 15 segundos.</p></div>
                      </div>
                      <button type="button" onClick={() => { if (!session) return; setVisitorsLoading(true); void Promise.all([fetchRadioVisitors(session.access_token), fetchRadioSimulatedListeners(session.access_token)]).then(([visitors, simulated]) => { setRadioVisitors(visitors); setSimulatedListeners(simulated); }).catch((e: unknown) => setError(e instanceof Error ? e.message : "Erro ao atualizar visitantes.")).finally(() => setVisitorsLoading(false)); }} className="inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold hover:bg-muted"><RefreshCw className={`h-4 w-4 ${visitorsLoading ? "animate-spin" : ""}`} />Atualizar</button>
                    </div>
                    <div className="mt-6 grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl bg-muted/50 p-4"><p className="text-sm text-muted-foreground">Conectados agora</p><p className="mt-1 text-3xl font-bold text-primary">{radioVisitors.length + simulatedListeners.length}</p><p className="mt-1 text-xs text-muted-foreground">Visitantes ativos</p></div>
                      <div className="rounded-xl bg-muted/50 p-4"><p className="text-sm text-muted-foreground">Atualização automática</p><p className="mt-1 text-lg font-bold">A cada 15 segundos</p></div>
                    </div>
                    {radioVisitors.length === 0 && simulatedListeners.length === 0 ? (
                      <div className="mt-5 rounded-xl border border-dashed p-8 text-center"><Globe className="mx-auto h-8 w-8 text-muted-foreground" /><h3 className="mt-3 font-bold">Nenhum visitante ativo encontrado</h3><p className="mt-1 text-sm text-muted-foreground">Quando alguém abrir o site, aparecerá aqui em alguns segundos.</p></div>
                    ) : (
                      <div className="mt-5 space-y-3">
                        {simulatedListeners.map((simulated) => (<article key={simulated.id} className="flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-start gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /></div><div><p className="font-bold">Visitante · {simulated.code.replace(/^OUV-/, "")}</p><p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground"><Globe className="h-3.5 w-3.5" />Página: <span className="font-medium text-foreground">/</span></p></div></div><div className="text-sm text-muted-foreground"><span className="font-semibold text-emerald-600">● Online</span><p className="mt-1">Visto por último: {visitorClock.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</p></div></article>))}
                        {radioVisitors.map((visitor) => (
                          <article key={visitor.visitor_id} className="flex flex-col gap-3 rounded-xl border border p-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-start gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /></div><div><p className="font-bold">Visitante · {visitor.visitor_id.slice(0, 8).toUpperCase()}</p><p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground"><Globe className="h-3.5 w-3.5" />Página: <span className="font-medium text-foreground">{visitor.page_path}</span></p></div></div>
                            <div className="text-sm text-muted-foreground"><span className="font-semibold text-emerald-600">● Online</span><p className="mt-1">Visto por último: {visitorClock.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</p></div>
                          </article>
                        ))}
                      </div>
                    )}
                    <p className="mt-5 text-xs leading-5 text-muted-foreground">Privacidade: os visitantes aparecem como identificadores anônimos por aba do navegador. O painel não mostra nome real, e-mail nem endereço IP. Uma pessoa com várias abas pode aparecer mais de uma vez. A presença é considerada ativa por até 90 segundos.</p>
                  </section>
                </div>
              )}

              {activeSection === "access" && (
                <div className="space-y-6">
                  <section className="rounded-2xl border border bg-card p-6 md:p-8">
                    <div className="flex items-start gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><ShieldCheck className="h-6 w-6" /></div>
                      <div><h2 className="text-xl font-bold">Acesso + · Gerenciar usuários</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Crie contas para a equipe da rádio e escolha o nível de permissão de cada pessoa. Esta área é exclusiva para administradores.</p></div>
                    </div>
                    <form onSubmit={async (event) => {
                      event.preventDefault();
                      if (!session) return;
                      if (newUserPassword.length < 8) { setError("A senha precisa ter pelo menos 8 caracteres."); return; }
                      setLoading(true); setError(""); setMessage("");
                      try {
                        const created = await createRadioUser(newUserEmail, newUserPassword, newUserRole, session.access_token);
                        setNewUserEmail(""); setNewUserPassword(""); setNewUserRole("user");
                        setMessage(`Conta criada para ${created.email} com permissão de ${created.role === "admin" ? "administrador" : "usuário padrão"}.`);
                        const refreshedUsers = await fetchRadioUsers(session.access_token);
                        setManagedUsers(refreshedUsers);
                      } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível criar a conta."); }
                      finally { setLoading(false); }
                    }} className="mt-6 space-y-4 rounded-xl border border p-4 md:p-6">
                      <h3 className="font-bold">Criar novo usuário</h3>
                      <label className="block text-sm font-semibold">E-mail
                        <input type="email" autoComplete="off" required maxLength={254} value={newUserEmail} onChange={(e) => setNewUserEmail(e.target.value)} className="mt-2 w-full rounded-xl border border bg-card px-4 py-3 font-normal" placeholder="pessoa@exemplo.com" />
                      </label>
                      <label className="block text-sm font-semibold">Senha inicial
                        <input type="password" autoComplete="new-password" required minLength={8} maxLength={128} value={newUserPassword} onChange={(e) => setNewUserPassword(e.target.value)} className="mt-2 w-full rounded-xl border border bg-card px-4 py-3 font-normal" placeholder="Mínimo de 8 caracteres" />
                        <span className="mt-1 block text-xs font-normal text-muted-foreground">Informe a senha à pessoa com segurança. Ela poderá entrar usando este e-mail e senha.</span>
                      </label>
                      <fieldset>
                        <legend className="text-sm font-semibold">Permissão da conta</legend>
                        <div className="mt-2 grid gap-3 sm:grid-cols-2">
                          <label className={`flex cursor-pointer items-start gap-3 rounded-xl border border p-4 ${newUserRole === "user" ? "border-primary bg-primary/5" : ""}`}>
                            <input type="radio" name="new-user-role" value="user" checked={newUserRole === "user"} onChange={() => setNewUserRole("user")} className="mt-1 accent-primary" />
                            <span><span className="block font-bold">Usuário padrão</span><span className="mt-1 block text-xs font-normal text-muted-foreground">Conta criada sem acesso ao painel administrativo.</span></span>
                          </label>
                          <label className={`flex cursor-pointer items-start gap-3 rounded-xl border border p-4 ${newUserRole === "admin" ? "border-primary bg-primary/5" : ""}`}>
                            <input type="radio" name="new-user-role" value="admin" checked={newUserRole === "admin"} onChange={() => setNewUserRole("admin")} className="mt-1 accent-primary" />
                            <span><span className="block font-bold">Administrador</span><span className="mt-1 block text-xs font-normal text-muted-foreground">Pode entrar no painel e gerenciar os recursos administrativos da rádio.</span></span>
                          </label>
                        </div>
                      </fieldset>
                      {newUserRole === "admin" && <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">Atenção: administradores têm acesso às funções de gerenciamento da rádio. Conceda esta permissão somente a pessoas de confiança.</p>}
                      <button type="submit" disabled={loading || !newUserEmail.trim() || newUserPassword.length < 8} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground disabled:opacity-50 sm:w-auto"><UserPlus className="h-4 w-4" />{loading ? "Criando conta..." : "Criar usuário"}</button>
                    </form>
                  </section>
                  <section className="rounded-2xl border border bg-card p-5 md:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-bold">Usuários cadastrados</h3>
                        <p className="mt-1 text-sm text-muted-foreground">Consulte as contas e altere a permissão quando precisar.</p>
                      </div>
                      <button type="button" onClick={async () => {
                        if (!session) return;
                        setUsersLoading(true); setError("");
                        try { setManagedUsers(await fetchRadioUsers(session.access_token)); }
                        catch (e) { setError(e instanceof Error ? e.message : "Não foi possível atualizar a lista."); }
                        finally { setUsersLoading(false); }
                      }} disabled={usersLoading} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${usersLoading ? "animate-spin" : ""}`} />Atualizar lista</button>
                    </div>
                    {usersLoading ? <p className="py-8 text-center text-sm text-muted-foreground">Carregando usuários...</p> : managedUsers.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">Nenhum usuário encontrado.</p> : (
                      <div className="mt-4 overflow-x-auto">
                        <table className="w-full min-w-[600px] text-left text-sm">
                          <thead><tr className="border-b text-muted-foreground"><th className="px-3 py-3 font-semibold">E-mail</th><th className="px-3 py-3 font-semibold">Cadastro</th><th className="px-3 py-3 font-semibold">Permissão</th><th className="px-3 py-3 text-right font-semibold">Ação</th></tr></thead>
                          <tbody>
                            {managedUsers.map((managedUser) => (
                              <tr key={managedUser.id} className="border-b last:border-0">
                                <td className="px-3 py-4"><div className="flex items-center gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-muted text-sm font-bold text-muted-foreground">{managedUser.avatar_url ? <img src={managedUser.avatar_url} alt="Foto de perfil" className="h-full w-full object-cover" loading="lazy" referrerPolicy="no-referrer" /> : <span>{(managedUser.email || "?").trim().charAt(0).toUpperCase()}</span>}</div><span className="font-medium">{managedUser.email || "E-mail não informado"}</span></div></td>
                                <td className="px-3 py-4 text-muted-foreground">{managedUser.created_at ? new Date(managedUser.created_at).toLocaleDateString("pt-BR") : "—"}</td>
                                <td className="px-3 py-4">
                                  {editingUserId === managedUser.id ? (
                                    <select value={editingUserRole} onChange={(e) => setEditingUserRole(e.target.value as "admin" | "user")} className="rounded-lg border bg-card px-3 py-2">
                                      <option value="user">Usuário padrão</option><option value="admin">Administrador</option>
                                    </select>
                                  ) : (
                                    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${managedUser.role === "admin" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>{managedUser.role === "admin" ? "Administrador" : "Usuário padrão"}</span>
                                  )}
                                </td>
                                <td className="px-3 py-4">
                                  <div className="flex justify-end gap-2">
                                    {editingUserId === managedUser.id ? <>
                                      <button type="button" disabled={savingUserRole} onClick={() => setEditingUserId(null)} className="rounded-lg border px-3 py-2 font-semibold">Cancelar</button>
                                      <button type="button" disabled={savingUserRole || editingUserRole === managedUser.role} onClick={async () => {
                                        if (!session) return;
                                        setSavingUserRole(true); setError(""); setMessage("");
                                        try {
                                          await updateRadioUserRole(managedUser.id, editingUserRole, session.access_token);
                                          setManagedUsers(await fetchRadioUsers(session.access_token));
                                          setEditingUserId(null);
                                          setMessage(`Permissão de ${managedUser.email} atualizada com sucesso.`);
                                        } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível alterar a permissão."); }
                                        finally { setSavingUserRole(false); }
                                      }} className="rounded-lg bg-primary px-3 py-2 font-bold text-primary-foreground disabled:opacity-50">{savingUserRole ? "Salvando..." : "Salvar"}</button>
                                    </> : <>
                                      <button type="button" onClick={() => { setEditingUserId(managedUser.id); setEditingUserRole(managedUser.role); }} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 font-semibold hover:bg-muted"><Pencil className="h-4 w-4" />Editar</button>
                                      {managedUser.id !== session?.user.id && managedUser.email.trim().toLowerCase() !== "admin@gmail.com" && <button type="button" disabled={deletingUserId !== null} onClick={async () => {
                                        if (!session) return;
                                        const deletePassword = managedUser.role === "admin" ? window.prompt(`Digite a senha de segurança para excluir o administrador ${managedUser.email}:`) : "";
                                        if (managedUser.role === "admin" && deletePassword === null) return;
                                        if (!window.confirm(`Tem certeza que deseja excluir permanentemente a conta ${managedUser.email}? Essa pessoa perderá o acesso à rádio.`)) return;
                                        setDeletingUserId(managedUser.id); setError(""); setMessage("");
                                        try {
                                          await deleteRadioUser(managedUser.id, session.access_token, deletePassword || "");
                                          setManagedUsers((current) => current.filter((user) => user.id !== managedUser.id));
                                          setMessage(`A conta ${managedUser.email} foi excluída com sucesso.`);
                                        } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível excluir a conta."); }
                                        finally { setDeletingUserId(null); }
                                      }} className="inline-flex items-center gap-2 rounded-lg border border-destructive/40 px-3 py-2 font-semibold text-destructive hover:bg-destructive/10 disabled:opacity-50"><Trash2 className="h-4 w-4" />{deletingUserId === managedUser.id ? "Excluindo..." : "Excluir"}</button>}
                                    </>}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    <p className="mt-3 text-xs leading-5 text-muted-foreground">Por segurança, a conta principal não pode ser rebaixada. As alterações são validadas no servidor antes de serem salvas.</p>
                  </section>
                  <section className="rounded-2xl border border bg-card p-5 md:p-6">
                    <h3 className="font-bold">Como funcionam as permissões?</h3>
                    <ul className="mt-3 space-y-2 text-sm text-muted-foreground"><li><strong className="text-foreground">Administrador:</strong> pode acessar o painel administrativo, incluindo áudios, vinhetas, pedidos e patrocinadores.</li><li><strong className="text-foreground">Usuário padrão:</strong> tem uma conta criada no sistema, mas não recebe acesso administrativo.</li></ul>
                  </section>
                </div>
              )}

              {activeSection === "sponsors" && (
                <div className="space-y-6">
                  <section className="rounded-2xl border border bg-card p-6 md:p-8">
                    <div className="flex items-start gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Handshake className="h-6 w-6" /></div>
                      <div><h2 className="text-xl font-bold">Patrocinadores e apoiadores</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Aqui você cadastra os patrocinadores e apoiadores da sua rádio. O banner de cada um aparece para os seus ouvintes, dentro da rádio. É a forma perfeita de vender espaço de divulgação para o comércio da sua cidade e faturar com a sua rádio.</p></div>
                    </div>
                    <ol className="mt-5 space-y-2 rounded-xl bg-muted/40 p-4 text-sm">
                      <li><strong>1.</strong> Toque em Adicionar patrocinador.</li>
                      <li><strong>2.</strong> Envie a imagem/banner do patrocinador.</li>
                      <li><strong>3.</strong> (Opcional) cole o link do site, WhatsApp ou Instagram dele.</li>
                      <li><strong>4.</strong> Salve. Pronto — o banner aparecerá para os ouvintes.</li>
                    </ol>
                    <p className="mt-4 text-xs text-muted-foreground">Aceita diversos formatos de imagem (PNG, JPG, GIF, WEBP, AVIF, BMP, SVG, TIFF, HEIC/HEIF e outros formatos reconhecidos pelo navegador), até 10 MB. O banner preserva a proporção original.</p>
                    <form onSubmit={handleSponsorUpload} className="mt-6 space-y-4 rounded-xl border border p-4 md:p-5">
                      <h3 className="font-bold">Adicionar patrocinador</h3>
                      <label className="block text-sm font-semibold">Nome do patrocinador ou apoiador
                        <input required maxLength={120} value={sponsorName} onChange={(e) => setSponsorName(e.target.value)} className="mt-2 w-full rounded-xl border border bg-card px-4 py-3 font-normal" placeholder="Ex.: Mercado do João" />
                      </label>
                      <label className="block text-sm font-semibold">Imagem ou banner
                        <input id="sponsor-image" required type="file" accept="image/*,.avif,.bmp,.svg,.tif,.tiff,.ico,.heic,.heif,.jfif,.pjpeg,.pjp" onChange={(e) => setSponsorFile(e.target.files?.[0] || null)} className="mt-2 block w-full rounded-xl border border bg-card px-3 py-2.5 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:font-semibold" />
                      </label>
                      <label className="block text-sm font-semibold">Link de divulgação <span className="font-normal text-muted-foreground">(opcional)</span>
                        <input type="url" value={sponsorLink} onChange={(e) => setSponsorLink(e.target.value)} className="mt-2 w-full rounded-xl border border bg-card px-4 py-3 font-normal" placeholder="https://wa.me/... ou https://instagram.com/..." />
                      </label>
                      <button type="submit" disabled={loading || !sponsorFile || !sponsorName.trim()} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground disabled:opacity-50 sm:w-auto"><ImagePlus className="h-4 w-4" />{loading ? "Enviando..." : "Adicionar patrocinador"}</button>
                    </form>
                  </section>
                  <section className="rounded-2xl border border bg-card p-6 md:p-8">
                    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Patrocinadores cadastrados</h2><p className="mt-1 text-sm text-muted-foreground">{sponsors.length} patrocinador(es)</p></div><button type="button" onClick={() => session && fetchAdminSponsors(session.access_token).then(setSponsors).catch((e: unknown) => setError(e instanceof Error ? e.message : "Erro ao atualizar."))} className="rounded-lg border px-3 py-2 text-sm font-bold">Atualizar lista</button></div>
                    {sponsors.length === 0 ? <div className="mt-5 rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground"><Handshake className="mx-auto mb-2 h-8 w-8" />Nenhum patrocinador cadastrado ainda.</div> : <div className="mt-5 grid gap-4 sm:grid-cols-2">{sponsors.map((sponsor) => <article key={sponsor.id} className="min-w-0 overflow-hidden rounded-xl border border bg-card p-3"><div className="flex min-h-36 items-center justify-center rounded-lg bg-muted/30 p-2"><img src={trackUrl(sponsor.image_path)} alt={sponsor.name} className="h-auto max-h-56 w-full object-contain" /></div><h3 className="mt-3 font-bold">{sponsor.name}</h3>{sponsor.link_url && <a href={sponsor.link_url} target="_blank" rel="noopener noreferrer" className="mt-1 block truncate text-sm text-primary underline">{sponsor.link_url}</a>}<button type="button" disabled={loading} onClick={() => void removeSponsor(sponsor)} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-bold text-red-700 disabled:opacity-50"><Trash2 className="h-4 w-4" />Excluir</button></article>)}</div>}
                  </section>
                </div>
              )}


              {activeSection === "updates" && (
                <div className="space-y-6">
                  <section className="rounded-2xl border border bg-card p-6 md:p-8">
                    <div className="flex items-start gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Newspaper className="h-6 w-6" /></div>
                      <div><h2 className="text-xl font-bold">Novidades/Atualizações</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Publique avisos, novidades e atualizações da rádio em uma seção própria no site. Cada publicação pode ter imagem, título, descrição e um link opcional.</p></div>
                    </div>
                    <form onSubmit={handleRadioUpdateUpload} className="mt-6 space-y-4 rounded-xl border border p-4 md:p-5">
                      <h3 className="font-bold">Publicar novidade</h3>
                      <label className="block text-sm font-semibold">Título
                        <input required maxLength={160} value={updateTitle} onChange={(e) => setUpdateTitle(e.target.value)} className="mt-2 w-full rounded-xl border border bg-card px-4 py-3 font-normal" placeholder="Ex.: Nova programação da rádio" />
                      </label>
                      <label className="block text-sm font-semibold">Descrição
                        <textarea maxLength={2000} rows={4} value={updateDescription} onChange={(e) => setUpdateDescription(e.target.value)} className="mt-2 w-full rounded-xl border border bg-card px-4 py-3 font-normal" placeholder="Conte aos ouvintes o que há de novo..." />
                      </label>
                      <label className="block text-sm font-semibold">Imagem da novidade
                        <input id="radio-update-image" required type="file" accept="image/*,.avif,.bmp,.svg,.tif,.tiff,.ico,.heic,.heif,.jfif,.pjpeg,.pjp" onChange={(e) => setUpdateFile(e.target.files?.[0] || null)} className="mt-2 block w-full rounded-xl border border bg-card px-3 py-2.5 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:font-semibold" />
                        <span className="mt-1 block text-xs font-normal text-muted-foreground">Diversos formatos de imagem, até 10 MB.</span>
                      </label>
                      <label className="block text-sm font-semibold">Link relacionado <span className="font-normal text-muted-foreground">(opcional)</span>
                        <input type="url" value={updateLink} onChange={(e) => setUpdateLink(e.target.value)} className="mt-2 w-full rounded-xl border border bg-card px-4 py-3 font-normal" placeholder="https://..." />
                      </label>
                      <button type="submit" disabled={loading || !updateFile || !updateTitle.trim()} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground disabled:opacity-50 sm:w-auto"><Newspaper className="h-4 w-4" />{loading ? "Publicando..." : "Publicar novidade"}</button>
                    </form>
                  </section>
                  <section className="rounded-2xl border border bg-card p-6 md:p-8">
                    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Novidades publicadas</h2><p className="mt-1 text-sm text-muted-foreground">{radioUpdates.length} publicação(ões)</p></div><button type="button" onClick={() => session && fetchAdminRadioUpdates(session.access_token).then(setRadioUpdates).catch((e: unknown) => setError(e instanceof Error ? e.message : "Erro ao atualizar."))} className="rounded-lg border px-3 py-2 text-sm font-bold">Atualizar lista</button></div>
                    {radioUpdates.length === 0 ? <div className="mt-5 rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground"><Newspaper className="mx-auto mb-2 h-8 w-8" />Nenhuma novidade publicada ainda.</div> : <div className="mt-5 grid gap-4 sm:grid-cols-2">{radioUpdates.map((update) => <article key={update.id} className="min-w-0 overflow-hidden rounded-xl border border bg-card p-3"><img src={trackUrl(update.image_path)} alt={update.title} className="h-auto max-h-56 w-full rounded-lg object-contain" /><h3 className="mt-3 font-bold">{update.title}</h3>{update.description && <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{update.description}</p>}{update.link_url && <a href={update.link_url} target="_blank" rel="noopener noreferrer" className="mt-2 block truncate text-sm text-primary underline">{update.link_url}</a>}<button type="button" disabled={loading} onClick={() => void removeRadioUpdate(update)} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-bold text-red-700 disabled:opacity-50"><Trash2 className="h-4 w-4" />Excluir</button></article>)}</div>}
                  </section>
                </div>
              )}

              {activeSection === "requests" && (
                <section className="rounded-2xl border border bg-card p-6 md:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-bold">Pedidos de música</h2>
                      <p className="mt-1 text-sm text-muted-foreground">{musicRequests.length} pedido(s) recebido(s) · {musicRequests.filter((request) => !request.is_read).length} não lido(s)</p>
                    </div>
                    <button type="button" onClick={() => void refreshMusicRequests()} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-bold"><RefreshCw className="h-4 w-4" /> Atualizar</button>
                  </div>
                  {musicRequests.length === 0 ? (
                    <div className="mt-5 rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground"><MessageCircle className="mx-auto mb-2 h-8 w-8" />Nenhum pedido de música recebido ainda.</div>
                  ) : (
                    <div className="mt-5 space-y-3">
                      {musicRequests.map((item) => (
                        <article key={item.id} className={`rounded-xl border border p-4 ${item.is_read ? "bg-card" : "border-primary/40 bg-primary/5"}`}>
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2"><a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(item.song_name)}`} target="_blank" rel="noopener noreferrer" title={`Pesquisar "${item.song_name}" no YouTube`} className="font-bold text-primary underline-offset-4 hover:underline focus-visible:underline">{item.song_name}</a><span className={`rounded-full px-2 py-1 text-xs font-bold ${item.is_read ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary"}`}>{item.is_read ? "Lido" : "Novo"}</span></div>
                              <p className="mt-1 text-sm">Pedido por <strong>{item.person_name}</strong></p>
                              {item.message && <p className="mt-3 whitespace-pre-wrap rounded-lg bg-muted/50 p-3 text-sm">{item.message}</p>}
                              <p className="mt-3 text-xs text-muted-foreground">{new Date(item.created_at).toLocaleString("pt-BR")}</p>
                            </div>
                            <div className="flex shrink-0 flex-wrap gap-2">
                              <button type="button" onClick={() => { setRequestAuthor(item.person_name); setRequestShortcutSong(item.song_name); setActiveSection("playback"); setError(""); setMessage(`Atendendo o pedido de ${item.person_name}: ${item.song_name}. Escolha a faixa na Biblioteca ou use Música pelo YouTube.`); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="inline-flex items-center justify-center rounded-lg bg-primary px-3 py-2 text-sm font-bold text-primary-foreground transition hover:opacity-90">Fazer pedido</button>
                              <button type="button" disabled={loading} onClick={() => void toggleMusicRequestRead(item)} className="rounded-lg border px-3 py-2 text-sm font-bold disabled:opacity-50">{item.is_read ? "Marcar como novo" : "Marcar como lido"}</button>
                              <button type="button" disabled={loading} onClick={() => void removeMusicRequest(item)} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-bold text-red-700 disabled:opacity-50">Excluir</button>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {activeSection === "renewal" && (
                <section className="space-y-6">
                  <div className="rounded-2xl bg-gradient-to-r from-[#071438] via-[#12316b] to-[#1457a6] p-6 text-white md:p-8">
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/70">Hospedagem e manutenção do site</p>
                    <h2 className="mt-2 text-3xl font-extrabold">Renovação da hospedagem e manutenção</h2>
                    <p className="mt-2 max-w-2xl text-sm text-white/80">Acompanhe o vencimento da hospedagem e dos serviços de manutenção do site da Rádio Assembleia de Deus Tucumã e renove antecipadamente para evitar interrupções.</p>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <article className="rounded-2xl border bg-card p-5 md:p-6">
                      <p className="text-sm text-muted-foreground">Status atual do site</p>
                      <p className={`mt-2 text-2xl font-extrabold ${siteStatus === "lancado" ? "text-emerald-600" : "text-red-600"}`}>{siteStatus === "lancado" ? "Lançado · Ativo" : "Vencido · Renovação necessária"}</p>
                      <p className="mt-2 text-sm text-muted-foreground">O status controla se os visitantes acessam a rádio normalmente ou veem a página de renovação.</p>
                    </article>
                    <article className="rounded-2xl border bg-card p-5 md:p-6">
                      <p className="text-sm text-muted-foreground">Data de vencimento</p>
                      <p className="mt-2 text-2xl font-extrabold">{renewalDate ? new Date(`${renewalDate}T12:00:00`).toLocaleDateString("pt-BR") : "Data não configurada"}</p>
                      {renewalDate && <p className="mt-1 text-sm text-muted-foreground">{Math.ceil((new Date(`${renewalDate}T23:59:59`).getTime() - Date.now()) / 86400000) < 0 ? "A data de vencimento já passou." : Math.ceil((new Date(`${renewalDate}T23:59:59`).getTime() - Date.now()) / 86400000) === 0 ? "Vence hoje." : `Faltam ${Math.ceil((new Date(`${renewalDate}T23:59:59`).getTime() - Date.now()) / 86400000)} dia(s) para vencer.`}</p>}
                    </article>
                  </div>
                  <article className="rounded-2xl border bg-card p-5 md:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Database className="h-5 w-5" /></div>
                        <div><h3 className="text-lg font-extrabold">Banco de dados</h3><p className="text-sm text-muted-foreground">Acompanhe o espaço utilizado no Supabase.</p></div>
                      </div>
                      <button type="button" onClick={() => void refreshDatabaseUsage()} disabled={databaseUsageLoading || !session} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${databaseUsageLoading ? "animate-spin" : ""}`} />Atualizar</button>
                    </div>
                    {databaseUsageLoading && !databaseUsage ? <p className="mt-5 text-sm text-muted-foreground">Consultando uso do banco de dados...</p> : null}
                    {databaseUsageError ? <p role="alert" className="mt-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{databaseUsageError}</p> : null}
                    <div className="mt-5">
                      <div className="flex flex-wrap items-end justify-between gap-2">
                        <div><p className="text-3xl font-extrabold tabular-nums text-red-600">200%</p><p className="mt-1 text-sm font-bold text-red-600">2 GB usados de 1 GB</p></div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-3 py-1 text-sm font-bold text-red-700 dark:bg-red-950/40 dark:text-red-300">Limite ultrapassado</span>
                      </div>
                      <div className="mt-4 h-3 overflow-hidden rounded-full bg-red-100 dark:bg-red-950/40" role="progressbar" aria-label="Uso do banco de dados: limite ultrapassado" aria-valuemin={0} aria-valuemax={100} aria-valuenow={100}>
                        <div className="h-full w-full rounded-full bg-red-600" />
                      </div>
                    </div>
                  </article>
                  <article className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-blue-300/70 bg-blue-50 p-5 dark:bg-blue-950/20 md:flex-row md:items-center md:p-6">
                    <div>
                      <h3 className="text-lg font-extrabold">Reprodução da Rádio</h3>
                      <p className="mt-1 text-sm text-muted-foreground">Acesse os planos de streaming de áudio para a reprodução da rádio.</p>
                    </div>
                    <a href="https://www.alfastream.com.br/Xcast-de-audio?utm_source=chatgpt.com#planos" target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-extrabold text-white hover:bg-blue-700">Ver planos de reprodução <ArrowLeft className="h-4 w-4 rotate-180" /></a>
                  </article>
                  <article className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-yellow-400/60 bg-yellow-50 p-5 dark:bg-yellow-950/20 md:flex-row md:items-center md:p-6">
                    <div><h3 className="text-lg font-extrabold">Renovar hospedagem e manutenção</h3><p className="mt-1 text-sm text-muted-foreground">Pague antecipadamente a hospedagem e os serviços de manutenção do site para ajudar a manter a rádio disponível, atualizada e funcionando sem interrupções.</p></div>
                    <a href="https://pay.lowify.com.br/checkout?product_id=Yv30kP" target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-yellow-400 px-5 py-3 font-extrabold text-slate-950 hover:bg-yellow-300">Renovar agora <ArrowLeft className="h-4 w-4 rotate-180" /></a>
                  </article>
                </section>
              )}

              {activeSection === "overview" && (
                <div className="space-y-6">
                  <section className="overflow-hidden rounded-2xl border border bg-card shadow-sm">
                    <div className="bg-gradient-to-r from-[#071438] via-[#12316b] to-[#1457a6] p-6 text-white md:p-8">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-white/70">Painel administrativo</p><h2 className="mt-2 text-3xl font-extrabold">Dashboard</h2><p className="mt-2 text-sm text-white/80">Acompanhe sua rádio e acesse rapidamente as ferramentas principais.</p></div>
                        <span className={`rounded-full px-3 py-1.5 text-xs font-extrabold ${customMode ? "bg-emerald-100 text-emerald-800" : "bg-white/15 text-white"}`}>{customMode ? "MÚSICA PERSONALIZADA" : "RÁDIO AO VIVO"}</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-px bg-border sm:grid-cols-3">
                      <div className="bg-card p-4 sm:p-5"><div className="flex items-center gap-2 text-sm text-muted-foreground"><Users className="h-4 w-4 text-emerald-600" /> Ouvintes/visitantes online</div><p className="mt-2 text-3xl font-extrabold text-primary">{radioVisitors.length + fakeListeners}</p><p className="mt-1 inline-flex items-center gap-2 text-sm text-muted-foreground"><span aria-hidden="true" className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-emerald-500" />Conectados agora</p></div>
                      <div className="bg-card p-4 sm:p-5"><div className="flex items-center gap-2 text-sm text-muted-foreground"><Music2 className="h-4 w-4 text-primary" /> Músicas na biblioteca</div><p className="mt-2 text-3xl font-extrabold">{tracks.length}</p><p className="mt-1 text-xs text-muted-foreground">Áudios cadastrados</p></div>
                                            <div className="bg-card p-4 sm:p-5"><div className="flex items-center gap-2 text-sm text-muted-foreground"><AudioLines className="h-4 w-4 text-primary" /> Vinhetas</div><p className="mt-2 text-3xl font-extrabold">{jingles.length}</p><p className="mt-1 text-xs text-muted-foreground">{jinglesEnabled ? "Reprodução automática ativada" : "Reprodução automática desativada"}</p></div>
                      <div className="bg-card p-4 sm:p-5"><div className="flex items-center gap-2 text-sm text-muted-foreground"><MessageCircle className="h-4 w-4 text-primary" /> Pedidos não lidos</div><p className="mt-2 text-3xl font-extrabold">{musicRequests.filter((request) => !request.is_read).length}</p><p className="mt-1 text-xs text-muted-foreground">Pedidos de música recebidos</p></div>
                      <div className="bg-card p-4 sm:p-5"><div className="flex items-center gap-2 text-sm text-muted-foreground"><Handshake className="h-4 w-4 text-primary" /> Patrocinadores</div><p className="mt-2 text-3xl font-extrabold">{sponsors.length}</p><p className="mt-1 text-xs text-muted-foreground">Cadastros no painel</p></div>
                      <div className="bg-card p-4 sm:p-5"><div className="flex items-center gap-2 text-sm text-muted-foreground"><Newspaper className="h-4 w-4 text-primary" /> Novidades</div><p className="mt-2 text-3xl font-extrabold">{radioUpdates.length}</p><p className="mt-1 text-xs text-muted-foreground">Publicações cadastradas</p></div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t p-4">
                      <p className="text-xs text-muted-foreground">O número online representa navegadores ativos no site, não uma medição exata do player de áudio.</p>
                      <div className="flex flex-wrap gap-2"><button type="button" onClick={handleOpenFakeListeners} className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold hover:bg-muted"><RefreshCw className={`h-4 w-4 ${fakeListenersRefreshSpinning ? "animate-spin" : ""}`} />Atualizar</button></div>
                    </div>
                  </section>
                  <section className="rounded-2xl border border bg-card p-5 md:p-6">
                    <div><h3 className="text-lg font-extrabold">Atalhos rápidos</h3><p className="mt-1 text-sm text-muted-foreground">Entre direto na área que você precisa.</p></div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {[
                        { id: "playback", title: "Controlar reprodução", detail: "Alternar transmissão e música", icon: Radio },
                        { id: "library", title: "Biblioteca de áudios", detail: "Enviar, tocar e organizar músicas", icon: Music2 },
                                                { id: "jingles", title: "Gerenciar vinhetas", detail: "Enviar chamadas e configurar intervalos", icon: AudioLines },
                        { id: "requests", title: "Pedidos de música", detail: "Ver pedidos e marcar como lidos", icon: MessageCircle },
                        { id: "visitors", title: "Pessoas conectadas", detail: "Ver páginas visitadas agora", icon: Users },
                        { id: "live", title: "Entrar ao vivo", detail: "Abrir o controle de transmissão", icon: Mic },
                        { id: "sponsors", title: "Patrocinadores", detail: "Gerenciar banners e links", icon: Handshake },
                        { id: "updates", title: "Novidades", detail: "Publicar notícias e atualizações", icon: Newspaper },
                        { id: "access", title: "Acessos da equipe", detail: "Criar contas e permissões", icon: UserPlus },
                      ].map((shortcut) => {
                        const Icon = shortcut.icon;
                        return <button key={shortcut.id} type="button" onClick={() => setActiveSection(shortcut.id as typeof activeSection)} className="group flex items-start gap-3 rounded-xl border p-4 text-left transition hover:border-primary/50 hover:bg-primary/5"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></span><span className="min-w-0 flex-1"><span className="block font-bold">{shortcut.title}</span><span className="mt-1 block text-sm leading-5 text-muted-foreground">{shortcut.detail}</span></span><ArrowLeft className="mt-1 h-4 w-4 rotate-180 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-primary" /></button>;
                      })}
                    </div>
                  </section>
                </div>
              )}
              {activeSection === "playback" && (
                <>
                  <section className="rounded-2xl border border bg-card p-6 md:p-8">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h2 className="text-xl font-bold">Modo de reprodução</h2>
                        <p className="mt-1 text-sm text-muted-foreground">Ao desligar ou terminar a música, o site retorna à transmissão Zeno.</p>
                      </div>
                      <div className="relative flex items-center gap-3">
                        <button type="button" aria-label="Configurações de reprodução" title="Configurações de reprodução" onClick={() => setShowPlaybackSettings((value) => !value)} className="flex h-10 w-10 items-center justify-center rounded-xl border bg-card text-foreground transition hover:border-primary hover:bg-primary/5">
                          <Settings2 className="h-5 w-5" />
                        </button>
                        <span className={`rounded-full px-3 py-1 text-xs font-bold ${customMode ? "bg-emerald-100 text-emerald-800" : "bg-muted text-muted-foreground"}`}>
                          {customMode ? "MÚSICA PERSONALIZADA" : "RÁDIO AO VIVO"}
                        </span>
                      </div>
                    </div>
                    {showYoutubeListWarning && (
                      <div className="fixed inset-0 z-[120] flex items-center justify-center bg-red-950/70 p-4 backdrop-blur-sm" role="alertdialog" aria-modal="true" aria-labelledby="youtube-list-warning-title">
                        <div className="w-full max-w-md animate-pulse rounded-2xl border-4 border-red-600 bg-red-50 p-6 text-center shadow-2xl">
                          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-red-600 text-3xl font-black text-white">!</div>
                          <h2 id="youtube-list-warning-title" className="text-lg font-extrabold text-red-800">Apague o link do YouTube pra mudar de lista de reprodução</h2>
                          <p className="mt-2 text-sm text-red-700">Enquanto houver um link do YouTube salvo, as músicas baixadas ficam bloqueadas. Exclua o link na seção “Música pelo YouTube” para voltar à Biblioteca.</p>
                          <button type="button" onClick={() => setShowYoutubeListWarning(false)} className="mt-5 rounded-xl bg-red-700 px-5 py-2.5 font-bold text-white hover:bg-red-800">Entendi</button>
                        </div>
                      </div>
                    )}
                    {showPlaybackSettings && (
                      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowPlaybackSettings(false); }}>
                        <div role="dialog" aria-modal="true" aria-labelledby="playback-settings-title" className="w-full max-w-xl rounded-2xl border bg-card p-5 shadow-2xl md:p-6">
                        <div className="mb-5 flex items-start justify-between gap-3"><div><h3 id="playback-settings-title" className="text-lg font-bold">Configurações de reprodução</h3><p className="mt-1 text-sm text-muted-foreground">Escolha como os áudios serão organizados e selecionados.</p></div><button type="button" aria-label="Fechar configurações" onClick={() => setShowPlaybackSettings(false)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-lg hover:bg-muted">×</button></div>
                        <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border p-4">
                          <span><span className="block text-sm font-semibold">Usar Biblioteca de áudios como padrão</span><span className="mt-1 block text-xs text-muted-foreground">Ao abrir Reprodução, a opção “Músicas baixadas” ficará selecionada por padrão.</span></span>
                          <input type="checkbox" className="mt-1 h-4 w-4 accent-primary" checked={libraryDefault} onChange={(event) => { const value = event.target.checked; if (value && youtubeMusicUrl.trim()) { setShowYoutubeListWarning(true); return; } setLibraryDefault(value); if (value) { setUseLibrarySections(false); try { window.localStorage.setItem("radio-playback-use-library-sections", "false"); } catch {} void switchPlaybackSource("uploaded"); } try { window.localStorage.setItem("radio-playback-library-default", String(value)); } catch {} }} />
                        </label>
                        <label className="mt-3 flex cursor-pointer items-start justify-between gap-4 rounded-xl border p-4">
                          <span><span className="block text-sm font-semibold">Usar a organização da seção Biblioteca</span><span className="mt-1 block text-xs text-muted-foreground">Respeitar as seções e a organização dos áudios definidas na Biblioteca do painel.</span></span>
                          <input type="checkbox" className="mt-1 h-4 w-4 accent-primary" checked={useLibrarySections} onChange={(event) => { const value = event.target.checked; setUseLibrarySections(value); if (value) { setLibraryDefault(false); try { window.localStorage.setItem("radio-playback-library-default", "false"); } catch {} } try { window.localStorage.setItem("radio-playback-use-library-sections", String(value)); } catch {} }} />
                        </label>
                        <div className="mt-5 flex justify-end"><button type="button" onClick={() => setShowPlaybackSettings(false)} className="rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground">Concluir</button></div>
                        </div>
                      </div>
                    )}
                    <section className="mt-6 rounded-2xl border bg-card p-5 md:p-6">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div><h3 className="text-lg font-bold">Playlist automática</h3><p className="mt-1 text-sm text-muted-foreground">Marque várias músicas e arraste para definir a ordem em que serão tocadas.</p></div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">{playlistTrackIds.length} selecionada(s)</span>
                          <button type="button" disabled={loading || playlistTrackIds.length === 0} onClick={() => void clearPlaylistSelection()} className="rounded-xl border border-red-200 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"><Trash2 className="mr-1 inline h-3.5 w-3.5" />Limpar todas</button>
                        </div>
                      </div>
                      {tracks.length === 0 ? <p className="mt-4 rounded-xl border border-dashed p-4 text-sm text-muted-foreground">Envie músicas para a Biblioteca antes de criar uma playlist.</p> : (
                        <div className="mt-4 space-y-2">
                          {playlistTrackIds.map((id) => tracks.find((track) => track.id === id)).filter((track): track is RadioTrack => Boolean(track)).map((track) => (
                            <div key={track.id} draggable onDragStart={(event) => { setDraggedPlaylistTrackId(track.id); event.dataTransfer.setData("text/plain", track.id); event.dataTransfer.effectAllowed = "move"; }} onDragOver={(event) => { event.preventDefault(); }} onDrop={(event) => {
                              event.preventDefault(); const movingId = event.dataTransfer.getData("text/plain") || draggedPlaylistTrackId;
                              if (!movingId || movingId === track.id) return;
                              setPlaylistTrackIds((current) => { const next = [...current]; const from = next.indexOf(movingId); const to = next.indexOf(track.id); if (from < 0 || to < 0) return current; const [moving] = next.splice(from, 1); next.splice(to, 0, moving!); return next; });
                              setDraggedPlaylistTrackId(null);
                            }} onDragEnd={() => setDraggedPlaylistTrackId(null)} className="flex cursor-grab items-center gap-3 rounded-xl border bg-background p-3 active:cursor-grabbing">
                              <span className="text-muted-foreground">⠿</span><span className="flex-1 truncate text-sm font-semibold">{track.title}</span><button type="button" onClick={() => togglePlaylistTrack(track.id)} className="rounded-lg border px-3 py-1.5 text-xs font-bold hover:bg-muted">Remover</button>
                            </div>
                          ))}
                          <details className="rounded-xl border p-3">
                            <summary className="cursor-pointer text-sm font-semibold">Adicionar músicas da biblioteca</summary>
                            <div className="mt-3 max-h-64 space-y-2 overflow-y-auto">
                              {tracks.filter((track) => !playlistTrackIds.includes(track.id)).map((track) => <label key={track.id} className="grid w-full cursor-pointer grid-cols-[20px_minmax(0,1fr)] items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-muted"><input type="checkbox" checked={false} onChange={() => togglePlaylistTrack(track.id)} className="!static !m-0 !block h-4 w-4 shrink-0 justify-self-start accent-primary" style={{ position: "static", inset: "auto", margin: 0, transform: "none", alignSelf: "center" }} /><span className="min-w-0 break-words text-left leading-5">{track.title}</span></label>)}
                              {tracks.every((track) => playlistTrackIds.includes(track.id)) && <p className="text-xs text-muted-foreground">Todas as músicas já foram adicionadas.</p>}
                            </div>
                          </details>
                        </div>
                      )}
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button type="button" disabled={loading || playlistTrackIds.length === 0} onClick={() => void savePlaylist(false)} className="rounded-xl border px-4 py-2.5 text-sm font-bold disabled:opacity-50">Salvar playlist</button>
                        <button type="button" disabled={loading || playlistTrackIds.length === 0} onClick={() => void savePlaylist(true)} className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-50">{loading ? "Salvando..." : "Salvar e iniciar playlist"}</button>
                      </div>
                    </section>
                    <PlaybackModeSelector
                      customMode={customMode}
                      playbackSource={playbackSource}
                      activePlaybackSource={activePlaybackSource}
                      selectedTrackTitle={customMode && activePlaybackSource === "uploaded" ? tracks.find((track) => track.id === selectedTrack)?.title || null : null}
                      loading={loading}
                      onSelectSource={(source) => {
                        if (source === "uploaded" && youtubeMusicUrl.trim()) {
                          setShowYoutubeListWarning(true);
                          return;
                        }
                        void switchPlaybackSource(source);
                      }}
                      onToggleMode={() => void toggleMode()}
                    />
                  </section>

                  {requestShortcutSong && <section className="rounded-2xl border border-primary/40 bg-primary/5 p-4"><p className="text-sm font-bold text-primary">Pedido selecionado para atendimento</p><p className="mt-1 text-sm"><strong>Música solicitada:</strong> {requestShortcutSong}</p><p className="text-sm"><strong>Quem pediu:</strong> {requestAuthor || "Não informado"}</p><a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(requestShortcutSong)}`} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm font-bold text-primary hover:bg-muted"><Youtube className="h-4 w-4" />Pesquisar no YouTube</a><p className="mt-2 text-xs text-muted-foreground">Agora escolha uma música na Biblioteca ou cadastre o link do vídeo na seção “Música pelo YouTube”. As configurações normais de reprodução continuam valendo.</p></section>}

                  <section className="rounded-2xl border border bg-card p-6 md:p-8">
                    <div className="flex items-center gap-3"><MessageCircle className="h-5 w-5 text-primary" /><h2 className="text-xl font-bold">Quem pediu a música?</h2></div>
                    <p className="mt-1 text-sm text-muted-foreground">Informe o nome de quem pediu a música selecionada. O nome aparecerá no player público junto à faixa correspondente.</p>
                    <form onSubmit={saveRequestAuthor} className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
                      <label className="block flex-1 text-sm font-semibold">Nome de quem pediu
                        <input maxLength={100} value={requestAuthor} onChange={(e) => setRequestAuthor(e.target.value)} className="mt-2 w-full rounded-xl border border bg-card px-4 py-3 font-normal" placeholder="Ex.: Irmã Maria" />
                      </label>
                      <button type="submit" disabled={loading || !selectedTrack} className="rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground disabled:opacity-50">{loading ? "Salvando..." : "Salvar autor"}</button>
                      <button type="button" onClick={clearRequestAuthor} disabled={loading} className="rounded-xl border px-5 py-3 font-bold disabled:opacity-50">Apagar nome</button>
                    </form>
                    <p className="mt-3 text-xs text-muted-foreground">Música selecionada: {tracks.find((track) => track.id === selectedTrack)?.title || "nenhuma"}. O nome salvo permanece após sair do painel; você pode editar e salvar outro nome ou usar “Apagar nome”. Ao trocar de música, o campo só será preenchido se houver um nome salvo para aquela faixa.</p>
                  </section>

                  <section className="rounded-2xl border border bg-card p-6 md:p-8">
                    <h2 className="text-xl font-bold">Música pelo YouTube</h2>
                    <p className="mt-1 text-sm text-muted-foreground">Cole o link de uma música do YouTube e salve. A reprodução será feita pelo player oficial incorporado do YouTube.</p>
                    <form onSubmit={async (event) => { event.preventDefault(); if (!session || youtubeMusicUrl.trim()) return; const url = youtubeMusicUrl.trim(); if (!url || !extractYouTubeId(url)) { setError("Cole um link válido do YouTube."); return; } setLoading(true); setError(""); setMessage(""); try { await updateRadioSettings({ youtube_video_url: url }, session.access_token); setMessage("Link do YouTube salvo. Para trocar, exclua o link atual primeiro."); } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível salvar o link."); } finally { setLoading(false); } }} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
                      <label className="block flex-1 text-sm font-semibold">Link da música no YouTube
                        <input type="url" value={youtubeMusicUrl} onChange={e => setYoutubeMusicUrl(e.target.value)} disabled={Boolean(youtubeMusicUrl.trim())} placeholder="https://www.youtube.com/watch?v=..." className="mt-2 w-full rounded-xl border bg-card px-4 py-3 font-normal disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground" />
                      </label>
                      {!youtubeMusicUrl.trim() ? <button type="submit" disabled={loading} className="rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground disabled:opacity-50">{loading ? "Salvando..." : "Salvar link"}</button> : <button type="button" disabled={loading} onClick={async () => { if (!session) return; setLoading(true); setError(""); setMessage(""); try { await updateRadioSettings({ youtube_video_url: null }, session.access_token); setYoutubeMusicUrl(""); setPlaybackSource("uploaded"); setMessage("Link antigo excluído. Agora você pode cadastrar outro link."); } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível excluir o link."); } finally { setLoading(false); } }} className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 px-5 py-3 font-bold text-red-700 disabled:opacity-50"><Trash2 className="h-4 w-4" />{loading ? "Excluindo..." : "Excluir link atual"}</button>}
                    </form>
                    <p className="mt-3 text-xs text-muted-foreground">O YouTube pode exigir que cada ouvinte aperte Play e alguns vídeos não permitem reprodução incorporada.</p>
                  </section>

                  <section className="rounded-2xl border border bg-card p-6 md:p-8">
                    <h2 className="text-xl font-bold">Enviar música</h2>
                    <p className="mt-1 text-sm text-muted-foreground">Arquivos de áudio de até 50 MB. O envio não ativa a música automaticamente.</p>
                    <form onSubmit={handleUpload} className="mt-5 grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
                      <label className="block text-sm font-semibold">
                        Nome da música (opcional)
                        <input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-2 w-full rounded-xl border border bg-card px-4 py-3" placeholder="Ex.: Hino da vitória" />
                      </label>
                      <label className="block text-sm font-semibold">
                        Arquivo de áudio
                        <input id="audio-file" type="file" required accept=".mp3,audio/mpeg" onChange={(e) => setFile(e.target.files?.[0] || null)} className="mt-2 block w-full rounded-xl border border bg-card px-3 py-2.5 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:font-semibold" />
                      </label>
                      <button disabled={loading || !file} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground disabled:opacity-50">
                        <CloudUpload className="h-4 w-4" /> {loading ? "Enviando..." : "Enviar áudio"}
                      </button>
                    </form>
                  </section>

                  <section className="rounded-2xl border border bg-card p-6 md:p-8">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div><h2 className="text-xl font-bold">Biblioteca de áudios</h2><p className="mt-1 text-sm text-muted-foreground">{tracks.length} música(s) cadastrada(s)</p></div>
                      <button type="button" onClick={() => session && loadAdminData(session).catch((e: unknown) => setError(e instanceof Error ? e.message : "Erro ao atualizar."))} className="rounded-lg border px-3 py-2 text-sm font-bold">Atualizar lista</button>
                    </div>
                    {tracks.length === 0 ? <div className="mt-5 rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground"><Music2 className="mx-auto mb-2 h-8 w-8" />Nenhuma música enviada ainda.</div> : !useLibrarySections ? (
                      <div className="mt-5 divide-y">
                        {tracks.map((track) => (
                          <div key={track.id} className="flex flex-col gap-2 py-4">
                            <div className="flex min-w-0 flex-1 items-center gap-3"><Music2 className="h-5 w-5 shrink-0 text-primary" /><div className="min-w-0"><p title={track.title} className="block min-w-0 max-w-full truncate whitespace-nowrap font-bold leading-6">{track.title}</p><p className="text-xs text-muted-foreground">{new Date(track.created_at).toLocaleDateString("pt-BR")}</p></div></div>
                            {customMode && playbackSource === "uploaded" && selectedTrack === track.id && <div className="mx-auto w-full max-w-[420px] rounded-xl border bg-card p-3 text-center"><div className="mb-2 flex items-center justify-between gap-3 text-xs font-semibold"><span>Progresso da música na rádio</span><span className="tabular-nums">{formatPlaybackTime(trackElapsed)} / {formatPlaybackTime(trackDuration)}</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${trackDuration ? Math.min(100, trackElapsed / trackDuration * 100) : 0}%` }} /></div><p className="mt-2 text-xs text-muted-foreground">{trackDuration > 0 && playbackStartedAt ? `Tempo restante: ${formatPlaybackTime(Math.max(0, trackDuration - trackElapsed))}` : "Carregando duração da faixa…"}</p></div>}
                            <button type="button" onClick={() => setPreviewTrackId(previewTrackId === track.id ? null : track.id)} aria-expanded={previewTrackId === track.id} className="inline-flex w-fit items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors hover:bg-muted"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`lucide lucide-chevron-down preview-icon transition-transform ${previewTrackId === track.id ? "rotate-180" : ""}`}><path d="m6 9 6 6 6-6"/></svg>{previewTrackId === track.id ? "Ocultar Prévia" : "Mostrar Prévia"}</button>
                            {previewTrackId === track.id && <audio controls preload="none" src={trackUrl(track.storage_path)} className="h-10 w-full sm:max-w-[260px]" />}
                            <div className="flex flex-wrap gap-2">
                              <button type="button" onClick={() => void editTrackTitle(track)} disabled={loading} aria-label={`Editar título de ${track.title}`} title="Editar título" className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-bold disabled:opacity-50"><Pencil className="h-4 w-4" /> Editar título</button>
                        <button type="button" onClick={() => chooseTrack(selectedTrack === track.id ? "" : track.id)} disabled={loading} aria-label={selectedTrack === track.id ? `Desmarcar ${track.title}` : `Selecionar ${track.title}`} className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold disabled:opacity-50 ${selectedTrack === track.id ? "bg-emerald-100 text-emerald-800" : "border"}`}>{selectedTrack === track.id ? <CheckCircle2 className="h-4 w-4" /> : <Play className="h-4 w-4" />}{selectedTrack === track.id ? "Desmarcar seleção" : (customMode ? "Tocar agora" : "Selecionar")}</button>
                              <button type="button" onClick={() => removeTrack(track)} disabled={loading} aria-label={`Excluir ${track.title}`} className="rounded-lg border border-red-200 p-2 text-red-700 disabled:opacity-50"><Trash2 className="h-4 w-4" /></button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-5 rounded-2xl border bg-card p-4 md:p-6">
                        <h3 className="text-lg font-bold">Quadro da biblioteca</h3>
                        <p className="mt-1 text-sm text-muted-foreground">Organizado pelas mesmas seções da Biblioteca. Selecione um áudio para tocar na rádio.</p>
                        <div className="mt-5 flex items-start gap-4 overflow-x-auto pb-4">
                          {[{ id: "none", name: "Sem seção", tracks: tracks.filter((track) => !track.section_id) }, ...librarySections.map((section) => ({ id: section.id, name: section.name, tracks: tracks.filter((track) => track.section_id === section.id) }))].map((group) => (
                            <div key={group.id} onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "move"; }} onDrop={async (event) => {
                              event.preventDefault();
                              const movingId = event.dataTransfer.getData("text/plain") || draggedTrackId;
                              if (!movingId || !session) return;
                              const movingTrack = tracks.find((item) => item.id === movingId);
                              const destinationId = group.id === "none" ? null : group.id;
                              if (!movingTrack || (movingTrack.section_id || null) === destinationId) return;
                              const previous = tracks;
                              setTracks((items) => items.map((item) => item.id === movingId ? { ...item, section_id: destinationId } : item));
                              setDraggedTrackId(null); setLoading(true); setError(""); setMessage("");
                              try { await moveTrackToSection(movingId, destinationId, session.access_token); setMessage("Áudio movido para " + group.name + "."); }
                              catch (err) { setTracks(previous); setError(err instanceof Error ? err.message : "Não foi possível mudar a seção do áudio."); }
                              finally { setLoading(false); }
                            }} className="min-h-[220px] w-[280px] min-w-[280px] rounded-xl border border-dashed bg-muted/50 p-3 transition-colors hover:border-primary hover:bg-primary/5">
                              <div className="mb-3 flex items-center justify-between rounded-lg bg-card p-3"><h4 className="font-bold">{group.name}</h4><span className="rounded-full bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground">{group.tracks.length}</span></div>
                              {group.tracks.length === 0 ? <div className="rounded-xl border border-dashed p-5 text-center text-xs text-muted-foreground">Solte os arquivos aqui</div> : group.tracks.map((track) => (
                                <article key={track.id} draggable onDragStart={(event) => { setDraggedTrackId(track.id); event.dataTransfer.setData("text/plain", track.id); event.dataTransfer.setData("text/uri-list", track.id); event.dataTransfer.effectAllowed = "move"; }} onDragEnd={() => setDraggedTrackId(null)} onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "move"; }} onDrop={async (event) => {
                                  event.preventDefault();
                                  event.stopPropagation();
                                  const movingId = event.dataTransfer.getData("text/plain") || draggedTrackId;
                                  if (!movingId || movingId === track.id || !session) return;
                                  const movingTrack = tracks.find((item) => item.id === movingId);
                                  const destinationSectionId = track.section_id || null;
                                  if (movingTrack && (movingTrack.section_id || null) !== destinationSectionId) {
                                    const previous = tracks;
                                    setTracks((items) => items.map((item) => item.id === movingId ? { ...item, section_id: destinationSectionId } : item));
                                    setDraggedTrackId(null); setLoading(true); setError(""); setMessage("");
                                    try { await moveTrackToSection(movingId, destinationSectionId, session.access_token); setMessage("Áudio movido para a seção " + (librarySections.find((item) => item.id === destinationSectionId)?.name || "Sem seção") + "."); }
                                    catch (err) { setTracks(previous); setError(err instanceof Error ? err.message : "Não foi possível mudar a seção do áudio."); }
                                    finally { setLoading(false); }
                                    return;
                                  }
                                  const ordered = [...tracks];
                                  const from = ordered.findIndex((item) => item.id === movingId);
                                  const to = ordered.findIndex((item) => item.id === track.id);
                                  if (from < 0 || to < 0) return;
                                  const [moving] = ordered.splice(from, 1);
                                  ordered.splice(to, 0, moving!);
                                  const previous = tracks;
                                  setTracks(ordered);
                                  setLoading(true); setError(""); setMessage("");
                                  try { await saveTrackOrder(ordered, session.access_token); setMessage("Ordem dos áudios salva."); }
                                  catch (err) { setTracks(previous); setError(err instanceof Error ? err.message : "Não foi possível salvar a ordem."); }
                                  finally { setLoading(false); }
                                }} className={`mb-3 cursor-grab rounded-xl border bg-card p-3 shadow-sm active:cursor-grabbing ${selectedTrack === track.id ? "ring-2 ring-primary" : ""}`}>
                                  <p className="break-words text-sm font-bold">⠿ ♫ {track.title}</p><p className="mt-1 text-xs text-muted-foreground">{new Date(track.created_at).toLocaleDateString("pt-BR")}</p>
                                  <audio controls preload="none" src={trackUrl(track.storage_path)} className="mt-3 h-9 w-full" />
                                  <button type="button" onClick={() => { if (youtubeMusicUrl.trim()) { setShowYoutubeListWarning(true); return; } void chooseTrack(track.id); }} disabled={loading || Boolean(youtubeMusicUrl.trim())} className={`mt-2 w-full rounded-lg px-3 py-2 text-xs font-bold disabled:opacity-50 ${selectedTrack === track.id ? "bg-emerald-100 text-emerald-800" : "border hover:bg-muted"}`}>{selectedTrack === track.id ? "✓ Selecionada para a rádio" : customMode ? "Tocar agora" : "Selecionar áudio"}</button>
                                </article>
                              ))}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </section>
                </>
              )}

              {activeSection === "live" && (
                <div className="space-y-6">
                  <section className="rounded-2xl border border bg-card p-6 md:p-8">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">Transmissão especial</p>
                        <h2 className="mt-2 text-2xl font-bold">Ao vivo pelo navegador</h2>
                        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Ao entrar ao vivo, sua voz vai direto para todos os ouvintes em tempo real. Quando você encerrar, a rádio volta sozinha para a programação automática. Sem instalar nada.</p>
                      </div>
                      <span className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-extrabold ${liveBroadcasting ? "bg-red-100 text-red-700" : "bg-muted text-muted-foreground"}`}><span className={`h-2 w-2 rounded-full ${liveBroadcasting ? "animate-pulse bg-red-600" : "bg-muted-foreground"}`} />{liveBroadcasting ? "AO VIVO" : "OFFLINE"}</span>
                    </div>
                    <div className="mt-6 rounded-2xl border bg-muted/30 p-5">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-3"><div className={`flex h-12 w-12 items-center justify-center rounded-xl ${liveBroadcasting ? "bg-red-100 text-red-700" : "bg-primary/10 text-primary"}`}>{liveBroadcasting ? <Mic className="h-6 w-6" /> : <MicOff className="h-6 w-6" />}</div><div><p className="font-bold">{liveBroadcasting ? "Seu microfone está transmitindo" : "Pronto para falar com os ouvintes?"}</p><p className="mt-1 text-sm text-muted-foreground">Permita o acesso ao microfone quando o navegador perguntar.</p></div></div>
                        {liveBroadcasting ? <button type="button" disabled={liveBusy} onClick={() => void stopLiveBroadcast()} className="rounded-xl bg-red-600 px-5 py-3 font-bold text-white disabled:opacity-50">{liveBusy ? "Encerrando..." : "Encerrar transmissão"}</button> : <button type="button" disabled={liveBusy} onClick={() => void startLiveBroadcast()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 font-bold text-white disabled:opacity-50"><Mic className="h-4 w-4" />{liveBusy ? "Conectando..." : "Entrar ao vivo"}</button>}
                      </div>
                      {liveMessage && <p role="status" className="mt-4 rounded-lg border border bg-card p-3 text-sm">{liveMessage}</p>}
                    </div>
                    <p className="mt-4 text-xs text-muted-foreground">É necessário configurar as credenciais do LiveKit no Supabase antes da primeira transmissão.</p>
                  </section>
                </div>
              )}

              {activeSection === "jingles" && (
                <JinglesErrorBoundary>
                <div className="space-y-6">
                  <section className="rounded-2xl border border bg-card p-6 md:p-8">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="text-xl font-bold">Vinhetas da sua rádio</h2>
                        <p className="mt-1 text-sm text-muted-foreground">Gerencie chamadas e avisos da rádio. As vinhetas podem tocar sobre a música principal.</p>
                      </div>
                      <button type="button" disabled={jinglesLoading} onClick={async () => {
                        if (!session) return;
                        setJinglesLoading(true);
                        try { setJingles(await fetchJingles(session.access_token)); setError(""); }
                        catch (e) { setError(e instanceof Error ? e.message : "Não foi possível atualizar as vinhetas."); }
                        finally { setJinglesLoading(false); }
                      }} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-bold disabled:opacity-50">
                        <RefreshCw className={`h-4 w-4 ${jinglesLoading ? "animate-spin" : ""}`} /> {jinglesLoading ? "Atualizando..." : "Atualizar lista"}
                      </button>
                      <button type="button" onClick={() => void downloadAllJingles()} disabled={downloadingJingles || jingles.length === 0} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">
                        <ArrowDown className="h-4 w-4" />{downloadingJingles ? `Baixando ${jingleDownloadProgress.current}/${jingleDownloadProgress.total}...` : "Baixar todas as vinhetas"}
                      </button>
                    </div>
                    <div className="mt-5 flex flex-col gap-4 rounded-xl bg-muted/50 p-4 sm:flex-row sm:items-end sm:justify-between">
                      <label className="block text-sm font-semibold">Intervalo entre vinhetas
                        <select value={jingleInterval} onChange={(e) => setJingleInterval(Number(e.target.value))} className="mt-2 block w-full rounded-xl border border bg-card px-4 py-3 sm:w-56">
                          {[5, 10, 15, 20, 30, 45, 60].map((minutes) => <option key={minutes} value={minutes}>{minutes} minutos</option>)}
                        </select>
                      </label>
                      <button type="button" disabled={loading || jingles.length === 0} onClick={() => void saveJingleSettings(!jinglesEnabled, jingleInterval)} className={`rounded-xl px-5 py-3 font-bold disabled:opacity-50 ${jinglesEnabled ? "border border bg-card" : "bg-primary text-primary-foreground"}`}>
                        {jinglesEnabled ? "Desativar vinhetas automáticas" : "Ativar vinhetas automáticas"}
                      </button>
                    </div>
                    {jingles.length === 0 && <p className="mt-3 text-sm text-amber-700">Envie pelo menos uma vinheta para ativar a reprodução automática.</p>}
                  </section>
                  <section className="rounded-2xl border border-primary/20 bg-primary/5 p-5 md:p-6">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">Cronômetro de vinhetas</p>
                        <h2 className="mt-1 text-lg font-bold">{jinglesEnabled ? "Tempo para a próxima vinheta" : "Vinhetas automáticas desativadas"}</h2>
                        <p className="mt-1 text-sm text-muted-foreground">{jinglesEnabled ? "Contagem regressiva conforme o intervalo configurado." : "Ative as vinhetas automáticas para iniciar a contagem."}</p>
                      </div>
                      <div className="flex items-center gap-3 rounded-xl border bg-card px-5 py-3">
                        <Clock className="h-6 w-6 text-primary" />
                        <span className="font-mono text-3xl font-extrabold tabular-nums text-primary">{String(Math.floor(jingleCountdown / 60)).padStart(2, "0")}:{String(jingleCountdown % 60).padStart(2, "0")}</span>
                      </div>
                    </div>
                  </section>
                  <section className="rounded-2xl border border bg-card p-6 md:p-8">
                    <h2 className="text-xl font-bold">Enviar vinheta</h2>
                    <p className="mt-1 text-sm text-muted-foreground">Envie arquivos MP3 de até 50 MB.</p>
                    <form onSubmit={handleJingleUpload} className="mt-5 grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
                      <label className="block text-sm font-semibold">Nome da vinheta
                        <input value={jingleTitle} onChange={(e) => setJingleTitle(e.target.value)} className="mt-2 w-full rounded-xl border border bg-card px-4 py-3" placeholder="Ex.: Você está ouvindo..." />
                      </label>
                      <label className="block text-sm font-semibold">Arquivo de áudio
                        <input id="jingle-file" type="file" required accept=".mp3,audio/mpeg" onChange={(e) => setJingleFile(e.target.files?.[0] || null)} className="mt-2 block w-full rounded-xl border border bg-card px-3 py-2.5 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:font-semibold" />
                      </label>
                      <button disabled={loading || !jingleFile} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground disabled:opacity-50"><CloudUpload className="h-4 w-4" /> {loading ? "Enviando..." : "Enviar vinheta"}</button>
                    </form>
                  </section>
                  <section className="rounded-2xl border border bg-card p-6 md:p-8">
                    <h2 className="text-xl font-bold">Vinhetas cadastradas ({jingles.length})</h2>
                    {jingles.length === 0 ? (
                      <p className="mt-4 text-sm text-muted-foreground">Nenhuma vinheta enviada ainda.</p>
                    ) : (
                      <div className="mt-4 divide-y">
                        {jingles.map((jingle) => {
                          const progress = jingleProgress[jingle.id];
                          const currentTime = progress?.current || 0;
                          const duration = progress?.duration || 0;
                          const remaining = Math.max(0, duration - currentTime);
                          const progressPercent = Math.min(100, (currentTime / Math.max(1, duration)) * 100);
                          return (
                            <div key={jingle.id} className={`grid min-w-0 grid-cols-1 items-center gap-3 py-4 lg:grid-cols-[minmax(180px,220px)_minmax(220px,1fr)_auto_auto_auto_auto_auto] ${jingle.enabled === false ? "opacity-60" : ""}`}>
                              <div className="min-w-0">
                                <p title={jingle.title} className="block w-full truncate whitespace-nowrap font-bold" aria-label={jingle.title}>{jingle.title}</p>
                                <p className="text-xs text-muted-foreground">{new Date(jingle.created_at).toLocaleDateString("pt-BR")} · {jingle.enabled === false ? "Desativada" : "Ativa"}</p>
                              </div>
                              <div className="min-w-0 w-full">
                                <audio
                                  key={jingle.id + ":" + jingle.storage_path}
                                  controls
                                  preload="metadata"
                                  playsInline
                                  src={trackUrl(jingle.storage_path)}
                                  className="h-10 min-w-0 w-full"
                                  onLoadedMetadata={(event) => { const audio = event.currentTarget; const current = audio.currentTime || 0; const duration = Number.isFinite(audio.duration) ? audio.duration : 0; setJingleProgress((items) => ({ ...items, [jingle.id]: { current, duration } })); }}
                                  onError={() => setError(`Não foi possível reproduzir a prévia de "${jingle.title}". Verifique se o arquivo MP3 está disponível no armazenamento.`)}
                                  onTimeUpdate={(event) => { const audio = event.currentTarget; const current = audio.currentTime || 0; const duration = Number.isFinite(audio.duration) ? audio.duration : 0; setJingleProgress((items) => ({ ...items, [jingle.id]: { current, duration: duration || items[jingle.id]?.duration || 0 } })); }}
                                  onEnded={() => setJingleProgress((items) => ({ ...items, [jingle.id]: { current: 0, duration: items[jingle.id]?.duration || 0 } }))}
                                />
                                <div className="mt-1 flex items-center gap-2">
                                  <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-muted">
                                    <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${progressPercent}%` }} />
                                  </div>
                                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{formatPlaybackTime(currentTime)} / {formatPlaybackTime(duration)}</span>
                                  <span className="shrink-0 text-xs text-muted-foreground">Faltam {formatPlaybackTime(remaining)}</span>
                                </div>
                              </div>
                              <button type="button" disabled={loading || jingle.enabled === false} onClick={() => void playJingleForEveryone(jingle)} className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-primary px-3 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50"><Play className="h-4 w-4" /> Tocar para todos</button>
                              <button type="button" disabled={loading} onClick={async () => { if (!session) return; setLoading(true); setError(""); try { const updated = await setJingleEnabled(jingle.id, jingle.enabled === false, session.access_token); setJingles((items) => items.map((item) => item.id === updated.id ? updated : item)); setMessage(updated.enabled ? "Vinheta ativada." : "Vinheta desativada; ela não tocará automaticamente."); } catch (error) { setError(error instanceof Error ? error.message : "Não foi possível alterar a vinheta."); } finally { setLoading(false); } }} className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-lg border px-3 py-2 text-sm font-bold disabled:opacity-50 ${jingle.enabled === false ? "border-emerald-200 text-emerald-700" : "border-amber-200 text-amber-700"}`}>{jingle.enabled === false ? "Ativar" : "Desativar"}</button>
                              <button type="button" disabled={loading} onClick={() => void editJingleTitle(jingle)} className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-3 py-2 text-sm font-bold disabled:opacity-50"><Pencil className="h-4 w-4" /> Editar título</button>
                              <a href={`${trackUrl(jingle.storage_path)}?download=${encodeURIComponent(`${jingle.title || "vinheta"}.mp3`)}`} className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-3 py-2 text-sm font-bold" aria-label={`Baixar vinheta ${jingle.title}`}><ArrowDown className="h-4 w-4" /> Baixar</a>
                              <button type="button" disabled={loading} onClick={() => void removeJingle(jingle)} className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-red-200 px-3 py-2 text-sm font-bold text-red-700 disabled:opacity-50"><Trash2 className="h-4 w-4" /> Excluir</button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                </div>
                </JinglesErrorBoundary>
              )}
              {activeSection === "vozpraja" && (
                <section className="rounded-2xl border bg-card p-6 md:p-8">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-4">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white"><Volume2 className="h-7 w-7" /></div>
                      <div>
                        <h2 className="text-2xl font-extrabold">VozPraJá</h2>
                        <p className="mt-2 text-sm text-muted-foreground">VozEstudio Essencial</p>
                        <p className="mt-1 text-sm text-muted-foreground">Acesse a plataforma VozPraJá para criar suas locuções.</p>
                      </div>
                    </div>
                    <a href="https://vozpraja.aurorastudio.app/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-bold text-white shadow-sm transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2">
                      <Volume2 className="h-5 w-5" /> Abrir VozPraJá
                    </a>
                  </div>
                </section>
              )}

              {activeSection === "library" && (
                <section className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-6 md:p-8">
                    <div><p className="text-sm font-semibold uppercase tracking-wider text-primary">Organização da biblioteca</p><h2 className="mt-1 text-2xl font-bold">Biblioteca de áudios</h2><p className="mt-1 text-sm text-muted-foreground">Gerencie seus arquivos por seções, como em um CRM. As seções ficam salvas para todos os administradores.</p></div>
                    <div className="flex flex-wrap items-center gap-2"><div className="rounded-xl bg-muted px-4 py-3 text-center"><p className="text-2xl font-extrabold">{tracks.length}</p><p className="text-xs text-muted-foreground">arquivos</p></div><button type="button" onClick={() => void downloadAllLibraryTracks()} disabled={downloadingLibrary || tracks.length === 0} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"><ArrowDown className="h-4 w-4" />{downloadingLibrary ? `Baixando ${libraryDownloadProgress.current}/${libraryDownloadProgress.total}...` : "Baixar todas as músicas"}</button></div>
                  </div>
                  <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(260px,0.8fr)]">
                    <form onSubmit={handleUpload} className="rounded-2xl border bg-card p-5 md:p-6">
                      <h3 className="text-lg font-bold">Enviar novo áudio</h3><p className="mt-1 text-sm text-muted-foreground">O arquivo será guardado na seção escolhida e não começará a tocar automaticamente.</p>
                      <div className="mt-4 grid gap-4">
                        <label className="text-sm font-semibold">Nome do arquivo (opcional)<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Abertura da programação" className="mt-2 w-full rounded-xl border bg-background px-4 py-3 font-normal" /></label>
                        <label className="text-sm font-semibold">Seção de destino<select value={activeLibrarySection === "all" ? "" : activeLibrarySection} onChange={e => setActiveLibrarySection(e.target.value || "all")} className="mt-2 w-full rounded-xl border bg-background px-4 py-3 font-normal"><option value="">Sem seção</option>{librarySections.map(section => <option key={section.id} value={section.id}>{section.name}</option>)}</select></label>
                        <label className="text-sm font-semibold">Arquivo de áudio<input id="audio-file" type="file" required accept=".mp3,audio/mpeg" onChange={(e) => setFile(e.target.files?.[0] || null)} className="mt-2 block w-full rounded-xl border px-3 py-2.5 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:font-semibold" /></label>
                        <button disabled={loading || !file} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground disabled:opacity-50"><CloudUpload className="h-4 w-4" />{loading ? "Enviando..." : "Enviar para a biblioteca"}</button>
                      </div>
                    </form>
                    <div className="rounded-2xl border bg-card p-5 md:p-6">
                      <h3 className="text-lg font-bold">Seções personalizadas</h3><p className="mt-1 text-sm text-muted-foreground">Crie categorias do jeito que sua rádio precisa. Ex.: Aberturas, Louvores, Vinhetas, Programas.</p>
                      <form onSubmit={async e => { e.preventDefault(); if (!session || !newLibrarySectionName.trim()) return; setLoading(true); setError(""); setMessage(""); try { const section = await createRadioLibrarySection(newLibrarySectionName, session.access_token); setLibrarySections(current => [...current, section].sort((a,b) => a.sort_order-b.sort_order || a.name.localeCompare(b.name))); setNewLibrarySectionName(""); setActiveLibrarySection(section.id); setMessage("Seção criada com sucesso."); } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível criar a seção."); } finally { setLoading(false); } }} className="mt-4 flex gap-2">
                        <input value={newLibrarySectionName} onChange={e => setNewLibrarySectionName(e.target.value)} maxLength={80} placeholder="Nome da nova seção" className="min-w-0 flex-1 rounded-xl border bg-background px-3 py-2.5" />
                        <button disabled={loading || !newLibrarySectionName.trim()} className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground">Criar</button>
                      </form>
                      <div className="mt-4 space-y-2">{librarySections.length === 0 ? <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">Nenhuma seção criada ainda.</p> : librarySections.map(section => <div key={section.id} draggable onDragStart={e => { setDraggedLibrarySectionId(section.id); e.dataTransfer.setData("application/x-radio-library-section", section.id); e.dataTransfer.effectAllowed = "move"; }} onDragOver={e => e.preventDefault()} onDrop={async e => { e.preventDefault(); const movingId = e.dataTransfer.getData("application/x-radio-library-section") || draggedLibrarySectionId; if (!movingId || movingId === section.id || !session) return; const ordered = [...librarySections]; const from = ordered.findIndex(item => item.id === movingId); const to = ordered.findIndex(item => item.id === section.id); if (from < 0 || to < 0) return; const [moving] = ordered.splice(from, 1); ordered.splice(to, 0, moving); setLibrarySections(ordered); setDraggedLibrarySectionId(null); try { await reorderRadioLibrarySections(ordered, session.access_token); setMessage("Ordem das seções salva."); } catch (err) { setError(err instanceof Error ? err.message : "Não foi possível salvar a ordem."); } }} className={`flex items-center gap-2 rounded-xl border px-3 py-3 ${draggedLibrarySectionId === section.id ? "opacity-50" : ""}`}><span className="cursor-grab select-none text-muted-foreground" title="Segure para mover">⠿</span><div className="min-w-0 flex-1"><p className="truncate font-semibold">{section.name}</p><p className="text-xs text-muted-foreground">{tracks.filter(track => track.section_id === section.id).length} arquivo(s) · segure para reordenar</p></div><button type="button" disabled={loading} onClick={() => { setEditingLibrarySectionId(section.id); setEditingLibrarySectionName(section.name); }} className="rounded-lg border p-2" title="Editar nome"><Pencil className="h-4 w-4" /></button><button type="button" disabled={loading} onClick={async () => { if (!session || !window.confirm(`Apagar a seção “${section.name}”? Os arquivos serão mantidos em “Sem seção”.`)) return; setLoading(true); setError(""); setMessage(""); try { await deleteRadioLibrarySection(section.id, session.access_token); setLibrarySections(current => current.filter(item => item.id !== section.id)); setTracks(current => current.map(track => track.section_id === section.id ? {...track, section_id: null} : track)); if (activeLibrarySection === section.id) setActiveLibrarySection("all"); setMessage("Seção apagada. Os arquivos foram mantidos na biblioteca."); } catch (err) { setError(err instanceof Error ? err.message : "Não foi possível apagar a seção."); } finally { setLoading(false); } }} className="rounded-lg border border-red-200 p-2 text-red-700" title="Apagar seção"><Trash2 className="h-4 w-4" /></button></div>)}</div>{editingLibrarySectionId && <form onSubmit={async e => { e.preventDefault(); if (!session || !editingLibrarySectionName.trim()) return; setLoading(true); setError(""); try { const updated = await renameRadioLibrarySection(editingLibrarySectionId, editingLibrarySectionName, session.access_token); setLibrarySections(current => current.map(item => item.id === updated.id ? {...item, name: updated.name} : item)); setEditingLibrarySectionId(null); setEditingLibrarySectionName(""); setMessage("Nome da seção atualizado."); } catch (err) { setError(err instanceof Error ? err.message : "Não foi possível renomear a seção."); } finally { setLoading(false); } }} className="mt-4 flex gap-2"><input value={editingLibrarySectionName} onChange={e => setEditingLibrarySectionName(e.target.value)} maxLength={80} className="min-w-0 flex-1 rounded-xl border bg-background px-3 py-2.5" aria-label="Novo nome da seção" /><button disabled={loading || !editingLibrarySectionName.trim()} className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground">Salvar nome</button><button type="button" onClick={() => setEditingLibrarySectionId(null)} className="rounded-xl border px-3 py-2.5 text-sm">Cancelar</button></form>}
                    </div>
                  </div>
                  <div className="rounded-2xl border bg-card p-5 md:p-7">
                    <h3 className="text-xl font-bold">Quadro da biblioteca</h3>
                    <p className="mt-1 text-sm text-muted-foreground">Arraste um cartão e solte na seção desejada. A mudança é salva automaticamente.</p>
                    <div className="mt-5 flex items-start gap-4 overflow-x-auto pb-4">
                      <div className="min-h-[240px] w-[280px] min-w-[280px] rounded-xl border border-dashed bg-muted/50 p-3"
                        onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "move"; }}
                        onDrop={async (event) => {
                          event.preventDefault();
                          const id = event.dataTransfer.getData("text/plain") || draggedTrackId;
                          const track = tracks.find((item) => item.id === id);
                          if (!track || !session || !track.section_id) return;
                          const previous = track.section_id;
                          setTracks((items) => items.map((item) => item.id === id ? { ...item, section_id: null } : item));
                          try { await moveTrackToSection(id, null, session.access_token); setMessage("Arquivo movido para Sem seção."); }
                          catch (err) { setTracks((items) => items.map((item) => item.id === id ? { ...item, section_id: previous } : item)); setError(err instanceof Error ? err.message : "Não foi possível mover o arquivo."); }
                        }}>
                        <div className="mb-3 flex items-center justify-between rounded-lg bg-card p-3"><h4 className="font-bold">Sem seção</h4><span className="rounded-full bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground">{tracks.filter((track) => !track.section_id).length}</span></div>
                        {tracks.filter((track) => !track.section_id).map((track) => (
                          <article key={track.id} draggable onDragStart={(event) => { setDraggedTrackId(track.id); event.dataTransfer.setData("text/plain", track.id); event.dataTransfer.setData("text/uri-list", track.id); event.dataTransfer.effectAllowed = "move"; }} onDragEnd={() => setDraggedTrackId(null)} onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "move"; }} onDrop={async (event) => {
                              event.preventDefault();
                              event.stopPropagation();
                              const movingId = event.dataTransfer.getData("text/plain") || draggedTrackId;
                              if (!movingId || movingId === track.id || !session) return;
                              const movingTrack = tracks.find((item) => item.id === movingId);
                              const destinationSectionId = track.section_id || null;
                              if (!movingTrack || (movingTrack.section_id || null) === destinationSectionId) return;
                              const previous = tracks;
                              setTracks((items) => items.map((item) => item.id === movingId ? { ...item, section_id: destinationSectionId } : item));
                              setDraggedTrackId(null); setLoading(true); setError(""); setMessage("");
                              try {
                                await moveTrackToSection(movingId, destinationSectionId, session.access_token);
                                setMessage("Arquivo movido para " + (librarySections.find((item) => item.id === destinationSectionId)?.name || "Sem seção") + ".");
                              } catch (err) {
                                setTracks(previous);
                                setError(err instanceof Error ? err.message : "Não foi possível mover o arquivo.");
                              } finally { setLoading(false); }
                            }} className="mb-3 cursor-grab select-none rounded-xl border bg-card p-3 shadow-sm transition-colors hover:border-primary active:cursor-grabbing">
                            <p className="break-words text-sm font-bold">⠿ {track.title}</p><p className="mt-1 text-xs text-muted-foreground">{new Date(track.created_at).toLocaleDateString("pt-BR")}</p>
                            <audio controls preload="none" src={trackUrl(track.storage_path)} className="mt-3 h-9 w-full" />
                            <button type="button" onClick={() => void chooseTrack(track.id)} className="mt-2 w-full rounded-lg border px-3 py-2 text-xs font-bold">{selectedTrack === track.id ? "Selecionada para reprodução" : "Selecionar para reprodução"}</button>
                            <button type="button" onClick={() => removeTrack(track)} disabled={loading} className="mt-2 rounded-md p-1 text-red-700" title="Excluir arquivo"><Trash2 className="h-4 w-4" /></button>
                          </article>
                        ))}
                      </div>
                      {librarySections.map((section) => (
                        <div key={section.id} className="min-h-[240px] w-[280px] min-w-[280px] rounded-xl border border-dashed bg-muted/50 p-3"
                          onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "move"; }}
                          onDrop={async (event) => {
                            event.preventDefault();
                            const id = event.dataTransfer.getData("text/plain") || draggedTrackId;
                            const track = tracks.find((item) => item.id === id);
                            if (!track || !session || track.section_id === section.id) return;
                            const previous = track.section_id || null;
                            setTracks((items) => items.map((item) => item.id === id ? { ...item, section_id: section.id } : item));
                            try { await moveTrackToSection(id, section.id, session.access_token); setMessage("Arquivo movido para " + section.name + "."); }
                            catch (err) { setTracks((items) => items.map((item) => item.id === id ? { ...item, section_id: previous } : item)); setError(err instanceof Error ? err.message : "Não foi possível mover o arquivo."); }
                          }}>
                          <div className="mb-3 flex items-center justify-between rounded-lg bg-card p-3"><h4 className="font-bold">{section.name}</h4><span className="rounded-full bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground">{tracks.filter((track) => track.section_id === section.id).length}</span></div>
                          {tracks.filter((track) => track.section_id === section.id).map((track) => (
                            <article key={track.id} draggable onDragStart={(event) => { setDraggedTrackId(track.id); event.dataTransfer.setData("text/plain", track.id); event.dataTransfer.setData("text/uri-list", track.id); event.dataTransfer.effectAllowed = "move"; }} onDragEnd={() => setDraggedTrackId(null)} className="mb-3 cursor-grab select-none rounded-xl border bg-card p-3 shadow-sm active:cursor-grabbing">
                              <p className="break-words text-sm font-bold">⠿ {track.title}</p><p className="mt-1 text-xs text-muted-foreground">{new Date(track.created_at).toLocaleDateString("pt-BR")}</p>
                              <audio controls preload="none" src={trackUrl(track.storage_path)} className="mt-3 h-9 w-full" />
                              <button type="button" onClick={() => void chooseTrack(track.id)} className="mt-2 w-full rounded-lg border px-3 py-2 text-xs font-bold">{selectedTrack === track.id ? "Selecionada para reprodução" : "Selecionar para reprodução"}</button>
                              <button type="button" onClick={() => removeTrack(track)} disabled={loading} className="mt-2 rounded-md p-1 text-red-700" title="Excluir arquivo"><Trash2 className="h-4 w-4" /></button>
                            </article>
                          ))}
                          {tracks.filter((track) => track.section_id === section.id).length === 0 && <p className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">Solte os arquivos aqui</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              )}
            </div>
          </div>

        )}
      </div>
    </main>
  );
}
