import { createHash } from "node:crypto";
import type { AffiliateAdapter, NormalizedOffer, RawOffer } from "./types";

/**
 * Cliente da Shopee Affiliate API (Brasil) — GraphQL.
 * Endpoint: https://open-api.affiliate.shopee.com.br/graphql
 * Auth: Authorization: SHA256 Credential={AppId}, Timestamp={ts}, Signature={sig}
 *       sig = SHA256(AppId + Timestamp + Payload + Secret) em hex,
 *       Payload = corpo JSON EXATO enviado.
 * Credenciais só por variável de ambiente do servidor:
 *   SHOPEE_AFFILIATE_APP_ID / SHOPEE_AFFILIATE_SECRET
 * CUPOM: a API de afiliados NÃO expõe cupom/voucher — productOfferV2,
 * shopOfferV2 e shopeeOfferV2 não têm campo de código de cupom
 * (conferido na documentação pública em 2026-12-16). Por isso a query
 * não pede campo de cupom (pedir campo inexistente quebra a chamada) e
 * couponCode nasce null; o cupom real é cadastrado à mão no admin
 * quando a Shopee solta. Se um dia a API expuser voucher, o mapeamento
 * defensivo em normalizeNode já captura voucherCode/couponCode.
 * Nunca em código/chat/print. Sem credencial = MODO DEMO (mock):
 * produtos fictícios marcados [DEMO]; o importador grava is_active=false.
 */

const ENDPOINT =
  process.env.SHOPEE_AFFILIATE_ENDPOINT ??
  "https://open-api.affiliate.shopee.com.br/graphql";

export type ShopeeMode = "real" | "demo";

export function shopeeCredentials(): { appId: string; secret: string } | null {
  const appId = process.env.SHOPEE_AFFILIATE_APP_ID?.trim();
  const secret = process.env.SHOPEE_AFFILIATE_SECRET?.trim();
  if (!appId || !secret) return null;
  if (/SEU_|SUA_|xxx/i.test(appId) || /SEU_|SUA_|xxx/i.test(secret)) return null;
  return { appId, secret };
}

export function shopeeMode(): ShopeeMode {
  return shopeeCredentials() ? "real" : "demo";
}

export class ShopeeApiError extends Error {
  code?: string | number;
  constructor(message: string, code?: string | number) {
    super(message);
    this.name = "ShopeeApiError";
    this.code = code;
  }
}

export function signPayload(appId: string, timestamp: number, payload: string, secret: string): string {
  return createHash("sha256").update(`${appId}${timestamp}${payload}${secret}`).digest("hex");
}

type GraphQLResponse<T> = {
  data?: T;
  errors?: Array<{ message: string; extensions?: { code?: string | number } }>;
};

async function graphql<T>(query: string): Promise<T> {
  const creds = shopeeCredentials();
  if (!creds) throw new ShopeeApiError("Sem credencial Shopee (modo demo).");
  const payload = JSON.stringify({ query });
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signPayload(creds.appId, timestamp, payload, creds.secret);
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `SHA256 Credential=${creds.appId}, Timestamp=${timestamp}, Signature=${signature}`,
        },
        body: payload,
        cache: "no-store",
      });
      if (res.status === 429 || res.status >= 500) {
        lastError = new ShopeeApiError(`Shopee API HTTP ${res.status}`, res.status);
        await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
        continue;
      }
      const json = (await res.json()) as GraphQLResponse<T>;
      if (json.errors?.length) {
        const first = json.errors[0];
        if (String(first.extensions?.code) === "10030" && attempt < 2) {
          lastError = new ShopeeApiError(first.message, first.extensions?.code);
          await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
          continue;
        }
        throw new ShopeeApiError(first.message, first.extensions?.code);
      }
      if (!json.data) throw new ShopeeApiError("Shopee API retornou sem dados.");
      return json.data;
    } catch (err) {
      if (err instanceof ShopeeApiError) throw err;
      lastError = err;
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    }
  }
  throw lastError instanceof Error ? lastError : new ShopeeApiError("Falha ao chamar a Shopee API.");
}

export interface ShopeeOffer {
  itemId: number;
  shopId: number;
  externalId: string;
  productName: string;
  imageUrl: string | null;
  price: number;
  priceMax: number | null;
  originalPrice: number | null;
  discountRate: number | null;
  shopName: string | null;
  productLink: string | null;
  offerLink: string | null;
  commissionRate: number | null;
  sales: number | null;
  ratingStar: number | null;
  /** Cupom real, se a API um dia expuser; hoje sempre null (ver topo). */
  couponCode: string | null;
  couponNote: string | null;
  isDemo: boolean;
}

