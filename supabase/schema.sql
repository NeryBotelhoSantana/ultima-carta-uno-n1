-- Executar apenas no NOVO projeto pessoal destinado ao trabalho N1.
create table public.rooms (
  code text primary key check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  state jsonb not null,
  version integer not null default 1 check (version > 0),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  created_at timestamptz not null default now()
);
alter table public.rooms enable row level security;
revoke all on public.rooms from anon, authenticated;
grant select, insert, update, delete on public.rooms to service_role;
create index rooms_expires_at_idx on public.rooms (expires_at);
comment on table public.rooms is 'Partidas UNO N1. Acesso exclusivamente pelo backend, com sessão e jogadas validadas.';
-- Não habilitar SELECT público: state contém todas as mãos e o baralho.
-- Limpeza opcional pelo painel: delete from public.rooms where expires_at < now();
