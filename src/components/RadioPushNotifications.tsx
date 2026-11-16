import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Bell, Send, RefreshCw, Smartphone, CheckCircle2 } from "lucide-react";

const PUSH_URL = "https://cirtlwptslnyzymzdurs.supabase.co/functions/v1/radio-push";
const PUSH_ANON_KEY = "sb_publishable_gszOA2_-DKhvitsBDrO4aQ_nv3u7Hm8";

async function pushRequest(payload: Record<string, unknown>, token?: string) {
  const response = await fetch(PUSH_URL, {
    method: "POST",
    headers: {
      apikey: PUSH_ANON_KEY,
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Não foi possível acessar o serviço de notificações.");
  return data;
}

function decodeKey(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  const raw = atob(padded);
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}

export function PushNotificationOptIn() {
  const [visible, setVisible] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (typeof window === "undefined" || window.location.pathname.startsWith("/admin")) return;
    let active = true;
    const setup = async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return;
      try {
        await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        const registration = await navigator.serviceWorker.ready;
        if (!registration.pushManager) return;
        const current = await registration.pushManager.getSubscription();
        if (!active) return;
        setSubscribed(Boolean(current));
        let dismissed = false;
        try { dismissed = localStorage.getItem("radio-push-dismissed") === "1"; } catch {}
        setVisible(!current && Notification.permission !== "denied" && !dismissed);
      } catch (e) {
        console.warn("[radio-push] Não foi possível preparar notificações:", e);
      }
    };
    void setup();
    return () => { active = false; };
  }, []);

  const enable = async () => {
    setBusy(true);
    setError("");
    try {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        throw new Error("Este navegador não oferece suporte a notificações push.");
      }
      const permission = await Notification.requestPermission();
      if (permission !== "granted") throw new Error("Permissão de notificações não concedida.");
      // Aguarda o Service Worker ficar ativo antes de solicitar a inscrição push.
      await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      const registration = await navigator.serviceWorker.ready;
      if (!registration.pushManager) {
        throw new Error("Este navegador não oferece suporte ao serviço de notificações push.");
      }

      const { publicKey } = await pushRequest({ action: "publicKey" });
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        try {
          subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: decodeKey(publicKey),
          });
        } catch (subscribeError) {
          const message = subscribeError instanceof Error ? subscribeError.message : "";
          const braveNavigator = navigator as Navigator & {
            brave?: { isBrave?: () => Promise<boolean> };
          };
          let isBrave = Boolean(braveNavigator.brave);
          try {
            if (braveNavigator.brave?.isBrave) isBrave = await braveNavigator.brave.isBrave();
          } catch {
            // Se a detecção falhar, mantém o resultado disponível.
          }
          if (/push service|registration failed|service unavailable/i.test(message)) {
            if (isBrave) {
              throw new Error("O Brave está bloqueando o serviço de notificações push. Abra brave://settings/privacy, ative “Use Google services for push messaging”, reinicie o Brave e tente ativar as notificações novamente. Depois, confira se as notificações deste site estão como “Permitir” nas configurações do site.");
            }
            throw new Error("O serviço de notificações deste navegador não respondeu. Verifique sua conexão, desative VPN/bloqueadores que possam impedir o serviço push e tente novamente. Em alguns navegadores ou modos privados, notificações push não estão disponíveis.");
          }
          throw subscribeError;
        }
      }
      await pushRequest({ action: "subscribe", subscription: subscription.toJSON() });
      setSubscribed(true);
      setVisible(false);
      try { localStorage.removeItem("radio-push-dismissed"); } catch {}
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível ativar as notificações.");
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    setBusy(true);
    setError("");
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await pushRequest({ action: "unsubscribe", endpoint: subscription.endpoint });
        await subscription.unsubscribe();
      }
      setSubscribed(false);
      setVisible(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível cancelar a inscrição.");
    } finally {
      setBusy(false);
    }
  };

  if (subscribed) return (
    <div className="fixed bottom-24 left-3 z-[70] flex max-w-[calc(100vw-1.5rem)] items-center gap-3 rounded-2xl border bg-card/95 p-3 text-card-foreground shadow-xl backdrop-blur sm:bottom-5 sm:left-5">
      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
      <span className="text-xs font-semibold">Notificações ativadas</span>
      <button type="button" onClick={() => void disable()} disabled={busy} className="text-xs font-bold text-muted-foreground underline underline-offset-2 disabled:opacity-50">{busy ? "Aguarde..." : "Desativar"}</button>
    </div>
  );

  if (!visible) return null;
  return (
    <aside className="fixed bottom-24 left-3 z-[70] w-[min(360px,calc(100vw-1.5rem))] rounded-2xl border bg-card p-4 text-card-foreground shadow-2xl sm:bottom-5 sm:left-5" aria-label="Ativar notificações da rádio">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Bell className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1"><p className="font-extrabold">Receba novidades da rádio</p><p className="mt-1 text-xs leading-5 text-muted-foreground">Ative as notificações para receber avisos diretamente neste dispositivo, mesmo quando não estiver com o site aberto.</p></div>
        <button type="button" aria-label="Agora não" onClick={() => { setVisible(false); try { localStorage.setItem("radio-push-dismissed", "1"); } catch {} }} className="rounded-lg px-2 text-lg leading-none text-muted-foreground hover:bg-muted">×</button>
      </div>
      {error && <p role="alert" className="mt-3 text-xs text-destructive">{error}</p>}
      <button type="button" onClick={() => void enable()} disabled={busy} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground disabled:opacity-60"><Bell className="h-4 w-4" />{busy ? "Ativando..." : "Ativar notificações"}</button>
    </aside>
  );
}

