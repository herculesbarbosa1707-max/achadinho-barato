import {
  generateShortLink,
  searchProductOffers,
  shopeeMode,
  type ShopeeOffer,
} from "../affiliates/shopee";
import { slugify } from "../format";
import { isSameProduct } from "./dedup";
import { createServiceClient } from "../supabase/server";
import { detectPriceDrop, type PriceDrop } from "./price-radar";
import { generatePosts } from "./post-generator";

/**
 * Importador Shopee -> Supabase.
 * - Busca ofertas por palavra-chave/categoria na API (ou demo sem chave).
 * - Upsert em products por (affiliate_network, external_id).
 * - Registra price_history quando o preço muda (ou na 1ª vez).
 * - Link de afiliado: offerLink da API; se SHOPEE_TAGGED_LINKS=1,
 *   gera short link com subIds [site, categoria] via generateShortLink.
 * - Em modo demo grava is_active=false (nunca publica produto fictício).
 * - Cupom: a API não expõe voucher (couponCode vem null); o cupom é
 *   manual no admin e a importação NUNCA apaga cupom já cadastrado.
 * - Opcionalmente gera rascunhos de post (status pendente) p/ achados
 *   com queda real >=10% ou desconto de vitrine >=30%.
 */

/**
 * Regra do Hercules (20/12/2026): só entra no Achadinho oferta comprovada —
 * mais de 100 vendidos E avaliação alta (4,7+). Sem os dois dados provados,
 * a oferta nova não é importada; produto já no site que cair abaixo do
 * corte é desativado na reimportação.
 */
export const MIN_SALES_EXCLUSIVE = 100;
export const MIN_RATING = 4.7;

export function passesQualityGate(sales: number | null, rating: number | null): boolean {
  return sales !== null && sales > MIN_SALES_EXCLUSIVE
    && rating !== null && rating >= MIN_RATING;
}

export interface ImportOptions {
  keyword?: string;
  productCatId?: number;
  categorySlug?: string;
  limit?: number;
  pages?: number;
  generateDrafts?: boolean;
  siteUrl?: string;
}

export interface ImportedItem {
  externalId: string;
  title: string;
  price: number;
  action: "created" | "updated" | "unchanged";
  drop: PriceDrop;
  draftsCreated: number;
}

export interface ImportResult {
  mode: "real" | "demo";
  keyword: string;
  found: number;
  created: number;
  updated: number;
  unchanged: number;
  draftsCreated: number;
  items: ImportedItem[];
  warnings: string[];
}

async function affiliateLinkFor(offer: ShopeeOffer, categorySlug?: string): Promise<string> {
  const base = offer.offerLink ?? offer.productLink ?? "https://shopee.com.br/";
  if (process.env.SHOPEE_TAGGED_LINKS === "1" && offer.productLink && !offer.isDemo) {
    try {
      const { shortLink } = await generateShortLink(offer.productLink, [
        "site",
        categorySlug ?? "achados",
      ]);
      return shortLink;
    } catch {
      return base; // offerLink já é atribuído; tenta de novo na próxima importação
    }
  }
  return base;
}

