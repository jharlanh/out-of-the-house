// Public settings for the shared shortlist. These two values are safe to publish:
// the anon key only allows what the database's row-level security rules allow,
// and those rules only let the two allowlisted emails read or change hearts.
// Never put the service_role key here.
window.OOTH_CONFIG = {
  SUPABASE_URL: "https://igbdgbqxagxfppxeshjr.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_daNaVCSfYS7wm2QVqqHJQA_jQ48QrbP"
};
