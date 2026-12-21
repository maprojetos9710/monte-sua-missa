const rotas = {
  "/": () => { setTimeout(carregarLeituras, 0); setTimeout(carregarInicio, 0); const hoje = new Date(), i = Liturgia.info(hoje);
    const prox = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + (7 - hoje.getDay()) % 7), d = Liturgia.info(prox);
    return `<section class="hero"><p class="eyebrow">${d.tempoNome} · Ano ${d.anoDomingo} · ${hoje.getDay() === 0 ? "hoje" : "próximo domingo"}</p>
    <h2>${d.nome}</h2><p class="sub">${prox.toLocaleDateString("pt-BR", { day: "numeric", month: "long" })} · hoje: ${i.nome}</p></section>
    <div class="cartao leituras-card"><p class="eyebrow">Leituras de hoje</p><div id="leituras"></div></div>
    <a class="botao grande" href="#/montar">Montar minha missa</a>
    ${Anuncios.slot("topo")}
    <div class="secao"><h2>Últimas missas</h2></div><div id="ultimas" class="itens"><p class="vazio">Carregando…</p></div>
    <div class="secao"><h2>Cantos em alta</h2><p>Os mais usados neste fim de semana</p></div><div id="top" class="itens"><p class="vazio">Carregando…</p></div>
    ${Anuncios.slot("rodape")}
    ${db ? "" : '<p class="aviso">Banco ainda não configurado: preencha js/config.js.</p>'}`; },
  "/cantos": () => Cantos.pagina(),
  "/montar": () => Missa.montar(),
  "/minhas": () => Minhas.pagina()
};
rotas["/missa"] = () => Missa.ver(location.hash.split("/")[2] || "");
rotas["/editar"] = () => { const p = location.hash.split("/"); return Missa.editar(p[2] || "", p[3] || ""); };
async function carregarLeituras() {
  const l = await Liturgia.leituras(new Date()), el = document.getElementById("leituras");
  if (!l || !el) return;
  const li = (t, v) => v ? `<li><span>${t}</span><b>${v}</b></li>` : "";
  el.innerHTML = `<ul class="leituras">${li("1ª leitura", l.primeira)}${li("Salmo", l.salmo)}${li("2ª leitura", l.segunda)}${li("Evangelho", l.evangelho)}</ul>`;
}
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
async function carregarInicio() {
  const u = document.getElementById("ultimas"), t = document.getElementById("top");
  if (!db) { if (u) u.innerHTML = t.innerHTML = "<p>Banco não configurado.</p>"; return; }
  try {
    const { data: ms, error } = await db.from("missas").select("nome,grupo,ministerio,cidade,slug,data").order("criado_em", { ascending: false }).limit(8);
    if (error) throw error;
    if (u) u.innerHTML = ms.length ? ms.map(m => { const p = String(m.data || "").split("-"), mes = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"][p[1] - 1];
      return `<a class="item" href="#/missa/${esc(m.slug)}"><span class="data">${mes ? `${+p[2]}<small>${mes}</small>` : "✠"}</span><span class="info"><b>${esc(m.ministerio || m.grupo || "Missa de " + m.nome)}</b><small>${esc([m.cidade, m.ministerio || m.grupo ? m.nome : ""].filter(Boolean).join(" · "))}</small></span><span class="seta" aria-hidden="true">›</span></a>`; }).join("") : "<p>Nenhuma missa ainda. Seja o primeiro!</p>";
    // fim de semana litúrgico: desde o sábado mais recente
    const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 1) % 7));
    const ini = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    const { data: mc, error: e2 } = await db.from("missa_cantos").select("momento,cantos(titulo,link_cifraclub,link_letra),missas!inner(data)").gte("missas.data", ini);
    if (e2) throw e2;
    const cont = {};
    mc.forEach(x => { if (!x.cantos) return; const k = x.momento, c = (cont[k] = cont[k] || {}); const id = x.cantos.link_cifraclub || x.cantos.link_letra; (c[id] = c[id] || { ...x.cantos, n: 0 }).n++; });
    const M = Cantos.MOMENTOS, html = Object.keys(M).filter(k => cont[k]).map(k => {
      const top = Object.values(cont[k]).sort((a, b) => b.n - a.n)[0];
      return `<div class="item"><span class="info"><small class="rotulo">${esc(M[k])}</small><b>${esc(top.titulo)}</b><small>usado ${top.n}×</small></span><a class="redondo" href="${esc(top.link_cifraclub || top.link_letra)}" target="_blank" rel="noopener" aria-label="Abrir cifra de ${esc(top.titulo)}">↗</a></div>`;
    }).join("");
    if (t) t.innerHTML = html || '<p class="vazio">Ainda sem missas neste fim de semana.</p>';
  } catch (e) { if (u) u.innerHTML = "<p>Não foi possível carregar agora.</p>"; if (t) t.innerHTML = ""; }
}
// Compartilhar do Chrome (Web Share Target): o link chega em ?url= ou ?text=
(function () {
  const q = new URLSearchParams(location.search);
  if (!q.has("url") && !q.has("text") && !q.has("title")) return;
  window.LINK_COMPARTILHADO = Cantos.normalizar((q.get("url") || "") + " " + (q.get("text") || "")) || "";
  history.replaceState(null, "", location.pathname + "#/cantos");
})();
function mostrar() {
  const r = (location.hash.slice(1) || "/");
  const base = "/" + r.split("/")[1];
  const f = rotas[r] || rotas[base] || rotas["/"];
  document.getElementById("app").innerHTML = f();
  Anuncios.ativar();
  document.querySelectorAll(".menu a").forEach(a =>
    a.classList.toggle("ativo", a.dataset.rota === ({ "/montar": "/minhas", "/editar": "/minhas" }[base] || (rotas[r] ? r : base))));
}
addEventListener("hashchange", mostrar);
mostrar();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
