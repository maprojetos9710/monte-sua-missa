// Cadastro e lista de cantos. Guarda só o link do Cifra Club (nunca letra nem cifra).
const Cantos = (function () {
  const MOMENTOS = { entrada: "Entrada", penitencial: "Ato penitencial", gloria: "Glória", salmo: "Salmo", aclamacao: "Aclamação",
    ofertorio: "Ofertório", santo: "Santo", cordeiro: "Cordeiro", comunhao: "Comunhão", acao: "Ação de graças", final: "Final" };
  const TEMPOS = { advento: "Advento", natal: "Natal", comum: "Tempo Comum", quaresma: "Quaresma", pascoa: "Páscoa", qualquer: "Qualquer tempo" };
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Aceita só links do Cifra Club e tira parâmetros, para evitar canto repetido.
  function normalizar(texto) {
    const m = String(texto || "").match(/https?:\/\/(?:www\.)?cifraclub\.com\.br\/[^\s]*/i);
    if (!m) return null;
    try {
      const u = new URL(m[0]);
      const caminho = u.pathname.replace(/\/+$/, "");
      if (caminho.split("/").filter(Boolean).length < 2) return null; // precisa de artista/música
      return "https://www.cifraclub.com.br" + caminho.toLowerCase() + "/";
    } catch (e) { return null; }
  }
  const buscaUrl = t => "https://www.cifraclub.com.br/?q=" + encodeURIComponent(t);
  const caixas = (nome, lista, marcados) => Object.entries(lista).map(([k, v]) =>
    `<label class="chip"><input type="checkbox" name="${nome}" value="${k}"${marcados.includes(k) ? " checked" : ""}><span>${v}</span></label>`).join("");

  function pagina() {
    const t = Liturgia.info(new Date()).tempo;
    setTimeout(() => iniciar(t), 0);
    const link = window.LINK_COMPARTILHADO || ""; window.LINK_COMPARTILHADO = "";
    return `<section class="hero leve"><p class="eyebrow">${esc(TEMPOS[t])}</p><h2>Cantos</h2><p class="sub">Sua biblioteca para montar a missa</p></section>
      <details class="cartao novo"${link ? " open" : ""}><summary>Adicionar canto</summary>
      <form id="form-canto" novalidate>
        <label>Título<input name="titulo" required autocomplete="off"></label>
        <label>Autor (opcional)<input name="autor" autocomplete="off"></label>
        <button type="button" class="botao sec" id="buscar">Buscar no Cifra Club</button>
        <label>Link do Cifra Club<input name="link" inputmode="url" placeholder="Cole o link aqui" value="${esc(link)}" required></label>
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
    f.buscar.onclick = () => {
      const q = f.titulo.value.trim();
      if (!q) return mensagem("Digite o título para buscar.", true);
      window.open(buscaUrl(q + " " + f.autor.value.trim()), "_blank", "noopener");
    };
    f.onsubmit = e => { e.preventDefault(); salvar(f); };
    ["busca", "filtro-tempo", "filtro-momento"].forEach(id => { const e = document.getElementById(id); e.oninput = e.onchange = () => desenhar(tempo); });
    carregar(tempo);
  }
  function mensagem(t, erro) { const m = document.getElementById("msg"); if (m) { m.textContent = t; m.className = "msg " + (erro ? "erro" : "ok"); } }

  async function salvar(f) {
    if (!db) return mensagem("Banco não configurado (js/config.js).", true);
    const titulo = f.titulo.value.trim(), link = normalizar(f.link.value);
    const momentos = [...f.querySelectorAll("[name=momento]:checked")].map(i => i.value);
    const tempos = [...f.querySelectorAll("[name=tempo]:checked")].map(i => i.value);
    if (!titulo) return mensagem("Falta o título.", true);
    if (!link) return mensagem("O link precisa ser de uma música do Cifra Club (cifraclub.com.br/artista/musica).", true);
    if (!momentos.length) return mensagem("Escolha ao menos um momento da missa.", true);
    if (!tempos.length) return mensagem("Escolha ao menos um tempo litúrgico.", true);
    const { error } = await db.from("cantos").insert({ titulo, autor: f.autor.value.trim() || null, link_cifraclub: link,
      momentos, tempos, tom: f.tom.value.trim() || null });
    if (error) return mensagem(error.code === "23505" ? "Esse canto já está cadastrado." : "Não foi possível salvar. Tente de novo.", true);
    mensagem("Canto salvo!");
    f.titulo.value = f.autor.value = f.link.value = f.tom.value = "";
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
      <a class="redondo" href="${esc(c.link_cifraclub)}" target="_blank" rel="noopener" aria-label="Abrir cifra de ${esc(c.titulo)}">↗</a></div>`;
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
  return { pagina, normalizar, MOMENTOS, TEMPOS };
})();
