// Gera páginas estáticas (missa/, canto/), sitemap.xml e robots.txt a partir do Supabase.
// Usa só a chave anon de js/config.js (pública, protegida por RLS). Rodar: node scripts/gerar.js
// SITE_URL (opcional): endereço público do site, sem barra no fim.
const fs = require("fs"), path = require("path");
const raiz = path.join(__dirname, "..");
const Liturgia = require("../js/liturgia.js");
const SITE = (process.env.SITE_URL || "https://maprojetos9710.github.io/monte-sua-missa").replace(/\/+$/, "");

const MOMENTOS = { entrada: "Entrada", penitencial: "Ato penitencial", gloria: "Glória", salmo: "Salmo", aclamacao: "Aclamação",
  ofertorio: "Ofertório", santo: "Santo", cordeiro: "Cordeiro", comunhao: "Comunhão", acao: "Ação de graças", final: "Final" };
const TEMPOS = { advento: "Advento", natal: "Natal", comum: "Tempo Comum", quaresma: "Quaresma", pascoa: "Páscoa", qualquer: "Qualquer tempo" };
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const slugar = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "canto";

function config() {
  const t = fs.readFileSync(path.join(raiz, "js", "config.js"), "utf8");
  const url = (t.match(/SUPABASE_URL:\s*"([^"]+)"/) || [])[1], key = (t.match(/SUPABASE_ANON_KEY:\s*"([^"]+)"/) || [])[1];
  if (!url || !key || url.startsWith("COLE")) throw new Error("js/config.js sem Supabase configurado");
  return { url, key };
}
async function buscar(cfg, tabela, ordem) {
  const todos = [];
  for (let de = 0; ; de += 1000) {
    const r = await fetch(`${cfg.url}/rest/v1/${tabela}?select=*&order=${ordem}`, {
      headers: { apikey: cfg.key, Authorization: "Bearer " + cfg.key, Range: `${de}-${de + 999}`, "Range-Unit": "items" } });
    if (!r.ok) throw new Error(`${tabela}: HTTP ${r.status}`);
    const lote = await r.json(); todos.push(...lote);
    if (lote.length < 1000) return todos;
  }
}

function pagina({ titulo, descricao, caminho, profundidade, corpo, schema }) {
  const rel = "../".repeat(profundidade), url = SITE + caminho;
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(titulo)} | Monte Sua Missa</title>
<meta name="description" content="${esc(descricao)}">
<link rel="canonical" href="${esc(url)}">
<meta name="theme-color" content="#5b2a86">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Monte Sua Missa">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descricao)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${SITE}/icons/icon-512.png">
<link rel="icon" href="${rel}icons/icon-192.png">
<link rel="stylesheet" href="${rel}css/estilo.css">
<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, "\\u003c")}</script>
</head>
<body>
<header class="topo"><h1><a href="${rel}" style="color:inherit;text-decoration:none">Monte Sua Missa</a></h1></header>
<main>
${corpo}
<div class="anuncio" data-slot="pagina"><small>Publicidade</small></div>
<a class="botao grande" href="${rel}#/montar">Montar minha missa</a>
</main>
<nav class="menu" aria-label="Principal">
  <a href="${rel}">Início</a>
  <a href="${rel}#/cantos">Cantos</a>
  <a href="${rel}#/minhas">Minha missa</a>
</nav>
<footer class="rodape"><a href="${rel}privacidade.html">Privacidade</a> · <a href="${rel}termos.html">Termos</a> · <a href="${rel}contato.html">Contato</a></footer>
<script src="${rel}js/liturgia.js"></script>
<script src="${rel}js/tema.js"></script>
<script src="${rel}js/config.js"></script>
<script src="${rel}js/anuncios.js"></script>
</body>
</html>
`;
}

function dataDe(s) { const [a, m, d] = String(s).split("-").map(Number); return new Date(a, m - 1, d); }
const dataBR = s => dataDe(s).toLocaleDateString("pt-BR");

(async () => {
  const cfg = config();
  const [cantos, missas, mc] = await Promise.all([buscar(cfg, "cantos", "criado_em"), buscar(cfg, "missas", "criado_em"), buscar(cfg, "missa_cantos", "ordem")]);
  const cantoPorId = new Map(cantos.map(c => [c.id, c])), missaPorId = new Map(missas.map(m => [m.id, m]));

  // slugs dos cantos (estáveis: ordenados por criação; colisão ganha -2, -3…)
  const usados = new Set();
  cantos.forEach(c => { let s = slugar(c.titulo), n = 2; const base = s; while (usados.has(s)) s = base + "-" + n++; usados.add(s); c.slug = s; });

  for (const d of ["missa", "canto"]) fs.rmSync(path.join(raiz, d), { recursive: true, force: true });
  const gravar = (caminho, html) => { const f = path.join(raiz, caminho, "index.html"); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); };
  const urls = [{ loc: SITE + "/", freq: "daily" }, ...["privacidade", "termos", "contato"].map(p => ({ loc: SITE + "/" + p + ".html" }))];

  // páginas de missa
  for (const m of missas) {
    const itens = mc.filter(x => x.missa_id === m.id && cantoPorId.has(x.canto_id))
      .sort((a, b) => Object.keys(MOMENTOS).indexOf(a.momento) - Object.keys(MOMENTOS).indexOf(b.momento));
    const li = dataDe(m.data), i = Liturgia.info(li);
    const quando = `${i.nome} – Ano ${i.anoDomingo}`;
    const titulo = `Cantos para ${quando}`;
    const quem = [m.ministerio || m.grupo, m.cidade].filter(Boolean).join(" · ");
    const desc = `Repertório da missa montado por ${m.nome}${quem ? " (" + quem + ")" : ""}: ${itens.map(x => cantoPorId.get(x.canto_id).titulo).slice(0, 4).join(", ")}${itens.length > 4 ? "…" : ""}. Cifras no Cifra Club.`;
    const corpo = `<section class="hero leve cor-${i.cor}"><p class="eyebrow">${esc(i.tempoNome)} · Ano ${i.anoDomingo} · ${dataBR(m.data)}</p>
