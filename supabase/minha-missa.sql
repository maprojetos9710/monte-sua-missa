-- Minha missa: apagar missa, ligar missas à conta Google e editar de qualquer aparelho logado.
-- Rodar no SQL Editor do Supabase (pode rodar mais de uma vez). Antes de publicar o site novo.

-- 1) Quem é dono de cada missa (uma pessoa logada pode ter várias; só ela lê a própria lista).
create table if not exists missa_donos (
  missa_id uuid not null references missas(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (missa_id, user_id)
);
alter table missa_donos enable row level security;
drop policy if exists "ver minhas missas" on missa_donos;
create policy "ver minhas missas" on missa_donos for select to authenticated using (user_id = auth.uid());
grant select on missa_donos to authenticated;

-- 2) salvar_missa: igual à anterior, mas quem está logado vira dono ao criar e pode editar sem o link secreto.
create or replace function salvar_missa(p_slug text, p_chave text, p_missa jsonb, p_itens jsonb)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_id uuid;
  v_slug text;
  v_uid uuid := auth.uid();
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
      from missas m
     where m.slug = p_slug
       and (exists (select 1 from missa_chaves k where k.missa_id = m.id and k.hash = v_hash)
            or (v_uid is not null and exists (select 1 from missa_donos d where d.missa_id = m.id and d.user_id = v_uid)));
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

  if v_uid is not null then
    insert into missa_donos (missa_id, user_id) values (v_id, v_uid) on conflict do nothing;
  end if;

  insert into missa_cantos (missa_id, canto_id, momento, ordem)
  select v_id, (x->>'canto_id')::uuid, x->>'momento', (x->>'ordem')::int
    from jsonb_array_elements(coalesce(p_itens, '[]'::jsonb)) x;

  return v_slug;
end;
$$;

-- 3) Liga à conta uma missa criada neste aparelho (precisa do link secreto e de estar logado).
create or replace function vincular_missa(p_slug text, p_chave text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_hash text := encode(digest(coalesce(p_chave, ''), 'sha256'), 'hex');
begin
  if v_uid is null then return; end if;
  insert into missa_donos (missa_id, user_id)
  select m.id, v_uid from missas m join missa_chaves k on k.missa_id = m.id
   where m.slug = p_slug and k.hash = v_hash
  on conflict do nothing;
end;
$$;

-- 4) Apaga a missa (e, por cascata, cantos da missa, chave e donos). Vale o link secreto ou ser o dono.
create or replace function apagar_missa(p_slug text, p_chave text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_id uuid;
  v_uid uuid := auth.uid();
  v_hash text := encode(digest(coalesce(p_chave, ''), 'sha256'), 'hex');
begin
  select m.id into v_id from missas m
   where m.slug = p_slug
     and (exists (select 1 from missa_chaves k where k.missa_id = m.id and k.hash = v_hash)
          or (v_uid is not null and exists (select 1 from missa_donos d where d.missa_id = m.id and d.user_id = v_uid)));
  if v_id is null then
    raise exception 'chave de edição inválida';
  end if;
  delete from missas where id = v_id;
end;
$$;

revoke all on function salvar_missa(text, text, jsonb, jsonb) from public;
revoke all on function vincular_missa(text, text) from public;
revoke all on function apagar_missa(text, text) from public;
grant execute on function salvar_missa(text, text, jsonb, jsonb) to anon, authenticated;
grant execute on function vincular_missa(text, text) to anon, authenticated;
grant execute on function apagar_missa(text, text) to anon, authenticated;