export async function importShopeeOffers(opts: ImportOptions = {}): Promise<ImportResult> {
  const supabase = createServiceClient();
  const keyword = opts.keyword ?? "";
  const limit = Math.min(opts.limit ?? 20, 50);
  const pages = Math.min(opts.pages ?? 1, 5);
  const warnings: string[] = [];
  const mode = shopeeMode();
  if (mode === "demo") {
    warnings.push("Modo demo (sem chave Shopee): produtos fictícios gravados como INATIVOS.");
  }

  // Categoria local (opcional)
  let categoryId: string | null = null;
  if (opts.categorySlug) {
    const { data } = await supabase
      .from("categories").select("id").eq("slug", opts.categorySlug).maybeSingle();
    categoryId = data?.id ?? null;
    if (!categoryId) warnings.push(`Categoria local '${opts.categorySlug}' não encontrada; importando sem categoria.`);
  }

  const offers: ShopeeOffer[] = [];
  for (let page = 1; page <= pages; page++) {
    const result = await searchProductOffers({
      keyword: keyword || undefined,
      productCatId: opts.productCatId,
      page, limit, sortType: 2,
    });
    offers.push(...result.offers);
    if (!result.hasNextPage) break;
  }

  const items: ImportedItem[] = [];
  let created = 0, updated = 0, unchanged = 0, draftsCreated = 0;
  let skippedQuality = 0;
  let skippedDuplicate = 0;

  // Vitrine sem bloco repetido (25/12): variante nova de produto que já
  // está ativo não entra. O mesmo external_id continua atualizando
  // preço normalmente; só a variante de outro anúncio é barrada.
  const { data: activeRows } = await supabase
    .from("products")
    .select("title, external_id, image_url")
    .eq("is_active", true)
    .eq("affiliate_network", "shopee");
  const activeCatalog = [...(activeRows ?? [])];

  for (const offer of offers) {
    if (!passesQualityGate(offer.sales, offer.ratingStar)) {
      skippedQuality++;
      // Já estava no site e agora está provado abaixo do corte: desativa.
      // Dado ausente (null) não desativa — só barra a entrada de novo.
      if (offer.sales !== null && offer.ratingStar !== null) {
        await supabase.from("products").update({ is_active: false })
          .eq("affiliate_network", "shopee").eq("external_id", offer.externalId);
      }
      continue;
    }
    const isKnownListing = activeCatalog.some(
      (row) => row.external_id === offer.externalId,
    );
    if (
      !isKnownListing &&
      activeCatalog.some(
        (row) =>
          (offer.imageUrl && row.image_url === offer.imageUrl) ||
          isSameProduct(offer.productName, row.title),
      )
    ) {
      skippedDuplicate++;
      continue;
    }
    const affiliateUrl = await affiliateLinkFor(offer, opts.categorySlug);
    const slug = `${slugify(offer.productName).slice(0, 70)}-${offer.itemId}`;
    const payload = {
      title: offer.productName,
      slug,
      description: offer.shopName ? `Loja: ${offer.shopName} (Shopee)` : "Oferta Shopee",
      image_url: offer.imageUrl,
      original_price: offer.originalPrice,
      current_price: offer.price,
      affiliate_url: affiliateUrl,
      affiliate_network: "shopee" as const,
      category_id: categoryId,
      is_active: !offer.isDemo,
      external_id: offer.externalId,
      commission_rate: offer.commissionRate,
      rating: offer.ratingStar,
      sales: offer.sales,
      source_keyword: keyword || null,
      // Só grava cupom se a API trouxer um real; senão omite do payload
      // para não apagar o cupom manual cadastrado no admin.
      ...(offer.couponCode
        ? { coupon_code: offer.couponCode, coupon_note: offer.couponNote }
        : {}),
    };

    const { data: existing } = await supabase
      .from("products")
      .select("id, current_price, coupon_code, coupon_note")
      .eq("affiliate_network", "shopee")
      .eq("external_id", offer.externalId)
      .maybeSingle();

    let productId: string;
    let action: ImportedItem["action"];
    if (existing) {
      productId = existing.id;
      const priceChanged = Number(existing.current_price) !== offer.price;
      const { error } = await supabase.from("products").update(payload).eq("id", productId);
      if (error) { warnings.push(`${offer.externalId}: ${error.message}`); continue; }
      action = priceChanged ? "updated" : "unchanged";
      if (priceChanged) {
        await supabase.from("price_history").insert({ product_id: productId, price: offer.price });
      }
    } else {
      const { data, error } = await supabase
        .from("products").insert(payload).select("id").single();
      if (error || !data) {
        warnings.push(`${offer.externalId}: ${error?.message ?? "insert falhou"}`);
        continue;
      }
      productId = data.id;
      action = "created";
      await supabase.from("price_history").insert({ product_id: productId, price: offer.price });
    }

    // Radar de preço vs. histórico (exclui o registro recém-criado de hoje
    // comparando com os preços anteriores ao atual quando houver).
    const { data: history } = await supabase
      .from("price_history")
      .select("price, recorded_at")
      .eq("product_id", productId)
      .order("recorded_at", { ascending: false })
      .limit(60);
    const past = (history ?? []).filter((h) => Number(h.price) !== offer.price);
    const drop = detectPriceDrop(offer.price, past.map((h) => ({
      price: Number(h.price), recorded_at: h.recorded_at,
    })));

    // Rascunhos de achado: queda real >=10% OU desconto vitrine >=30%.
    let itemDrafts = 0;
    const showcase = offer.originalPrice && offer.originalPrice > offer.price
      ? Math.round((1 - offer.price / offer.originalPrice) * 100) : 0;
    // Cupom do post: o da API se vier, senão o manual já salvo no banco.
    const couponCode = offer.couponCode ?? existing?.coupon_code ?? null;
    const couponNote = offer.couponNote ?? existing?.coupon_note ?? null;
    if (opts.generateDrafts && (drop.isDrop || showcase >= 30 || couponCode)) {
      const posts = generatePosts(
        {
          id: productId, title: offer.productName, image_url: offer.imageUrl,
          original_price: offer.originalPrice, current_price: offer.price,
          affiliate_url: affiliateUrl, rating: offer.ratingStar, sales: offer.sales,
          coupon_code: couponCode, coupon_note: couponNote,
        },
        { siteUrl: opts.siteUrl ?? process.env.NEXT_PUBLIC_SITE_URL, drop },
      );
      for (const post of posts) {
        const { error } = await supabase.from("post_drafts").insert({
          product_id: productId,
          channel: post.channel,
          text: post.text,
          image_url: post.imageUrl,
          link: post.link,
          status: "pendente",
          price_drop_percent: drop.isDrop ? drop.dropPercent : null,
        });
        if (!error) itemDrafts++;
      }
    }

    if (action === "created") {
      created++;
      activeCatalog.push({
        title: offer.productName,
        external_id: offer.externalId,
        image_url: offer.imageUrl,
      });
    }
    else if (action === "updated") updated++;
    else unchanged++;
    draftsCreated += itemDrafts;
    items.push({
      externalId: offer.externalId, title: offer.productName,
      price: offer.price, action, drop, draftsCreated: itemDrafts,
    });
  }

  if (skippedDuplicate > 0) {
    warnings.push(`${skippedDuplicate} variante(s) barrada(s): produto já ativo na vitrine (sem repetição em bloco).`);
  }
  if (skippedQuality > 0) {
    warnings.push(`${skippedQuality} oferta(s) barrada(s) pelo corte de qualidade (>100 vendidos e avaliação 4,7+).`);
  }
  return {
    mode, keyword, found: offers.length,
    created, updated, unchanged, draftsCreated, items, warnings,
  };
}

