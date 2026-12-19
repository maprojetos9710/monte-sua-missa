(function () {
  const ok = window.supabase && !CONFIG.SUPABASE_URL.startsWith("COLE");
  window.db = ok ? window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY) : null;
})();
