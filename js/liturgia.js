// Calendário litúrgico (CNBB), calculado no código. Datas locais, sem fuso.
(function (raiz) {
  const dia = (a, m, d) => new Date(a, m, d, 12);
  const soma = (dt, n) => dia(dt.getFullYear(), dt.getMonth(), dt.getDate() + n);
  const dif = (a, b) => Math.round((a - b) / 864e5);
  const mesmo = (a, b) => dif(a, b) === 0;
  const domingoAntes = dt => soma(dt, -dt.getDay());

  function pascoa(ano) { // Meeus/Jones/Butcher
    const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100;
    const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mes = Math.floor((h + l - 7 * m + 114) / 31), d2 = ((h + l - 7 * m + 114) % 31) + 1;
    return dia(ano, mes - 1, d2);
  }
  const advento1 = ano => soma(domingoAntes(dia(ano, 11, 24)), -21);
  // Epifania no Brasil: domingo entre 2 e 8 de janeiro
  const epifania = ano => { const j2 = dia(ano, 0, 2); return soma(j2, (7 - j2.getDay()) % 7); };
  // Batismo: domingo seguinte; se a Epifania cai em 7 ou 8, segunda-feira seguinte
  const batismo = ano => { const e = epifania(ano); return e.getDate() >= 7 ? soma(e, 1) : soma(e, 7); };

  const NOMES = { advento: "Advento", natal: "Tempo do Natal", comum: "Tempo Comum", quaresma: "Quaresma", pascoa: "Tempo Pascal" };
  const COR = { advento: "roxo", natal: "branco", comum: "verde", quaresma: "roxo", pascoa: "branco" };
  const SEMANA = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];

  function tempoDe(dt) {
    const ano = dt.getFullYear();
    const adv = advento1(ano), pasc = pascoa(ano), bat = batismo(ano);
    if (dt >= adv) return dif(dt, dia(ano, 11, 25)) < 0 ? "advento" : "natal";
    if (dt >= dia(ano, 11, 25)) return "natal";
    if (dt <= bat) return "natal";
    if (dt < soma(pasc, -46)) return "comum";
    if (dt < pasc) return "quaresma";
    if (dt <= soma(pasc, 49)) return "pascoa";
    return "comum";
  }

  function solenidade(dt, tempo) {
    const ano = dt.getFullYear(), pasc = pascoa(ano), adv = advento1(ano);
    const fixa = { "0-1": "Santa Maria, Mãe de Deus", "7-15": "Assunção de Nossa Senhora", "10-1": "Todos os Santos",
      "10-2": "Finados", "11-8": "Imaculada Conceição", "11-25": "Natal do Senhor" }[dt.getMonth() + "-" + dt.getDate()];
    if (fixa) return fixa;
    if (mesmo(dt, epifania(ano))) return "Epifania do Senhor";
    if (mesmo(dt, batismo(ano))) return "Batismo do Senhor";
    const mov = [[-7, "Domingo de Ramos"], [-3, "Quinta-feira Santa"], [-2, "Sexta-feira da Paixão"], [-1, "Sábado Santo"], [0, "Domingo de Páscoa"],
      [42, "Ascensão do Senhor"], [49, "Pentecostes"], [56, "Santíssima Trindade"], [60, "Corpus Christi"]];
    for (const [n, nome] of mov) if (mesmo(dt, soma(pasc, n))) return nome;
    if (mesmo(dt, soma(adv, -7))) return "Cristo Rei";
    return null;
  }

  function nomeDomingo(dt, tempo) {
    const ano = dt.getFullYear(), pasc = pascoa(ano), adv = advento1(ano);
    if (tempo === "advento") return (dif(dt, adv) / 7 + 1) + "º Domingo do Advento";
    if (tempo === "quaresma") return (dif(dt, soma(pasc, -42)) / 7 + 1) + "º Domingo da Quaresma";
    if (tempo === "pascoa") return (dif(dt, pasc) / 7 + 1) + "º Domingo da Páscoa";
    if (tempo === "natal") return dt.getMonth() === 11 ? "Sagrada Família" : "Domingo do Tempo do Natal";
    const n = dt < pasc ? dif(dt, batismo(ano)) / 7 + 1 : 34 - dif(soma(adv, -7), dt) / 7;
    return Math.ceil(n) + "º Domingo do Tempo Comum";
  }

  function info(dt) {
    dt = dia(dt.getFullYear(), dt.getMonth(), dt.getDate());
    const ano = dt.getFullYear();
    const tempo = tempoDe(dt);
    const lit = ano + (dt >= advento1(ano) ? 1 : 0);
    const cicloDom = ["C", "A", "B"][lit % 3]; // lit%3: 1->A, 2->B, 0->C
    const dom = dt.getDay() === 0;
    const sol = solenidade(dt, tempo);
    let nome = sol || (dom ? nomeDomingo(dt, tempo) : SEMANA[dt.getDay()] + " · " + NOMES[tempo]);
    if (tempo === "quaresma" && mesmo(dt, soma(pascoa(ano), -46))) nome = "Quarta-feira de Cinzas";
    return {
      data: dt, tempo, tempoNome: NOMES[tempo], cor: COR[tempo], anoDomingo: cicloDom,
      anoSemana: lit % 2 ? "I" : "II", domingo: dom, nome,
      semGloria: tempo === "advento" || tempo === "quaresma",
      semAleluia: tempo === "quaresma",
      // sábado após as 16h já pertence ao fim de semana litúrgico (missa vespertina)
      fimDeSemana: dom || dt.getDay() === 6
    };
  }

  // Leituras: fonte externa, só referências. Falhou? devolve null e o site segue.
  async function leituras(dt) {
    try {
      const u = `https://liturgia.up.railway.app/v2/?dia=${dt.getDate()}&mes=${dt.getMonth() + 1}&ano=${dt.getFullYear()}`;
      const r = await fetch(u, { signal: AbortSignal.timeout(8000) });
      if (!r.ok) return null;
      const j = await r.json(), l = j.leituras || {};
      const ref = x => (x && x[0] && x[0].referencia) || null;
      return { liturgia: j.liturgia, cor: j.cor, primeira: ref(l.primeiraLeitura), salmo: ref(l.salmo),
        segunda: ref(l.segundaLeitura), evangelho: ref(l.evangelho) };
    } catch (e) { return null; }
  }

  raiz.Liturgia = { pascoa, advento1, info, leituras };
  if (typeof module !== "undefined") module.exports = raiz.Liturgia;
})(typeof window !== "undefined" ? window : globalThis);
