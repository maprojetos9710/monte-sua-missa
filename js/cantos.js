// Cadastro e lista de cantos. Guarda só os links de cifra e letra (nunca o conteúdo).
const Cantos = (function () {
  const MOMENTOS = { entrada: "Entrada", penitencial: "Ato penitencial", gloria: "Glória", salmo: "Salmo", aclamacao: "Aclamação",
    ofertorio: "Ofertório", santo: "Santo", cordeiro: "Cordeiro", comunhao: "Comunhão", acao: "Ação de graças", final: "Final" };
  const TEMPOS = { advento: "Advento", natal: "Natal", comum: "Tempo Comum", quaresma: "Quaresma", pascoa: "Páscoa", qualquer: "Qualquer tempo" };
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Sites aceitos (só o link é guardado). Para incluir outro site, acrescente uma linha aqui.
  const SITES = {
    cifra: [
      { id: "cifraclub", nome: "Cifra Club", host: "cifraclub.com.br", busca: t => "https://www.cifraclub.com.br/?q=" + encodeURIComponent(t) },
      { id: "cifras", nome: "Cifras.com.br", host: "cifras.com.br" }],
    letra: [
      { id: "letras", nome: "Letras.mus.br", host: "letras.mus.br", busca: t => "https://www.letras.mus.br/?q=" + encodeURIComponent(t) },
      { id: "vagalume", nome: "Vagalume", host: "vagalume.com.br" },
      { id: "cifraclub", nome: "Cifra Club", host: "cifraclub.com.br", busca: t => "https://www.cifraclub.com.br/?q=" + encodeURIComponent(t) }]
  };
  // sem busca própria conhecida, procura no Google só dentro do site
  const buscaUrl = (site, t) => site.busca ? site.busca(t) : "https://www.google.com/search?q=" + encodeURIComponent("site:" + site.host + " " + t);

  // Aceita só links dos sites da lista e tira parâmetros, para evitar canto repetido.
  function normalizar(texto, tipo) {
    const m = String(texto || "").match(/https?:\/\/[^\s]+/i);
    if (!m) return null;
    try {
      const u = new URL(m[0]), host = u.hostname.toLowerCase().replace(/^www\./, "");
      const site = SITES[tipo || "cifra"].find(x => host === x.host);
      if (!site) return null;
      const caminho = u.pathname.replace(/\/+$/, "");
      if (caminho.split("/").filter(Boolean).length < (site.id === "cifras" ? 1 : 2)) return null; // precisa de artista/música
      return "https://www." + site.host + (site.id === "cifraclub" ? caminho.toLowerCase() : caminho) + "/";
    } catch (e) { return null; }
  }
  const nomeDoSite = url => { try { const h = new URL(url).hostname.replace(/^www\./, ""); return [...SITES.cifra, ...SITES.letra].find(x => x.host === h)?.nome || h; } catch (e) { return ""; } };
  const caixas = (nome, lista, marcados) => Object.entries(lista).map(([k, v]) =>
    `<label class="chip"><input type="checkbox" name="${nome}" value="${k}"${marcados.includes(k) ? " checked" : ""}><span>${v}</span></label>`).join("");

  function pagina() {
    const t = Liturgia.info(new Date()).tempo;
    setTimeout(() => iniciar(t), 0);
    const link = window.LINK_COMPARTILHADO || ""; window.LINK_COMPARTILHADO = "";
    const soLetra = link && !normalizar(link, "cifra") && normalizar(link, "letra"); // link compartilhado de site de letra
    const cifraC = soLetra ? "" : link, letraC = soLetra ? link : "";
    const opcoes = tipo => SITES[tipo].map(x => `<option value="${x.id}">${esc(x.nome)}</option>`).join("");
    return `<section class="hero leve"><p class="eyebrow">${esc(TEMPOS[t])}</p><h2>Cantos</h2><p class="sub">Sua biblioteca para montar a missa</p></section>
      <details class="cartao novo"${link ? " open" : ""}><summary>Adicionar canto</summary>
      <form id="form-canto" novalidate>
        <label>Título<input name="titulo" required autocomplete="off"></label>
        <label>Autor (opcional)<input name="autor" autocomplete="off"></label>
        <label>Link da cifra<input name="link" inputmode="url" placeholder="Cole o link da cifra" value="${esc(cifraC)}"></label>
        <div class="busca-site"><select name="site-cifra" aria-label="Site da cifra">${opcoes("cifra")}</select><button type="button" class="botao sec" id="buscar-cifra">Buscar cifra</button></div>
        <label>Link da letra<input name="letra" inputmode="url" placeholder="Cole o link da letra" value="${esc(letraC)}"></label>
        <div class="busca-site"><select name="site-letra" aria-label="Site da letra">${opcoes("letra")}</select><button type="button" class="botao sec" id="buscar-letra">Buscar letra</button></div>
        <p class="dica">Cifra e letra são opcionais, mas coloque ao menos uma. Cada uma pode ser de um site.</p>
        <fieldset><legend>Momento da missa</legend><div class="chips">${caixas("momento", MOMENTOS, [])}</div></fieldset>
        <fieldset><legend>Tempo litúrgico</legend><div class="chips">${caixas("tempo", TEMPOS, [t])}</div></fieldset>
        <label>Tom (opcional)<input name="tom" maxlength="6" placeholder="Ex.: G"></label>
        <button class="botao" type="submit">Salvar canto</button>
        <p id="msg" class="msg" role="status"></p>
      </form></details>
      <div class="secao"><h2>Cantos cadastrados</h2></div>
      <div class="filtros"><input type="search" id="busca" placeholder="Buscar por título ou autor" aria-label="Buscar canto" autocomplete="off">
        <select id="filtro-tempo" aria-label="Tempo litúrgico"><option value="">Todos os tempos</option>${Object.entries(TEMPOS).map(([k, v]) => `<option value="${k}"${k === t ? " selected" : ""}>${v}${k === t ? " (atual)" : ""}</option>`).join("")}</select>
        <select id="filtro-momento" aria-label="Momento da missa"><option value="">Todos os momentos</option>${Object.entries(MOMENTOS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></div>
      <div id="lista" class="itens"></div>`;
  }

  let todos = [];
  function iniciar(tempo) {
    const f = document.getElementById("form-canto");
    if (!f) return;
    ["cifra", "letra"].forEach(tipo => document.getElementById("buscar-" + tipo).onclick = () => {
      const q = f.titulo.value.trim();
      if (!q) return mensagem("Digite o título para buscar.", true);
      const site = SITES[tipo].find(x => x.id === f["site-" + tipo].value);
      window.open(buscaUrl(site, (q + " " + f.autor.value.trim()).trim()), "_blank", "noopener");
    });
    f.onsubmit = e => { e.preventDefault(); salvar(f); };
    ["busca", "filtro-tempo", "filtro-momento"].forEach(id => { const e = document.getElementById(id); e.oninput = e.onchange = () => desenhar(tempo); });
    carregar(tempo);
  }
  function mensagem(t, erro) { const m = document.getElementById("msg"); if (m) { m.textContent = t; m.className = "msg " + (erro ? "erro" : "ok"); } }

  async function salvar(f) {
    if (!db) return mensagem("Banco não configurado (js/config.js).", true);
    const titulo = f.titulo.value.trim(), bruto = f.link.value.trim(), brutoL = f.letra.value.trim();
    const link = bruto ? normalizar(bruto, "cifra") : null, letra = brutoL ? normalizar(brutoL, "letra") : null;
    const momentos = [...f.querySelectorAll("[name=momento]:checked")].map(i => i.value);
    const tempos = [...f.querySelectorAll("[name=tempo]:checked")].map(i => i.value);
    if (!titulo) return mensagem("Falta o título.", true);
    if (!bruto && !brutoL) return mensagem("Coloque o link da cifra ou da letra.", true);
    if (bruto && !link) return mensagem("O link da cifra precisa ser de um site aceito: " + SITES.cifra.map(x => x.nome).join(", ") + ".", true);
    if (brutoL && !letra) return mensagem("O link da letra precisa ser de um site aceito: " + SITES.letra.map(x => x.nome).join(", ") + ".", true);
    if (!momentos.length) return mensagem("Escolha ao menos um momento da missa.", true);
    if (!tempos.length) return mensagem("Escolha ao menos um tempo litúrgico.", true);
    const { error } = await db.from("cantos").insert({ titulo, autor: f.autor.value.trim() || null, link_cifraclub: link, link_letra: letra,
      momentos, tempos, tom: f.tom.value.trim() || null });
    if (error) return mensagem(error.code === "23505" ? "Esse canto já está cadastrado." : "Não foi possível salvar. Tente de novo.", true);
    mensagem("Canto salvo!");
    f.titulo.value = f.autor.value = f.link.value = f.letra.value = f.tom.value = "";
    f.querySelectorAll("[name=momento]").forEach(i => i.checked = false);
    carregar(Liturgia.info(new Date()).tempo);
  }

  async function carregar(tempo) {
    const el = document.getElementById("lista");
    if (!db) { el.innerHTML = '<p class="aviso">Banco não configurado.</p>'; return; }
    el.textContent = "Carregando…";
    const { data, error } = await db.from("cantos").select("*").order("titulo");
    // a ordem final é feita em desenhar(): momento da missa e depois título
    if (error) { el.innerHTML = '<p class="aviso">Não foi possível carregar os cantos.</p>'; return; }
    todos = data; desenhar(tempo);
  }
  const sem = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const ordem = Object.keys(MOMENTOS);
  const primeiro = c => Math.min(...c.momentos.map(m => ordem.indexOf(m)).filter(i => i >= 0), 99);
  function cartao(c) {
    return `<div class="item"><span class="info"><small class="rotulo">${c.momentos.map(m => esc(MOMENTOS[m] || m)).join(" · ")}</small>
      <b>${esc(c.titulo)}${c.tom ? ` <span class="tom">${esc(c.tom)}</span>` : ""}</b>${c.autor ? `<small>${esc(c.autor)}</small>` : ""}</span>
      <span class="links">${c.link_cifraclub ? `<a class="redondo" href="${esc(c.link_cifraclub)}" target="_blank" rel="noopener" aria-label="Abrir cifra de ${esc(c.titulo)} (${esc(nomeDoSite(c.link_cifraclub))})">↗</a>` : ""}${c.link_letra ? `<a class="redondo letra" href="${esc(c.link_letra)}" target="_blank" rel="noopener" aria-label="Abrir letra de ${esc(c.titulo)} (${esc(nomeDoSite(c.link_letra))})">Aa</a>` : ""}</span></div>`;
  }
  function desenhar() {
    const el = document.getElementById("lista"); if (!el) return;
    const q = sem(document.getElementById("busca").value), tem = document.getElementById("filtro-tempo").value, mom = document.getElementById("filtro-momento").value;
    const l = todos.filter(c => (!tem || c.tempos.includes(tem) || c.tempos.includes("qualquer")) && (!mom || c.momentos.includes(mom))
      && (!q || sem(c.titulo + " " + (c.autor || "")).includes(q)))
      .sort((a, b) => primeiro(a) - primeiro(b) || sem(a.titulo).localeCompare(sem(b.titulo), "pt"));
    if (!l.length) { el.innerHTML = '<p class="vazio">Nenhum canto encontrado.</p>'; return; }
    let html = "", atual = -1;
    l.forEach(c => { const g = mom ? -2 : primeiro(c);
      if (g !== atual) { atual = g; if (g !== -2) html += `<h3 class="grupo-titulo">${esc(MOMENTOS[ordem[g]] || "Outros")}</h3>`; }
      html += cartao(c); });
    el.innerHTML = html;
  }
  return { pagina, normalizar, SITES, MOMENTOS, TEMPOS };
})();
