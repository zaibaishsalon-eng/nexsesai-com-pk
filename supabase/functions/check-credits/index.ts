import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const jwt = authHeader.replace('Bearer ', '');

    const authClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
    );
    const { data: userData, error: authErr } = await authClient.auth.getUser(jwt);
    if (authErr || !userData?.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const userId = userData.user.id;

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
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

    return new Response(JSON.stringify({ credits, resetAt }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (_e) {
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
