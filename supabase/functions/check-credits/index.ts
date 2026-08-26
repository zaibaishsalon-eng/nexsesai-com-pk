import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';

const json = (body: Record<string, unknown>, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, 'Content-Type': 'application/json' },
});

const authRequired = () => json({ credits: null, resetAt: null, authRequired: true });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return authRequired();
    }
    const jwt = authHeader.replace('Bearer ', '');

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return json({ error: 'Backend configuration missing' }, 500);
    }

    const authClient = createClient(
      supabaseUrl,
      anonKey,
    );
    const { data: userData, error: authErr } = await authClient.auth.getUser(jwt);
    if (authErr || !userData?.user) {
      return authRequired();
    }
    const userId = userData.user.id;

    const admin = createClient(
      supabaseUrl,
      serviceRoleKey,
    );

    const today = new Date().toISOString().slice(0, 10); // UTC yyyy-mm-dd
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

    const { data: profile } = await admin
      .from('profiles')
      .select('credits, last_login_date, credits_reset_at')
      .eq('id', userId).maybeSingle();

    let credits = profile?.credits ?? 15;
    let resetAt = profile?.credits_reset_at ?? `${tomorrow}T00:00:00Z`;
    const last = profile?.last_login_date as string | null | undefined;

    if (!last || last < today) {
      const { data: updated } = await admin
        .from('profiles')
        .update({
          credits: 15,
          last_login_date: today,
          credits_reset_at: `${tomorrow}T00:00:00Z`,
        })
        .eq('id', userId)
        .select('credits, credits_reset_at')
        .maybeSingle();
      if (updated) {
        credits = updated.credits;
        resetAt = updated.credits_reset_at;
      }
    }

    return json({ credits, resetAt });
  } catch (_e) {
    return json({ error: 'Internal server error' }, 500);
  }
});
