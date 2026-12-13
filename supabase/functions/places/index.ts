// Out'n'about: Places (Dec 13, 2026). The only code that ever holds the Google Places key.
//
// The site can't keep a secret (anyone can read a web page's code), so the key lives in a Supabase
// secret, GOOGLE_PLACES_KEY, and the site asks this function instead of asking Google directly.
// For every request this function:
//   1. checks the caller is signed in, on the guest list, and in a household with Places switched on;
//   2. checks this month's counter, and refuses once a kind of request reaches its cap. The caps sit
//      under Google's free monthly amounts (1,000 each), so the bill stays at $0;
//   3. asks Google, and hands back only the fields the page shows.
//
// Written rules:
//   a. Three kinds of request are counted, each capped at CAP per calendar month (Pacific time):
//      'search' (one per search), 'details' (one per place looked up), 'photo' (one per photo).
//   b. The count goes up BEFORE Google is asked, so a failed call still counts. Erring on the side of $0.
//   c. Nothing from Google is stored here. The database keeps only place IDs (Google's rule).
//   d. Over the cap, the answer is {paused:true}: the page shows your own data and says details are
//      back on the 1st.
const CAP = 900;
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

const G = "https://places.googleapis.com/v1";
// One field list for search and for lookups, so a search result can fill the save sheet with no second call.
// editorialSummary puts both on Google's "Enterprise + Atmosphere" tier: 1,000 free a month each.
const FIELDS = ["id", "displayName", "shortFormattedAddress", "primaryType", "primaryTypeDisplayName", "types",
  "rating", "userRatingCount", "priceLevel", "editorialSummary", "googleMapsUri", "location", "photos"];
const PRICE: Record<string, string> = {
  PRICE_LEVEL_INEXPENSIVE: "$", PRICE_LEVEL_MODERATE: "$$", PRICE_LEVEL_EXPENSIVE: "$$$", PRICE_LEVEL_VERY_EXPENSIVE: "$$$$",
};
const ID_OK = /^[A-Za-z0-9_-]{10,300}$/;
const PHOTO_OK = /^places\/[A-Za-z0-9_-]{10,300}\/photos\/[A-Za-z0-9_-]{10,600}$/;

// Only what the page shows. The photo is a name here; its picture is a separate, counted request.
// deno-lint-ignore no-explicit-any
function slim(p: any) {
  const ph = (p.photos || [])[0];
  return {
    id: p.id, name: p.displayName?.text || "", addr: p.shortFormattedAddress || "",
    type: p.primaryTypeDisplayName?.text || "", ptype: p.primaryType || "", types: (p.types || []).slice(0, 12),
    rating: typeof p.rating === "number" ? p.rating : null, count: p.userRatingCount ?? null,
    price: PRICE[p.priceLevel] || "", sum: p.editorialSummary?.text || "", url: p.googleMapsUri || "",
    lat: p.location?.latitude ?? null, lng: p.location?.longitude ?? null,
    photo: ph?.name || "", credit: ph?.authorAttributions?.[0]?.displayName || "",
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  const SB = Deno.env.get("SUPABASE_URL")!;
  const ANON = req.headers.get("apikey") || Deno.env.get("SUPABASE_ANON_KEY")!;
  const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const GKEY = Deno.env.get("GOOGLE_PLACES_KEY") || "";
  const auth = req.headers.get("Authorization") || "";

  // 1. Who's asking? The database answers with the caller's own sign-in: on the guest list, and Places on.
  const rpc = (fn: string, body: unknown, key: string, bearer: string) =>
    fetch(`${SB}/rest/v1/rpc/${fn}`, {
      method: "POST", headers: { apikey: key, Authorization: bearer, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).then((r) => r.ok ? r.json() : null).catch(() => null);
  const [allowed, on] = await Promise.all([rpc("is_allowed", {}, ANON, auth), rpc("has_feature", { f: "places" }, ANON, auth)]);
  if (allowed !== true || on !== true) return json({ error: "not allowed" }, 403);
  if (!GKEY) return json({ error: "no key" }, 500);

  // 2. The counter. -1 means this month's cap is reached for that kind.
  const use = async (kind: "search" | "details" | "photo", n: number) => {
    const t = await rpc("places_use", { k: kind, add: n, cap: CAP }, SERVICE, "Bearer " + SERVICE);
    return typeof t === "number" && t >= 0;
  };

  // deno-lint-ignore no-explicit-any
  let b: any = {};
  try { b = await req.json(); } catch (_) { /* empty */ }
  const gh = { "X-Goog-Api-Key": GKEY, "Content-Type": "application/json" };

  try {
    // Search: one request, up to 5 places, nearest to the centre the page sends (home, or the trip).
    if (b.action === "search") {
      const q = String(b.q || "").trim().slice(0, 120);
      if (q.length < 2) return json({ places: [] });
      if (!(await use("search", 1))) return json({ paused: true, kind: "search" });
      // deno-lint-ignore no-explicit-any
      const body: any = { textQuery: q, pageSize: 5 };
      const lat = +b.lat, lng = +b.lng;
      if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180)
        body.locationBias = { circle: { center: { latitude: lat, longitude: lng }, radius: 40000 } };
      const r = await fetch(`${G}/places:searchText`, {
        method: "POST", headers: { ...gh, "X-Goog-FieldMask": FIELDS.map((f) => "places." + f).join(",") },
        body: JSON.stringify(body), signal: AbortSignal.timeout(10_000),
      });
      if (!r.ok) return json({ error: "google-" + r.status }, 502);
      return json({ places: ((await r.json()).places || []).map(slim) });
    }

    // Details: one counted request per place. The page asks only for places it has not loaded this visit.
    if (b.action === "details") {
      const ids: string[] = [...new Set((Array.isArray(b.ids) ? b.ids : []).map(String))].filter((x) => ID_OK.test(x)).slice(0, 40);
      if (!ids.length) return json({ places: [] });
      if (!(await use("details", ids.length))) return json({ paused: true, kind: "details" });
      const got = await Promise.all(ids.map((id) =>
        fetch(`${G}/places/${id}`, { headers: { ...gh, "X-Goog-FieldMask": FIELDS.join(",") }, signal: AbortSignal.timeout(10_000) })
          .then((r) => r.ok ? r.json() : r.status === 404 ? "gone" : null).catch(() => null)));
      // A place Google no longer knows (404) comes back as {id, gone:true}, so the page can say so.
      // Any other failure comes back as {id, err:true}: the page keeps the place and tries again next visit.
      return json({ places: got.map((p, i) => p === "gone" ? { id: ids[i], gone: true } : p ? slim(p) : { id: ids[i], err: true }) });
    }

    // Photo: Google returns a short-lived picture address; the page loads the picture from there.
    if (b.action === "photo") {
      const name = String(b.name || "");
      if (!PHOTO_OK.test(name)) return json({ error: "bad photo" }, 400);
      const w = Math.min(Math.max(+b.w || 400, 100), 800);
      if (!(await use("photo", 1))) return json({ paused: true, kind: "photo" });
      const r = await fetch(`${G}/${name}/media?maxWidthPx=${w}&skipHttpRedirect=true`, { headers: gh, signal: AbortSignal.timeout(10_000) });
      if (!r.ok) return json({ error: "google-" + r.status }, 502);
      return json({ uri: (await r.json()).photoUri || "" });
    }
    return json({ error: "unknown action" }, 400);
  } catch (_) {
    return json({ error: "google-unreachable" }, 502);
  }
});
