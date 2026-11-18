import { AccessToken } from "npm:livekit-server-sdk@2.15.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers: corsHeaders });

  try {
    const { role } = await req.json();
    if (role !== "broadcaster" && role !== "listener") {
      return Response.json({ error: "Invalid role" }, { status: 400, headers: corsHeaders });
    }

    const livekitUrl = Deno.env.get("LIVEKIT_URL");
    const apiKey = Deno.env.get("LIVEKIT_API_KEY");
    const apiSecret = Deno.env.get("LIVEKIT_API_SECRET");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!livekitUrl || !apiKey || !apiSecret || !supabaseUrl || !supabaseAnonKey) {
      return Response.json({ error: "A transmissão ao vivo ainda não foi configurada no servidor. Configure as chaves do LiveKit nos secrets do Supabase." }, { status: 503, headers: corsHeaders });
    }

    if (role === "broadcaster") {
      const authorization = req.headers.get("Authorization");
      if (!authorization) return Response.json({ error: "Autenticação necessária" }, { status: 401, headers: corsHeaders });
      const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
        headers: { apikey: supabaseAnonKey, Authorization: authorization },
      });
      if (!userResponse.ok) return Response.json({ error: "Sessão inválida" }, { status: 401, headers: corsHeaders });
      const user = await userResponse.json();
      let authorized = String(user.email || "").toLowerCase() === "admin@gmail.com";
      if (!authorized && supabaseServiceKey) {
        const roleResponse = await fetch(`${supabaseUrl}/rest/v1/radio_admins?select=user_id&user_id=eq.${encodeURIComponent(user.id)}`, {
          headers: { apikey: supabaseServiceKey, Authorization: `Bearer ${supabaseServiceKey}` },
        });
        if (roleResponse.ok) {
          const roles = await roleResponse.json();
          authorized = Array.isArray(roles) && roles.length > 0;
        }
      }
      if (!authorized) {
        return Response.json({ error: "Somente administradores autorizados podem entrar ao vivo." }, { status: 403, headers: corsHeaders });
      }
    }

    const roomName = "radio-assembleia-live";
    const identity = role === "broadcaster" ? "radio-admin" : `listener-${crypto.randomUUID()}`;
    const at = new AccessToken(apiKey, apiSecret, { identity, ttl: "2h" });
    at.addGrant({ roomJoin: true, room: roomName, canPublish: role === "broadcaster", canSubscribe: true, canPublishData: false });
    const token = await at.toJwt();
    return Response.json({ serverUrl: livekitUrl, token, roomName }, { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (error) {
    console.error("livekit-token error", error);
    return Response.json({ error: "Não foi possível preparar a transmissão ao vivo." }, { status: 500, headers: corsHeaders });
  }
});