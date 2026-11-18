const SUPABASE_URL = "https://cirtlwptslnyzymzdurs.supabase.co";
const SUPABASE_KEY = "sb_publishable_gszOA2_-DKhvitsBDrO4aQ_nv3u7Hm8";

export type RadioTrack = {
  id: string;
  title: string;
  storage_path: string;
  created_at: string;
  sort_order?: number;
  section_id?: string | null;
};

export type RadioLibrarySection = { id: string; name: string; sort_order: number; created_at: string };

export type RadioSettings = {
  custom_mode: boolean;
  selected_track_id: string | null;
  jingles_enabled: boolean;
  jingle_interval_minutes: number;
  live_enabled: boolean;
  youtube_video_url: string | null;
  active_jingle_id: string | null;
  active_jingle_started_at: string | null;
  playback_started_at?: string | null;
  playlist_track_ids: string[];
  playlist_enabled: boolean;
  request_author: string | null;
  request_author_track_id: string | null;
  main_text: string;
};

export type RadioJingle = {
  id: string;
  title: string;
  storage_path: string;
  created_at: string;
  enabled: boolean;
};

export type RadioSiteStatus = "lancado" | "vencido";
export type RadioRenewalInfo = { status: RadioSiteStatus; expires_at: string | null; renewal_url: string };

export type RadioDatabaseUsage = {
  database_bytes: number;
  quota_bytes: number;
  used_percent: number;
};

export async function fetchRadioDatabaseUsage(token: string): Promise<RadioDatabaseUsage> {
  const rows = await request<RadioDatabaseUsage[]>(
    "rest/v1/rpc/radio_admin_database_usage",
    { method: "POST", body: JSON.stringify({}) },
    token,
  );
  if (!Array.isArray(rows) || !rows[0]) throw new Error("Não foi possível consultar o uso do banco de dados.");
  return {
    database_bytes: Number(rows[0].database_bytes),
    quota_bytes: Number(rows[0].quota_bytes),
    used_percent: Number(rows[0].used_percent),
  };
}


export async function fetchRadioRenewalInfo(): Promise<RadioRenewalInfo> {
  const rows = await request<RadioRenewalInfo[]>("rest/v1/radio_site_status?select=status,expires_at,renewal_url&id=eq.1");
  return { status: rows[0]?.status === "vencido" ? "vencido" : "lancado", expires_at: rows[0]?.expires_at ?? null, renewal_url: rows[0]?.renewal_url || "https://pay.lowify.com.br/checkout?product_id=VxjFnE" };
}
export async function fetchRadioSiteStatus(): Promise<RadioSiteStatus> {
  return (await fetchRadioRenewalInfo()).status;
}
export async function fetchFakeBugStatus(): Promise<boolean> {
  const rows = await request<Array<{ fake_bug_enabled: boolean }>>("rest/v1/radio_site_status?select=fake_bug_enabled&id=eq.1");
  return rows[0]?.fake_bug_enabled === true;
}
export async function saveFakeBugStatus(enabled: boolean, token: string): Promise<void> {
  await request<Array<{ id: number }>>("rest/v1/radio_site_status?id=eq.1", {
    method: "PATCH", body: JSON.stringify({ fake_bug_enabled: enabled, updated_at: new Date().toISOString() }),
  }, token);
}
export async function saveRadioSiteStatus(status: RadioSiteStatus, token: string): Promise<void> {
  await request<Array<{ id: number }>>("rest/v1/radio_site_status?id=eq.1", {
    method: "PATCH", body: JSON.stringify({ status, updated_at: new Date().toISOString() }),
  }, token);
}
export async function saveRadioRenewalDate(expiresAt: string | null, token: string): Promise<void> {
  await request<Array<{ id: number }>>("rest/v1/radio_site_status?id=eq.1", {
    method: "PATCH", body: JSON.stringify({ expires_at: expiresAt, automation_enabled: true, manual_override: false, updated_at: new Date().toISOString() }),
  }, token);
}

export type RadioSession = {
  access_token: string;
  refresh_token: string;
  user: { id: string; email?: string };
};

const SESSION_KEY = "radio_admin_session";

export function getRadioSession(): RadioSession | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(SESSION_KEY);
    return value ? (JSON.parse(value) as RadioSession) : null;
  } catch {
    return null;
  }
}

export function saveRadioSession(session: RadioSession | null) {
  if (typeof window === "undefined") return;
  if (session) window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else window.localStorage.removeItem(SESSION_KEY);
}

let refreshPromise: Promise<RadioSession | null> | null = null;

async function refreshRadioSession(): Promise<RadioSession | null> {
  const current = getRadioSession();
  if (!current?.refresh_token) return null;
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
        method: "POST",
        headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: current.refresh_token }),
      });
      if (!response.ok) {
        saveRadioSession(null);
        return null;
      }
      const refreshed = await response.json() as RadioSession;
      saveRadioSession({ ...refreshed, user: refreshed.user || current.user });
      return { ...refreshed, user: refreshed.user || current.user };
    })().finally(() => { refreshPromise = null; });
  }
  return refreshPromise;
}

function isRadioAccessTokenExpiringSoon(token: string): boolean {
  try {
    const payloadPart = token.split(".")[1];
    if (!payloadPart) return true;
    const base64 = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const claims = JSON.parse(atob(padded)) as { exp?: number };
    return !Number.isFinite(claims.exp) || Number(claims.exp) * 1000 <= Date.now() + 60_000;
  } catch {
    return true;
  }
}

async function getFreshRadioAccessToken(fallbackToken: string): Promise<string> {
  const current = getRadioSession();
  const activeToken = current?.access_token || fallbackToken;
  if (!isRadioAccessTokenExpiringSoon(activeToken)) return activeToken;
  if (current?.refresh_token) {
    const refreshed = await refreshRadioSession();
    if (refreshed?.access_token) return refreshed.access_token;
  }
  throw new Error("Sua sessão administrativa expirou. Entre novamente no painel.");
}

