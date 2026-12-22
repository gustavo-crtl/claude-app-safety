-- Written only by the server (service role): RLS is on and there is no policy.
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  cpf text not null,
  birth_date date not null,
  newsletter boolean not null,
  created_at timestamptz not null default now()
);
alter table public.leads enable row level security;
