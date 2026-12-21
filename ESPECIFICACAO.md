# Monte Sua Missa

Site de cifras católicas, feito para o celular. Os músicos montam o repertório da missa por momento litúrgico, a missa montada fica pública e, na hora de tocar, cada momento tem um botão que abre a página do Cifra Club.

O site não copia cifras. Cada canto guarda só o link da página do Cifra Club, que abre inteira, com os anúncios dela. O Cifra Club não permite ser exibido dentro de outro site (nada de iframe nem pré-carregamento escondido).

## Etapas de construção
Uma etapa por sessão. Ao terminar e testar no celular, trocar [ ] por [x] e escrever uma linha curta do que ficou feito.

- [x] 1. Base: estrutura de pastas, layout geral, PWA (manifest e service worker) e tabelas no Supabase com RLS. Seções: Stack, Regras de trabalho — Feito: pastas, layout mobile, PWA e supabase/schema.sql testados em 375px. Falta rodar o schema no Supabase e preencher js/config.js.
- [x] 2. Calendário litúrgico: tempo, ano, domingo e leituras, com testes de datas (Advento, Natal, Quaresma, Páscoa, Pentecostes, Tempo Comum). Seção: Calendário litúrgico — Feito: js/liturgia.js (tempo, ano A/B/C, semana I/II, domingo, solenidades CNBB, leituras só como referência via API externa com falha silenciosa), cartão na página inicial e tests/liturgia.test.js (rodar: node tests/liturgia.test.js) passando.
- [x] 3. Cadastro de cantos: formulário com link do Cifra Club, momento e tempo; busca no Cifra Club; Compartilhar do Chrome. Seção: Cantos — Feito: js/cantos.js (formulário, validação e normalização do link, anti-repetição, busca no Cifra Club, lista filtrada pelo tempo atual e por momento), share_target no manifest (Compartilhar do Chrome). Falta testar salvar de verdade e o Compartilhar no celular.
- [x] 4. Montar a missa: escolher um canto por momento, salvar com nome, grupo, ministério e cidade, link para compartilhar. Seção: Montar a missa — Feito: js/missa.js (um canto por momento filtrado pelo tempo, Glória some no Advento/Quaresma, aclamação sem Aleluia na Quaresma, salva missa + missa_cantos, link #/missa/slug com botão WhatsApp e página pública com botão Cifra). Falta testar salvar de verdade com o Supabase configurado.
- [x] 5. Modo missa: botões grandes por momento, marcar o que já tocou, descer para o próximo, tela acesa. Seção: Modo missa — Feito: página pública da missa virou lista de botões grandes (momento + canto · tom), marca ao voltar (visibilitychange), rola para o próximo, Recomeçar, Wake Lock e cache local da missa para offline. Falta testar no celular com missa real.
- [x] 6. Página inicial: liturgia do dia, últimas missas e top cantos do fim de semana. Seção: Página inicial — Feito: js/app.js (últimas 8 missas com grupo e cidade, top canto por momento desde o sábado, link para montar). Falta testar com missas reais no Supabase.
- [x] 7. Google: páginas estáticas por GitHub Action, sitemap, robots, Open Graph e schema.org. Seção: Indexação no Google — Feito: scripts/gerar.js (páginas estáticas missa/ e canto/ com title, description, canonical, Open Graph e schema.org, sitemap.xml, robots.txt), .github/workflows/paginas.yml (a cada 6 h e manual; SITE_URL a trocar na etapa 9), 404.html leva link de missa nova ao app, link compartilhado agora é /missa/slug/. Testado o gerador local; falta rodar o Action no GitHub.
- [x] 8. Anúncios: espaços do AdSense, ads.txt, Privacidade, Termos, Contato e aviso de cookies. Seção: Anúncios — Feito: js/anuncios.js (espaços com altura reservada no topo e rodapé da inicial, nas páginas estáticas e um só no fim da missa, longe dos botões; AdSense só carrega após aceitar cookies; vazio sem ADSENSE_ID), aviso de cookies, privacidade.html, termos.html, contato.html, ads.txt modelo, rodapé e sitemap. Falta preencher ADSENSE_ID e CONTATO_EMAIL em js/config.js e o pub-id em ads.txt; anúncios entre itens das listas ficam para depois da aprovação.
- [x] 9. Publicação: domínio próprio apontado para o GitHub Pages e revisão final no Lighthouse — Feito: site no ar em https://maprojetos9710.github.io/monte-sua-missa/ (repo próprio, SITE_URL ajustado), Lighthouse desktop 90/92/100/100, contraste e aria-label do aviso de cookies corrigidos. Falta: domínio próprio (trocar SITE_URL, CNAME, robots e sitemap), rodar o Action e testar PWA e Lighthouse mobile no celular.
- [x] 10. Revisão de Cantos, login e ministério. Seções: Cantos, Montar a missa. Fazer: (a) verificar as listas de cantos na página Cantos, que estão com ordem estranha, e acrescentar filtros (momento, tempo litúrgico, busca); (b) login Google opcional (quem não entra continua usando o site normalmente); (c) retirar o campo "grupo" da missa e colocá-lo no ministério, como "grupo / ministério". — Feito: lista de Cantos agrupada por momento da missa (ordem litúrgica, depois título sem acento) com busca, filtro de tempo e de momento; campo "grupo" saiu do formulário e virou "Grupo / ministério" (coluna ministerio; missas antigas caem em grupo); js/conta.js com botão Entrar com Google opcional. Falta ativar o provedor Google no Supabase (Authentication > Providers) e testar no celular.
- [x] 11. Testes como um humano, exibidos no preview. Fazer: criar testes de ponta a ponta que naveguem no site como uma pessoa (abrir, filtrar cantos, montar e salvar a missa, abrir o link, usar o modo missa em 375px), rodando no navegador do preview para o usuário acompanhar a tela. — Feito: tests/e2e.html (abrir em http://localhost:8080/tests/e2e.html e clicar em Rodar testes; ?auto=1 roda sozinho, ?auto=1&rapido=1 sem pausas) abre o site num celular de 375px e, como uma pessoa, filtra e busca cantos, cadastra canto (link inválido, repetido), monta a missa (data, Glória, Quaresma), salva, abre o link, usa o modo missa, edita e confere a lista da inicial: 19 passos passando. Usa banco falso em memória (js/supabase.js aceita o banco de teste só quando a página pai é a mesma origem), nada vai para o Supabase.
- [x] 12. Login por e-mail, e cifra e letra de outros sites. Seções: Cantos, Montar a missa. Fazer: (a) login com e-mail (link mágico) além do Google (Apple descartada: exige conta paga), sempre opcional; ativar os provedores no Supabase (Authentication > Providers) e testar no celular; (b) cada canto passa a ter dois links separados e opcionais: "cifra" e "letra", cada um cadastrado no seu site (Cifra Club, Letras.mus.br, Vagalume etc.), sem copiar conteúdo, só o link, abrindo em nova aba; (c) botão de busca no cadastro para escolher o site (Cifra Club e outros) e abrir a busca dele com o nome do canto; (d) validar o domínio de cada link contra uma lista de sites aceitos; (e) modo missa com dois botões por momento (Cifra e Letra) quando houver os dois, mantendo botões grandes e anúncio longe; (f) migração do schema (coluna do link da letra e do site de cada link) sem perder os cantos já cadastrados, e atualizar tests/e2e.html. Mudança de banco: explicar e pedir confirmação antes de rodar. — Feito: js/conta.js com diálogo de login (Google e link por e-mail, tudo opcional); cantos.js com SITES (lista de sites aceitos por tipo, fácil de ampliar), dois campos opcionais cifra e letra, busca por site, validação de domínio, dois botões na lista; modo missa com botões Cifra e Letra lado a lado; gerar.js e app.js tratam link nulo; supabase/cifra-e-letra.sql (a coluna link_cifraclub guarda o link da cifra de qualquer site); e2e com 27 passos passando. Falta rodar cifra-e-letra.sql no Supabase, ativar e-mail em Authentication > Providers e testar no celular.

## Stack
- HTML, CSS e JavaScript puro, sem framework e sem etapa de build
- Hospedagem: GitHub Pages, com domínio próprio (ex.: montesuamissa.com.br)
- Banco e login: Supabase (plano Free), acessado com a chave anon e protegido por RLS; a chave service_role nunca vai para o código
- PWA: manifest e service worker, para instalar na tela inicial do celular como se fosse app (sem APK, sem Play Store)
- Sistema do desenvolvedor: Windows, PowerShell

## Calendário litúrgico (automático)
- Ao abrir, o site descobre sozinho o tempo litúrgico, o ano (A, B ou C), o domingo e as leituras
- Tempo, ano e domingo calculados no próprio código a partir da data da Páscoa, sem depender de internet
- Seguir o calendário da CNBB, com as solenidades que no Brasil passam para o domingo (Epifania, Ascensão)
- Leituras de fonte externa; se falhar, o resto funciona sem elas
- Fim de semana litúrgico: da missa de sábado à tarde até o domingo; é a base do ranking

## Cantos (banco no Supabase)
- Campos: título, autor, link do Cifra Club, momento(s) da missa, tempo(s) litúrgico(s) em que cabe, tom (opcional)
- Não guardar letra nem cifra, só o link e os dados acima (a partir da etapa 12: um link de cifra e um de letra, cada um do seu site)
- Cadastro: botão "Buscar no Cifra Club" abre a busca deles em nova aba com o nome do canto; o músico copia o link e cola no formulário
- Com o site instalado como PWA no Android, aceitar o link pelo botão Compartilhar do Chrome (Web Share Target), sem precisar copiar e colar
- Validar que o link é do Cifra Club e evitar canto repetido
- Sugerir só os cantos do tempo litúrgico atual (e os marcados para qualquer tempo)

## Montar a missa
- Escolher um canto por momento: entrada, ato penitencial, glória, salmo, aclamação, ofertório, santo, cordeiro, comunhão, ação de graças, final
- Glória some no Advento e na Quaresma; aleluia some na Quaresma
- Ao salvar: nome de quem montou, grupo, ministério e cidade
- Missa pública, com endereço próprio para compartilhar no WhatsApp

## Modo missa (a tela de tocar)
- Uma lista vertical de botões grandes, um por momento, na ordem da missa
- Cada botão mostra o momento em destaque e o canto embaixo, ex.: "Ver entrada" / "Vem, Espírito Santo · tom D"
- O toque abre a página do Cifra Club em nova aba; ao voltar para o site, o momento tocado fica marcado e a tela já rola para o próximo (usar o evento visibilitychange)
- Botão "Recomeçar" para limpar as marcações
- Tela sempre acesa enquanto o modo missa estiver aberto (Screen Wake Lock)
- Funciona sem internet depois de aberto (só o Cifra Club precisa de internet)
- Botões com área de toque grande, letra grande e alto contraste, fáceis de usar de pé, com o instrumento na mão

## Página inicial
- Tempo, domingo e leituras do dia
- Últimas missas montadas (quem, grupo, cidade)
- Top cantos do fim de semana, por momento da missa

## Anúncios (Google AdSense)
- Receita só por anúncios, sem assinatura
- Espaços fixos com altura reservada, para a página não pular quando o anúncio carrega
- Locais: topo e rodapé da inicial, entre itens das listas de missas e cantos, nas páginas de missa e de canto
- No modo missa, no máximo um anúncio no fim da lista, longe dos botões (o AdSense proíbe anúncio colado em botão, por causa de clique sem querer)
- ads.txt na raiz do domínio, Política de Privacidade, Termos de Uso, Contato e aviso de cookies (LGPD)

## Indexação no Google (SEO)
- Endereço próprio e fixo para cada missa e cada canto (ex.: /missa/codigo, /canto/nome-do-canto)
- Essas páginas são geradas em HTML estático por um GitHub Action que lê o Supabase e publica no GitHub Pages, para o Google ler sem depender de JavaScript
- Página de canto: título, autor, momentos, tempos, botão para abrir no Cifra Club e missas que usaram o canto
- title, meta description, canonical, Open Graph (pré-visualização no WhatsApp) e schema.org em cada página
- sitemap.xml automático e robots.txt
- Títulos pensados para busca (ex.: "Cantos para o 4º Domingo do Advento – Ano A")
- Páginas leves e rápidas, nota alta no Lighthouse no celular

## Regras de trabalho
- Celular em primeiro lugar; layout moderno e limpo
- Não criar pastas de backup ou cópias do projeto
- Ler só os arquivos necessários para a tarefa; editar em pontos específicos em vez de reescrever arquivos inteiros
- Antes de mudança grande (estrutura, banco, bibliotecas), explicar e pedir confirmação
- Testar no Chrome pelo Chrome DevTools, na largura de celular
