// Out'n'about: "Can we read this source?" check, for Taste Profile > Sources.
// The site itself can't open other websites (browsers block that), so this small server-side
// function does it: it opens the link once, the way the Monday and Thursday refresh will,
// and says plainly whether it worked, and if not, why and what to try instead.
// Only signed-in, allowlisted people (Harlan and Emily) can use it. It reads at most ~1.5 MB,
// gives up after 10 seconds, and never opens private or local addresses.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

const PRIVATE = /^(localhost|.*\.local|.*\.internal|0\.0\.0\.0|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?|\[?f[cd][0-9a-f]{2}:|\[?fe80:|metadata)/i;
const LA_UP = /\bL\.A\.|\bLA\b/; // case-sensitive, so Spanish or French "la" doesn’t count
const LA = /los angeles|hollywood|san fernando|santa monica|pasadena|burbank|glendale|silver lake|echo park|dtla|venice|culver city|long beach|sherman oaks|studio city|north hollywood|noho|highland park|koreatown|west hollywood|weho|malibu|encino|van nuys|silverlake/i;
const EVENTY = /event|calendar|things to do|this weekend|tickets|concert|show|exhibit|screening|festival|happening|lineup|tour|reading|signing/i;

function say(status: "ok" | "warn" | "err", why: string, fix = "", extra: Record<string, unknown> = {}) {
  return json({ status, why, fix, ...extra });
}

async function readCapped(r: Response, cap = 1_500_000) {
  const rd = r.body?.getReader(); if (!rd) return "";
  const parts: Uint8Array[] = []; let n = 0;
  while (n < cap) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; }
  try { await rd.cancel(); } catch (_) { /* fine */ }
  const all = new Uint8Array(n); let o = 0; for (const p of parts) { all.set(p.subarray(0, Math.min(p.length, n - o)), o); o += p.length; if (o >= n) break; }
  return new TextDecoder().decode(all);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  // Only the two allowlisted people. Ask the database with their own sign-in.
  const auth = req.headers.get("Authorization") || "";
  const SB = Deno.env.get("SUPABASE_URL")!, KEY = req.headers.get("apikey") || Deno.env.get("SUPABASE_ANON_KEY")!;
  const ok = await fetch(`${SB}/rest/v1/rpc/is_allowed`, {
    method: "POST", headers: { apikey: KEY, Authorization: auth, "Content-Type": "application/json" }, body: "{}",
  }).then((r) => r.ok ? r.json() : false).catch(() => false);
  if (ok !== true) return json({ error: "not allowed" }, 403);

  let raw = "";
  try { raw = String((await req.json()).url || "").trim(); } catch (_) { /* empty */ }
  if (!raw) return say("err", "There’s no link to check.", "Paste the site’s address, like independent.co.uk.");
  if (!/^https?:\/\//i.test(raw)) raw = "https://" + raw;
  let u: URL;
  try { u = new URL(raw); } catch (_) { return say("err", "That doesn’t look like a web address.", "Paste the full link from your browser’s address bar."); }
  if (!/^https?:$/.test(u.protocol) || PRIVATE.test(u.hostname) || !u.hostname.includes("."))
    return say("err", "That isn’t a public website.", "Paste the link to a public site, like a magazine’s events page.");

  let r: Response, url = u.toString();
  try {
    // Follow up to 5 redirects by hand, so a redirect can't lead somewhere private.
    for (let hop = 0; ; hop++) {
      r = await fetch(url, {
        redirect: "manual", signal: AbortSignal.timeout(10_000),
        headers: { "User-Agent": "Mozilla/5.0 (compatible; OutnaboutBot/1.0; personal events digest)", Accept: "text/html,application/rss+xml,application/xml;q=0.9,*/*;q=0.5" },
      });
      const loc = r.headers.get("location");
      if (r.status >= 300 && r.status < 400 && loc && hop < 5) {
        const nx = new URL(loc, url);
        if (PRIVATE.test(nx.hostname)) return say("err", "That link redirects somewhere we can’t follow.", "Paste the page you land on in your browser instead.");
        url = nx.toString(); continue;
      }
      break;
    }
  } catch (e) {
    const t = String((e as Error)?.name || e);
    if (/Timeout|Abort/i.test(t)) return say("err", "The site took too long to answer.", "Try again in a few minutes. If it keeps happening, the site may be blocking automated readers: screenshots in the project chat always work.");
    return say("err", "We couldn’t reach that address. It may be misspelled, or the site may be down.", "Open it in your browser to check it loads, then paste the exact link from the address bar.");
  }
  const host = new URL(url).hostname.replace(/^www\./, "");
  const s = r!.status;
  if (s === 401 || s === 403 || s === 429 || s === 451 || (s === 503 && /cloudflare|captcha/i.test(r!.headers.get("server") || "")))
    return say("err", `${host} blocks automated readers (it answered ${s}), so the refresh can’t read it.`, "Look for its RSS feed (often /feed or /rss) and paste that instead, or send screenshots of its listings in the project chat, like Reddit.", { host });
  if (s === 404 || s === 410) return say("err", `That page doesn’t exist on ${host} (${s}).`, "Paste the site’s events or things-to-do page, or just its home page.", { host });
  if (s >= 500) return say("err", `${host} is having trouble right now (${s}).`, "Try again later. Nothing on your side is wrong.", { host });
  if (s >= 300) return say("err", `${host} keeps redirecting, so we couldn’t get to a page.`, "Paste the page you land on in your browser instead.", { host });

  const ctype = (r!.headers.get("content-type") || "").toLowerCase();
  const body = await readCapped(r!);
  const isFeed = /xml|rss|atom/.test(ctype) || /^\s*<\?xml|<rss[\s>]|<feed[\s>]/i.test(body.slice(0, 2000));
  if (!isFeed && !/html/.test(ctype) && !/<html/i.test(body.slice(0, 3000)))
    return say("err", "That link isn’t a web page (it looks like a file or an app link).", "Paste the link to the site’s page instead.", { host });

  const title = (body.match(/<title[^>]*>([^<]{1,160})/i)?.[1] || "").replace(/\s+/g, " ").trim()
    .replace(/&amp;/g, "&").replace(/&#0?39;|&apos;|&#8217;/g, "’").replace(/&quot;/g, '"');
  const site = (body.match(/<meta[^>]+property=["']og:site_name["'][^>]*content=["']([^"']{1,80})/i)?.[1] || "").trim().replace(/&amp;/g, "&");
  const feedHref = isFeed ? url : (body.match(/<link[^>]+type=["']application\/(?:rss|atom)\+xml["'][^>]*>/i)?.[0].match(/href=["']([^"']+)/i)?.[1] || "");
  const feed = feedHref ? new URL(feedHref, url).toString() : "";
  const text = body.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const items = isFeed ? (body.match(/<item[\s>]|<entry[\s>]/gi) || []).length : 0;
  const base = { host, title, site, feed, items, url };

  if (/paywall|subscribe to continue|subscriber[- ]only|piano\.io|tinypass/i.test(body) && text.length < 4000)
    return say("warn", `${host} loads, but most of it sits behind a paywall, so we may only see headlines.`, "That’s often enough for events. If picks from it stay thin, paste its free events page or RSS feed.", base);
  if (!isFeed && text.length < 600)
    return say("err", `${host} loads, but its listings are drawn in by JavaScript, so there’s nothing for the refresh to read.`, feed ? `It has a feed we can read instead: ${feed}. Paste that.` : "Look for an RSS feed (often /feed) or a plain listings page, or send screenshots in the project chat.", base);
  if (!LA.test(text) && !LA.test(title) && !LA_UP.test(text) && !LA_UP.test(title))
    return say("warn", `We can read ${host}, but we didn’t see anything about LA on that page.`, "We’ll still look, but if it’s mostly national or another city, paste its LA or events section instead (for example its “Los Angeles” page).", base);
  if (!EVENTY.test(text))
    return say("warn", `We can read ${host} and it mentions LA, but this page doesn’t look like event listings.`, "It’ll still be checked. For better picks, paste its events, calendar or things-to-do page.", base);
  return say("ok", feed ? `We can read ${host}, and it has a feed, which is the most reliable way in.` : `We can read ${host}, and it has LA event listings.`, "", base);
});
