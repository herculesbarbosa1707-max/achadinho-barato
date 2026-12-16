-- ============================================================
-- Achadinho Barato — esquema do banco (Supabase / PostgreSQL)
-- Como aplicar: no painel do Supabase, vá em SQL Editor >
-- New query, cole este arquivo e clique em Run.
-- ============================================================

-- Extensão para gerar UUIDs
create extension if not exists "pgcrypto";

-- ---------- Tipos ----------
create type affiliate_network as enum ('shopee', 'mercado_livre', 'amazon', 'magalu', 'other');

-- ---------- profiles (papel de admin) ----------
-- Uma linha por usuário do Supabase Auth. `role` = 'admin' dá acesso ao painel.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  role text not null default 'user' check (role in ('admin', 'user')),
  created_at timestamptz not null default now()
);

-- ---------- categories ----------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

-- ---------- products (ofertas) ----------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text not null default '',
  image_url text,
  original_price numeric(12, 2),
  current_price numeric(12, 2) not null,
  affiliate_url text not null,
  affiliate_network affiliate_network not null default 'other',
  category_id uuid references public.categories (id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- price_history ----------
create table if not exists public.price_history (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  price numeric(12, 2) not null,
  recorded_at timestamptz not null default now()
);

-- ---------- clicks (rastreamento de cliques no link de afiliado) ----------
create table if not exists public.clicks (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  clicked_at timestamptz not null default now(),
  referrer text,
  user_agent text
);

-- ---------- Índices ----------
create index if not exists idx_products_category on public.products (category_id);
create index if not exists idx_products_slug on public.products (slug);
create index if not exists idx_products_active_price on public.products (is_active, current_price);
create index if not exists idx_price_history_product on public.price_history (product_id, recorded_at desc);
create index if not exists idx_clicks_product on public.clicks (product_id, clicked_at desc);
create index if not exists idx_categories_slug on public.categories (slug);

-- ---------- Função: manter updated_at atualizado ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- ---------- Row Level Security (RLS) ----------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.price_history enable row level security;
alter table public.clicks enable row level security;

-- Função auxiliar: o usuário logado é admin?
create or replace function public.is_admin()
returns boolean language sql stable security definer as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Leitura pública: categorias, produtos ativos e histórico de preço
create policy "Leitura publica de categorias"
  on public.categories for select using (true);

create policy "Leitura publica de ofertas ativas"
  on public.products for select using (is_active = true);

create policy "Leitura publica do historico de preco"
  on public.price_history for select using (true);

-- Escrita: só admin autenticado
create policy "Admin gerencia categorias"
  on public.categories for all using (public.is_admin()) with check (public.is_admin());

create policy "Admin gerencia ofertas"
  on public.products for all using (public.is_admin()) with check (public.is_admin());

create policy "Admin gerencia historico de preco"
  on public.price_history for all using (public.is_admin()) with check (public.is_admin());

-- Cliques: qualquer visitante pode registrar (via API), só admin lê
create policy "Visitante registra clique"
  on public.clicks for insert with check (true);

create policy "Admin le cliques"
  on public.clicks for select using (public.is_admin());

-- Perfis: cada um vê o próprio; admin vê todos
create policy "Usuario ve o proprio perfil"
  on public.profiles for select using (id = auth.uid() or public.is_admin());

create policy "Admin gerencia perfis"
  on public.profiles for all using (public.is_admin()) with check (public.is_admin());

-- ---------- Dados iniciais (categorias de exemplo) ----------
insert into public.categories (name, slug) values
  ('Eletrônicos', 'eletronicos'),
  ('Casa e Cozinha', 'casa-e-cozinha'),
  ('Moda', 'moda'),
  ('Beleza', 'beleza'),
  ('Games', 'games')
on conflict (slug) do nothing;

-- ---------- Como virar admin (depois de criar o usuário no Auth) ----------
-- 1) Crie o usuário em Authentication > Users (e-mail + senha).
-- 2) Rode no SQL Editor, trocando o e-mail:
--    insert into public.profiles (id, email, role)
--    select id, email, 'admin' from auth.users where email = 'seu@email.com'
--    on conflict (id) do update set role = 'admin';


-- ===== Migração Shopee (também em migration-shopee.sql) =====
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


-- ===== Migração Cupom (também em migration-cupom.sql) =====
-- Cupom manual (a API de afiliados da Shopee não expõe voucher);
-- nunca inventar: sem código real, fica NULL.
alter table public.products add column if not exists coupon_code text;
alter table public.products add column if not exists coupon_note text;

alter table public.post_drafts drop constraint if exists post_drafts_channel_check;
alter table public.post_drafts add constraint post_drafts_channel_check
  check (channel in ('threads', 'instagram', 'facebook'));
