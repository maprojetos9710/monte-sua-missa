-- Edição de missa por link secreto + vários cantos por momento.
-- Rodar no SQL Editor do Supabase. A PARTE 1 é segura e pode rodar já.
-- A PARTE 2 só depois de publicar o site novo (ela fecha a criação direta de missas).

-- ===== PARTE 1 =====

-- 1) Vários cantos no mesmo momento: a regra única passa a ser missa + ordem.
alter table missa_cantos drop constraint if exists missa_cantos_missa_id_momento_key;
alter table missa_cantos add constraint missa_cantos_missa_id_ordem_key unique (missa_id, ordem);

-- 2) Chave de edição: só o hash fica no banco, em tabela sem nenhuma política (anon não lê nem escreve).
create table if not exists missa_chaves (
  missa_id uuid primary key references missas(id) on delete cascade,
  hash text not null
);
alter table missa_chaves enable row level security;

-- 3) Criar e editar missa passam por esta função. A chave (32+ caracteres) é gerada no navegador.
create or replace function salvar_missa(p_slug text, p_chave text, p_missa jsonb, p_itens jsonb)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_id uuid;
  v_slug text;
  v_hash text := encode(digest(coalesce(p_chave, ''), 'sha256'), 'hex');
begin
  if length(coalesce(p_chave, '')) < 32 then
    raise exception 'chave inválida';
  end if;

  if p_slug is null or p_slug = '' then
    insert into missas (nome, grupo, ministerio, cidade, data, tempo_liturgico)
    values (p_missa->>'nome', nullif(p_missa->>'grupo', ''), nullif(p_missa->>'ministerio', ''),
            p_missa->>'cidade', coalesce((p_missa->>'data')::date, current_date), p_missa->>'tempo_liturgico')
    returning id, slug into v_id, v_slug;
    insert into missa_chaves (missa_id, hash) values (v_id, v_hash);
  else
    select m.id, m.slug into v_id, v_slug
      from missas m join missa_chaves k on k.missa_id = m.id
     where m.slug = p_slug and k.hash = v_hash;
    if v_id is null then
      raise exception 'chave de edição inválida';
    end if;
    update missas set
      nome = p_missa->>'nome',
      grupo = nullif(p_missa->>'grupo', ''),
      ministerio = nullif(p_missa->>'ministerio', ''),
      cidade = p_missa->>'cidade',
      data = coalesce((p_missa->>'data')::date, data),
      tempo_liturgico = p_missa->>'tempo_liturgico'
    where id = v_id;
    delete from missa_cantos where missa_id = v_id;
  end if;

  insert into missa_cantos (missa_id, canto_id, momento, ordem)
  select v_id, (x->>'canto_id')::uuid, x->>'momento', (x->>'ordem')::int
    from jsonb_array_elements(coalesce(p_itens, '[]'::jsonb)) x;

  return v_slug;
end;
$$;

revoke all on function salvar_missa(text, text, jsonb, jsonb) from public;
grant execute on function salvar_missa(text, text, jsonb, jsonb) to anon;

-- ===== PARTE 2 (só depois de publicar o site novo) =====
-- Fecha a criação direta: daqui em diante só a função cria ou muda missas.
-- drop policy "criar missas" on missas;
-- drop policy "criar missa_cantos" on missa_cantos;
