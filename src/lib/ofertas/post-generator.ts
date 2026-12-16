import { formatBRL } from "../format.ts";
import { showcaseDiscount, type PriceDrop } from "./price-radar.ts";

/**
 * Gerador de posts de achados (Threads + Instagram + Facebook).
 * Regra do Hercules: sempre que tiver cupom real, ele vai no post
 * (linha 🎟️ CUPOM antes do link). Sem cupom, nada é inventado.
 * Gera RASCUNHO para aprovação — nada é postado automaticamente.
 * O link usado é o link rastreado do site (/api/clicks?product=<id>)
 * quando houver siteUrl+productId; senão, o link de afiliado direto.
 */

export interface PostProduct {
  id?: string;
  title: string;
  image_url?: string | null;
  original_price?: number | null;
  current_price: number;
  affiliate_url: string;
  rating?: number | null;
  sales?: number | null;
  coupon_code?: string | null;
  coupon_note?: string | null;
}

export interface GeneratedPost {
  channel: "threads" | "instagram" | "facebook";
  text: string;
  imageUrl: string | null;
  link: string;
}

function cleanTitle(title: string): string {
  return title.replace(/^\[DEMO\]\s*/i, "").trim();
}

function priceLine(p: PostProduct, drop?: PriceDrop | null): string {
  const parts: string[] = [];
  if (drop?.isDrop && drop.referencePrice) {
    parts.push(`📉 Caiu de ${formatBRL(drop.referencePrice)} para ${formatBRL(p.current_price)} (-${drop.dropPercent}%)`);
  } else if (p.original_price && p.original_price > p.current_price) {
    const off = showcaseDiscount(p.original_price, p.current_price);
    parts.push(`De ${formatBRL(p.original_price)} por ${formatBRL(p.current_price)}${off ? ` (-${off}%)` : ""}`);
  } else {
    parts.push(`Por ${formatBRL(p.current_price)}`);
  }
  return parts.join("\n");
}

/** Linha do cupom — só quando existe código real; nunca inventar. */
export function couponLine(p: PostProduct): string {
  const code = p.coupon_code?.trim();
  if (!code) return "";
  const note = p.coupon_note?.trim();
  return `🎟️ CUPOM: ${code}${note ? ` (${note})` : ""}`;
}

function proofLine(p: PostProduct): string {
  const bits: string[] = [];
  if (p.rating) bits.push(`⭐ ${p.rating.toFixed(1).replace(".", ",")}`);
  if (p.sales) bits.push(`${p.sales.toLocaleString("pt-BR")}+ vendidos`);
  return bits.length ? bits.join(" · ") : "";
}

export function trackedLink(p: PostProduct, siteUrl?: string): string {
  if (p.id && siteUrl) {
    return `${siteUrl.replace(/\/$/, "")}/api/clicks?product=${p.id}`;
  }
  return p.affiliate_url;
}

export function generateThreadsPost(
  p: PostProduct,
  opts: { siteUrl?: string; drop?: PriceDrop | null } = {},
): GeneratedPost {
  const link = trackedLink(p, opts.siteUrl);
  const lines = [
    `🔥 Achadinho Barato na Shopee`,
    ``,
    cleanTitle(p.title),
    priceLine(p, opts.drop),
  ];
  const proof = proofLine(p);
  if (proof) lines.push(proof);
  const coupon = couponLine(p);
  if (coupon) lines.push(``, coupon);
  lines.push(``, `👉 ${link}`, ``, `Preço pode mudar a qualquer momento.`);
  // Threads: limite prático de 500 caracteres.
  let text = lines.join("\n");
  if (text.length > 500) text = `${text.slice(0, 497)}...`;
  return { channel: "threads", text, imageUrl: p.image_url ?? null, link };
}

export function generateInstagramPost(
  p: PostProduct,
  opts: { siteUrl?: string; drop?: PriceDrop | null } = {},
): GeneratedPost {
  const link = trackedLink(p, opts.siteUrl);
  const lines = [
    `🔥 ACHADINHO BARATO DO DIA 🔥`,
    ``,
    cleanTitle(p.title),
    priceLine(p, opts.drop),
  ];
  const proof = proofLine(p);
  if (proof) lines.push(proof);
  const coupon = couponLine(p);
  if (coupon) lines.push(``, coupon);
  lines.push(
    ``,
    `🔗 Link na bio / nos stories`,
    link,
    ``,
    `⚠️ Preço e estoque podem mudar sem aviso. Corre que acaba!`,
    ``,
    `#achadinhobarato #achados #shopee #ofertas #promocao #achadinhos`,
  );
  return { channel: "instagram", text: lines.join("\n"), imageUrl: p.image_url ?? null, link };
}

export function generateFacebookPost(
  p: PostProduct,
  opts: { siteUrl?: string; drop?: PriceDrop | null } = {},
): GeneratedPost {
  const link = trackedLink(p, opts.siteUrl);
  const lines = [
    `🔥 Achadinho Barato na Shopee 🔥`,
    ``,
    cleanTitle(p.title),
    priceLine(p, opts.drop),
  ];
  const proof = proofLine(p);
  if (proof) lines.push(proof);
  const coupon = couponLine(p);
  if (coupon) lines.push(``, coupon);
  lines.push(
    ``,
    `👉 ${link}`,
    ``,
    `⚠️ Preço e estoque podem mudar sem aviso. Corre que acaba!`,
    ``,
    `#achadinhobarato #achados #shopee #ofertas #promocao`,
  );
  return { channel: "facebook", text: lines.join("\n"), imageUrl: p.image_url ?? null, link };
}

export function generatePosts(
  p: PostProduct,
  opts: { siteUrl?: string; drop?: PriceDrop | null } = {},
): GeneratedPost[] {
  return [
    generateThreadsPost(p, opts),
    generateInstagramPost(p, opts),
    generateFacebookPost(p, opts),
  ];
}
