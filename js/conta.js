// Login opcional (Google ou e-mail com link mágico): o site funciona igual sem entrar.
// Entrar só mostra o nome e permite sair.
(function () {
  const topo = document.querySelector(".topo");
  if (!topo || !window.db) return; // sem banco configurado, sem botão
  const botao = document.createElement("button");
  botao.type = "button"; botao.className = "conta";
  topo.appendChild(botao);
  const nome = u => (u.user_metadata && (u.user_metadata.name || u.user_metadata.full_name)) || u.email || "Conta";
  function mostrar(sessao) {
    const u = sessao && sessao.user;
    botao.textContent = u ? "Sair (" + nome(u).split(" ")[0] + ")" : "Login";
    botao.setAttribute("aria-label", u ? "Sair da conta" : "Login com Google ou e-mail (opcional)");
    botao.dataset.logado = u ? "1" : "";
  }

  const volta = () => location.origin + location.pathname;
  const dlg = document.createElement("dialog");
  dlg.className = "login-dlg";
  dlg.innerHTML = `<form method="dialog" class="login-form">
    <h2>Entrar</h2><p class="dica">Opcional: o site funciona igual sem entrar.</p>
    <button type="button" class="botao sec" data-p="google">Entrar com Google</button>
    <label>Ou com e-mail<input type="email" name="email" autocomplete="email" inputmode="email" placeholder="seu@email.com"></label>
    <button type="button" class="botao" data-p="email">Receber link por e-mail</button>
    <p class="msg" role="status"></p>
    <button class="link-btn" value="x">Fechar</button></form>`;
  document.body.appendChild(dlg);
  const msg = (t, erro) => { const m = dlg.querySelector(".msg"); m.textContent = t; m.className = "msg " + (erro ? "erro" : "ok"); };

  dlg.addEventListener("click", async e => {
    const p = e.target.closest("[data-p]"); if (!p) return;
    const prov = p.dataset.p;
    if (prov === "email") {
      const email = dlg.querySelector("[name=email]").value.trim();
      if (!/^\S+@\S+\.\S+$/.test(email)) return msg("Digite um e-mail válido.", true);
      const { error } = await db.auth.signInWithOtp({ email, options: { emailRedirectTo: volta() } });
      return error ? msg("Não foi possível enviar o link. Tente de novo.", true) : msg("Pronto! Abra o link que enviamos para " + email + ".");
    }
    const { error } = await db.auth.signInWithOAuth({ provider: prov, options: { redirectTo: volta() } });
    if (error) msg("Login Google ainda não está ativado no Supabase.", true);
  });

  botao.onclick = () => {
    if (botao.dataset.logado) return db.auth.signOut();
    msg("", false); dlg.showModal();
  };
  db.auth.getSession().then(({ data }) => mostrar(data.session));
  db.auth.onAuthStateChange((_e, sessao) => { mostrar(sessao); if (sessao && dlg.open) dlg.close(); });
})();