async function request<T>(path: string, init: RequestInit = {}, token?: string, retry = true): Promise<T> {
  // Não substituir a chave pública por uma sessão salva. Para operações administrativas,
  // sempre usar o access_token mais recente, pois telas abertas podem guardar um JWT antigo.
  const storedSession = getRadioSession();
  const isPublicKey = token === SUPABASE_KEY;
  const activeToken = token && !isPublicKey
    ? (storedSession?.access_token || token)
    : token;
  const response = await fetch(`${SUPABASE_URL}/${path}`, {
    ...init,
    headers: {
      apikey: SUPABASE_KEY,
      ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {}),
      ...(init.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      Prefer: "return=representation",
      ...init.headers,
    },
  });
  if (!response.ok) {
    const detail = await response.text();
    // Gateway do Supabase pode sinalizar JWT expirado com 401 ou no corpo da resposta.
    const expired = response.status === 401 || /PGRST303|JWT expired|token is expired|invalid JWT/i.test(detail);
    if (retry && activeToken && !isPublicKey && expired && (storedSession?.refresh_token || getRadioSession()?.refresh_token)) {
      const refreshed = await refreshRadioSession();
      if (refreshed?.access_token) return request<T>(path, init, refreshed.access_token, false);
      saveRadioSession(null);
      throw new Error("Sua sessão administrativa expirou. Entre novamente no painel.");
    }
    throw new Error(detail || `Erro ${response.status}`);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function signIn(email: string, password: string): Promise<RadioSession> {
  const response = await request<RadioSession>(
    "auth/v1/token?grant_type=password",
    { method: "POST", body: JSON.stringify({ email, password }) },
  );
  saveRadioSession(response);
  return response;
}

export async function fetchRadioState(): Promise<{ settings: RadioSettings; track: RadioTrack | null; playlistTracks: RadioTrack[] }> {
  const settingsRows = await request<RadioSettings[]>(
    "rest/v1/radio_settings?select=custom_mode,selected_track_id,jingles_enabled,jingle_interval_minutes,live_enabled,youtube_video_url,request_author,request_author_track_id,main_text,active_jingle_id,active_jingle_started_at,playback_started_at,playlist_track_ids,playlist_enabled&id=eq.1",
  );
  const settings = settingsRows[0] || { custom_mode: false, selected_track_id: null, jingles_enabled: false, jingle_interval_minutes: 15, live_enabled: false, youtube_video_url: null, active_jingle_id: null, active_jingle_started_at: null, playback_started_at: null, request_author: null, request_author_track_id: null, main_text: "AO VIVO", playlist_track_ids: [], playlist_enabled: false };
  let track: RadioTrack | null = null;
  if (settings.selected_track_id) {
    const tracks = await request<RadioTrack[]>(
      `rest/v1/radio_tracks?select=id,title,storage_path,created_at&id=eq.${settings.selected_track_id}`,
    );
    track = tracks[0] || null;
  }
  const playlistIds = Array.isArray(settings.playlist_track_ids) ? settings.playlist_track_ids : [];
  let playlistTracks: RadioTrack[] = [];
  if (playlistIds.length) {
    const rows = await request<RadioTrack[]>(
      `rest/v1/radio_tracks?select=id,title,storage_path,created_at&id=in.(${playlistIds.join(",")})`,
    );
    const byId = new Map(rows.map((item) => [item.id, item]));
    playlistTracks = playlistIds.map((id) => byId.get(id)).filter((item): item is RadioTrack => Boolean(item));
  }
  return { settings, track, playlistTracks };
}

export async function fetchTracks(token: string): Promise<RadioTrack[]> {
  return request<RadioTrack[]>("rest/v1/radio_tracks?select=id,title,storage_path,created_at,sort_order,section_id&order=sort_order.asc,created_at.desc", {}, token);
}

export async function fetchRadioLibrarySections(token: string): Promise<RadioLibrarySection[]> {
  return request<RadioLibrarySection[]>("rest/v1/radio_library_sections?select=id,name,sort_order,created_at&order=sort_order.asc,name.asc", {}, token);
}

export async function createRadioLibrarySection(name: string, token: string): Promise<RadioLibrarySection> {
  const sections = await fetchRadioLibrarySections(token);
  const rows = await request<RadioLibrarySection[]>("rest/v1/radio_library_sections", {
    method: "POST",
    body: JSON.stringify({ name: name.trim(), sort_order: sections.length + 1 }),
  }, token);
  if (!rows[0]) throw new Error("Não foi possível criar a seção.");
  return rows[0];
}

export async function renameRadioLibrarySection(id: string, name: string, token: string): Promise<RadioLibrarySection> {
  const rows = await request<RadioLibrarySection[]>(`rest/v1/radio_library_sections?id=eq.${id}`, {
    method: "PATCH",
    body: JSON.stringify({ name: name.trim() }),
  }, token);
  if (!rows[0]) throw new Error("Não foi possível renomear a seção.");
  return rows[0];
}

export async function reorderRadioLibrarySections(sections: RadioLibrarySection[], token: string): Promise<void> {
  await Promise.all(sections.map((section, index) => request(`rest/v1/radio_library_sections?id=eq.${section.id}`, {
    method: "PATCH",
    body: JSON.stringify({ sort_order: index + 1 }),
  }, token)));
}

export async function deleteRadioLibrarySection(id: string, token: string): Promise<void> {
  await request(`rest/v1/radio_library_sections?id=eq.${id}`, { method: "DELETE" }, token);
}

export async function moveTrackToSection(trackId: string, sectionId: string | null, token: string): Promise<void> {
  await request(`rest/v1/radio_tracks?id=eq.${trackId}`, {
    method: "PATCH",
    body: JSON.stringify({ section_id: sectionId }),
  }, token);
}

export async function renameTrack(trackId: string, title: string, token: string): Promise<RadioTrack> {
  const rows = await request<RadioTrack[]>(`rest/v1/radio_tracks?id=eq.${trackId}`, {
    method: "PATCH",
    body: JSON.stringify({ title: title.trim() }),
  }, token);
  if (!rows[0]) throw new Error("Não foi possível atualizar o título da música.");
  return rows[0];
}

export async function renameJingle(jingleId: string, title: string, token: string): Promise<RadioJingle> {
  const rows = await request<RadioJingle[]>(`rest/v1/radio_jingles?id=eq.${jingleId}`, {
    method: "PATCH",
    body: JSON.stringify({ title: title.trim() }),
  }, token);
  if (!rows[0]) throw new Error("Não foi possível atualizar o título da vinheta.");
  return rows[0];
}

export async function setJingleEnabled(jingleId: string, enabled: boolean, token: string): Promise<RadioJingle> {
  const rows = await request<RadioJingle[]>(`rest/v1/radio_jingles?id=eq.${jingleId}`, {
    method: "PATCH", body: JSON.stringify({ enabled }),
  }, token);
  if (!rows[0]) throw new Error("Não foi possível atualizar o estado da vinheta.");
  return rows[0];
}

export async function saveTrackOrder(tracks: RadioTrack[], token: string): Promise<void> {
  for (let index = 0; index < tracks.length; index++) {
    const track = tracks[index]!;
    await request(`rest/v1/radio_tracks?id=eq.${track.id}`, {
      method: "PATCH",
      body: JSON.stringify({ sort_order: index + 1 }),
    }, token);
  }
}

function radioAudioMimeType(file: File): string {
  const extension = file.name.split(".").pop()?.toLowerCase() || "";
  const allowed = new Set(["audio/mpeg", "audio/mp3", "audio/ogg", "audio/wav", "audio/x-m4a", "audio/aac", "audio/mp4", "audio/webm"]);
  const byExtension: Record<string, string> = {
    mp3: "audio/mpeg",
    m4a: "audio/x-m4a",
    aac: "audio/aac",
    wav: "audio/wav",
    ogg: "audio/ogg",
    oga: "audio/ogg",
    opus: "audio/ogg",
    webm: "audio/webm",
  };
  const detected = file.type.toLowerCase();
  if (allowed.has(detected)) return detected;
  const fallback = byExtension[extension];
  if (fallback) return fallback;
  throw new Error("Formato de áudio não suportado. Envie MP3, M4A, AAC, WAV, OGG ou WEBM.");
}

export async function uploadTrack(file: File, title: string, token: string, userId: string): Promise<RadioTrack> {
  if (file.size > 500 * 1024 * 1024) throw new Error("O áudio deve ter no máximo 500 MB.");
  const contentType = radioAudioMimeType(file);
  const accessToken = await getFreshRadioAccessToken(token);
  const safeName = file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "audio";
  const path = `${crypto.randomUUID()}-${safeName}`;
  const objectUrl = `${SUPABASE_URL}/storage/v1/object/radio-audio/${path.split("/").map(encodeURIComponent).join("/")}`;
  const upload = await fetch(objectUrl, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${accessToken}`, "Content-Type": contentType, "x-upsert": "false" },
    body: file,
  });
  if (!upload.ok) throw new Error(await upload.text() || "Falha ao enviar áudio.");
  try {
    const rows = await request<RadioTrack[]>("rest/v1/radio_tracks", {
      method: "POST",
      body: JSON.stringify({ title: title.trim() || file.name, storage_path: path, created_by: userId }),
    }, accessToken);
    if (!rows[0]) throw new Error("O áudio foi enviado, mas não foi possível cadastrar a faixa.");
    return rows[0];
  } catch (error) {
    await fetch(objectUrl, {
      method: "DELETE",
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${accessToken}` },
    }).catch(() => {});
    throw error;
  }
}


