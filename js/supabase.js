(function () {
  // Só para tests/e2e.html: a página de testes (mesma origem) entrega um banco falso, para não gravar no Supabase de verdade.
  let teste = null; try { teste = window.parent !== window && window.parent.__MSM_TESTE_DB; } catch (e) {}
  const ok = window.supabase && !CONFIG.SUPABASE_URL.startsWith("COLE");
  window.db = teste || (ok ? window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY) : null);
})();
