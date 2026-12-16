import type { AffiliateAdapter, NormalizedOffer, RawOffer } from "./types";

// STUB — Amazon: integração real exige conta no Amazon Associates
// (Associados Amazon) e Access Key / Secret Key. Não implementado.
export const amazonAdapter: AffiliateAdapter = {
  network: "amazon",
  label: "Amazon",
  normalizeOffer(raw: RawOffer, affiliateId?: string): NormalizedOffer {
    return {
      title: raw.title,
      description: raw.description ?? "",
      image_url: raw.imageUrl ?? null,
      original_price: raw.originalPrice ?? null,
      current_price: raw.currentPrice,
      affiliate_url: this.buildAffiliateUrl(raw.productUrl, affiliateId),
      affiliate_network: "amazon",
    };
  },
  buildAffiliateUrl(productUrl: string, affiliateId?: string): string {
    if (!affiliateId) return productUrl;
    const url = new URL(productUrl);
    url.searchParams.set("tag", affiliateId);
    return url.toString();
  },
};
