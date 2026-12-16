import type { AffiliateNetwork } from "../supabase/database";

/**
 * Interface comum dos adaptadores de afiliados.
 *
 * ATENÇÃO: estes são apenas STUBS (esqueletos). Nenhum deles chama API
 * externa nem usa credencial real. Cada programa de afiliados (Shopee,
 * Mercado Livre, Amazon e Magalu) exige cadastro próprio, aprovação e
 * chaves/tokens — isso será ligado depois, conforme as permissões de
 * cada programa. Até lá, as ofertas são cadastradas manualmente no painel.
 */

export interface RawOffer {
  title: string;
  description?: string;
  imageUrl?: string;
  originalPrice?: number;
  currentPrice: number;
  productUrl: string;
  /** Identificador do produto na loja de origem, quando houver. */
  externalId?: string;
}

export interface NormalizedOffer {
  title: string;
  description: string;
  image_url: string | null;
  original_price: number | null;
  current_price: number;
  affiliate_url: string;
  affiliate_network: AffiliateNetwork;
}

export interface AffiliateAdapter {
  network: AffiliateNetwork;
  label: string;
  /** Normaliza uma oferta vinda da loja para o formato do nosso banco. */
  normalizeOffer(raw: RawOffer, affiliateId?: string): NormalizedOffer;
  /** Monta a URL de afiliado (com o ID de afiliado, quando houver). */
  buildAffiliateUrl(productUrl: string, affiliateId?: string): string;
}
