import { corsHeaders } from "../_shared/cors.ts";

const headers = { ...corsHeaders, "Cache-Control": "no-store" };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const url = Deno.env.get("PROJECT_URL") ?? Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) throw new Error("missing_supabase_env");

    const res = await fetch(`${url}/rest/v1/rpc/get_lifetime_visit_counts`, {
      headers: { apikey: serviceKey, authorization: `Bearer ${serviceKey}` },
    });
    if (!res.ok) throw new Error(`counts_fetch_failed:${res.status}`);

    const counts = await res.json();
    return Response.json({ ok: true, ...counts }, { headers });
  } catch (err) {
    console.error("Unable to load visit counts", err);
    return Response.json({ ok: false, error: "visit_counts_unavailable" }, { status: 500, headers });
  }
});
