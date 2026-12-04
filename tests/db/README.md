# Household privacy test (local Postgres, no Supabase needed)

1. `supabase-shim.sql` fakes Supabase's roles, `auth.jwt()` and `extensions` schema.
2. Run setup, plans, hidden, details, taste, learn, progress, activities, trips, then households.sql.
3. Seed two LA users (h@x.com Harlan, e@x.com Emily) with a heart, booking, plan note, trip and shortlist row.
4. `households-leak.sql` adds a test sister household and checks, as each person, what they can see.

Pass = the sister sees only her own rows (trips, trip key, shortlist, Harlan/Emily hearts and taste progress all 0 or empty),
Emily sees none of the sister's, `pilot_usage()` is null for everyone but the admin, and a signed-up stranger sees nothing.