export async function fetchJingles(token?: string): Promise<RadioJingle[]> {
  const rows = await request<RadioJingle[]>("rest/v1/radio_jingles?select=id,title,storage_path,created_at,enabled&order=created_at.desc", {}, token);
  return Array.isArray(rows) ? rows.filter((item) => item && typeof item.id === "string" && typeof item.storage_path === "string") : [];
}

export async function uploadJingle(file: File, title: string, token: string, userId: string): Promise<RadioJingle> {
  const safeName = file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "vinheta";
  if (file.size > 500 * 1024 * 1024) throw new Error("A vinheta deve ter no máximo 500 MB.");
  const contentType = radioAudioMimeType(file);
  const path = `jingles/${crypto.randomUUID()}-${safeName}`;
  const url = `${SUPABASE_URL}/storage/v1/object/radio-audio/${path.split("/").map(encodeURIComponent).join("/")}`;
  const expiredTokenError = (detail: string) => /"exp".*timestamp check failed|exp.*claim|JWT expired|token is expired/i.test(detail);
  const sendUpload = (accessToken: string) => fetch(url, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${accessToken}`, "Content-Type": contentType, "x-upsert": "false" },
    body: file,
  });

  // Renova a sessão antes do upload para evitar tokens administrativos expirados.
  const renewed = await refreshRadioSession();
  let activeToken = renewed?.access_token || getRadioSession()?.access_token || token;
  let upload = await sendUpload(activeToken);
  if (!upload.ok) {
    let detail = await upload.text();
    if (expiredTokenError(detail)) {
      const retrySession = await refreshRadioSession();
      if (retrySession?.access_token) {
        activeToken = retrySession.access_token;
        upload = await sendUpload(activeToken);
        if (!upload.ok) detail = await upload.text();
        else detail = "";
      }
    }
    if (!upload.ok) {
      if (expiredTokenError(detail)) throw new Error("Sua sessão administrativa expirou. Saia do painel, entre novamente e tente enviar a vinheta.");
      throw new Error(detail || "Falha ao enviar vinheta.");
    }
  }
  const rows = await request<RadioJingle[]>("rest/v1/radio_jingles", {
    method: "POST",
    body: JSON.stringify({ title: title.trim() || file.name, storage_path: path, created_by: userId }),
  }, activeToken);
  return rows[0]!;
}

export async function deleteJingle(jingle: RadioJingle, token: string): Promise<void> {
  const storagePath = `${SUPABASE_URL}/storage/v1/object/radio-audio/${jingle.storage_path.split("/").map(encodeURIComponent).join("/")}`;
  const isExpiredTokenError = (detail: string) => /"exp".*timestamp check failed|exp.*claim|JWT expired|token is expired/i.test(detail);
  const removeStorageObject = (accessToken: string) => fetch(storagePath, {
    method: "DELETE",
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${accessToken}` },
  });

  // O upload usa token do Supabase que expira; renovar antes de excluir evita
  // que o Storage retorne 403 por uma sessão administrativa antiga.
  const renewed = await refreshRadioSession();
  let activeToken = renewed?.access_token || getRadioSession()?.access_token || token;
  let storageResponse = await removeStorageObject(activeToken);
  if (!storageResponse.ok && storageResponse.status !== 404) {
    const detail = await storageResponse.text();
    if ((storageResponse.status === 401 || storageResponse.status === 403) && isExpiredTokenError(detail)) {
      const retrySession = await refreshRadioSession();
      if (!retrySession?.access_token) {
        throw new Error("Sua sessão administrativa expirou. Saia do painel, entre novamente e tente apagar a vinheta.");
      }
      activeToken = retrySession.access_token;
      storageResponse = await removeStorageObject(activeToken);
      if (!storageResponse.ok && storageResponse.status !== 404) {
        const retryDetail = await storageResponse.text();
        throw new Error(isExpiredTokenError(retryDetail)
          ? "Sua sessão administrativa expirou novamente. Entre no painel e tente apagar a vinheta."
          : retryDetail || "Não foi possível excluir o arquivo da vinheta.");
      }
    } else {
      throw new Error(detail || "Não foi possível excluir o arquivo da vinheta.");
    }
  }
  await request(`rest/v1/radio_jingles?id=eq.${jingle.id}`, { method: "DELETE" }, activeToken);
}