export interface ShopeeOfferPage {
  offers: ShopeeOffer[];
  page: number;
  limit: number;
  hasNextPage: boolean;
  mode: ShopeeMode;
}

type RawNode = {
  itemId: number; shopId: number; productName: string;
  imageUrl?: string | null; priceMin?: string | number | null;
  priceMax?: string | number | null; priceDiscountRate?: string | number | null;
  shopName?: string | null; productLink?: string | null; offerLink?: string | null;
  commissionRate?: string | number | null; sales?: number | null;
  ratingStar?: string | number | null;
  // Campos defensivos: hoje a API não os retorna (ver nota CUPOM no topo).
  voucherCode?: string | null; couponCode?: string | null;
  voucherNote?: string | null; couponNote?: string | null;
};

function toNum(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function normalizeNode(node: RawNode): ShopeeOffer {
  const price = toNum(node.priceMin) ?? toNum(node.priceMax) ?? 0;
  const priceMax = toNum(node.priceMax);
  const discountRate = toNum(node.priceDiscountRate);
  // priceDiscountRate só reconcilia com priceMin quando priceMin == priceMax.
  let originalPrice: number | null = null;
  if (discountRate !== null && discountRate > 0 && discountRate < 100 && price > 0 &&
      (priceMax === null || priceMax === price)) {
    originalPrice = Math.round((price / (1 - discountRate / 100)) * 100) / 100;
  }
  return {
    itemId: node.itemId, shopId: node.shopId,
    externalId: `${node.shopId}:${node.itemId}`,
    productName: node.productName, imageUrl: node.imageUrl ?? null,
    price, priceMax, originalPrice, discountRate,
    shopName: node.shopName ?? null, productLink: node.productLink ?? null,
    offerLink: node.offerLink ?? null, commissionRate: toNum(node.commissionRate),
    sales: node.sales ?? null, ratingStar: toNum(node.ratingStar),
    couponCode: node.voucherCode?.trim() || node.couponCode?.trim() || null,
    couponNote: node.voucherNote?.trim() || node.couponNote?.trim() || null,
    isDemo: false,
  };
}

const DEMO_OFFERS: Array<Omit<ShopeeOffer, "externalId" | "isDemo" | "couponCode" | "couponNote">> = [
  { itemId: 900001, shopId: 800001, productName: "[DEMO] Fone Bluetooth sem fio com estojo de carga",
    imageUrl: null, price: 49.9, priceMax: 49.9, originalPrice: 99.9, discountRate: 50,
    shopName: "Loja Demo", productLink: "https://shopee.com.br/", offerLink: "https://shopee.com.br/",
    commissionRate: 0.08, sales: 12000, ratingStar: 4.8 },
  { itemId: 900002, shopId: 800002, productName: "[DEMO] Kit 3 camisetas gola careca algodão",
    imageUrl: null, price: 59.9, priceMax: 69.9, originalPrice: null, discountRate: 30,
    shopName: "Loja Demo", productLink: "https://shopee.com.br/", offerLink: "https://shopee.com.br/",
    commissionRate: 0.1, sales: 8000, ratingStar: 4.9 },
  { itemId: 900003, shopId: 800003, productName: "[DEMO] Air fryer 5L digital antiaderente",
    imageUrl: null, price: 279.9, priceMax: 279.9, originalPrice: 399.9, discountRate: 30,
    shopName: "Loja Demo", productLink: "https://shopee.com.br/", offerLink: "https://shopee.com.br/",
    commissionRate: 0.05, sales: 20000, ratingStar: 4.9 },
];

function demoPage(keyword: string, page: number, limit: number): ShopeeOfferPage {
  const kw = keyword.trim().toLowerCase();
  const filtered = DEMO_OFFERS.filter((o) => !kw || o.productName.toLowerCase().includes(kw));
  const list = (filtered.length ? filtered : DEMO_OFFERS).slice(0, limit);
  return {
    offers: list.map((o) => ({ ...o, externalId: `${o.shopId}:${o.itemId}`,
      couponCode: null, couponNote: null, isDemo: true })),
    page, limit, hasNextPage: false, mode: "demo",
  };
}

export interface SearchOffersOptions {
  keyword?: string;
  productCatId?: number;
  shopId?: number;
  itemId?: number;
  page?: number;
  limit?: number;
  sortType?: number;
}

export async function searchProductOffers(opts: SearchOffersOptions = {}): Promise<ShopeeOfferPage> {
  const page = opts.page ?? 1;
  const limit = Math.min(opts.limit ?? 20, 50);
  if (!shopeeCredentials()) return demoPage(opts.keyword ?? "", page, limit);
  const args: string[] = [`page: ${page}`, `limit: ${limit}`];
  if (opts.keyword) args.push(`keyword: ${JSON.stringify(opts.keyword)}`);
  if (opts.productCatId) args.push(`productCatId: ${opts.productCatId}`);
  if (opts.shopId) args.push(`shopId: ${opts.shopId}`);
  if (opts.itemId) args.push(`itemId: ${opts.itemId}`);
  if (opts.sortType) args.push(`sortType: ${opts.sortType}`);
  const query = `query { productOfferV2(${args.join(", ")}) {
    nodes { itemId shopId productName imageUrl priceMin priceMax priceDiscountRate
      shopName productLink offerLink commissionRate sales ratingStar }
    pageInfo { page limit hasNextPage } } }`;
  const data = await graphql<{
    productOfferV2: { nodes: RawNode[]; pageInfo: { page: number; limit: number; hasNextPage: boolean } };
  }>(query);
  return {
    offers: (data.productOfferV2.nodes ?? []).map(normalizeNode).filter((o) => o.price > 0),
    page: data.productOfferV2.pageInfo?.page ?? page,
    limit: data.productOfferV2.pageInfo?.limit ?? limit,
    hasNextPage: Boolean(data.productOfferV2.pageInfo?.hasNextPage),
    mode: "real",
  };
}

/** Link curto atribuído. subIds: só letras/números (Shopee erro 11001). */
export async function generateShortLink(
  originUrl: string, subIds: string[] = [],
): Promise<{ shortLink: string; mode: ShopeeMode }> {
  if (!shopeeCredentials()) return { shortLink: originUrl, mode: "demo" };
  const clean = subIds.map((s) => s.replace(/[^a-zA-Z0-9]/g, "")).filter(Boolean).slice(0, 5);
  const mutation = `mutation { generateShortLink(input: {
    originUrl: ${JSON.stringify(originUrl)}
    ${clean.length ? `subIds: ${JSON.stringify(clean)}` : ""}
  }) { shortLink } }`;
  const data = await graphql<{ generateShortLink: { shortLink: string } }>(mutation);
  return { shortLink: data.generateShortLink.shortLink, mode: "real" };
}

export interface ConversionSummary {
  mode: ShopeeMode;
  rows: unknown[];
  note: string;
}

export async function getConversionReport(days = 30): Promise<ConversionSummary> {
  if (!shopeeCredentials()) {
    return { mode: "demo", rows: [],
      note: "Modo demo: ligue SHOPEE_AFFILIATE_APP_ID/SECRET para ver conversão e comissão reais." };
  }
  const end = Math.floor(Date.now() / 1000);
  const start = end - days * 24 * 60 * 60;
  const query = `query { conversionReport(purchaseTimeStart: ${start}, purchaseTimeEnd: ${end}, limit: 100, page: 1) {
    nodes { conversionId purchaseTime totalCommission netCommission
      orders { orderId orderStatus items { itemName itemPrice qty actualAmount } } }
    pageInfo { page limit hasNextPage } } }`;
  try {
    const data = await graphql<{ conversionReport: { nodes: unknown[] } }>(query);
    return { mode: "real", rows: data.conversionReport.nodes ?? [], note: "" };
  } catch (err) {
    return { mode: "real", rows: [],
      note: `API não devolveu o relatório agora: ${err instanceof Error ? err.message : "erro desconhecido"}. Confira no portal do afiliado.` };
  }
}

export const shopeeAdapter: AffiliateAdapter = {
  network: "shopee",
  label: "Shopee",
  normalizeOffer(raw: RawOffer, affiliateId?: string): NormalizedOffer {
    return {
      title: raw.title,
      description: raw.description ?? "",
      image_url: raw.imageUrl ?? null,
      original_price: raw.originalPrice ?? null,
      current_price: raw.currentPrice,
      affiliate_url: this.buildAffiliateUrl(raw.productUrl, affiliateId),
      affiliate_network: "shopee",
    };
  },
  buildAffiliateUrl(productUrl: string, affiliateId?: string): string {
    if (!affiliateId) return productUrl;
    const url = new URL(productUrl);
    url.searchParams.set("affiliate_id", affiliateId);
    return url.toString();
  },
};
