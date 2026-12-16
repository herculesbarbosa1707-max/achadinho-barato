import type { AffiliateAdapter, NormalizedOffer, RawOffer } from "./types";

// STUB — Magalu: integração real exige cadastro no programa de afiliados
// do Magazine Luiza e credenciais da API de afiliados. Não implementado.
export const magaluAdapter: AffiliateAdapter = {
  network: "magalu",
  label: "Magalu",
  normalizeOffer(raw: RawOffer, affiliateId?: string): NormalizedOffer {
    return {
      title: raw.title,
      description: raw.description ?? "",
      image_url: raw.imageUrl ?? null,
      original_price: raw.originalPrice ?? null,
      current_price: raw.currentPrice,
      affiliate_url: this.buildAffiliateUrl(raw.productUrl, affiliateId),
      affiliate_network: "magalu",
    };
  },
  buildAffiliateUrl(productUrl: string, affiliateId?: string): string {
    if (!affiliateId) return productUrl;
    const url = new URL(productUrl);
    url.searchParams.set("affiliate", affiliateId);
    return url.toString();
  },
};
