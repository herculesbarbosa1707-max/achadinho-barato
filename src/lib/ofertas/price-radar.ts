/**
 * Radar de preço: compara o preço atual com o histórico registrado
 * (price_history) e marca queda REAL de >= 10% em relação ao preço
 * anterior conhecido / maior preço recente. É isso que vira "achado"
 * com prova — não desconto maquiado de vitrine.
 */

export interface PricePoint {
  price: number;
  recorded_at: string;
}

export interface PriceDrop {
  isDrop: boolean;
  /** Queda em % vs. referência (0 se não caiu). */
  dropPercent: number;
  /** Preço de referência usado (anterior/maior recente). */
  referencePrice: number | null;
  currentPrice: number;
  reason: string;
}

export const DROP_THRESHOLD_PERCENT = 10;

export function detectPriceDrop(
  currentPrice: number,
  history: PricePoint[],
  thresholdPercent = DROP_THRESHOLD_PERCENT,
): PriceDrop {
  const past = history
    .map((h) => h.price)
    .filter((p) => Number.isFinite(p) && p > 0);
  if (!past.length || currentPrice <= 0) {
    return {
      isDrop: false, dropPercent: 0, referencePrice: null, currentPrice,
      reason: "Sem histórico suficiente para provar queda.",
    };
  }
  // Referência: maior preço já registrado (queda vs. pico conhecido).
  const reference = Math.max(...past);
  if (currentPrice >= reference) {
    return {
      isDrop: false, dropPercent: 0, referencePrice: reference, currentPrice,
      reason: "Preço atual não está abaixo do histórico.",
    };
  }
  const dropPercent = Math.round((1 - currentPrice / reference) * 1000) / 10;
  const isDrop = dropPercent >= thresholdPercent;
  return {
    isDrop,
    dropPercent,
    referencePrice: reference,
    currentPrice,
    reason: isDrop
      ? `Caiu ${dropPercent}% vs. maior preço registrado.`
      : `Caiu só ${dropPercent}% (mínimo ${thresholdPercent}% para virar achado).`,
  };
}

/** Desconto de vitrine (de/por) — informativo, não prova queda real. */
export function showcaseDiscount(
  originalPrice: number | null | undefined,
  currentPrice: number,
): number | null {
  if (!originalPrice || originalPrice <= currentPrice || currentPrice <= 0) return null;
  return Math.round((1 - currentPrice / originalPrice) * 100);
}
