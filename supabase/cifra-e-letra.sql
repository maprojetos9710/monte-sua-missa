-- Etapa 12: cifra e letra de qualquer site aceito, cada uma com seu link (só o link, nunca o conteúdo).
-- Rodar uma vez no Supabase (SQL Editor). Não apaga nem altera nenhum canto existente.
-- A coluna link_cifraclub continua com esse nome, mas agora guarda o link da cifra de qualquer site aceito.

alter table cantos drop constraint if exists cantos_link_cifraclub_check;
alter table cantos alter column link_cifraclub drop not null;
alter table cantos add column if not exists link_letra text;

alter table cantos add constraint cantos_link_cifra_https
  check (link_cifraclub is null or link_cifraclub ~* '^https://');
alter table cantos add constraint cantos_link_letra_https
  check (link_letra is null or link_letra ~* '^https://');
alter table cantos add constraint cantos_tem_link
  check (link_cifraclub is not null or link_letra is not null);

create unique index if not exists cantos_link_letra_unico on cantos (link_letra) where link_letra is not null;