export function radioAppDownloadUrl(): string {
  return `${trackUrl("radio-assembleia.apk")}?download=Radio-Assembleia-de-Deus-Tucuma.apk`;
}

export async function deleteRadioApp(token: string): Promise<void> {
  const refreshed = await refreshRadioSession();
  const activeToken = refreshed?.access_token || getRadioSession()?.access_token || token;
  const currentSession = getRadioSession();
  if (!currentSession?.user?.id || !(await isRadioAdmin(currentSession.user.id, activeToken))) {
    throw new Error("Somente administradores podem excluir o aplicativo.");
  }
  const response = await fetch(`${SUPABASE_URL}/storage/v1/object/radio-audio/radio-assembleia.apk`, {
    method: "DELETE",
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${activeToken}` },
  });
  if (!response.ok && response.status !== 404) {
    throw new Error(await response.text() || "Não foi possível excluir o APK salvo.");
  }
}

export async function uploadRadioApp(file: File, token: string): Promise<string> {
  if (!/\.apk$/i.test(file.name)) throw new Error("Selecione um arquivo APK válido.");
  if (file.size > 100 * 1024 * 1024) throw new Error("O APK deve ter no máximo 100 MB.");

  // Prefer a freshly refreshed Supabase access token. The admin screen can remain
  // open long enough for its original JWT to expire before an APK upload starts.
  const refreshed = await refreshRadioSession();
  let activeToken = refreshed?.access_token || getRadioSession()?.access_token || token;
  const currentSession = getRadioSession();
  if (!currentSession?.user?.id || !(await isRadioAdmin(currentSession.user.id, activeToken))) {
    throw new Error("Somente administradores podem publicar ou substituir o aplicativo.");
  }

  const upload = (accessToken: string) => fetch(`${SUPABASE_URL}/storage/v1/object/radio-audio/radio-assembleia.apk`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/octet-stream",
    },
    body: file,
  });

  let response = await upload(activeToken);
  if (!response.ok) {
    const detail = await response.text();
    if (response.status === 401 || (response.status === 403 && /exp.*claim|timestamp check failed|jwt.*expired/i.test(detail))) {
      const renewed = await refreshRadioSession();
      if (renewed?.access_token) {
        activeToken = renewed.access_token;
        response = await upload(activeToken);
      } else {
        throw new Error("Sua sessão administrativa expirou. Entre novamente no painel e envie o APK outra vez.");
      }
    } else {
      throw new Error(detail || "Não foi possível publicar o APK.");
    }
  }
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(/exp.*claim|timestamp check failed|jwt.*expired/i.test(detail)
      ? "A sessão administrativa expirou durante o envio. Entre novamente no painel e tente outra vez."
      : detail || "Não foi possível publicar o APK.");
  }
  return radioAppDownloadUrl();
}

export function trackUrl(path: string): string {
  return `${SUPABASE_URL}/storage/v1/object/public/radio-audio/${path.split("/").map(encodeURIComponent).join("/")}`;
}

export async function advanceRadioPlaylist(expectedTrackId: string): Promise<boolean> {
  return request<boolean>("rest/v1/rpc/advance_radio_playlist", {
    method: "POST",
    body: JSON.stringify({ p_expected_track_id: expectedTrackId }),
  });
}

export async function updateRadioSettings(
  values: Partial<RadioSettings>,
  token: string,
): Promise<void> {
  await request("rest/v1/radio_settings?id=eq.1", {
    method: "PATCH",
    body: JSON.stringify({ ...values, updated_at: new Date().toISOString() }),
  }, token);
}

export async function deleteTrack(track: RadioTrack, token: string): Promise<void> {
  const storagePath = `${SUPABASE_URL}/storage/v1/object/radio-audio/${track.storage_path.split("/").map(encodeURIComponent).join("/")}`;
  const isExpiredTokenError = (detail: string) => /"exp".*timestamp check failed|exp.*claim|JWT expired|token is expired/i.test(detail);
  const removeStorageObject = (accessToken: string) => fetch(storagePath, {
    method: "DELETE",
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${accessToken}` },
  });

  // Atualiza a sessão antes da exclusão, pois o painel pode ficar aberto até o JWT vencer.
  const renewed = await refreshRadioSession();
  let activeToken = renewed?.access_token || getRadioSession()?.access_token || token;
  let storageResponse = await removeStorageObject(activeToken);

  if (!storageResponse.ok && storageResponse.status !== 404) {
    const detail = await storageResponse.text();
    if ((storageResponse.status === 401 || storageResponse.status === 403) && isExpiredTokenError(detail)) {
      const retrySession = await refreshRadioSession();
      if (!retrySession?.access_token) {
        throw new Error("Sua sessão administrativa expirou. Entre novamente no painel e tente apagar o áudio.");
      }
      activeToken = retrySession.access_token;
      storageResponse = await removeStorageObject(activeToken);
      if (!storageResponse.ok && storageResponse.status !== 404) {
        const retryDetail = await storageResponse.text();
        throw new Error(isExpiredTokenError(retryDetail)
          ? "Sua sessão administrativa expirou novamente. Entre no painel e tente apagar o áudio."
          : retryDetail || "Não foi possível excluir o arquivo de áudio.");
      }
    } else {
      throw new Error(detail || "Não foi possível excluir o arquivo de áudio.");
    }
  }

  await request(`rest/v1/radio_tracks?id=eq.${track.id}`, { method: "DELETE" }, activeToken);
}


