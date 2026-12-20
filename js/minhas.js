// Minha missa: lista as missas deste aparelho (link secreto guardado) e, se logado, as da conta.
const Minhas = (function () {
  const COLS = "slug,nome,grupo,ministerio,cidade,data,tempo_liturgico,criado_em";
  const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const deIso = t => { const p = String(t || "").split("-").map(Number); return p.length === 3 && p[0] > 999 && p[1] && p[2] ? new Date(p[0], p[1] - 1, p[2]) : null; };
  const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const chaveNova = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join("");
  let lista = [], chaves = {}, aberta = "", vinculadas = new Set();

  function locais() {
    const r = {};
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith("msm-chave-")) r[k.slice(10)] = localStorage.getItem(k); } } catch (e) {}
    return r;
  }
  const esquecer = slug => { try { ["msm-chave-", "msm-missa-", "msm-tocou-", "msm-pos-", "msm-aberto-"].forEach(p => localStorage.removeItem(p + slug)); } catch (e) {} };

  function pagina() {
    setTimeout(carregar, 0);
    return `<section class="hero leve"><p class="eyebrow">Neste aparelho e na sua conta</p><h2>Minha missa</h2></section>
      <div id="minhas"><p class="vazio">Carregando…</p></div>`;
  }

  async function carregar() {
    chaves = locais(); const slugs = Object.keys(chaves); let rows = [];
    if (window.db) {
      try {
        const { data: s } = await db.auth.getSession(), u = s && s.session && s.session.user;
        if (u) {
          await Promise.all(slugs.filter(x => !vinculadas.has(x)).map(async x => { await db.rpc("vincular_missa", { p_slug: x, p_chave: chaves[x] }); vinculadas.add(x); }));
          const r = await db.from("missa_donos").select("missas(" + COLS + ")");
          if (!r.error && r.data) rows.push(...r.data.map(x => x.missas).filter(Boolean));
        }
        if (slugs.length) { const r = await db.from("missas").select(COLS).in("slug", slugs); if (!r.error && r.data) rows.push(...r.data); }
      } catch (e) {}
    }
    const vistos = new Set();
    lista = rows.filter(m => !vistos.has(m.slug) && vistos.add(m.slug)).sort((a, b) => String(b.criado_em).localeCompare(String(a.criado_em)));
    desenhar();
  }

  function desenhar() {
    const el = document.getElementById("minhas"); if (!el) return;
    if (!lista.length) { el.innerHTML = `<a class="botao grande" href="#/montar">Montar minha primeira missa</a><p id="minhas-msg" class="msg" role="status"></p>`; return; }
    el.innerHTML = `<a class="botao grande" href="#/montar">Montar nova missa</a><p id="minhas-msg" class="msg" role="status"></p><div class="itens">` + lista.map(m => {
      const d = deIso(m.data), info = d ? Liturgia.info(d) : null, quem = m.ministerio || m.grupo || "Missa de " + m.nome;
      const sub = [quem, m.cidade].filter(Boolean).map(esc).join(" · ");
      return `<div class="minha${m.slug === aberta ? " aberta" : ""}" data-slug="${esc(m.slug)}">
        <button type="button" class="item minha-topo" aria-expanded="${m.slug === aberta}">
          <span class="data">${d ? `${d.getDate()}<small>${MESES[d.getMonth()]}</small>` : "✠"}</span>
          <span class="info"><b>${esc(info ? info.nome : "Missa de " + m.nome)}</b><small>${sub}</small></span><span class="seta" aria-hidden="true">›</span></button>
        <div class="acoes"${m.slug === aberta ? "" : " hidden"}>
          <button type="button" class="botao" data-acao="abrir">Abrir no modo missa</button>
          <button type="button" class="botao sec" data-acao="editar">Editar</button>
          <button type="button" class="botao sec" data-acao="compartilhar">Compartilhar</button>
          <button type="button" class="botao sec" data-acao="duplicar">Duplicar</button>
          <button type="button" class="link-btn" data-acao="apagar">Apagar</button></div></div>`;
    }).join("") + "</div>";
  }
  const msg = (t, erro) => { const m = document.getElementById("minhas-msg"); if (m) { m.textContent = t; m.className = "msg " + (erro ? "erro" : "ok"); } };

  async function duplicar(slug) {
    msg("Duplicando…");
    const { data: m, error } = await db.from("missas").select("nome,grupo,ministerio,cidade,missa_cantos(momento,ordem,canto_id)").eq("slug", slug).maybeSingle();
    if (error || !m) return msg("Não foi possível duplicar.", true);
    const h = new Date(), dom = new Date(h.getFullYear(), h.getMonth(), h.getDate() + (7 - h.getDay()) % 7), chave = chaveNova();
    const itens = m.missa_cantos.slice().sort((a, b) => a.ordem - b.ordem).map((x, i) => ({ momento: x.momento, canto_id: x.canto_id, ordem: i }));
    const r = await db.rpc("salvar_missa", { p_slug: null, p_chave: chave, p_itens: itens,
      p_missa: { nome: m.nome, grupo: "", ministerio: m.ministerio || m.grupo || "", cidade: m.cidade || "", data: iso(dom), tempo_liturgico: Liturgia.info(dom).tempo } });
    if (r.error) return msg("Não foi possível duplicar.", true);
    try { localStorage.setItem("msm-chave-" + r.data, chave); } catch (e) {}
    location.hash = "#/editar/" + r.data + "/" + chave; // abre a cópia para ajustar data e cantos
  }
  async function apagar(slug) {
    if (!confirm("Apagar esta missa? Não dá para desfazer.")) return;
    const { error } = await db.rpc("apagar_missa", { p_slug: slug, p_chave: chaves[slug] || "conta" });
    if (error) return msg("Não foi possível apagar. Entre na conta ou use o aparelho onde a missa foi criada.", true);
    esquecer(slug); lista = lista.filter(m => m.slug !== slug); aberta = ""; desenhar(); msg("Missa apagada.");
  }
  async function compartilhar(slug) {
    const m = lista.find(x => x.slug === slug), url = Missa.linkMissa(slug), texto = `Missa de ${m ? m.nome : ""} — ${url}`;
    if (navigator.share) { try { await navigator.share({ title: "Monte Sua Missa", text: texto, url }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
    try { await navigator.clipboard.writeText(url); msg("Link copiado."); } catch (e) { msg(url); }
  }

  document.addEventListener("click", e => {
    const raiz = e.target.closest && e.target.closest("#minhas"); if (!raiz) return;
    const card = e.target.closest(".minha"); if (!card) return;
    const slug = card.dataset.slug, b = e.target.closest("[data-acao]");
    if (!b) { if (e.target.closest(".minha-topo")) { aberta = aberta === slug ? "" : slug; desenhar(); } return; }
    const a = b.dataset.acao;
    if (a === "abrir") location.hash = "#/missa/" + slug;
    else if (a === "editar") location.hash = "#/editar/" + slug + "/" + (chaves[slug] || "conta");
    else if (a === "compartilhar") compartilhar(slug);
    else if (a === "duplicar") duplicar(slug);
    else if (a === "apagar") apagar(slug);
  });
  return { pagina };
})();
