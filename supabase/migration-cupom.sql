-- ============================================================
-- Migração Cupom — rodar no SQL Editor do Supabase (idempotente).
-- Regra do Hercules: sempre que tiver cupom, ele vai nos posts e
-- no site. A API de afiliados da Shopee NÃO expõe cupom/voucher
-- (productOfferV2/shopOfferV2/shopeeOfferV2 não têm esse campo),
-- então o cupom é cadastrado à mão no admin quando a Shopee solta.
-- Nunca inventar cupom: sem código real, as colunas ficam NULL.
-- ============================================================

alter table public.products add column if not exists coupon_code text;
alter table public.products add column if not exists coupon_note text;

-- Posts também vão para o Facebook: libera o canal nos rascunhos.
alter table public.post_drafts drop constraint if exists post_drafts_channel_check;
alter table public.post_drafts add constraint post_drafts_channel_check
  check (channel in ('threads', 'instagram', 'facebook'));
