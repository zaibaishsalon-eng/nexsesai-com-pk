import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';

const FREE_TIER_VOICE_IDS = new Set([
  'CwhRBWXzGAHq8TQ4Fs17',
  'EXAVITQu4vr4xnSDxMaL',
  'FGY2WhTYpPnrIDTdsKH5',
  'IKne3meq5aSn9XLyUdCD',
  'JBFqnCBsd6RMkjVDRZzb',
  'N2lVS1w4EtoT3dr4eOWO',
  'SAz9YHcvj6GT2YYXdXww',
  'TX3LPaxmHKxFdv7VOQHJ',
  'Xb7hH8MSUJpSbSDYk0k2',
  'XrExE9yKIg1WjnnlVkGX',
  'bIHbv24MWmeRgasZH58o',
  'cgSgspJ2msm6clMCkdW9',
  'cjVigY5qzO86Huf0OWal',
  'iP95p4xoKVk53GoZ742B',
  'nPczCjzI2devNBz1zQrb',
  'onwK4e9ZLuTAKqWW03F9',
  'pFZP5JQG7iQjIQuC4Bku',
  'pqHfZKP75CvOlQylNhV4',
]);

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

    const { text, voiceId } = await req.json();
    if (!text || typeof text !== 'string' || text.length < 1 || text.length > 5000) {
      return new Response(JSON.stringify({ error: 'text required (1-5000 chars)' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    if (!voiceId || typeof voiceId !== 'string') {
      return new Response(JSON.stringify({ error: 'voiceId required' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    if (!FREE_TIER_VOICE_IDS.has(voiceId)) {
      return new Response(JSON.stringify({ error: 'This voice is not available on the current ElevenLabs plan. Choose one of the built-in voices instead.' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const apiKey = Deno.env.get('ELEVENLABS_API_KEY');
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'ELEVENLABS_API_KEY not configured' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const resp = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`,
      {
        method: 'POST',
        headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          model_id: 'eleven_multilingual_v2',
          voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.3, use_speaker_boost: true },
        }),
      }
    );

    if (!resp.ok) {
      const err = await resp.text();
      const friendlyError = resp.status === 402
        ? 'This ElevenLabs account cannot use the selected voice via API on the current plan. Use one of the built-in voices or upgrade your ElevenLabs subscription.'
        : err || `TTS failed: ${resp.status}`;
      return new Response(JSON.stringify({ error: friendlyError }), {
        status: resp.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const audio = await resp.arrayBuffer();
    return new Response(audio, {
      headers: { ...corsHeaders, 'Content-Type': 'audio/mpeg' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
