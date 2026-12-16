-- ============================================================
-- Migração Shopee — rodar no SQL Editor do Supabase DEPOIS do
-- schema.sql inicial (ou junto: tudo aqui é idempotente).
-- Adiciona: ID externo p/ upsert do importador, comissão/avaliação/
-- vendas, e a fila de rascunhos de posts (aprovação manual).
-- ============================================================

alter table public.products add column if not exists external_id text;
alter table public.products add column if not exists commission_rate numeric(6,4);
alter table public.products add column if not exists rating numeric(3,2);
alter table public.products add column if not exists sales integer;
alter table public.products add column if not exists source_keyword text;

-- Upsert do importador: um produto por (rede, ID externo).
create unique index if not exists uq_products_network_external
  on public.products (affiliate_network, external_id)
  where external_id is not null;

-- ---------- post_drafts (fila de achados p/ aprovação) ----------
-- NADA é postado automaticamente: rascunho nasce 'pendente',
-- o admin aprova, e só então alguém posta (manual ou integração futura).
create table if not exists public.post_drafts (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products (id) on delete cascade,
  channel text not null check (channel in ('threads', 'instagram')),
  text text not null,
  image_url text,
  link text not null,
  status text not null default 'pendente'
    check (status in ('pendente', 'aprovado', 'postado', 'descartado')),
  price_drop_percent numeric(5,1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_post_drafts_status
  on public.post_drafts (status, created_at desc);
create index if not exists idx_post_drafts_product
  on public.post_drafts (product_id);

alter table public.post_drafts enable row level security;

drop policy if exists "Admin gerencia rascunhos de posts" on public.post_drafts;
create policy "Admin gerencia rascunhos de posts"
  on public.post_drafts for all
  using (public.is_admin()) with check (public.is_admin());

drop trigger if exists trg_post_drafts_updated_at on public.post_drafts;
create trigger trg_post_drafts_updated_at
  before update on public.post_drafts
  for each row execute function public.set_updated_at();
