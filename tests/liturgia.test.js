const L = require("../js/liturgia.js");
let falhas = 0;
const t = (nome, ok, extra) => { if (!ok) { falhas++; console.log("FALHOU:", nome, extra || ""); } };
const d = (a, m, dd) => new Date(a, m - 1, dd);
// Páscoa conhecida
[[2024,3,31],[2025,4,20],[2026,4,5],[2027,3,28],[2030,4,21]].forEach(([a,m,dd]) => {
  const p = L.pascoa(a); t("Páscoa " + a, p.getMonth() === m - 1 && p.getDate() === dd, p);
});
const c = (data, tempo, extra = {}) => { const i = L.info(data); t(data.toDateString() + " tempo", i.tempo === tempo, i.tempo);
  for (const k in extra) t(data.toDateString() + " " + k, i[k] === extra[k], i[k]); return i; };
c(d(2026,12,18), "advento", { anoDomingo: "B", semGloria: true });   // 2026-27 = A
c(d(2026,11,29), "advento", { nome: "1º Domingo do Advento", anoDomingo: "B" });
c(d(2025,11,30), "advento", { nome: "1º Domingo do Advento", anoDomingo: "A" }); // 2025-26 = A
c(d(2025,11,29), "comum", { anoDomingo: "C" });
c(d(2025,11,23), "comum", { nome: "Cristo Rei", anoDomingo: "C" });
c(d(2025,12,25), "natal", { nome: "Natal do Senhor" });
c(d(2026,1,4), "natal", { nome: "Epifania do Senhor" });
c(d(2026,1,11), "natal", { nome: "Batismo do Senhor" });
c(d(2026,1,18), "comum", { nome: "2º Domingo do Tempo Comum", anoDomingo: "A", anoSemana: "II" });
c(d(2026,2,18), "quaresma", { nome: "Quarta-feira de Cinzas", semGloria: true, semAleluia: true });
c(d(2026,3,29), "quaresma", { nome: "Domingo de Ramos" });
c(d(2026,2,22), "quaresma", { nome: "1º Domingo da Quaresma" });
c(d(2026,4,5), "pascoa", { nome: "Domingo de Páscoa", semGloria: false, semAleluia: false });
c(d(2026,4,12), "pascoa", { nome: "2º Domingo da Páscoa" });
c(d(2026,5,17), "pascoa", { nome: "Ascensão do Senhor" });
c(d(2026,5,24), "pascoa", { nome: "Pentecostes" });
c(d(2026,5,25), "comum", {});
c(d(2026,5,31), "comum", { nome: "Santíssima Trindade" });
c(d(2026,6,7), "comum", { nome: "10º Domingo do Tempo Comum" });
c(d(2026,11,22), "comum", { nome: "Cristo Rei" });
c(d(2025,6,8), "pascoa", { nome: "Pentecostes", anoDomingo: "C" });
c(d(2024,12,1), "advento", { anoDomingo: "C" });
c(d(2024,1,14), "comum", { nome: "2º Domingo do Tempo Comum", anoDomingo: "B" });
c(d(2027,1,10), "natal", { nome: "Batismo do Senhor" }); // Epifania dia 3
c(d(2028,1,2), "natal", { nome: "Epifania do Senhor" });
console.log(falhas ? falhas + " falha(s)" : "Todos os testes passaram");
process.exit(falhas ? 1 : 0);