<h2>${esc(titulo)}</h2><p class="sub">Missa montada por <b>${esc(m.nome)}</b>${quem ? " · " + esc(quem) : ""}</p></section>
<div class="itens">
${itens.map(x => { const c = cantoPorId.get(x.canto_id); return `<div class="item"><span class="info"><small class="rotulo">${esc(MOMENTOS[x.momento] || x.momento)}</small><b>${esc(c.titulo)}${c.tom ? ` <span class="tom">${esc(c.tom)}</span>` : ""}</b><small><a href="../../canto/${c.slug}/">Sobre o canto</a></small></span><a class="redondo" href="${esc(c.link_cifraclub || c.link_letra)}" target="_blank" rel="noopener" aria-label="Abrir ${c.link_cifraclub ? "cifra" : "letra"} de ${esc(c.titulo)}">↗</a></div>`; }).join("\n")}
</div>`;
    const caminho = `/missa/${m.slug}/`;
    gravar("missa/" + m.slug, pagina({ titulo, descricao: desc, caminho, profundidade: 2, corpo,
      schema: { "@context": "https://schema.org", "@type": "ItemList", name: titulo, description: desc, url: SITE + caminho,
        itemListElement: itens.map((x, n) => { const c = cantoPorId.get(x.canto_id); return { "@type": "ListItem", position: n + 1, name: `${MOMENTOS[x.momento] || x.momento}: ${c.titulo}`, url: c.link_cifraclub || c.link_letra }; }) } }));
    urls.push({ loc: SITE + caminho, mod: m.data });
  }

  // páginas de canto
  for (const c of cantos) {
    const usos = mc.filter(x => x.canto_id === c.id).map(x => missaPorId.get(x.missa_id)).filter(Boolean)
      .filter((m, n, a) => a.indexOf(m) === n).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 20);
    const momentos = (c.momentos || []).map(k => MOMENTOS[k] || k), tempos = (c.tempos || []).map(k => TEMPOS[k] || k);
    const titulo = `${c.titulo}${c.autor ? " – " + c.autor : ""}: cifra e momento da missa`;
    const desc = `${c.titulo}${c.autor ? ", de " + c.autor : ""}. Canto católico para ${momentos.join(", ") || "a missa"}${tempos.length ? " (" + tempos.join(", ") + ")" : ""}. Abra a cifra e a letra.`;
    const corpo = `<section class="hero leve"><p class="eyebrow">${esc(momentos.join(" · ") || "Canto")}</p><h2>${esc(c.titulo)}</h2>${c.autor ? `<p class="sub">${esc(c.autor)}</p>` : ""}</section>
<div class="cartao"><ul class="leituras"><li><span>Momentos</span><b>${esc(momentos.join(", ") || "—")}</b></li><li><span>Tempos</span><b>${esc(tempos.join(", ") || "—")}</b></li>${c.tom ? `<li><span>Tom</span><b>${esc(c.tom)}</b></li>` : ""}</ul></div>
${c.link_cifraclub ? `<a class="botao grande" href="${esc(c.link_cifraclub)}" target="_blank" rel="noopener">Abrir cifra</a>` : ""}
${c.link_letra ? `<a class="botao grande sec" href="${esc(c.link_letra)}" target="_blank" rel="noopener">Abrir letra</a>` : ""}
${usos.length ? `<div class="secao"><h2>Missas que usaram este canto</h2></div><div class="itens">${usos.map(m => { const p = String(m.data).split("-"); return `<a class="item" href="../../missa/${m.slug}/"><span class="data">${+p[2]}<small>${["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"][p[1] - 1]}</small></span><span class="info"><b>${esc(m.nome)}</b><small>${esc([m.ministerio || m.grupo, m.cidade].filter(Boolean).join(" · "))}</small></span><span class="seta" aria-hidden="true">›</span></a>`; }).join("")}</div>` : ""}`;
    const caminho = `/canto/${c.slug}/`;
    gravar("canto/" + c.slug, pagina({ titulo, descricao: desc, caminho, profundidade: 2, corpo,
      schema: { "@context": "https://schema.org", "@type": "MusicComposition", name: c.titulo, ...(c.autor ? { composer: { "@type": "Person", name: c.autor } } : {}), url: SITE + caminho, sameAs: [c.link_cifraclub, c.link_letra].filter(Boolean) } }));
    urls.push({ loc: SITE + caminho, mod: String(c.criado_em).slice(0, 10) });
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map(u => `<url><loc>${esc(u.loc)}</loc>${u.mod ? `<lastmod>${u.mod}</lastmod>` : ""}${u.freq ? `<changefreq>${u.freq}</changefreq>` : ""}</url>`).join("\n") + "\n</urlset>\n";
  fs.writeFileSync(path.join(raiz, "sitemap.xml"), xml);
  fs.writeFileSync(path.join(raiz, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
  console.log(`Geradas ${missas.length} missas e ${cantos.length} cantos (${urls.length} URLs no sitemap).`);
})().catch(e => { console.error(e.message); process.exit(1); });
