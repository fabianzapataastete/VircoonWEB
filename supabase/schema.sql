-- Ejecutar una vez en el SQL Editor de un proyecto Supabase administrado por Vircoon.
create table if not exists public.vircoon_config (
  id integer primary key check(id=1), rates jsonb not null, version integer not null default 1,
  updated_at timestamptz not null default now()
);
insert into public.vircoon_config(id,rates) values(1,
'{"diagnostic":10000,"finalExam":10000,"glossary":10000,"summary":1000,"infographic":62500,"matrix":5000,"style":5000,"professional":6000,"neural":800,"none":0,"htmlImage":8000,"htmlVideo":10000,"office":5000,"scorm":5000,"activity":15000,"evaluation":10000,"moduleSummary":3000,"captures":16000,"actor":60000,"actorGraphics":65000}'::jsonb)
on conflict(id) do nothing;
create table if not exists public.vircoon_leads (
  id uuid primary key, created_at timestamptz not null default now(), first_name text not null,
  last_name text not null, email text not null, company text not null, role text not null default '',
  phone text not null default '', marketing boolean not null default false, privacy_version text not null
);
create table if not exists public.vircoon_quotes (
  id uuid primary key, lead_id uuid not null references public.vircoon_leads(id) on delete cascade,
  created_at timestamptz not null default now(), rate_version integer not null, inputs jsonb not null,
  lines jsonb not null, net bigint not null check(net>=0), iva bigint not null check(iva>=0),
  total bigint not null check(total=net+iva)
);
create index if not exists vircoon_leads_created_idx on public.vircoon_leads(created_at desc);
create index if not exists vircoon_quotes_lead_idx on public.vircoon_quotes(lead_id,created_at desc);
alter table public.vircoon_config enable row level security;
alter table public.vircoon_leads enable row level security;
alter table public.vircoon_quotes enable row level security;
revoke all on public.vircoon_config,public.vircoon_leads,public.vircoon_quotes from anon,authenticated;
grant select,insert,update,delete on public.vircoon_config,public.vircoon_leads,public.vircoon_quotes to service_role;
