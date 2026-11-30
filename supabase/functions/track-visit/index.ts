import { corsHeaders } from "../_shared/cors.ts";

const countryNames = new Intl.DisplayNames("en", { type: "region", fallback: "none" });

function getClientIp(req: Request): string | null {
  // Supabase Edge Functions generally provide these via proxy/CDN.
  const candidates = [
    req.headers.get("x-forwarded-for"),
    req.headers.get("x-real-ip"),
    req.headers.get("cf-connecting-ip"),
  ].filter(Boolean) as string[];

  if (candidates.length === 0) return null;

  // x-forwarded-for may be a list.
  const first = candidates[0].split(",")[0]?.trim();
  return first || null;
}

function getVisitCountry(req: Request): string | null {
  // Supabase's gateway provides the country without a separate IP lookup.
  const code = req.headers.get("cf-ipcountry")?.trim().toUpperCase() ?? "";
  if (!/^[A-Z]{2}$/.test(code) || code === "XX") return null;
  if (code === "MO") return "Macau";
  if (code === "HK") return "Hong Kong";
  if (code === "NL") return "The Netherlands";
  return countryNames.of(code) ?? null;
}

function parseHost(value: string | null): string | null {
  if (!value) return null;
  try {
    return new URL(value).host.toLowerCase();
  } catch {
    return null;
  }
}

function isPrivateOrReservedIp(ip: string): boolean {
  const raw = ip.trim();
  const lower = raw.toLowerCase();
  if (!raw) return true;
  if (lower === "localhost" || lower === "::1") return true;
  if (raw.startsWith("fc") || raw.startsWith("fd")) return true; // IPv6 ULA

  const m = raw.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return false;
  const a = Number(m[1]);
  const b = Number(m[2]);
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a >= 224) return true; // multicast/reserved
  return false;
}

function isLikelyBotUserAgent(ua: string): boolean {
  const s = ua.toLowerCase();
  const botHints = [
    "bot",
    "spider",
    "crawler",
    "slurp",
    "bingpreview",
    "headless",
    "lighthouse",
    "pagespeed",
    "uptimerobot",
    "curl/",
    "wget/",
    "python-requests",
    "go-http-client",
    "node-fetch",
    "axios/",
    "facebookexternalhit",
    "whatsapp",
    "telegrambot",
    "slackbot",
    "discordbot",
    "twitterbot",
    "linkedinbot",
  ];
  return botHints.some((h) => s.includes(h));
}

function isAllowedHost(host: string | null, allowedHosts: string[]): boolean {
  if (!host) return false;
  return allowedHosts.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
}

function parseCsvEnv(name: string): string[] {
  return (Deno.env.get(name) ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function looksLikeBrowserUa(ua: string): boolean {
  const s = ua.toLowerCase();
  const browserHints = ["mozilla/", "applewebkit/", "chrome/", "safari/", "firefox/", "edg/", "crios/", "fxios/"];
  return browserHints.some((h) => s.includes(h));
}

function shouldIgnoreVisit(req: Request, ip: string): string | null {
  if (isPrivateOrReservedIp(ip)) return "private_or_reserved_ip";

  const excludedIps = parseCsvEnv("VISIT_EXCLUDED_IPS");
  if (excludedIps.includes(ip.trim())) return "excluded_ip";

  const ua = req.headers.get("user-agent")?.trim() ?? "";
  if (!ua) return "missing_ua";
  if (isLikelyBotUserAgent(ua)) return "bot_ua";
  if (!looksLikeBrowserUa(ua)) return "non_browser_ua";

  const defaultHosts = ["apriljzhang.com", "www.apriljzhang.com", "localhost"];
  const configuredHosts = parseCsvEnv("VISIT_ALLOWED_HOSTS").map((s) => s.toLowerCase());
  const allowedHosts = configuredHosts.length > 0 ? configuredHosts : defaultHosts;

  const originHost = parseHost(req.headers.get("origin"));
  const refererHost = parseHost(req.headers.get("referer"));
  const hasAllowedOrigin = isAllowedHost(originHost, allowedHosts);
  const hasAllowedReferer = isAllowedHost(refererHost, allowedHosts);
  if (!hasAllowedOrigin && !hasAllowedReferer) return "foreign_or_missing_origin";

  return null;
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function insertVisit(ipHash: string, country: string | null) {
  const url = Deno.env.get("PROJECT_URL") ?? Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) {
    throw new Error("Missing PROJECT_URL/SERVICE_ROLE_KEY (or fallback SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY)");
  }

  const headers = {
    apikey: serviceKey,
    authorization: `Bearer ${serviceKey}`,
    "content-type": "application/json",
  };

  const insertUrl = `${url}/rest/v1/visit_events`;
  const insertRes = await fetch(insertUrl, {
    method: "POST",
    headers: { ...headers, Prefer: "return=minimal" },
    body: JSON.stringify({ ip_hash: ipHash, country }),
  });

  if (!insertRes.ok) {
    const txt = await insertRes.text();
    throw new Error(`Insert failed: ${insertRes.status} ${txt}`);
  }

  return { inserted: true };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return Response.json({ ok: false, reason: "method_not_allowed" }, {
      status: 405,
      headers: { ...corsHeaders, Allow: "POST, OPTIONS" },
    });
  }

  try {
    const ip = getClientIp(req);
    if (!ip) {
      return new Response(JSON.stringify({ ok: false, reason: "no_ip" }), {
        status: 200,
        headers: { ...corsHeaders, "content-type": "application/json" },
      });
    }

    const ignoreReason = shouldIgnoreVisit(req, ip);
    if (ignoreReason) {
      return new Response(JSON.stringify({ ok: true, inserted: false, reason: ignoreReason }), {
        status: 200,
        headers: { ...corsHeaders, "content-type": "application/json" },
      });
    }

    const salt = Deno.env.get("IP_HASH_SALT") ?? "change-me";
    const ipHash = await sha256Hex(`${salt}:${ip}`);

    const result = await insertVisit(ipHash, getVisitCountry(req));

    return new Response(JSON.stringify({ ok: true, ...result }), {
      status: 200,
      headers: { ...corsHeaders, "content-type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "content-type": "application/json" },
    });
  }
});