export async function requestLiveKitToken(role: "broadcaster" | "listener", accessToken?: string): Promise<{ serverUrl: string; token: string; roomName?: string }> {
  let response: Response;
  try {
    response = await fetch(`${SUPABASE_URL}/functions/v1/livekit-token`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${accessToken || SUPABASE_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
  } catch {
    throw new Error("Não foi possível alcançar o Supabase. Verifique sua conexão com a internet e tente novamente.");
  }
  const payload = await response.json().catch(async () => ({ error: await response.text().catch(() => "") })) as { error?: string; message?: string; serverUrl?: string; token?: string; roomName?: string };
  if (!response.ok) {
    const detail = payload.error || payload.message;
    if (response.status === 503) throw new Error(detail || "LiveKit não configurado. Confira os três secrets no Supabase.");
    if (response.status === 401) throw new Error("Sua sessão administrativa expirou. Saia do painel e entre novamente.");
    if (response.status === 403) throw new Error(detail || "Esta conta não tem permissão para transmitir.");
    throw new Error(detail || `Falha ao preparar a transmissão (HTTP ${response.status}).`);
  }
  if (!payload.serverUrl || !payload.token) throw new Error("O servidor não retornou as credenciais de transmissão. Confira a configuração do LiveKit.");
  return payload as { serverUrl: string; token: string; roomName?: string };
}


export type MusicRequest = {
  id: string;
  person_name: string;
  song_name: string;
  message: string;
  created_at: string;
  is_read: boolean;
};

export async function submitMusicRequest(personName: string, songName: string, message = ""): Promise<void> {
  // Public submissions must not inherit an administrator's stale token from localStorage.
  let response: Response;
  try {
    response = await fetch(`${SUPABASE_URL}/rest/v1/radio_music_requests`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        person_name: personName.trim(),
        song_name: songName.trim(),
        message: message.trim(),
      }),
    });
  } catch {
    throw new Error("Sem conexão com o servidor. Verifique a internet e tente novamente.");
  }
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error("Supabase rejeitou o pedido de música:", response.status, detail);
    if (response.status === 401 || response.status === 403) {
      throw new Error("O servidor bloqueou o pedido. A configuração de acesso aos pedidos precisa ser corrigida.");
    }
    throw new Error(`Não foi possível salvar o pedido (HTTP ${response.status}). Tente novamente.`);
  }
}

export async function fetchMusicRequests(token: string): Promise<MusicRequest[]> {
  return request<MusicRequest[]>("rest/v1/radio_music_requests?select=id,person_name,song_name,message,created_at,is_read&order=created_at.desc", {}, token);
}

export async function markMusicRequestRead(id: string, isRead: boolean, token: string): Promise<void> {
  await request(`rest/v1/radio_music_requests?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ is_read: isRead }),
  }, token);
}

export async function deleteMusicRequest(id: string, token: string): Promise<void> {
  await request(`rest/v1/radio_music_requests?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }, token);
}


export type RadioSponsor = {
  id: string;
  name: string;
  image_path: string;
  link_url: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
};

export async function fetchSponsors(): Promise<RadioSponsor[]> {
  // Leitura pública isolada da sessão de administrador para evitar JWT expirado no navegador.
  const rows = await request<RadioSponsor[]>(
    "rest/v1/radio_sponsors?select=id,name,image_path,link_url,is_active,sort_order,created_at&is_active=eq.true&order=sort_order.asc,created_at.desc",
    {},
    SUPABASE_KEY,
  );
  return Array.isArray(rows) ? rows.filter((item) => item.is_active && item.image_path) : [];
}

export async function fetchAdminSponsors(token: string): Promise<RadioSponsor[]> {
  return request<RadioSponsor[]>("rest/v1/radio_sponsors?select=id,name,image_path,link_url,is_active,sort_order,created_at&order=sort_order.asc,created_at.desc", {}, token);
}

