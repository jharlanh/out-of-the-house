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
optional `sub`, `find`, `limited`, `midweek`, `match: {t: "liked"|"like", why}`, `reddit` (the subreddit the tip came from, e.g. "r/SFV"; shows an orange "Reddit tip" tag. Only set it when the pick came from a Reddit tip, and still confirm it on the official page).
Categories: music, comedy, beach, sports, museum, books, outdoors, food, holiday, stage, market, pets (dog adoption).
Events in week `w0`, or with `midweek: true`, get the Midweek tag.

## Security model

Anyone can view the events. Only accounts created in Supabase whose email is in `allowed_users` can read or change hearts.
New sign-ups are turned off in Supabase, and the sign-in request never creates accounts.

## Further out tab

`later` in `data/events.json` feeds the "Further out" tab, grouped by month. Each entry: `cat`, `title`, `date` (YYYY-MM-DD, first date),
`when`, `venue`, `hood`, `why`, `url`, `onsale`, `ok` (false shows "On the radar"), optional `id`, `drive`, `price`, `booknow`,
`midweek`, `valley`, `match`, `reddit`, `end` (last date for multi-day runs). Past entries hide themselves automatically.
When an event moves into the next-2-weeks list, copy its `id` onto the new event so hearts carry over.

## Caching

GitHub Pages caches files for about 10 minutes. When you change `app.js`, `style.css` or `config.js`, bump the `?v=` number on them in `index.html` so browsers pick up the new code. (`data/events.json` is fetched fresh every time, so event updates don't need this.)

## Team home games

`games` lists EVERY home game for kings, ducks, lakers, lafc, galaxy, dodgers: `team`, `date`, `opp`, `time`, `venue`, `url`, optional `note` (a standout "why"), `booknow`, `id` (default `g-<team>-<date>`).
Games on or before `windowEnd` show on "Next 2 weeks"; later ones show on "Further out", one collapsible card per team per month. `teamNotes` adds a caveat line per team (for example a partial schedule).
