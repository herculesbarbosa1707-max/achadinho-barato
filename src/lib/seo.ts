/** Constantes e helpers de SEO do Achadinho Barato. */

export const SITE_NAME = "Achadinho Barato";
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://achadinho-barato.vercel.app"
).replace(/\/$/, "");
export const SITE_TITLE =
  "Achadinho Barato | Achados e Ofertas da Shopee Todo Dia";
export const SITE_DESCRIPTION =
  "Achadinho Barato: achados da Shopee e de outras lojas com desconto real, promoção e cupom quando tem. Ofertas garimpadas todo dia, preço conferido e link direto para comprar mais barato.";
export const SITE_KEYWORDS = [
  "achadinho barato",
  "achados shopee",
  "ofertas shopee",
  "promoção shopee",
  "cupom shopee",
  "achadinhos",
  "ofertas do dia",
  "desconto",
  "comprar barato",
  "promoções online",
];
export const OG_IMAGE = "/og.png";

/** URL absoluta a partir de um caminho do site. */
export function absoluteUrl(path = "/"): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Corta texto para caber em title/description sem quebrar palavra. */
export function truncate(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}
