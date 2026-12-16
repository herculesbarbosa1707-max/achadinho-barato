import { amazonAdapter } from "./amazon";
import { magaluAdapter } from "./magalu";
import { mercadoLivreAdapter } from "./mercado_livre";
import { shopeeAdapter } from "./shopee";
import type { AffiliateAdapter } from "./types";
import type { AffiliateNetwork } from "../supabase/database";

export * from "./types";
export { amazonAdapter, magaluAdapter, mercadoLivreAdapter, shopeeAdapter };

export const adapters: Record<AffiliateNetwork, AffiliateAdapter | null> = {
  shopee: shopeeAdapter,
  mercado_livre: mercadoLivreAdapter,
  amazon: amazonAdapter,
  magalu: magaluAdapter,
  // "other" não tem loja de origem: a oferta é cadastrada manualmente.
  other: null,
};

export function getAdapter(network: AffiliateNetwork): AffiliateAdapter | null {
  return adapters[network] ?? null;
}
