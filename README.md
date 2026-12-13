# Out’n’about · LA

A small static site of vetted LA picks for two, with a heart shortlist that syncs between two people.

- `index.html`, `style.css`, `app.js`: the page. No third-party scripts.
- `data/events.json`: everything that changes each week (headline, weeks, events, curated picks, side panels).
- `config.js`: the Supabase project URL and public anon key. Never put the service_role key here.
- `supabase/setup.sql`: tables, allowlist and row-level security. Real emails go in Supabase only, not in this repo.
- `supabase/plans.sql`: per-person hearts and the shared Booked flag.
- `supabase/hidden.sql`: per-person "Not for me" hides (only you see your own).
- `.github/workflows/keepalive.yml`: pings Supabase twice a week so the free project doesn't pause.

## Updating events

Replace `data/events.json` and push. Keep each event's `id` stable (it is derived from week + title) so hearts carry over.
Each event: `wk`, `cat`, `title`, `day`, `d`, `mon`, `when`, `venue`, `hood`, `drive`, `price`, `ok`, `why`, `url`, `valley`,
optional `sub`, `find`, `limited`, `midweek`, `match` / `ematch: {t: "fav"|"liked"|"like", n (1-3, for "like"), why, src}` (Harlan / Emily, any category), `guess: {h: 0-3, e: 0-3}` (fit when there is no match), `oneoff`, `waitlist`, `soldout`, `reddit` (the subreddit the tip came from, e.g. "r/SFV"; shows an orange "Reddit tip" tag. Only set it when the pick came from a Reddit tip, and still confirm it on the official page).
`new` is the date (YYYY-MM-DD) a card first appeared; the site shows a "Just added" tag that day and the two after. Never re-stamp it on an existing card. The rules for every label and flag (Hidden find, One-off, Valley, drive times, Unconfirmed, Book now, game stars and more) are in the refresh instructions, "Labels, flags and lists".
Categories: music, comedy, beach, sports, museum, books, outdoors, food, holiday, stage, film (special screenings: Q&As, 35mm/70mm, one-night-only), market, pets (dog adoption).
Events in week `w0`, or with `midweek: true`, get the Midweek tag.
Pick score: with `"scoring": 1` at the top level, the site scores every event (taste fit for both people, then one-off, weekend, Valley, confirmed, live hearts and hides) and picks the top 7 itself; `curated` then only supplies tag and why copy. Must-knows (`t: "fav"`) are always top picks. Dog events are scored like any other category. Harlan's account can turn on a score view (person icon, then "Show pick scores"). At most 2 of the 7 picks may be there mainly because of past hearts or bookings (they'd fall under 20 without those points); a third is held back and its breakdown says why (`W.learnedMax`).
"How this works" (person icon) is fixed text in `app.js`, not `intro` from the data: it changes only through a preview PR.

## Security model

Anyone can view the events. Only accounts created in Supabase whose email is in `allowed_users` can read or change hearts.
New sign-ups are turned off in Supabase, and the sign-in request never creates accounts.

## Source status

`sourceRun` in `data/events.json` (`at`, `ok` names, `partly`/`failed` as `{name, why}`) feeds the "Last refresh" line in Taste Profile → Sources: a ✓ count of what read fine, and the ones that didn't fully work in an expandable. Without it, the site falls back to the "Sources" panel.

## Further out tab

`later` in `data/events.json` feeds the "Further out" tab, grouped by month. Each entry: `cat`, `title`, `date` (YYYY-MM-DD, first date),
`when`, `venue`, `hood`, `why`, `url`, `onsale`, `ok` (false shows "On the radar"), optional `id`, `drive`, `price`, `booknow`,
`midweek`, `valley`, `match`, `reddit`, `end` (last date for multi-day runs). Past entries hide themselves automatically.
When an event moves into the next-2-weeks list, copy its `id` onto the new event so hearts carry over.

## Date format (every card)

Every date a person sees names the weekday, the month and the day of the month. The rule lives in `app.js` (`dayLabel`, `withMonth`, `dateBlock`):
1. Date tiles read WEEKDAY / DAY / MONTH, for example SAT / 5 / DEC. The time never replaces the month.
2. The blue time line reads `Sat Dec 5 · 8 PM`. Write `when` that way in `data/events.json`. If a `when` has no month ("Sat · 6:30 PM"), the site adds it from `date`/`iso`.
3. Curated picks use capitals: `SAT DEC 5 · 8 PM`.

## Caching

