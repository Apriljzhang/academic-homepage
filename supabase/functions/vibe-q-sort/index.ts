import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';

const PARTICIPANT_HASH = 'b7720f485fe883b8b1ea982cb80dafd2c7884934faa05f3b1a5617b6ccbab227';
const ADMIN_HASH = '4c582bbee887ca8588d09fc61134cd2a2cb31a5ce77b21a7e2a4d45051155fcf';
const EXPECTED_COUNTS = new Map([[-5, 2], [-4, 3], [-3, 3], [-2, 4], [-1, 5], [0, 6], [1, 5], [2, 4], [3, 3], [4, 3], [5, 2]]);
const allowedOrigins = new Set(['https://apriljzhang.com', 'https://www.apriljzhang.com', 'http://localhost:4321', 'http://127.0.0.1:4321']);

const corsHeaders = (origin: string | null) => ({
  'access-control-allow-origin': origin && allowedOrigins.has(origin) ? origin : 'https://apriljzhang.com',
  'access-control-allow-headers': 'content-type',
  'access-control-allow-methods': 'POST, OPTIONS',
  'vary': 'Origin',
});

const response = (origin: string | null, body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders(origin), 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

async function sha256(value: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function validSort(value: unknown): value is Array<{ id: number; score: number }> {
  if (!Array.isArray(value) || value.length !== 40) return false;
  const ids = new Set<number>();
  const counts = new Map<number, number>();
  for (const item of value) {
    if (!item || !Number.isInteger(item.id) || item.id < 1 || item.id > 40 || ids.has(item.id)) return false;
    if (!Number.isInteger(item.score) || !EXPECTED_COUNTS.has(item.score)) return false;
    ids.add(item.id); counts.set(item.score, (counts.get(item.score) || 0) + 1);
  }
  return [...EXPECTED_COUNTS].every(([score, expected]) => counts.get(score) === expected);
}

const safeString = (value: unknown, max = 1200) => typeof value === 'string' ? value.trim().slice(0, max) : '';

Deno.serve(async (request: Request) => {
  const origin = request.headers.get('origin');
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(origin) });
  if (request.method !== 'POST') return response(origin, { error: 'Method not allowed' }, 405);
  if (origin && !allowedOrigins.has(origin)) return response(origin, { error: 'Origin not allowed' }, 403);

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return response(origin, { error: 'Invalid JSON' }, 400); }
  const action = safeString(body.action, 20);
  const suppliedCode = safeString(action === 'export' ? body.adminCode : body.accessCode, 100);
  const requiredHash = action === 'export' ? ADMIN_HASH : PARTICIPANT_HASH;
  if (!suppliedCode || await sha256(suppliedCode) !== requiredHash) return response(origin, { error: 'Incorrect access code' }, 401);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRoleKey) return response(origin, { error: 'Service configuration is unavailable' }, 500);
  const supabase = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });

  if (action === 'count') {
    const { count, error } = await supabase.from('vibe_q_sort_submissions').select('id', { count: 'exact', head: true });
    return error ? response(origin, { error: 'Could not count submissions' }, 500) : response(origin, { count });
  }

  if (action === 'export') {
    const { data, error } = await supabase.from('vibe_q_sort_submissions').select('*').order('created_at', { ascending: true });
    return error ? response(origin, { error: 'Could not export submissions' }, 500) : response(origin, { exportedAt: new Date().toISOString(), rows: data ?? [] });
  }

  if (action !== 'submit') return response(origin, { error: 'Unknown action' }, 400);
  if (!validSort(body.sort)) return response(origin, { error: 'The Q sort does not match the required 40-card distribution' }, 400);

  const context = body.context && typeof body.context === 'object' ? body.context as Record<string, unknown> : {};
  const postsort = body.postsort && typeof body.postsort === 'object' ? body.postsort as Record<string, unknown> : {};
  const participantCode = safeString(body.participantCode, 36);
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuidPattern.test(participantCode)) return response(origin, { error: 'Invalid anonymous participant code' }, 400);
  const record = {
    set_version: safeString(body.setVersion, 80), participant_code: participantCode,
    role: safeString(context.role, 80), sector: safeString(context.sector, 80),
    pd_exposure: safeString(context.pdExposure, 80), ai_experience: safeString(context.aiExperience, 80),
    sort_scores: body.sort,
    postsort: {
      positiveReason: safeString(postsort.positiveReason), negativeReason: safeString(postsort.negativeReason),
      hardest: safeString(postsort.hardest), missing: safeString(postsort.missing),
    },
  };
  if (!record.set_version || !record.role || !record.sector || !record.pd_exposure || !record.ai_experience || Object.values(record.postsort).some((value) => !value)) {
    return response(origin, { error: 'Complete every required field' }, 400);
  }
  const { data, error } = await supabase.from('vibe_q_sort_submissions').insert(record).select('id').single();
  if (error) return response(origin, { error: error.code === '23505' ? 'This anonymous sort was already submitted' : 'Submission could not be saved' }, error.code === '23505' ? 409 : 500);
  return response(origin, { receipt: String(data.id).slice(0, 8) }, 201);
});
