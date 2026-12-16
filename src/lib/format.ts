/** Formata valor em reais (pt-BR). */
export function formatBRL(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** Desconto em % entre preço original e atual. Retorna null se não houver desconto. */
export function discountPercent(
  original: number | null | undefined,
  current: number,
): number | null {
  if (!original || original <= current) return null;
  return Math.round((1 - current / original) * 100);
}

/** Gera um slug a partir de um título. */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export const NETWORK_LABELS: Record<string, string> = {
  shopee: "Shopee",
  mercado_livre: "Mercado Livre",
  amazon: "Amazon",
  magalu: "Magalu",
  other: "Outra loja",
};