export async function uploadSponsor(file: File, name: string, linkUrl: string, token: string, userId: string): Promise<RadioSponsor> {
  const accessToken = await getFreshRadioAccessToken(token);
  const safeName = file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "banner";
  const extension = safeName.split(".").pop()?.toLowerCase() || "";
  const imageMimeByExtension: Record<string, string> = {
    jpg: "image/jpeg", jpeg: "image/jpeg", jpe: "image/jpeg", jfif: "image/jpeg", pjpeg: "image/jpeg", pjp: "image/jpeg",
    png: "image/png", gif: "image/gif", webp: "image/webp", avif: "image/avif", bmp: "image/bmp",
    svg: "image/svg+xml", tif: "image/tiff", tiff: "image/tiff", ico: "image/x-icon",
    heic: "image/heic", heif: "image/heif",
  };
  const contentType = file.type.startsWith("image/") ? file.type : imageMimeByExtension[extension];
  if (!contentType) throw new Error("Não consegui identificar o formato desta imagem. Tente salvar em JPG, PNG ou WEBP.");
  const path = `sponsors/${crypto.randomUUID()}-${safeName}`;
  const upload = await fetch(`${SUPABASE_URL}/storage/v1/object/radio-audio/${path.split("/").map(encodeURIComponent).join("/")}`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${accessToken}`, "Content-Type": contentType, "x-upsert": "false" },
    body: file,
  });
  if (!upload.ok) throw new Error(await upload.text() || "Falha ao enviar o banner.");
  try {
    const rows = await request<RadioSponsor[]>("rest/v1/radio_sponsors", {
      method: "POST",
      body: JSON.stringify({ name: name.trim(), image_path: path, link_url: linkUrl.trim() || null, created_by: userId }),
    }, accessToken);
    if (!rows[0]) throw new Error("O banner foi enviado, mas não foi possível cadastrar os dados.");
    return rows[0];
  } catch (error) {
    await fetch(`${SUPABASE_URL}/storage/v1/object/radio-audio/${path.split("/").map(encodeURIComponent).join("/")}`, { method: "DELETE", headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${accessToken}` } }).catch(() => {});
    throw error;
  }
}

export async function deleteSponsor(sponsor: RadioSponsor, token: string): Promise<void> {
  const accessToken = await getFreshRadioAccessToken(token);
  await request(`rest/v1/radio_sponsors?id=eq.${encodeURIComponent(sponsor.id)}`, { method: "DELETE" }, accessToken);
  const response = await fetch(`${SUPABASE_URL}/storage/v1/object/radio-audio/${sponsor.image_path.split("/").map(encodeURIComponent).join("/")}`, {
    method: "DELETE", headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${accessToken}` },
  });
  if (!response.ok && response.status !== 404) throw new Error("Patrocinador removido, mas não foi possível apagar o arquivo de imagem.");
}


export type RadioUpdate = {
  id: string;
  title: string;
  description: string;
  image_path: string;
  link_url: string | null;
  is_active: boolean;
  created_at: string;
};

export async function fetchRadioUpdates(): Promise<RadioUpdate[]> {
  // Novidades também devem ser públicas, mesmo se houver uma sessão administrativa antiga salva.
  const rows = await request<RadioUpdate[]>(
    "rest/v1/radio_updates?select=id,title,description,image_path,link_url,is_active,created_at&is_active=eq.true&order=created_at.desc",
    {},
    SUPABASE_KEY,
  );
  return Array.isArray(rows) ? rows.filter((item) => item.is_active && item.image_path) : [];
}

export async function fetchAdminRadioUpdates(token: string): Promise<RadioUpdate[]> {
  return request<RadioUpdate[]>("rest/v1/radio_updates?select=id,title,description,image_path,link_url,is_active,created_at&order=created_at.desc", {}, token);
}

export async function uploadRadioUpdate(file: File, title: string, description: string, linkUrl: string, token: string, userId: string): Promise<RadioUpdate> {
  const accessToken = await getFreshRadioAccessToken(token);
  const safeName = file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "novidade";
  const extension = safeName.split(".").pop()?.toLowerCase() || "";
  const imageMimeByExtension: Record<string, string> = {
    jpg: "image/jpeg", jpeg: "image/jpeg", jpe: "image/jpeg", jfif: "image/jpeg", pjpeg: "image/jpeg", pjp: "image/jpeg",
    png: "image/png", gif: "image/gif", webp: "image/webp", avif: "image/avif", bmp: "image/bmp",
    svg: "image/svg+xml", tif: "image/tiff", tiff: "image/tiff", ico: "image/x-icon",
    heic: "image/heic", heif: "image/heif",
  };
  const contentType = file.type.startsWith("image/") ? file.type : imageMimeByExtension[extension];
  if (!contentType) throw new Error("Não consegui identificar o formato desta imagem. Tente salvar em JPG, PNG ou WEBP.");
  const path = `updates/${crypto.randomUUID()}-${safeName}`;
  const upload = await fetch(`${SUPABASE_URL}/storage/v1/object/radio-audio/${path.split("/").map(encodeURIComponent).join("/")}`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${accessToken}`, "Content-Type": contentType, "x-upsert": "false" },
    body: file,
  });
  if (!upload.ok) throw new Error(await upload.text() || "Falha ao enviar a imagem da novidade.");
  try {
    const rows = await request<RadioUpdate[]>("rest/v1/radio_updates", {
      method: "POST",
      body: JSON.stringify({ title: title.trim(), description: description.trim(), image_path: path, link_url: linkUrl.trim() || null, created_by: userId }),
    }, accessToken);
    if (!rows[0]) throw new Error("A imagem foi enviada, mas não foi possível cadastrar a novidade.");
    return rows[0];
  } catch (error) {
    await fetch(`${SUPABASE_URL}/storage/v1/object/radio-audio/${path.split("/").map(encodeURIComponent).join("/")}`, { method: "DELETE", headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${accessToken}` } }).catch(() => {});
    throw error;
  }
}

export async function deleteRadioUpdate(update: RadioUpdate, token: string): Promise<void> {
  const accessToken = await getFreshRadioAccessToken(token);
  await request(`rest/v1/radio_updates?id=eq.${encodeURIComponent(update.id)}`, { method: "DELETE" }, accessToken);
  const response = await fetch(`${SUPABASE_URL}/storage/v1/object/radio-audio/${update.image_path.split("/").map(encodeURIComponent).join("/")}`, {
    method: "DELETE", headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${accessToken}` },
  });
  if (!response.ok && response.status !== 404) throw new Error("Novidade removida, mas não foi possível apagar o arquivo de imagem.");
}


