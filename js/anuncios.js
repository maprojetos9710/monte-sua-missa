// Anúncios (AdSense) e aviso de cookies (LGPD). Sem ADSENSE_ID em config.js, os espaços ficam vazios.
// O script do AdSense só carrega depois que a pessoa aceita os cookies.
const Anuncios = (function () {
  const C = window.CONFIG || {}, CH = "msm-cookies";
  const aceito = () => { try { return localStorage.getItem(CH) === "sim"; } catch (e) { return false; } };
  const decidido = () => { try { return !!localStorage.getItem(CH); } catch (e) { return true; } };
  let carregado = false;
  function carregar() {
    if (carregado || !C.ADSENSE_ID || !aceito()) return;
    carregado = true;
    const s = document.createElement("script"); s.async = true; s.crossOrigin = "anonymous";
    s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + C.ADSENSE_ID;
    document.head.appendChild(s);
  }
  // Espaço com altura reservada (a página não pula quando o anúncio carrega)
  function slot(nome) {
    return `<div class="anuncio" data-slot="${nome}"><small>Publicidade</small></div>`;
  }
  function ativar() {
    if (!C.ADSENSE_ID) return;
    carregar();
    document.querySelectorAll(".anuncio:not([data-ok])").forEach(el => {
      el.dataset.ok = "1";
      const ins = document.createElement("ins");
      ins.className = "adsbygoogle"; ins.style.display = "block";
      ins.dataset.adClient = C.ADSENSE_ID; ins.dataset.adFormat = "auto"; ins.dataset.fullWidthResponsive = "true";
      if (C.ADSENSE_SLOTS && C.ADSENSE_SLOTS[el.dataset.slot]) ins.dataset.adSlot = C.ADSENSE_SLOTS[el.dataset.slot];
      el.appendChild(ins);
      if (aceito()) try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
    });
  }
  function aviso() {
    if (decidido()) return;
    const raiz = location.pathname.replace(/[^/]*$/, "").replace(/(missa|canto)\/[^/]*\/$/, "");
    const b = document.createElement("div"); b.className = "cookies"; b.setAttribute("role", "dialog"); b.setAttribute("aria-label", "Aviso de cookies");
    b.innerHTML = `<p>Usamos cookies para anúncios e para lembrar suas preferências. Veja a <a href="${raiz}privacidade.html">Política de Privacidade</a>.</p>
      <div><button type="button" data-r="nao">Recusar</button><button type="button" data-r="sim" class="sim">Aceitar</button></div>`;
    b.addEventListener("click", e => {
      const r = e.target.dataset && e.target.dataset.r; if (!r) return;
      try { localStorage.setItem(CH, r); } catch (x) {}
      b.remove(); if (r === "sim") ativar();
    });
    document.body.appendChild(b);
  }
  addEventListener("DOMContentLoaded", () => { aviso(); ativar(); });
  return { slot, ativar };
})();
