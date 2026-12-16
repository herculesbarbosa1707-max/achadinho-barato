import type { AffiliateAdapter, NormalizedOffer, RawOffer } from "./types";

// STUB — Mercado Livre: integração real exige app no Mercado Livre
// Developers, OAuth e adesão ao programa de afiliados. Não implementado.
export const mercadoLivreAdapter: AffiliateAdapter = {
  network: "mercado_livre",
  label: "Mercado Livre",
  normalizeOffer(raw: RawOffer, affiliateId?: string): NormalizedOffer {
    return {
      title: raw.title,
      description: raw.description ?? "",
      image_url: raw.imageUrl ?? null,
      original_price: raw.originalPrice ?? null,
      current_price: raw.currentPrice,
      affiliate_url: this.buildAffiliateUrl(raw.productUrl, affiliateId),
      affiliate_network: "mercado_livre",
    };
  },
  buildAffiliateUrl(productUrl: string, affiliateId?: string): string {
    if (!affiliateId) return productUrl;
    const url = new URL(productUrl);
    url.searchParams.set("meli_affiliate", affiliateId);
    return url.toString();
  },
};
