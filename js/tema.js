// Só visual: escolhe a cor de destaque do dia (html[data-cor]) a partir do Liturgia.info.
// verde = Tempo Comum · roxo = Advento/Quaresma · branco+dourado = Natal/Páscoa · vermelho = mártires, Pentecostes, Paixão
(function () {
  const MARTIRES = ["1-20", "1-21", "2-5", "4-23", "4-25", "6-29", "7-3", "7-25", "8-10", "8-24", "8-29", "9-14", "9-21",
    "10-28", "11-22", "11-30", "12-13", "12-26", "12-28"]; // Sebastião, Inês, Águeda, Jorge, Marcos, Pedro e Paulo, Tomé, Tiago, Lourenço, Bartolomeu, João Batista (martírio), Santa Cruz, Mateus, Simão e Judas, Cecília, André, Luzia, Estêvão, Inocentes
  const hoje = new Date(), i = Liturgia.info(hoje);
  let cor = i.cor;
  if (/Pentecostes|Domingo de Ramos|Paix[ãa]o/.test(i.nome) || MARTIRES.includes((hoje.getMonth() + 1) + "-" + hoje.getDate())) cor = "vermelho";
  document.documentElement.dataset.cor = cor;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = { verde: "#1f4a30", roxo: "#3f1d5f", vermelho: "#6e1018", branco: "#fffdf6" }[cor] || meta.content;
})();
