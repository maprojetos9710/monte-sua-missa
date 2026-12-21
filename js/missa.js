// Montar a missa (um canto por momento), salvar e ver a missa pública pelo link.
const Missa = (function () {
  const M = Cantos.MOMENTOS, ORDEM = Object.keys(M);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const linkMissa = slug => location.origin + location.pathname.replace(/[^/]*$/, "") + "missa/" + slug + "/"; // 404.html leva ao app enquanto a página estática não existe
  // Glória some no Advento e na Quaresma; na Quaresma a aclamação é sem Aleluia.
  const momentosDo = t => ORDEM.filter(m => !(m === "gloria" && (t === "advento" || t === "quaresma")));
  const nomeMomento = (m, t) => m === "aclamacao" && t === "quaresma" ? "Aclamação (sem Aleluia)" : M[m];

  let cantos = [], tempo = "", pedidoLeituras = 0, itens = [], removidos = new Set(), seq = 0, ctx = null, carregado = false;
  const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const deIso = t => { const p = String(t || "").split("-").map(Number); return p.length === 3 && p[0] > 999 && p[1] && p[2] ? new Date(p[0], p[1] - 1, p[2]) : null; };
  const proximoDomingo = () => { const h = new Date(); return new Date(h.getFullYear(), h.getMonth(), h.getDate() + (7 - h.getDay()) % 7); };
  const chaveNova = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join("");
  const urlEditar = (slug, chave) => location.origin + location.pathname + "#/editar/" + slug + "/" + chave;
  const novo = (momento, canto = "") => ({ k: ++seq, momento, canto });
  // insere o momento logo depois do último que vem antes (ou é igual) na ordem da missa
  function adicionar(momento) {
    const idx = ORDEM.indexOf(momento); let pos = 0;
    itens.forEach((x, i) => { if (ORDEM.indexOf(x.momento) <= idx) pos = i + 1; });
    const x = novo(momento); itens.splice(pos, 0, x); return x;
  }
  const opcoes = m => cantos.filter(c => c.momentos.includes(m) && (c.tempos.includes(tempo) || c.tempos.includes("qualquer")));

  const montar = () => tela(null);
  const editar = (slug, chave) => tela({ slug, chave });
  function tela(c) {
    ctx = c; carregado = false; itens = []; removidos = new Set();
    const dom = proximoDomingo(), info = Liturgia.info(dom); tempo = info.tempo;
    setTimeout(iniciar, 0);
    return `<section class="hero leve cor-${info.cor}" id="m-hero"><p class="eyebrow" id="m-eyebrow">${esc(info.tempoNome)} · Ano ${info.anoDomingo}</p><h2>${c ? "Editar a missa" : "Montar a missa"}</h2><p class="sub" id="m-sub">${esc(info.nome)}</p></section>
      <form id="form-missa" novalidate>
        <div class="secao"><h2>Data da missa</h2><p>${c ? "Mude a data para recalcular o tempo litúrgico" : "Já vem com o próximo domingo"}</p></div>
        <div class="cartao"><label>Dia da missa<input type="date" name="data" value="${iso(dom)}" required></label>
          <p class="data-info" id="data-info"></p><ul class="leituras" id="leituras-montar"></ul></div>
        <div class="secao"><h2>Cantos</h2><p id="cantos-tempo">Escolha um canto para cada momento</p></div>
        <div id="momentos" class="campos"><p class="vazio">Carregando cantos…</p></div>
        <div class="secao"><h2>Sobre a missa</h2><p>Aparece na página pública</p></div>
        <div class="cartao campos-form">
        <label>Seu nome<input name="nome" required autocomplete="name"></label>
        <label>Grupo / ministério (opcional)<input name="ministerio" autocomplete="off" placeholder="Ex.: Ministério de Música"></label>
        <label>Cidade<input name="cidade" autocomplete="address-level2"></label></div>
        <button class="botao grande" type="submit" id="salvar-btn">${c ? "Salvar alterações" : "Salvar missa"}</button>
        <p id="msg" class="msg" role="status"></p>
      </form><div id="pronta" class="cartao pronta"></div>`;
  }

  // Um cartão por canto da missa: escolher, tirar o canto escolhido ou remover o momento. Também dá para adicionar momentos.
  function desenharMomentos() {
    const box = document.getElementById("momentos"); if (!box || !carregado) return;
    const novoSel = document.getElementById("novo-momento"), novoVal = novoSel ? novoSel.value : "";
    const total = {}, vez = {}; itens.forEach(x => { total[x.momento] = (total[x.momento] || 0) + 1; });
    box.innerHTML = itens.map(x => {
      const ops = opcoes(x.momento); if (!ops.some(c => c.id === x.canto)) x.canto = "";
      vez[x.momento] = (vez[x.momento] || 0) + 1;
      const nome = nomeMomento(x.momento, tempo) + (total[x.momento] > 1 ? " · " + vez[x.momento] + "º" : "");
      return `<div class="momento" data-k="${x.k}"><div class="mom-topo"><span class="mom-nome">${esc(nome)}</span><button type="button" class="link-btn" data-acao="remover" aria-label="Remover o momento ${esc(nome)}">Remover momento</button></div>
        <select aria-label="Canto de ${esc(nome)}"><option value="">${ops.length ? "— escolher —" : "Nenhum canto cadastrado para este tempo"}</option>${
          ops.map(c => `<option value="${c.id}"${c.id === x.canto ? " selected" : ""}>${esc(c.titulo)}${c.autor ? " — " + esc(c.autor) : ""}</option>`).join("")}</select>
        ${x.canto ? `<button type="button" class="botao sec tirar" data-acao="tirar">Tirar canto escolhido</button>` : ""}</div>`;
    }).join("") + `<div class="momento adicionar"><label>Adicionar momento<select id="novo-momento">${
      momentosDo(tempo).map(m => `<option value="${m}">${esc(nomeMomento(m, tempo))}</option>`).join("")}</select></label>
      <button type="button" class="link-sec" data-acao="adicionar">+ Adicionar</button></div>`;
    const ns = document.getElementById("novo-momento"); if (ns && novoVal) ns.value = novoVal;
  }

  async function mostrarLeituras(dt) {
    const el = document.getElementById("leituras-montar"); if (!el) return;
    const meu = ++pedidoLeituras;
    el.innerHTML = '<li class="vazio">Carregando leituras…</li>';
    const l = await Liturgia.leituras(dt);
    if (meu !== pedidoLeituras || !document.getElementById("leituras-montar")) return;
    const li = (t, v) => v ? `<li><span>${t}</span><b>${esc(v)}</b></li>` : "";
    const html = l ? li("1ª leitura", l.primeira) + li("Salmo", l.salmo) + li("2ª leitura", l.segunda) + li("Evangelho", l.evangelho) : "";
    el.innerHTML = html || '<li class="vazio">Leituras indisponíveis para esta data.</li>';
  }

  // Muda a data: recalcula o tempo litúrgico, as leituras e a lista de cantos.
  function aplicarData(f, manter) {
    const dt = deIso(f.data.value); if (!dt) return;
    const info = Liturgia.info(dt); tempo = info.tempo;
    const h = document.getElementById("m-hero"); if (h) h.className = "hero leve cor-" + info.cor;
    const set = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
    set("m-eyebrow", info.tempoNome + " · Ano " + info.anoDomingo);
    set("m-sub", info.nome);
    set("data-info", dt.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }) + " · " + info.tempoNome);
    set("cantos-tempo", "Só aparecem cantos do " + (info.tempoNome.startsWith("Tempo") ? info.tempoNome : "tempo: " + info.tempoNome) + " e de qualquer tempo");
    if (!manter && carregado) { // o Glória entra e sai conforme o tempo, sem recolocar o que o grupo removeu
      if (!momentosDo(tempo).includes("gloria")) itens = itens.filter(x => x.momento !== "gloria");
      else if (!itens.some(x => x.momento === "gloria") && !removidos.has("gloria")) adicionar("gloria");
    }
    desenharMomentos(); mostrarLeituras(dt);
  }

  async function iniciar() {
    const f = document.getElementById("form-missa"); if (!f) return;
    const box = document.getElementById("momentos");
    f.data.onchange = f.data.oninput = () => aplicarData(f);
    f.onsubmit = e => { e.preventDefault(); salvar(f); };
    box.onchange = e => {
      const c = e.target.closest(".momento"); if (!c || e.target.id === "novo-momento") return;
      const x = itens.find(i => String(i.k) === c.dataset.k); if (x) { x.canto = e.target.value; desenharMomentos(); }
    };
    box.onclick = e => {
      const b = e.target.closest("[data-acao]"); if (!b) return;
      const acao = b.dataset.acao; let alvo = null;
      if (acao === "adicionar") { const m = document.getElementById("novo-momento").value; removidos.delete(m); alvo = adicionar(m); }
      else {
        const i = itens.findIndex(x => String(x.k) === b.closest(".momento").dataset.k); if (i < 0) return;
        if (acao === "tirar") itens[i].canto = "";
        if (acao === "remover") { const m = itens[i].momento; itens.splice(i, 1); if (!itens.some(x => x.momento === m)) removidos.add(m); }
      }
      desenharMomentos();
      if (alvo) { const el = box.querySelector(`[data-k="${alvo.k}"]`); if (el) el.scrollIntoView({ behavior: "smooth", block: "center" }); }
    };
    aplicarData(f, true);
    if (!db) { box.innerHTML = '<p class="aviso">Banco não configurado (js/config.js).</p>'; return; }
    const { data, error } = await db.from("cantos").select("id,titulo,autor,momentos,tempos").order("titulo");
    if (error) { box.innerHTML = '<p class="aviso">Não foi possível carregar os cantos.</p>'; return; }
    cantos = data;
    if (ctx) {
      const { data: m } = await db.from("missas").select("nome,grupo,ministerio,cidade,data,missa_cantos(momento,ordem,canto_id)").eq("slug", ctx.slug).maybeSingle();
      if (!m) { box.innerHTML = '<p class="aviso">Missa não encontrada.</p>'; return; }
      f.nome.value = m.nome || ""; f.ministerio.value = m.ministerio || m.grupo || ""; f.cidade.value = m.cidade || "";
      if (m.data) f.data.value = m.data;
      itens = m.missa_cantos.slice().sort((a, b) => a.ordem - b.ordem).map(x => novo(x.momento, x.canto_id));
      aplicarData(f, true);
    } else itens = momentosDo(tempo).map(m => novo(m));
    carregado = true; desenharMomentos();
  }
  function msg(t, erro) { const m = document.getElementById("msg"); if (m) { m.textContent = t; m.className = "msg " + (erro ? "erro" : "ok"); } }

  async function salvar(f) {
    if (!db) return msg("Banco não configurado (js/config.js).", true);
    const nome = f.nome.value.trim(), cidade = f.cidade.value.trim(), dt = deIso(f.data.value);
    const escolhidos = itens.filter(x => x.canto).map((x, i) => ({ momento: x.momento, canto_id: x.canto, ordem: i }));
    if (!dt) return msg("Escolha a data da missa.", true);
    if (!nome) return msg("Falta o seu nome.", true);
    if (!cidade) return msg("Falta a cidade.", true);
    if (!escolhidos.length) return msg("Escolha ao menos um canto.", true);
    const btn = f.querySelector("button[type=submit]"); btn.disabled = true;
    const daConta = ctx && ctx.chave === "conta", chave = ctx && !daConta ? ctx.chave : chaveNova(); // "conta": dono logado, sem o link secreto neste aparelho
    const { data: slug, error } = await db.rpc("salvar_missa", { p_slug: ctx ? ctx.slug : null, p_chave: chave, p_itens: escolhidos,
      p_missa: { nome, grupo: "", ministerio: f.ministerio.value.trim(), cidade, data: iso(dt), tempo_liturgico: Liturgia.info(dt).tempo } });
    btn.disabled = false;
    if (error) return msg(ctx && /chave/i.test(error.message || "") ? "Este link de edição não vale para esta missa." : "Não foi possível salvar a missa. Tente de novo.", true);
    const nova = !ctx; ctx = { slug, chave: daConta ? "conta" : chave };
    if (!daConta) try { localStorage.setItem("msm-chave-" + slug, chave); } catch (e) {}
    document.getElementById("salvar-btn").textContent = "Salvar alterações";
    msg(nova ? "Missa salva!" : "Missa atualizada!");
    const url = linkMissa(slug), texto = `Missa de ${dt.toLocaleDateString("pt-BR")} montada por ${nome} — ${url}`;
    document.getElementById("pronta").innerHTML = `<p>Link da missa:</p><input readonly value="${esc(url)}" onfocus="this.select()">
      <a class="botao" href="https://wa.me/?text=${encodeURIComponent(texto)}" target="_blank" rel="noopener">Enviar no WhatsApp</a>
      <a class="botao sec" href="#/missa/${slug}">Ver a missa</a>
      <p>Link para editar (guarde; só quem tem este link muda a missa):</p><input readonly value="${esc(urlEditar(slug, daConta ? "conta" : chave))}" onfocus="this.select()">`;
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
        .select("nome,grupo,ministerio,cidade,data,tempo_liturgico,missa_cantos(momento,ordem,cantos(titulo,autor,tom,link_cifraclub,link_letra))")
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
    const quem = [data.ministerio || data.grupo, data.cidade].filter(Boolean).map(esc).join(" · ");
    const chaveT = "msm-tocou-" + slug;
    let chaveEd = ""; try { chaveEd = localStorage.getItem("msm-chave-" + slug) || ""; } catch (e) {}
    let tocou = []; try { tocou = JSON.parse(localStorage.getItem(chaveT)) || []; } catch (e) {}
    const chaveP = "msm-pos-" + slug, chaveA = "msm-aberto-" + slug, total = itens.length;
    const corT = { advento: "roxo", quaresma: "roxo", natal: "branco", pascoa: "branco", comum: "verde" }[t] || "verde";
    const nomeN = n => nomeMomento(itens[n].momento, t);
    el.innerHTML = `<section class="hero leve mini cor-${corT}"><p class="eyebrow">Modo missa · ${esc(Cantos.TEMPOS[t] || "")}</p><h2>Missa de ${esc(data.nome)}</h2>${quem ? `<p class="sub">${quem}</p>` : ""}</section>
      <div class="cartoes" id="cartoes" role="region" aria-label="Momentos da missa, deslize para o lado">` + itens.map((i, n) =>
      `<article class="cartao-m" data-n="${n}" aria-label="${esc(nomeN(n))}, ${n + 1} de ${total}">
        <p class="mom-grande">${esc(nomeN(n))}</p>
        <p class="canto-nome">${esc(i.cantos.titulo)}</p>
        ${i.cantos.tom ? `<p class="canto-tom">Tom ${esc(i.cantos.tom)}</p>` : ""}
        <div class="mbotoes">${[["link_cifraclub", "Cifra"], ["link_letra", "Letra"]].filter(([k]) => i.cantos[k]).map(([k, nome], _, l) =>
          `<a class="botao grande mabrir${k === "link_letra" ? " sec" : ""}" href="${esc(i.cantos[k])}" target="_blank" rel="noopener">${l.length > 1 ? nome : "Abrir " + nome.toLowerCase()} ↗</a>`).join("")}</div>
        <p class="ja-tocou" aria-hidden="true">✓ Já tocado</p></article>`).join("") +
      `</div><div class="indicador"><p id="pos-txt" aria-live="polite"></p><div class="bolinhas">${itens.map((_, n) => `<button type="button" data-n="${n}" aria-label="Ir para ${esc(nomeN(n))}"></button>`).join("")}</div></div>
      <button class="link-btn recomecar" id="recomecar" type="button">Recomeçar</button>${chaveEd ? ` <a class="link-btn" href="#/editar/${esc(slug)}/${esc(chaveEd)}">Editar esta missa</a>` : ""}<div class="anuncio-longe">${Anuncios.slot("missa")}</div>`;
    Anuncios.ativar();
    const box = el.querySelector("#cartoes"), cards = [...el.querySelectorAll(".cartao-m")], bolas = [...el.querySelectorAll(".bolinhas button")];
    let atual = 0;
    const pintar = () => {
      cards.forEach((c, n) => c.classList.toggle("feito", tocou.includes(n)));
      bolas.forEach((b, n) => { b.classList.toggle("feito", tocou.includes(n)); b.classList.toggle("atual", n === atual); if (n === atual) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
      el.querySelector("#pos-txt").textContent = `${atual + 1} de ${total} · ${nomeN(atual)}`;
    };
    const irPara = (n, suave) => { atual = Math.max(0, Math.min(total - 1, n)); box.scrollTo({ left: atual * box.clientWidth, behavior: suave ? "smooth" : "instant" }); pintar(); try { localStorage.setItem(chaveP, atual); } catch (e) {} };
    let espera = 0;
    box.addEventListener("scroll", () => { clearTimeout(espera); espera = setTimeout(() => {
      if (!box.clientWidth) return; const n = Math.round(box.scrollLeft / box.clientWidth); if (n === atual || !(n >= 0 && n < total)) return;
      atual = n; pintar(); try { localStorage.setItem(chaveP, atual); } catch (e) {} }, 100); });
    bolas.forEach(b => b.onclick = () => irPara(+b.dataset.n, true));
    // abrir a cifra: guarda qual cartão foi aberto; ao voltar para o site, marca como tocado e avança
    box.addEventListener("click", e => { const a = e.target.closest(".mabrir"); if (!a) return;
      try { localStorage.setItem(chaveA, JSON.stringify({ n: +a.closest(".cartao-m").dataset.n, t: Date.now() })); } catch (x) {} });
    const concluir = () => {
      let p = null; try { p = JSON.parse(localStorage.getItem(chaveA)); } catch (e) {}
      if (!p || typeof p.n !== "number") return;
      try { localStorage.removeItem(chaveA); } catch (e) {}
      if (Date.now() - p.t > 2 * 3600e3 || p.n >= total) return;
      if (!tocou.includes(p.n)) tocou.push(p.n);
      try { localStorage.setItem(chaveT, JSON.stringify(tocou)); } catch (e) {}
      pintar();
      if (p.n < total - 1) irPara(p.n + 1, true); // no último cartão não avança
    };
    el.querySelector("#recomecar").onclick = () => { tocou = []; try { localStorage.removeItem(chaveT); localStorage.removeItem(chaveA); } catch (e) {} irPara(0, true); };
    let ini = 0; try { ini = parseInt(localStorage.getItem(chaveP), 10) || 0; } catch (e) {}
    irPara(ini, false); concluir();
    if (ouvinte) { document.removeEventListener("visibilitychange", ouvinte); removeEventListener("pageshow", ouvinte); }
    ouvinte = () => {
      if (!document.getElementById("missa-pub")) { document.removeEventListener("visibilitychange", ouvinte); removeEventListener("pageshow", ouvinte); if (wake) wake.release().catch(() => {}); return; }
      if (document.visibilityState !== "visible") return;
      manterAcesa(); concluir();
    };
    document.addEventListener("visibilitychange", ouvinte); addEventListener("pageshow", ouvinte);
    addEventListener("resize", () => { if (document.getElementById("cartoes") === box) box.scrollTo({ left: atual * box.clientWidth, behavior: "instant" }); });
    manterAcesa();
  }
  return { montar, editar, ver, linkMissa };
})();
