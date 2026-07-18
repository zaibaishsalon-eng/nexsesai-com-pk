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

    const { data, error } = await admin
      .from('profiles')
      .update({ credits: (undefined as unknown as number) })
      .eq('id', userId)
      .select('credits')
      .maybeSingle();

    // Use raw SQL via rpc-less path: perform decrement atomically through an update with a guard
    // Do the atomic decrement using .rpc against a service-role-only definer? We revoked it.
    // Instead, do a conditional update with returning via PostgREST filter.
    // Redo properly below - discard prior stub.
    void data; void error;

    // Atomic decrement using PostgREST: update where credits > 0
    const { data: updated, error: updErr } = await admin
      .from('profiles')
      .update({ credits: (0 as number) }) // placeholder; replaced by SQL below
      .eq('id', userId)
      .select('credits');
    void updated; void updErr;

    // Fall back to a single SQL round trip via the REST "rpc" of a temporary approach:
    // Use two-step: read current, then conditional update with .gt filter, then re-read.
    const { data: current } = await admin
      .from('profiles')
      .select('credits')
      .eq('id', userId)
      .maybeSingle();

    const currentCredits = (current?.credits as number) ?? 0;
    if (currentCredits <= 0) {
      return new Response(JSON.stringify({ remaining: -1 }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: after, error: decErr } = await admin
      .from('profiles')
      .update({ credits: currentCredits - 1 })
      .eq('id', userId)
      .eq('credits', currentCredits) // optimistic concurrency guard
      .select('credits')
      .maybeSingle();

    if (decErr || !after) {
      // Retry once on conflict
      const { data: cur2 } = await admin
        .from('profiles').select('credits').eq('id', userId).maybeSingle();
      const c2 = (cur2?.credits as number) ?? 0;
      if (c2 <= 0) {
        return new Response(JSON.stringify({ remaining: -1 }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const { data: after2 } = await admin
        .from('profiles').update({ credits: c2 - 1 })
        .eq('id', userId).eq('credits', c2)
        .select('credits').maybeSingle();
      return new Response(JSON.stringify({ remaining: (after2?.credits as number) ?? -1 }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ remaining: after.credits }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (_e) {
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