export type RadioManagedUser = {
  id: string;
  email: string;
  role: "admin" | "user";
  created_at?: string;
  last_sign_in_at?: string | null;
  avatar_url?: string | null;
};

export async function fetchRadioUsers(token: string): Promise<RadioManagedUser[]> {
  const accessToken = await getFreshRadioAccessToken(token);
  const response = await fetch(`${SUPABASE_URL}/functions/v1/create-radio-user`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ action: "list" }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Não foi possível carregar os usuários.");
  return Array.isArray(data.users) ? data.users as RadioManagedUser[] : [];
}

export async function updateRadioUserRole(userId: string, role: "admin" | "user", token: string): Promise<void> {
  const accessToken = await getFreshRadioAccessToken(token);
  const response = await fetch(`${SUPABASE_URL}/functions/v1/create-radio-user`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ action: "update-role", userId, role }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Não foi possível alterar a permissão.");
}

export async function deleteRadioUser(userId: string, token: string, deletePassword = ""): Promise<void> {
  const accessToken = await getFreshRadioAccessToken(token);
  const response = await fetch(`${SUPABASE_URL}/functions/v1/create-radio-user`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ action: "delete", userId, deletePassword }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Não foi possível excluir o usuário.");
}

export async function isRadioAdmin(userId: string, token: string): Promise<boolean> {
  const session = getRadioSession();
  if (session?.user.id === userId && session.user.email?.toLowerCase() === "admin@gmail.com") return true;
  const rows = await request<Array<{ user_id: string }>>(
    `rest/v1/radio_admins?select=user_id&user_id=eq.${encodeURIComponent(userId)}`,
    {},
    token,
  );
  return rows.length > 0;
}

export async function createRadioUser(email: string, password: string, role: "admin" | "user", token: string): Promise<RadioManagedUser> {
  const accessToken = await getFreshRadioAccessToken(token);
  const response = await fetch(`${SUPABASE_URL}/functions/v1/create-radio-user`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email: email.trim().toLowerCase(), password, role }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Não foi possível criar o usuário.");
  return data as RadioManagedUser;
}


export type RadioSimulatedListener = { id: string; code: string; created_at: string };

export async function fetchRadioSimulatedListeners(token: string): Promise<RadioSimulatedListener[]> {
  return request<RadioSimulatedListener[]>("rest/v1/radio_simulated_listeners?select=id,code,created_at&order=created_at.asc", {}, token);
}

export async function addRadioSimulatedListener(token: string): Promise<RadioSimulatedListener> {
  const rows = await request<RadioSimulatedListener[]>("rest/v1/radio_simulated_listeners", { method: "POST", body: JSON.stringify({}) }, token);
  if (!rows[0]) throw new Error("Não foi possível adicionar ouvinte.");
  return rows[0];
}

export async function removeRadioSimulatedListener(id: string, token: string): Promise<void> {
  await request(`rest/v1/radio_simulated_listeners?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }, token);
}

export type RadioVisitorPresence = {
  visitor_id: string;
  page_path: string;
  first_seen: string;
  last_seen: string;
};

export async function recordRadioPresence(visitorId: string, pagePath: string): Promise<void> {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/heartbeat_radio_presence`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ p_visitor_id: visitorId, p_page_path: pagePath }),
  });
  if (!response.ok) throw new Error(await response.text() || "Não foi possível registrar presença.");
}

export async function fetchRadioVisitors(token: string): Promise<RadioVisitorPresence[]> {
  const cutoff = new Date(Date.now() - 90_000).toISOString();
  return request<RadioVisitorPresence[]>(
    `rest/v1/radio_presence?select=visitor_id,page_path,first_seen,last_seen&last_seen=gte.${encodeURIComponent(cutoff)}&order=last_seen.desc`,
    {},
    token,
  );
}


