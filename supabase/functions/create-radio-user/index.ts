const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return Response.json({ error: "Método não permitido." }, { status: 405, headers: corsHeaders });

  try {
    const authorization = req.headers.get("Authorization");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!authorization || !supabaseUrl || !anonKey || !serviceKey) {
      return Response.json({ error: "Autenticação ou configuração do servidor indisponível." }, { status: 503, headers: corsHeaders });
    }

    const callerResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: anonKey, Authorization: authorization },
    });
    if (!callerResponse.ok) return Response.json({ error: "Sessão inválida. Entre novamente." }, { status: 401, headers: corsHeaders });
    const caller = await callerResponse.json();

    let isAdmin = String(caller.email || "").toLowerCase() === "admin@gmail.com";
    if (!isAdmin) {
      const roleResponse = await fetch(`${supabaseUrl}/rest/v1/radio_admins?select=user_id&user_id=eq.${encodeURIComponent(caller.id)}`, {
        headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
      });
      if (roleResponse.ok) {
        const roles = await roleResponse.json();
        isAdmin = Array.isArray(roles) && roles.length > 0;
      }
    }
    if (!isAdmin) return Response.json({ error: "Somente administradores podem criar usuários." }, { status: 403, headers: corsHeaders });

    const body = await req.json();
    const action = String(body.action || "create");

    if (action === "list") {
      const users: Array<{ id: string; email?: string; created_at?: string; last_sign_in_at?: string }> = [];
      for (let page = 1; page <= 100; page++) {
        const listResponse = await fetch(`${supabaseUrl}/auth/v1/admin/users?page=${page}&per_page=100`, {
          headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
        });
        const listData = await listResponse.json();
        if (!listResponse.ok) return Response.json({ error: "Não foi possível listar os usuários." }, { status: 502, headers: corsHeaders });
        const pageUsers = Array.isArray(listData.users) ? listData.users : [];
        users.push(...pageUsers);
        if (pageUsers.length < 100) break;
      }
      const rolesResponse = await fetch(`${supabaseUrl}/rest/v1/radio_admins?select=user_id`, {
        headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
      });
      if (!rolesResponse.ok) return Response.json({ error: "Não foi possível consultar as permissões." }, { status: 502, headers: corsHeaders });
      const roles = await rolesResponse.json();
      const adminIds = new Set((Array.isArray(roles) ? roles : []).map((row: { user_id: string }) => row.user_id));
      return Response.json({
        users: users.map((user) => ({
          id: user.id,
          email: user.email || "",
          role: String(user.email || "").toLowerCase() === "admin@gmail.com" || adminIds.has(user.id) ? "admin" : "user",
          created_at: user.created_at,
          last_sign_in_at: user.last_sign_in_at || null,
          avatar_url: user.user_metadata?.avatar_url || user.user_metadata?.picture || user.user_metadata?.photo_url || null,
        })).sort((a, b) => a.email.localeCompare(b.email)),
      }, { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (action === "update-role") {
      const userId = String(body.userId || "").trim();
      const role = body.role === "admin" ? "admin" : body.role === "user" ? "user" : "";
      if (!userId || !role) return Response.json({ error: "Informe o usuário e uma permissão válida." }, { status: 400, headers: corsHeaders });
      const targetResponse = await fetch(`${supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
        headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
      });
      const targetData = await targetResponse.json();
      if (!targetResponse.ok || !targetData.id) return Response.json({ error: "Usuário não encontrado." }, { status: 404, headers: corsHeaders });
      if (String(targetData.email || "").toLowerCase() === "admin@gmail.com" && role !== "admin") {
        return Response.json({ error: "A conta principal não pode perder a permissão de administrador." }, { status: 400, headers: corsHeaders });
      }
      if (targetData.id === caller.id && role !== "admin") {
        return Response.json({ error: "Você não pode remover sua própria permissão de administrador enquanto estiver usando o painel." }, { status: 400, headers: corsHeaders });
      }
      if (role === "admin") {
        const roleResponse = await fetch(`${supabaseUrl}/rest/v1/radio_admins`, {
          method: "POST",
          headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
          body: JSON.stringify({ user_id: userId }),
        });
        if (!roleResponse.ok) return Response.json({ error: "Não foi possível conceder a permissão de administrador." }, { status: 502, headers: corsHeaders });
      } else {
        const roleResponse = await fetch(`${supabaseUrl}/rest/v1/radio_admins?user_id=eq.${encodeURIComponent(userId)}`, {
          method: "DELETE",
          headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
        });
        if (!roleResponse.ok) return Response.json({ error: "Não foi possível remover a permissão de administrador." }, { status: 502, headers: corsHeaders });
      }
      return Response.json({ id: userId, email: targetData.email || "", role }, { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (action === "delete") {
      const userId = String(body.userId || "").trim();
      if (!userId) return Response.json({ error: "Informe o usuário que deseja excluir." }, { status: 400, headers: corsHeaders });
      if (userId === caller.id) return Response.json({ error: "Você não pode excluir a própria conta enquanto estiver usando o painel." }, { status: 400, headers: corsHeaders });
      const targetResponse = await fetch(`${supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
        headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
      });
      const targetData = await targetResponse.json();
      if (!targetResponse.ok || !targetData.id) return Response.json({ error: "Usuário não encontrado." }, { status: 404, headers: corsHeaders });
      if (String(targetData.email || "").toLowerCase() === "admin@gmail.com") return Response.json({ error: "A conta principal não pode ser excluída por este painel." }, { status: 400, headers: corsHeaders });
      const targetRoleResponse = await fetch(`${supabaseUrl}/rest/v1/radio_admins?select=user_id&user_id=eq.${encodeURIComponent(userId)}`, {
        headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
      });
      if (!targetRoleResponse.ok) return Response.json({ error: "Não foi possível verificar a permissão do usuário." }, { status: 502, headers: corsHeaders });
      const targetRoles = await targetRoleResponse.json();
      if (Array.isArray(targetRoles) && targetRoles.length > 0) {
        const allRolesResponse = await fetch(`${supabaseUrl}/rest/v1/radio_admins?select=user_id`, {
          headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
        });
        if (!allRolesResponse.ok) return Response.json({ error: "Não foi possível verificar os administradores cadastrados." }, { status: 502, headers: corsHeaders });
        const allRoles = await allRolesResponse.json();
        const primaryUserResponse = await fetch(`${supabaseUrl}/auth/v1/admin/users?page=1&per_page=100`, {
          headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
        });
        if (!primaryUserResponse.ok) return Response.json({ error: "Não foi possível verificar a conta principal." }, { status: 502, headers: corsHeaders });
        const primaryUserData = await primaryUserResponse.json();
        const primaryUserId = (Array.isArray(primaryUserData.users) ? primaryUserData.users : [])
          .find((user: { email?: string; id: string }) => String(user.email || "").toLowerCase() === "admin@gmail.com")?.id;
        const otherAdminIds = new Set((Array.isArray(allRoles) ? allRoles : [])
          .map((row: { user_id: string }) => row.user_id)
          .filter((id: string) => id !== primaryUserId));
        const adminCount = otherAdminIds.size + (primaryUserId ? 1 : 0);
        if (adminCount <= 1) return Response.json({ error: "Não é possível excluir o último administrador da rádio." }, { status: 400, headers: corsHeaders });
      }
      const deleteResponse = await fetch(`${supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
        method: "DELETE",
        headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
      });
      if (!deleteResponse.ok) {
        const deleteData = await deleteResponse.json().catch(() => ({}));
        return Response.json({ error: String(deleteData.message || deleteData.msg || "Não foi possível excluir a conta.") }, { status: 502, headers: corsHeaders });
      }
      return Response.json({ id: userId, deleted: true }, { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (action !== "create") return Response.json({ error: "Ação não reconhecida." }, { status: 400, headers: corsHeaders });
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const role = body.role === "admin" ? "admin" : "user";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json({ error: "Informe um e-mail válido." }, { status: 400, headers: corsHeaders });
    }
    if (password.length < 8) {
      return Response.json({ error: "A senha precisa ter pelo menos 8 caracteres." }, { status: 400, headers: corsHeaders });
    }
    if (email === "admin@gmail.com" && role !== "admin") {
      return Response.json({ error: "A conta principal não pode ser rebaixada." }, { status: 400, headers: corsHeaders });
    }

    const createResponse = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
      method: "POST",
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, email_confirm: true }),
    });
    const created = await createResponse.json();
    if (!createResponse.ok) {
      const message = String(created.msg || created.message || created.error_description || created.error || "");
      return Response.json({ error: /already|registered|exists/i.test(message) ? "Já existe uma conta com esse e-mail." : (message || "Não foi possível criar a conta.") }, { status: createResponse.status, headers: corsHeaders });
    }

    if (role === "admin") {
      const roleResponse = await fetch(`${supabaseUrl}/rest/v1/radio_admins`, {
        method: "POST",
        headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({ user_id: created.id }),
      });
      if (!roleResponse.ok) {
        await fetch(`${supabaseUrl}/auth/v1/admin/users/${created.id}`, {
          method: "DELETE",
          headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
        }).catch(() => {});
        return Response.json({ error: "A conta foi criada, mas não foi possível atribuir a permissão de administrador. A operação foi revertida." }, { status: 500, headers: corsHeaders });
      }
    }

    return Response.json({ id: created.id, email: created.email, role, created_at: created.created_at }, { status: 201, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (error) {
    console.error("create-radio-user error", error);
    return Response.json({ error: "Erro interno ao criar usuário." }, { status: 500, headers: corsHeaders });
  }
});