import webpush from "npm:web-push@3.6.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}
function dbHeaders(extra: Record<string, string> = {}) {
  return { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json", ...extra };
}
async function db(path: string, init: RequestInit = {}) {
  const response = await fetch(`${supabaseUrl}/rest/v1/${path}`, { ...init, headers: dbHeaders(init.headers as Record<string, string> || {}) });
  const body = await response.text();
  if (!response.ok) throw new Error(body || "Falha ao acessar o banco de dados.");
  return body ? JSON.parse(body) : null;
}
async function vapidConfig() {
  const rows = await db("radio_push_config?select=public_key,private_key,subject&id=eq.1");
  if (rows?.[0]) return rows[0];
  const keys = webpush.generateVAPIDKeys();
  try {
    await db("radio_push_config", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ id: 1, public_key: keys.publicKey, private_key: keys.privateKey, subject: "mailto:admin@gmail.com" }),
    });
  } catch {
    // Outra requisição pode ter criado as chaves ao mesmo tempo.
  }
  const saved = await db("radio_push_config?select=public_key,private_key,subject&id=eq.1");
  if (!saved?.[0]) throw new Error("Não foi possível inicializar as chaves de notificação.");
  return saved[0];
}
async function requireAdmin(req: Request) {
  const authorization = req.headers.get("Authorization") || "";
  if (!authorization.startsWith("Bearer ")) throw new Error("AUTH_REQUIRED");
  const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, { headers: { apikey: anonKey, Authorization: authorization } });
  if (!userResponse.ok) throw new Error("AUTH_REQUIRED");
  const user = await userResponse.json();
  const admins = await db(`radio_admins?select=user_id&user_id=eq.${encodeURIComponent(user.id)}`);
  if (String(user.email || "").toLowerCase() !== "admin@gmail.com" && !admins?.length) throw new Error("FORBIDDEN");
  return user;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);
  try {
    const payload = await req.json();
    const action = String(payload.action || "");
    if (action === "publicKey") {
      const config = await vapidConfig();
      return json({ publicKey: config.public_key });
    }
    if (action === "subscribe") {
      const subscription = payload.subscription;
      if (!subscription?.endpoint?.startsWith("https://") || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
        return json({ error: "Inscrição de notificações inválida." }, 400);
      }
      await db("radio_push_subscriptions?on_conflict=endpoint", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ endpoint: subscription.endpoint, subscription, last_seen_at: new Date().toISOString() }),
      });
      return json({ success: true });
    }
    if (action === "unsubscribe") {
      const endpoint = String(payload.endpoint || "");
      if (!endpoint.startsWith("https://")) return json({ error: "Endereço de inscrição inválido." }, 400);
      await db(`radio_push_subscriptions?endpoint=eq.${encodeURIComponent(endpoint)}`, { method: "DELETE" });
      return json({ success: true });
    }

    const user = await requireAdmin(req);
    if (action === "stats") {
      const [subs, history] = await Promise.all([
        db("radio_push_subscriptions?select=endpoint"),
        db("radio_push_notifications?select=id,title,body,target_url,image_url,sent_count,failed_count,created_at&order=created_at.desc&limit=30"),
      ]);
      return json({ subscribers: subs?.length || 0, history: history || [] });
    }
    if (action === "send") {
      const title = String(payload.title || "").trim();
      const body = String(payload.body || "").trim();
      const targetUrl = String(payload.url || "/").trim() || "/";
      const imageUrl = String(payload.image || "").trim() || null;
      if (!title || title.length > 100 || !body || body.length > 300) return json({ error: "Informe um título (até 100 caracteres) e uma mensagem (até 300 caracteres)." }, 400);
      if (!(targetUrl.startsWith("/") || /^https:\/\//i.test(targetUrl))) return json({ error: "O link precisa ser relativo ou começar com https://." }, 400);
      if (imageUrl && !/^https:\/\//i.test(imageUrl)) return json({ error: "A imagem precisa usar um endereço HTTPS." }, 400);

      const config = await vapidConfig();
      webpush.setVapidDetails(config.subject, config.public_key, config.private_key);
      const subscriptions = await db("radio_push_subscriptions?select=endpoint,subscription");
      let sent = 0;
      let failed = 0;
      const expired: string[] = [];
      const notification = JSON.stringify({ title, body, url: targetUrl, image: imageUrl, icon: "/logo-512.png", badge: "/favicon.png" });
      for (let i = 0; i < (subscriptions || []).length; i += 20) {
        const batch = subscriptions.slice(i, i + 20);
        await Promise.all(batch.map(async (item: { endpoint: string; subscription: unknown }) => {
          try {
            await webpush.sendNotification(item.subscription, notification, { TTL: 60 * 60 * 24, urgency: "normal" });
            sent++;
          } catch (error) {
            failed++;
            const status = (error as { statusCode?: number })?.statusCode;
            if (status === 404 || status === 410) expired.push(item.endpoint);
          }
        }));
      }
      for (const endpoint of expired) {
        await db(`radio_push_subscriptions?endpoint=eq.${encodeURIComponent(endpoint)}`, { method: "DELETE" }).catch(() => null);
      }
      await db("radio_push_notifications", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ title, body, target_url: targetUrl, image_url: imageUrl, sent_count: sent, failed_count: failed, created_by: user.id }),
      });
      return json({ success: true, sent, failed, expired: expired.length });
    }
    return json({ error: "Ação desconhecida." }, 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro inesperado.";
    if (message === "AUTH_REQUIRED") return json({ error: "Sua sessão expirou. Entre novamente no painel." }, 401);
    if (message === "FORBIDDEN") return json({ error: "Somente administradores podem realizar esta ação." }, 403);
    console.error("[radio-push]", error);
    return json({ error: "Não foi possível concluir a operação de notificações." }, 500);
  }
});
