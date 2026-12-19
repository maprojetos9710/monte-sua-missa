const rotas = {
  "/": () => { setTimeout(carregarLeituras, 0); setTimeout(carregarInicio, 0); const i = Liturgia.info(new Date());
    return Anuncios.slot("topo") + `<div class="cartao liturgia cor-${i.cor}"><p class="tempo">${i.tempoNome} · Ano ${i.anoDomingo}${i.domingo ? "" : " · Semana " + i.anoSemana}</p>
    <h2>${i.nome}</h2><div id="leituras"></div></div>
    <div class="cartao"><h2>Últimas missas</h2><div id="ultimas"><p>Carregando…</p></div><a class="botao" href="#/montar">Montar minha missa</a></div>
    <div class="cartao"><h2>Top cantos do fim de semana</h2><div id="top"><p>Carregando…</p></div></div>
    ${Anuncios.slot("rodape")}
    ${db ? "" : '<p class="aviso">Banco ainda não configurado: preencha js/config.js.</p>'}`; },
  "/cantos": () => Cantos.pagina(),
  "/montar": () => Missa.montar()
};
rotas["/missa"] = () => Missa.ver(location.hash.split("/")[2] || "");
async function carregarLeituras() {
  const l = await Liturgia.leituras(new Date()), el = document.getElementById("leituras");
  if (!l || !el) return;
  const li = (t, v) => v ? `<li><b>${t}:</b> ${v}</li>` : "";
  el.innerHTML = `<ul class="leituras">${li("1ª leitura", l.primeira)}${li("Salmo", l.salmo)}${li("2ª leitura", l.segunda)}${li("Evangelho", l.evangelho)}</ul>`;
}
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
async function carregarInicio() {
  const u = document.getElementById("ultimas"), t = document.getElementById("top");
  if (!db) { if (u) u.innerHTML = t.innerHTML = "<p>Banco não configurado.</p>"; return; }
  try {
    const { data: ms, error } = await db.from("missas").select("nome,grupo,cidade,slug,data").order("criado_em", { ascending: false }).limit(8);
    if (error) throw error;
    if (u) u.innerHTML = ms.length ? `<ul class="lista">${ms.map(m => `<li><a href="#/missa/${esc(m.slug)}"><b>${esc(m.nome)}</b><br><small>${esc([m.grupo, m.cidade].filter(Boolean).join(" · "))}</small></a></li>`).join("")}</ul>` : "<p>Nenhuma missa ainda. Seja o primeiro!</p>";
    // fim de semana litúrgico: desde o sábado mais recente
    const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 1) % 7));
    const ini = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    const { data: mc, error: e2 } = await db.from("missa_cantos").select("momento,cantos(titulo,link_cifraclub),missas!inner(data)").gte("missas.data", ini);
    if (e2) throw e2;
    const cont = {};
    mc.forEach(x => { if (!x.cantos) return; const k = x.momento, c = (cont[k] = cont[k] || {}); const id = x.cantos.link_cifraclub; (c[id] = c[id] || { ...x.cantos, n: 0 }).n++; });
    const M = Cantos.MOMENTOS, html = Object.keys(M).filter(k => cont[k]).map(k => {
      const top = Object.values(cont[k]).sort((a, b) => b.n - a.n)[0];
      return `<li><small>${esc(M[k])}</small><br><a href="${esc(top.link_cifraclub)}" target="_blank" rel="noopener"><b>${esc(top.titulo)}</b></a> <small>(${top.n}×)</small></li>`;
    }).join("");
    if (t) t.innerHTML = html ? `<ul class="lista">${html}</ul>` : "<p>Ainda sem missas neste fim de semana.</p>";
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
    a.classList.toggle("ativo", a.dataset.rota === (rotas[r] ? r : base)));
}
addEventListener("hashchange", mostrar);
mostrar();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
