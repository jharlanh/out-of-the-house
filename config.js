// Public settings for the shared shortlist. These two values are safe to publish:
// the anon key only allows what the database's row-level security rules allow,
// and those rules only let the two allowlisted emails read or change hearts.
// Never put the service_role key here.
window.OOTH_CONFIG = {
  SUPABASE_URL: "https://igbdgbqxagxfppxeshjr.supabase.co",
  // Spotify "Connect" button: the Client ID of your Spotify developer app (public, safe to publish).
  // Leave it empty and the button stays hidden.
  SPOTIFY_CLIENT_ID: "",
  SUPABASE_ANON_KEY: "sb_publishable_daNaVCSfYS7wm2QVqqHJQA_jQ48QrbP"
};