export type RadioProgram = {
  id: string;
  time_label: string;
  title: string;
  description: string;
  days: string;
  is_published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export async function fetchRadioPrograms(): Promise<RadioProgram[]> {
  return request<RadioProgram[]>(
    "rest/v1/radio_programs?select=id,time_label,title,description,days,is_published,sort_order,created_at,updated_at&is_published=eq.true&order=sort_order.asc,time_label.asc",
    {}, SUPABASE_KEY,
  );
}

export async function fetchAdminRadioPrograms(token: string): Promise<RadioProgram[]> {
  return request<RadioProgram[]>(
    "rest/v1/radio_programs?select=id,time_label,title,description,days,is_published,sort_order,created_at,updated_at&order=sort_order.asc,time_label.asc",
    {}, token,
  );
}

export async function saveRadioProgram(
  values: { id?: string; time_label: string; title: string; description: string; days: string; is_published: boolean; sort_order: number },
  token: string,
): Promise<RadioProgram> {
  const payload = { ...values, title: values.title.trim(), description: values.description.trim(), days: values.days.trim() || "Todos os dias", updated_at: new Date().toISOString() };
  const rows = await request<RadioProgram[]>(
    values.id ? `rest/v1/radio_programs?id=eq.${encodeURIComponent(values.id)}` : "rest/v1/radio_programs",
    { method: values.id ? "PATCH" : "POST", body: JSON.stringify(payload) },
    token,
  );
  if (!rows[0]) throw new Error("Não foi possível salvar a programação.");
  return rows[0];
}

export async function deleteRadioProgram(id: string, token: string): Promise<void> {
  await request(`rest/v1/radio_programs?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }, token);
}

export type RadioYouTubeVideo = {
  id: string;
  youtube_id: string | null;
  source_url: string | null;
  title: string;
  description: string;
  is_published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
  video_type?: "youtube" | "upload";
  storage_path?: string | null;
  mime_type?: string | null;
  file_size?: number | null;
};

export function extractYouTubeId(input: string): string | null {
  try {
    const url = new URL(input.trim());
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    let id = "";
    if (host === "youtu.be") id = url.pathname.split("/").filter(Boolean)[0] || "";
    else if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") {
      if (url.pathname === "/watch") id = url.searchParams.get("v") || "";
      else if (/^\/(embed|shorts|live)\//.test(url.pathname)) id = url.pathname.split("/")[2] || "";
    }
    return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export async function fetchYouTubeVideos(): Promise<RadioYouTubeVideo[]> {
  return request<RadioYouTubeVideo[]>(
    "rest/v1/radio_youtube_videos?select=id,youtube_id,source_url,title,description,is_published,sort_order,created_at,updated_at,video_type,storage_path,mime_type,file_size&is_published=eq.true&order=sort_order.asc,created_at.desc",
    {}, SUPABASE_KEY,
  );
}

export async function fetchAdminYouTubeVideos(token: string): Promise<RadioYouTubeVideo[]> {
  return request<RadioYouTubeVideo[]>(
    "rest/v1/radio_youtube_videos?select=id,youtube_id,source_url,title,description,is_published,sort_order,created_at,updated_at,video_type,storage_path,mime_type,file_size&order=sort_order.asc,created_at.desc",
    {}, token,
  );
}

export async function saveYouTubeVideo(
  values: { id?: string; youtube_id: string; source_url: string; title: string; description: string; is_published: boolean; sort_order: number },
  token: string,
): Promise<RadioYouTubeVideo> {
  const payload = { ...values, title: values.title.trim(), description: values.description.trim(), updated_at: new Date().toISOString() };
  const rows = await request<RadioYouTubeVideo[]>(
    values.id ? `rest/v1/radio_youtube_videos?id=eq.${encodeURIComponent(values.id)}` : "rest/v1/radio_youtube_videos",
    { method: values.id ? "PATCH" : "POST", body: JSON.stringify(payload) },
    token,
  );
  if (!rows[0]) throw new Error("Não foi possível salvar o vídeo.");
  return rows[0];
}

export async function uploadRadioVideo(file: File, title: string, description: string, sortOrder: number, token: string): Promise<RadioYouTubeVideo> {
  const accessToken = await getFreshRadioAccessToken(token);
  if (!file.type.startsWith("video/")) throw new Error("Selecione um arquivo de vídeo válido.");
  if (file.size > 500 * 1024 * 1024) throw new Error("O vídeo deve ter no máximo 500 MB.");
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-") || "video.mp4";
  const path = "videos/" + crypto.randomUUID() + "-" + safeName;
  const encodedPath = path.split("/").map(encodeURIComponent).join("/");
  // Some browsers label MPEG files as video/mpeg, which may be blocked by the
  // storage bucket MIME allowlist. Send the original bytes with a generic type
  // and retain the real filename/extension for playback and download handling.
  const detectedMime = file.type || "application/octet-stream";
  const uploadMime = detectedMime === "video/mpeg" ? "application/octet-stream" : detectedMime;
  const upload = await fetch(SUPABASE_URL + "/storage/v1/object/radio-audio/" + encodedPath, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + accessToken, "Content-Type": uploadMime, "x-upsert": "false" },
    body: file,
  });
  if (!upload.ok) throw new Error(await upload.text() || "Não foi possível enviar o vídeo.");
  try {
    const rows = await request<RadioYouTubeVideo[]>("rest/v1/radio_youtube_videos", {
      method: "POST",
      body: JSON.stringify({ youtube_id: null, source_url: null, title: title.trim(), description: description.trim(), is_published: true, sort_order: sortOrder, video_type: "upload", storage_path: path, mime_type: file.type || "video/mp4", file_size: file.size, updated_at: new Date().toISOString() }),
    }, accessToken);
    if (!rows[0]) throw new Error("Não foi possível registrar o vídeo enviado.");
    return rows[0];
  } catch (error) {
    await fetch(SUPABASE_URL + "/storage/v1/object/radio-audio/" + encodedPath, { method: "DELETE", headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + accessToken } }).catch(() => {});
    throw error;
  }
}

export async function updateRadioVideoMetadata(id: string, title: string, description: string, token: string): Promise<RadioYouTubeVideo> {
  const rows = await request<RadioYouTubeVideo[]>(`rest/v1/radio_youtube_videos?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ title: title.trim(), description: description.trim(), updated_at: new Date().toISOString() }),
  }, token);
  if (!rows[0]) throw new Error("Não foi possível atualizar os dados do vídeo.");
  return rows[0];
}

export function radioVideoUrl(path: string): string {
  return SUPABASE_URL + "/storage/v1/object/public/radio-audio/" + path.split("/").map(encodeURIComponent).join("/");
}

export async function deleteYouTubeVideo(video: RadioYouTubeVideo, token: string): Promise<void> {
  const accessToken = await getFreshRadioAccessToken(token);
  await request("rest/v1/radio_youtube_videos?id=eq." + encodeURIComponent(video.id), { method: "DELETE" }, accessToken);
  if (video.video_type === "upload" && video.storage_path) {
    const path = video.storage_path.split("/").map(encodeURIComponent).join("/");
    const response = await fetch(SUPABASE_URL + "/storage/v1/object/radio-audio/" + path, { method: "DELETE", headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + accessToken } });
    if (!response.ok && response.status !== 404) throw new Error("Vídeo removido da lista, mas não foi possível apagar o arquivo.");
  }
}

export async function saveYouTubeVideoOrder(videos: RadioYouTubeVideo[], token: string): Promise<void> {
  for (let index = 0; index < videos.length; index++) {
    await request(`rest/v1/radio_youtube_videos?id=eq.${encodeURIComponent(videos[index]!.id)}`, {
      method: "PATCH", body: JSON.stringify({ sort_order: index + 1, updated_at: new Date().toISOString() }),
    }, token);
  }
}
