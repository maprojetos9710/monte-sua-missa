# Monte Sua Missa

Site de cifras católicas para celular. O músico monta a missa por momento litúrgico, a missa fica pública e cada momento tem um botão que abre a página do Cifra Club.

A especificação completa está em `ESPECIFICACAO.md`. Leia só a seção da tarefa em andamento, nunca o arquivo inteiro.

Ao começar uma sessão, leia a seção "Etapas de construção" e trabalhe na primeira etapa ainda marcada com [ ]. Ao terminar, marque [x] e anote em uma linha o que ficou feito.

## Stack
- HTML, CSS e JavaScript puro, sem framework e sem build
- GitHub Pages com domínio próprio; Supabase (chave anon + RLS)
- PWA (instala na tela do celular); Windows/PowerShell

## Estado do projeto
- Schema do Supabase já rodado e js/config.js já preenchido (não pedir de novo)

## Regras fixas
- Não copiar cifras: guardar só o link do Cifra Club, que abre em nova aba (ele bloqueia iframe)
- Tempo litúrgico, ano e domingo calculados no código (CNBB)
- Modo missa: botões grandes, um por momento; anúncio nunca perto dos botões
- Celular em primeiro lugar, layout moderno e limpo
- Sem backups nem cópias do projeto; service_role nunca no código

## Para economizar tokens
- Ler só os arquivos que a tarefa precisa
- Editar trechos, não reescrever arquivos inteiros
- Mudança grande (estrutura, banco, bibliotecas): explicar e pedir confirmação antes
