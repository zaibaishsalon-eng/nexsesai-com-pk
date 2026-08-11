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

    // How many credits to spend (1 by default, max 10 per call).
    // Negative amounts refund credits (used when a paid action fails before delivering).
    let amount = 1;
    try {
      const body = await req.json();
      const n = Number(body?.amount);
      if (Number.isInteger(n) && n !== 0 && n >= -10 && n <= 10) amount = n;
    } catch (_) { /* no body = spend 1 */ }

    if (amount < 0) {
      const { data: cur } = await admin
        .from('profiles').select('credits').eq('id', userId).maybeSingle();
      const c = (cur?.credits as number | undefined) ?? 0;
      const next = Math.min(15, c - amount);
      const { data: after } = await admin
        .from('profiles').update({ credits: next })
        .eq('id', userId).select('credits').maybeSingle();
      return new Response(JSON.stringify({ remaining: after?.credits ?? next }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }


    // Optimistic decrement with retry to avoid races.
    for (let attempt = 0; attempt < 3; attempt++) {
      const { data: cur } = await admin
        .from('profiles').select('credits').eq('id', userId).maybeSingle();
      const c = (cur?.credits as number | undefined) ?? 0;
      if (c < amount) {
        return new Response(JSON.stringify({ remaining: -1, balance: c, required: amount }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const { data: after } = await admin
        .from('profiles').update({ credits: c - amount })
        .eq('id', userId).eq('credits', c)
        .select('credits').maybeSingle();
      if (after) {
        return new Response(JSON.stringify({ remaining: after.credits }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    return new Response(JSON.stringify({ error: 'conflict' }), {
      status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (_e) {
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
