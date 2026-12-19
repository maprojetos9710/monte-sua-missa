// Montar a missa (um canto por momento), salvar e ver a missa pública pelo link.
const Missa = (function () {
  const M = Cantos.MOMENTOS, ORDEM = Object.keys(M);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const linkMissa = slug => location.origin + location.pathname.replace(/[^/]*$/, "") + "missa/" + slug + "/"; // 404.html leva ao app enquanto a página estática não existe
  // Glória some no Advento e na Quaresma; na Quaresma a aclamação é sem Aleluia.
  const momentosDo = t => ORDEM.filter(m => !(m === "gloria" && (t === "advento" || t === "quaresma")));
  const nomeMomento = (m, t) => m === "aclamacao" && t === "quaresma" ? "Aclamação (sem Aleluia)" : M[m];

  let cantos = [], tempo = "";
  function montar() {
    const info = Liturgia.info(new Date()); tempo = info.tempo;
    setTimeout(iniciar, 0);
    return `<section class="hero leve"><p class="eyebrow">${esc(info.tempoNome)} · Ano ${info.anoDomingo}</p><h2>Montar a missa</h2><p class="sub">${esc(info.nome)}</p></section>
      <form id="form-missa" novalidate>
        <div class="secao"><h2>Cantos</h2><p>Escolha um canto para cada momento</p></div>
        <div id="momentos" class="campos"><p class="vazio">Carregando cantos…</p></div>
        <div class="secao"><h2>Sobre a missa</h2><p>Aparece na página pública</p></div>
        <div class="cartao campos-form">
        <label>Seu nome<input name="nome" required autocomplete="name"></label>
        <label>Grupo (opcional)<input name="grupo" autocomplete="off"></label>
        <label>Ministério (opcional)<input name="ministerio" autocomplete="off" placeholder="Ex.: Ministério de Música"></label>
        <label>Cidade<input name="cidade" autocomplete="address-level2"></label></div>
        <button class="botao grande" type="submit">Salvar missa</button>
        <p id="msg" class="msg" role="status"></p>
      </form><div id="pronta" class="cartao pronta"></div>`;
  }
  async function iniciar() {
    const f = document.getElementById("form-missa"); if (!f) return;
    const box = document.getElementById("momentos");
    if (!db) { box.innerHTML = '<p class="aviso">Banco não configurado (js/config.js).</p>'; return; }
    const { data, error } = await db.from("cantos").select("id,titulo,autor,momentos,tempos").order("titulo");
    if (error) { box.innerHTML = '<p class="aviso">Não foi possível carregar os cantos.</p>'; return; }
    cantos = data;
    box.innerHTML = momentosDo(tempo).map(m => {
      const ops = cantos.filter(c => c.momentos.includes(m) && (c.tempos.includes(tempo) || c.tempos.includes("qualquer")));
      return `<label>${esc(nomeMomento(m, tempo))}<select name="m_${m}"><option value="">— escolher —</option>${
        ops.map(c => `<option value="${c.id}">${esc(c.titulo)}${c.autor ? " — " + esc(c.autor) : ""}</option>`).join("")}</select></label>`;
    }).join("");
    f.onsubmit = e => { e.preventDefault(); salvar(f); };
  }
  function msg(t, erro) { const m = document.getElementById("msg"); if (m) { m.textContent = t; m.className = "msg " + (erro ? "erro" : "ok"); } }

  async function salvar(f) {
    const nome = f.nome.value.trim(), cidade = f.cidade.value.trim();
    const itens = momentosDo(tempo).map((m, i) => ({ momento: m, canto_id: f["m_" + m] && f["m_" + m].value, ordem: i })).filter(x => x.canto_id);
    if (!nome) return msg("Falta o seu nome.", true);
    if (!cidade) return msg("Falta a cidade.", true);
    if (!itens.length) return msg("Escolha ao menos um canto.", true);
    const btn = f.querySelector("button[type=submit]"); btn.disabled = true;
    const { data: missa, error } = await db.from("missas").insert({ nome, grupo: f.grupo.value.trim() || null,
      ministerio: f.ministerio.value.trim() || null, cidade, tempo_liturgico: tempo }).select("id,slug").single();
    if (error) { btn.disabled = false; return msg("Não foi possível salvar a missa. Tente de novo.", true); }
    const { error: e2 } = await db.from("missa_cantos").insert(itens.map(x => ({ ...x, missa_id: missa.id })));
    btn.disabled = false;
    if (e2) return msg("A missa foi criada, mas os cantos não foram salvos. Tente de novo.", true);
    msg("Missa salva!");
    const url = linkMissa(missa.slug), texto = `Missa montada por ${nome} — ${url}`;
    document.getElementById("pronta").innerHTML = `<p>Link da missa:</p><input readonly value="${esc(url)}" onfocus="this.select()">
      <a class="botao" href="https://wa.me/?text=${encodeURIComponent(texto)}" target="_blank" rel="noopener">Enviar no WhatsApp</a>
      <a class="botao sec" href="#/missa/${missa.slug}">Ver a missa</a>`;
  }

  // Página pública = modo missa: um botão grande por momento.
  function ver(slug) {
    setTimeout(() => carregarMissa(slug), 0);
    return `<div id="missa-pub"><p class="vazio">Carregando…</p></div>`;
  }
  async function buscar(slug) {
    const chave = "msm-missa-" + slug;
    if (db && navigator.onLine !== false) {
      const { data, error } = await db.from("missas")
        .select("nome,grupo,ministerio,cidade,data,tempo_liturgico,missa_cantos(momento,ordem,cantos(titulo,autor,tom,link_cifraclub))")
        .eq("slug", slug).maybeSingle();
      if (data) { try { localStorage.setItem(chave, JSON.stringify(data)); } catch (e) {} return data; }
      if (!error) return null;
    }
    try { return JSON.parse(localStorage.getItem(chave)); } catch (e) { return null; }
  }
  let wake = null, ouvinte = null;
  async function manterAcesa() {
    try { if ("wakeLock" in navigator && document.visibilityState === "visible") wake = await navigator.wakeLock.request("screen"); } catch (e) {}
  }
  async function carregarMissa(slug) {
    const el = document.getElementById("missa-pub"); if (!el) return;
    const data = await buscar(slug);
    if (!data) { el.innerHTML = '<p class="aviso">Missa não encontrada.</p>'; return; }
    const t = data.tempo_liturgico, itens = data.missa_cantos.slice().sort((a, b) => a.ordem - b.ordem);
    const quem = [data.grupo, data.ministerio, data.cidade].filter(Boolean).map(esc).join(" · ");
    const chaveT = "msm-tocou-" + slug;
    let tocou = []; try { tocou = JSON.parse(localStorage.getItem(chaveT)) || []; } catch (e) {}
    let aberto = null;
    const corT = { advento: "roxo", quaresma: "roxo", natal: "branco", pascoa: "branco", comum: "verde" }[t] || "verde";
    el.innerHTML = `<section class="hero leve cor-${corT}"><p class="eyebrow">Modo missa · ${esc(Cantos.TEMPOS[t] || "")}</p><h2>Missa de ${esc(data.nome)}</h2>${quem ? `<p class="sub">${quem}</p>` : ""}</section><div class="modo">` + itens.map((i, n) =>
      `<a class="mbtn" data-n="${n}" href="${esc(i.cantos.link_cifraclub)}" target="_blank" rel="noopener">
        <span class="num" aria-hidden="true">${n + 1}</span>
        <span class="txt"><small>${esc(nomeMomento(i.momento, t))}</small>
        <b>${esc(i.cantos.titulo)}${i.cantos.tom ? ` · tom ${esc(i.cantos.tom)}` : ""}</b></span><span class="go" aria-hidden="true">↗</span></a>`).join("") +
      `</div><button class="botao sec" id="recomecar" type="button">Recomeçar</button><div class="anuncio-longe">${Anuncios.slot("missa")}</div>`;
    Anuncios.ativar();
    const bt = [...el.querySelectorAll(".mbtn")];
    const pintar = () => { bt.forEach((b, n) => { b.classList.toggle("feito", tocou.includes(n)); b.classList.toggle("proximo", n === bt.findIndex((_, k) => !tocou.includes(k))); }); };
    const proximo = () => { const p = bt.find(b => b.classList.contains("proximo")); if (p) p.scrollIntoView({ behavior: "smooth", block: "center" }); };
    pintar(); proximo();
    bt.forEach((b, n) => b.addEventListener("click", () => { aberto = n; }));
    el.querySelector("#recomecar").onclick = () => { tocou = []; aberto = null; localStorage.removeItem(chaveT); pintar(); proximo(); };
    if (ouvinte) document.removeEventListener("visibilitychange", ouvinte);
    ouvinte = () => {
      if (!document.getElementById("missa-pub")) { document.removeEventListener("visibilitychange", ouvinte); if (wake) wake.release().catch(() => {}); return; }
      if (document.visibilityState !== "visible") return;
      manterAcesa();
      if (aberto !== null) {
        if (!tocou.includes(aberto)) tocou.push(aberto);
        try { localStorage.setItem(chaveT, JSON.stringify(tocou)); } catch (e) {}
        aberto = null; pintar(); proximo();
      }
    };
    document.addEventListener("visibilitychange", ouvinte);
    manterAcesa();
  }
  return { montar, ver };
})();
