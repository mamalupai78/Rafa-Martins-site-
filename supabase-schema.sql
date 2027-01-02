create table if not exists public.orders (
  id uuid primary key,
  tx_id text not null unique,
  plan text not null,
  amount numeric(10,2) not null,
  buyer_name text not null,
  buyer_email text not null,
  status text not null default 'pending' check (status in ('pending','paid','cancelled')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
alter table public.orders enable row level security;
-- Não crie políticas públicas para esta tabela.
-- O backend usa exclusivamente SUPABASE_SERVICE_ROLE_KEY, guardada como variável secreta na Vercel.