GitHub Pages caches files for about 10 minutes. When you change `app.js`, `style.css` or `config.js`, bump the `?v=` number on them in `index.html` so browsers pick up the new code. (`data/events.json` is fetched fresh every time, so event updates don't need this.)

## Team home games

`booknow` is the "Book now" box: `[{id, title, when, note, tix, tixLabel}]`. `id` must match a card in `events` or `later` (the "See card" button jumps to it, switching tabs if needed); `tix` is the official ticket page ("Tickets" button, or `tixLabel` such as "Check venue"). Items whose card is past or missing are dropped. Panels titled "Book now" are only a fallback for older data.

`games` lists EVERY home game for kings, ducks, lakers, lafc, galaxy, dodgers: `team`, `date`, `opp`, `time`, `venue`, `url`, optional `note` (a standout "why"), `booknow`, `id` (default `g-<team>-<date>`).
Games on or before `windowEnd` show on "Next 2 weeks"; later ones show on "Further out", one collapsible card per team per month. `teamNotes` adds a caveat line per team (for example a partial schedule).

## Movies

`movies` feeds the "At the movies" group on Next 2 weeks: the 2 or 3 picks for you two first, then everything playing, by theater.

- `updated`, `through` (last showtime date), `note` (what was read and what couldn't be).
- `theaters`: `id`, `name`, `short`, `ab` (3-letter logo), `hood`, `drive`, `valley`, `kind` (chain, indie, rep), `url`, `site`, `note`, `bg`.
- `films`: `id`, `title`, optional `short`, `year`, `dir`, `runtime`, `rating`, `genre`, `cast`, `fmt`, `url`, `poster` (a TMDB poster_path like "/abc.jpg"),
  `pick` (1 to 3), `tag`, `why`, `match` / `ematch` ({`t`, `why`, `because`}, shown as 🎬 H, 🎬 E or 🎬 EH!). `because` is up to 3 `{who, role, films:[[title, rating]]}` (a director, actor or theme, with the rated films behind it); the site draws them as a "Because you rated" strip of small title tiles with the rating. `seen` (their rating) marks a film they've already rated: it shows "Seen · you gave it 9" and isn't picked. Film events in `events` can carry the same `match`.
- `shows`: one per film, theater and day: `film`, `th`, optional `date`, `times`, `sold`, `tag` (Q&A, Midnight…), `note`, `url`, `fmt`.
  Leave out `date` and `times` when a theater's times can't be read; the site shows "Playing this week · Times →" with a link.

A film's heart id is `film-<film id>`, so keep film ids stable between refreshes. Past showtimes hide themselves.

Each person picks up to 3 theaters in the app ("Pick your theaters" inside the group). That choice is saved in the browser (`la-theaters` in localStorage), not in Supabase, so it is per device for now.
- `supabase/taste.sql`: "Your taste" (person icon, then Your taste), one row per person per section: music, movies, sports, stage, comedy, books. Each row's `profile` holds `likes` (kept or added names), `venues` ({fav, avoid}), sports `teams`, music `spotify` (top artists from an uploaded export) and the movie fields. Exports are read in the browser and only a summary is saved, never the raw file. Every section starts prefilled with a guess (`SEED` in app.js), and it autosaves. Only you can see your own.

## Card check

Every card for a single event (the #1 pick, pick tiles, feed, Further out, Saved, search) is drawn from one card model, `cardModel()` in `app.js`. Grouped rows (a film's showtimes, a team's games) reuse the same pieces. Before merging a design change, run:

```
node tests/cards.mjs
```

It opens the site in preview mode and fails if any card is missing a required piece (date with month, Midweek, badges, why line, Spotify, heart, ✕, Calendar, Share, Booked?). The required pieces per card size are `CARD_PARTS` in `app.js`. It needs Playwright with Chromium.

## Places

Saved has a second list for one household: places to go someday (restaurants, bars, bookstores), with no dates. It shows only when the household's `features` list in Supabase holds `places` (`supabase/places.sql`). Place names, photos and ratings come from Google Places and are never stored: the database keeps only Google's place ID plus the household's own type, note, order, hearts and stars. The Google key never reaches the page. It lives in the Supabase secret `GOOGLE_PLACES_KEY`, and the page asks the `places` edge function (`supabase/functions/places/index.ts`), which checks the caller, counts every request and stops each kind at 900 a month, under Google's free 1,000. The written rules sit above `GP_KINDS` in `app.js`. Check with:

```
node tests/places.mjs
```

## Trip mode
The ⌖ pill next to the logo sets a place (one tap uses your location, rounded to about a kilometer), dates and how far you'll go. The site saves the request in Supabase `trips` (`supabase/trips.sql`, behind sign-in), and a Claude run answers it by publishing `data/trips/<trip id>.json`. That file is encrypted with the key in Supabase `trip_key` (`tools/trip-encrypt.mjs`), because the repo is public and a trip feed says when you're away. Signed-in members read the key, the site decrypts the feed in memory and shows it in place of the LA feed until "Back to LA". Hearts work the same, and Saved gets a chip per place once saves span two places. Searches run at the hourly trip check (17 past the hour, 7:17 AM to 10:17 PM Pacific), and the amber box shows when the picks should land. `supabase/trips-instant.sql` also tries to start the search the moment a trip is saved, but as of Dec 2, 2026 Anthropic refuses that call (403, "this project is paused"), so the hourly check does the work. Rules for the run: "Trip requests" in `whats-on-instructions.md`.
