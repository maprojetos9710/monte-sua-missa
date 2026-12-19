// Login Google opcional: o site funciona igual sem entrar. Entrar só mostra o nome e permite sair.
(function () {
  const topo = document.querySelector(".topo");
  if (!topo || !window.db) return; // sem banco configurado, sem botão
  const botao = document.createElement("button");
  botao.type = "button"; botao.className = "conta";
  topo.appendChild(botao);
  const nome = u => (u.user_metadata && (u.user_metadata.name || u.user_metadata.full_name)) || u.email || "Conta";
  function mostrar(sessao) {
    const u = sessao && sessao.user;
    botao.textContent = u ? "Sair (" + nome(u).split(" ")[0] + ")" : "Entrar com Google";
    botao.setAttribute("aria-label", u ? "Sair da conta Google" : "Entrar com Google (opcional)");
    botao.dataset.logado = u ? "1" : "";
  }
  botao.onclick = async () => {
    if (botao.dataset.logado) return db.auth.signOut();
    const { error } = await db.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + location.pathname } });
    if (error) alert("Login Google ainda não está ativado no Supabase.");
  };
  db.auth.getSession().then(({ data }) => mostrar(data.session));
  db.auth.onAuthStateChange((_e, sessao) => mostrar(sessao));
})();
