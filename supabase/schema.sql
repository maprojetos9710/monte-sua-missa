create table cantos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  autor text,
  link_cifraclub text not null unique
    check (link_cifraclub ~* '^https://(www\.)?cifraclub\.com\.br/'),
  momentos text[] not null default '{}',
  tempos text[] not null default '{}',
  tom text,
  criado_em timestamptz not null default now()
);

create table missas (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique default encode(gen_random_bytes(5), 'hex'),
  nome text not null,
  grupo text,
  ministerio text,
  cidade text,
  data date not null default current_date,
  tempo_liturgico text,
  criado_em timestamptz not null default now()
);

create table missa_cantos (
  id uuid primary key default gen_random_uuid(),
  missa_id uuid not null references missas(id) on delete cascade,
  canto_id uuid not null references cantos(id),
  momento text not null,
  ordem int not null default 0,
  unique (missa_id, momento)
);

alter table cantos enable row level security;
alter table missas enable row level security;
alter table missa_cantos enable row level security;

create policy "ler cantos" on cantos for select using (true);
create policy "ler missas" on missas for select using (true);
create policy "ler missa_cantos" on missa_cantos for select using (true);
create policy "criar cantos" on cantos for insert with check (true);
create policy "criar missas" on missas for insert with check (true);
create policy "criar missa_cantos" on missa_cantos for insert with check (true);
-- Sem update/delete anônimo.