/** Gera rascunhos a partir de produtos já no banco (sem chamar a API). */
export async function generateDraftsFromProducts(limit = 10): Promise<{
  products: number; draftsCreated: number;
}> {
  const supabase = createServiceClient();
  const { data: products } = await supabase
    .from("products")
    .select("id, title, image_url, original_price, current_price, affiliate_url, rating, sales, coupon_code, coupon_note")
    .eq("is_active", true)
    .gt("sales", MIN_SALES_EXCLUSIVE)
    .gte("rating", MIN_RATING)
    .order("updated_at", { ascending: false })
    .limit(limit);
  let draftsCreated = 0;
  for (const p of products ?? []) {
    const { data: history } = await supabase
      .from("price_history").select("price, recorded_at")
      .eq("product_id", p.id).order("recorded_at", { ascending: false }).limit(60);
    const past = (history ?? []).filter((h) => Number(h.price) !== Number(p.current_price));
    const drop = detectPriceDrop(Number(p.current_price), past.map((h) => ({
      price: Number(h.price), recorded_at: h.recorded_at,
    })));
    const posts = generatePosts(
      { ...p, current_price: Number(p.current_price),
        original_price: p.original_price ? Number(p.original_price) : null },
      { siteUrl: process.env.NEXT_PUBLIC_SITE_URL, drop },
    );
    for (const post of posts) {
      const { error } = await supabase.from("post_drafts").insert({
        product_id: p.id, channel: post.channel, text: post.text,
        image_url: post.imageUrl, link: post.link, status: "pendente",
        price_drop_percent: drop.isDrop ? drop.dropPercent : null,
      });
      if (!error) draftsCreated++;
    }
  }
  return { products: products?.length ?? 0, draftsCreated };
}
