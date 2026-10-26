/**
 * Deterministic playback helpers shared by the public player and admin UI.
 * These functions intentionally do not touch the DOM or network, so the source
 * selection rules can be tested without starting an audio element.
 */

export type PlaybackMode = "live" | "library" | "youtube";

export type PlaybackSettingsSnapshot = {
  custom_mode: boolean;
  selected_track_id: string | null;
  live_enabled: boolean;
  youtube_video_url: string | null;
};

export type PlaybackTrackSnapshot = {
  id: string;
  title: string;
  storage_path: string;
  created_at: string;
};

export type PlaybackTarget = {
  mode: PlaybackMode;
  title: string;
  trackId: string | null;
  youtubeId: string | null;
  storagePath: string | null;
  cacheKey: string | null;
};

export function extractYouTubeVideoId(value: string | null | undefined): string | null {
  if (!value) return null;
  const match = value.trim().match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/))([\w-]{11})/,
  );
  return match?.[1] ?? null;
}

/**
 * Source priority is explicit and exclusive:
 * live broadcast > active YouTube source > selected library track > live stream.
 * A stale YouTube URL never overrides a library selection when custom mode is
 * inactive, and invalid YouTube links safely fall back to the live stream.
 */
export function resolvePlaybackTarget(
  settings: PlaybackSettingsSnapshot,
  track: PlaybackTrackSnapshot | null,
): PlaybackTarget {
  if (settings.live_enabled) {
    return { mode: "live", title: "Transmissão ao vivo", trackId: null, youtubeId: null, storagePath: null, cacheKey: null };
  }

  if (!settings.custom_mode) {
    return { mode: "live", title: "Rádio ao vivo", trackId: null, youtubeId: null, storagePath: null, cacheKey: null };
  }

  const youtubeId = extractYouTubeVideoId(settings.youtube_video_url);
  if (settings.youtube_video_url && youtubeId) {
    return { mode: "youtube", title: "Música do YouTube", trackId: null, youtubeId, storagePath: null, cacheKey: null };
  }

  if (track && settings.selected_track_id === track.id) {
    return {
      mode: "library",
      title: track.title,
      trackId: track.id,
      youtubeId: null,
      storagePath: track.storage_path,
      cacheKey: track.created_at,
    };
  }

  return { mode: "live", title: "Rádio ao vivo", trackId: null, youtubeId: null, storagePath: null, cacheKey: null };
}

export function makeLibraryAudioUrl(baseUrl: string, storagePath: string, cacheKey: string | null | undefined): string {
  const url = new URL(baseUrl);
  if (cacheKey) url.searchParams.set("v", cacheKey);
  url.pathname = url.pathname.replace(/\/$/, "") + "/" + storagePath.split("/").map(encodeURIComponent).join("/");
  return url.toString();
}

/** Normalize absolute/relative URLs before comparing a media element's source. */
export function sameMediaSource(current: string | null | undefined, target: string | null | undefined, baseUrl?: string): boolean {
  if (!current || !target) return false;
  try {
    const base = baseUrl ?? (typeof window !== "undefined" ? window.location.href : "https://radio.invalid/");
    return new URL(current, base).href === new URL(target, base).href;
  } catch {
    return current === target;
  }
}

export function mediaPlaybackErrorMessage(code: number | undefined, customTrack: boolean): string {
  if (customTrack && code === 3) {
    return "O navegador não conseguiu decodificar este áudio. O arquivo pode estar danificado ou em formato incompatível; tente reenviá-lo em MP3.";
  }
  if (customTrack) {
    return "Não foi possível carregar esta música da Biblioteca. Verifique a conexão e tente reproduzi-la novamente.";
  }
  return "O link da transmissão não está entregando áudio no momento. Verifique a conexão e tente novamente.";
}
