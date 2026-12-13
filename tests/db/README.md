# Household privacy test (local Postgres, no Supabase needed)

Run: `PGHOST=/tmp PGPORT=5499 PGUSER=postgres tests/db/run.sh` against any throwaway local Postgres 16.

1. `supabase-shim.sql` fakes Supabase's roles, `auth.jwt()` and `extensions` schema.
2. `run.sh` applies every file in `supabase/` in the order it was run on the live database
   (setup, plans, hidden, details, taste, learn, trips, progress, activities, `seed.sql`, households,
   categories, onboarding, security-dec10, meter-uploads, places). Add each new SQL file to that list.
3. `seed.sql` adds two LA users (h@x.com Harlan, e@x.com Emily) with a heart, booking, plan note, trip and shortlist row.
4. `households-leak.sql` adds a test sister household, prints what each person can see, then runs hard checks.

Pass = the script ends with `PASS`. It stops with a `LEAK:` error if the sister can see LA hearts, trips,
shortlist or names on her meter, if Emily's meter shows the sister, if the sister can file a trip in the LA
household, if the retired shortlist is still writable, or if taste_progress(), get_plans() or get_signals()
lost its household filter, if a household without the Places switch can see, add or count saved places, if one
person can change another's stars, or if a signed-in person can move the Google request counter (what happened when categories.sql re-created the meter on Dec 3, 2026).