type PushHistory = { id: string; title: string; body: string; target_url: string; sent_count: number; failed_count: number; created_at: string };

export function RadioPushAdmin({ accessToken }: { accessToken: string }) {
  const [subscribers, setSubscribers] = useState(0);
  const [history, setHistory] = useState<PushHistory[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [url, setUrl] = useState("/");
  const [image, setImage] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const result = await pushRequest({ action: "stats" }, accessToken);
      setSubscribers(Number(result.subscribers || 0));
      setHistory(result.history || []);
    } catch (e) {
      setFeedback(e instanceof Error ? e.message : "Não foi possível carregar as notificações.");
    } finally { setLoading(false); }
  }, [accessToken]);

  useEffect(() => { void refresh(); }, [refresh]);

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!subscribers) { setFeedback("Ainda não há dispositivos inscritos."); return; }
    setSending(true);
    setFeedback("");
    try {
      const result = await pushRequest({ action: "send", title, body, url, image }, accessToken);
      setFeedback(`Envio concluído: ${result.sent} dispositivo(s) receberam a notificação; ${result.failed} falharam.`);
      setTitle(""); setBody(""); setUrl("/"); setImage("");
      await refresh();
    } catch (e) {
      setFeedback(e instanceof Error ? e.message : "Não foi possível enviar a notificação.");
    } finally { setSending(false); }
  };

  return (
    <section className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-[#071438] via-[#12316b] to-[#1457a6] p-6 text-white md:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/70">Comunicação com os ouvintes</p>
        <h2 className="mt-2 text-3xl font-extrabold">Notificações push</h2>
        <p className="mt-2 max-w-2xl text-sm text-white/80">Envie avisos para qualquer pessoa que autorizou receber notificações neste dispositivo, mesmo quando o site estiver fechado.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <article className="rounded-2xl border bg-card p-5"><div className="flex items-center gap-2 text-sm text-muted-foreground"><Smartphone className="h-4 w-4 text-primary" /> Dispositivos inscritos</div><p className="mt-2 text-4xl font-extrabold text-primary">{subscribers}</p><p className="mt-1 text-xs text-muted-foreground">Pessoas que aceitaram receber avisos</p></article>
        <article className="flex items-center justify-between rounded-2xl border bg-card p-5"><div><p className="text-sm text-muted-foreground">Histórico</p><p className="mt-2 text-2xl font-extrabold">{history.length} envio(s)</p></div><button type="button" onClick={() => void refresh()} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-bold disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Atualizar</button></article>
      </div>
      <form onSubmit={send} className="rounded-2xl border bg-card p-5 md:p-7">
        <div className="mb-5 flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Send className="h-5 w-5" /></span><div><h3 className="text-lg font-extrabold">Criar notificação</h3><p className="text-sm text-muted-foreground">O envio será feito para todos os dispositivos inscritos.</p></div></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold sm:col-span-2">Título<input required maxLength={100} value={title} onChange={e => setTitle(e.target.value)} placeholder="Ex.: Estamos ao vivo!" className="mt-2 w-full rounded-xl border bg-background px-4 py-3 font-normal" /></label>
          <label className="text-sm font-semibold sm:col-span-2">Mensagem<textarea required maxLength={300} rows={3} value={body} onChange={e => setBody(e.target.value)} placeholder="Escreva o aviso que aparecerá no dispositivo..." className="mt-2 w-full resize-y rounded-xl border bg-background px-4 py-3 font-normal" /></label>
          <label className="text-sm font-semibold">Link ao tocar<input value={url} onChange={e => setUrl(e.target.value)} placeholder="/" className="mt-2 w-full rounded-xl border bg-background px-4 py-3 font-normal" /></label>
          <label className="text-sm font-semibold">Imagem (opcional)<input type="url" value={image} onChange={e => setImage(e.target.value)} placeholder="https://..." className="mt-2 w-full rounded-xl border bg-background px-4 py-3 font-normal" /></label>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">O navegador pode agrupar ou atrasar avisos conforme as configurações do dispositivo.</p>
        {feedback && <p role="status" className="mt-4 rounded-xl border bg-muted/50 p-3 text-sm">{feedback}</p>}
        <button type="submit" disabled={sending || subscribers === 0} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground disabled:opacity-50"><Send className="h-4 w-4" />{sending ? "Enviando..." : `Enviar para ${subscribers} dispositivo(s)`}</button>
      </form>
      <section className="rounded-2xl border bg-card p-5 md:p-7">
        <h3 className="text-lg font-extrabold">Histórico de notificações</h3>
        {history.length === 0 ? <p className="mt-4 rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">Nenhuma notificação enviada ainda.</p> : <div className="mt-4 space-y-3">{history.map(item => <article key={item.id} className="rounded-xl border p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><h4 className="font-bold">{item.title}</h4><p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{item.body}</p></div><span className="rounded-full bg-emerald-100 px-2 py-1 text-xs font-bold text-emerald-800">{item.sent_count} enviado(s)</span></div><p className="mt-3 text-xs text-muted-foreground">{new Date(item.created_at).toLocaleString("pt-BR")} · {item.failed_count} falha(s)</p></article>)}</div>}
      </section>
    </section>
  );
}
