// Teste mock (sem chave, sem rede, sem banco):
//   node --experimental-strip-types scripts/test-mock.mjs
// Valida assinatura SHA256, modo demo, radar de preço e gerador de posts.
import assert from "node:assert";
import { createHash } from "node:crypto";

delete process.env.SHOPEE_AFFILIATE_APP_ID;
delete process.env.SHOPEE_AFFILIATE_SECRET;

const shopee = await import("../src/lib/affiliates/shopee.ts");
const radar = await import("../src/lib/ofertas/price-radar.ts");
const posts = await import("../src/lib/ofertas/post-generator.ts");

// 1) Assinatura = SHA256(appId+ts+payload+secret)
const sig = shopee.signPayload("123", 1700000000, '{"query":"x"}', "segredo");
const expected = createHash("sha256")
  .update('1231700000000{"query":"x"}segredo').digest("hex");
assert.equal(sig, expected, "assinatura SHA256");

// 2) Sem credencial = demo, busca devolve mock marcado
assert.equal(shopee.shopeeMode(), "demo");
const page = await shopee.searchProductOffers({ keyword: "fone" });
assert.equal(page.mode, "demo");
assert.ok(page.offers.length >= 1 && page.offers[0].isDemo, "oferta demo marcada");
assert.ok(page.offers[0].externalId.includes(":"), "externalId shop:item");

const link = await shopee.generateShortLink("https://shopee.com.br/produto", ["site", "moda"]);
assert.equal(link.mode, "demo");
assert.equal(link.shortLink, "https://shopee.com.br/produto");

const report = await shopee.getConversionReport(30);
assert.equal(report.mode, "demo");
assert.equal(report.rows.length, 0);

// 3) Radar: queda >=10% vs histórico
const drop = radar.detectPriceDrop(80, [
  { price: 100, recorded_at: "2026-12-01" },
  { price: 95, recorded_at: "2026-12-10" },
]);
assert.equal(drop.isDrop, true);
assert.equal(drop.dropPercent, 20);
const noDrop = radar.detectPriceDrop(97, [{ price: 100, recorded_at: "2026-12-01" }]);
assert.equal(noDrop.isDrop, false);
const noHist = radar.detectPriceDrop(50, []);
assert.equal(noHist.isDrop, false);

// 4) Posts: texto com preço, link rastreado e limite do Threads
const product = {
  id: "abc-123", title: "Fone Bluetooth X", image_url: "https://img/ex.jpg",
  original_price: 100, current_price: 80,
  affiliate_url: "https://s.shopee.com.br/xyz", rating: 4.8, sales: 12000,
};
const [threads, instagram] = posts.generatePosts(product, {
  siteUrl: "https://ofertas.exemplo.com", drop,
});
assert.ok(threads.text.includes("R$"), "threads tem preço");
assert.ok(threads.text.includes("/api/clicks?product=abc-123"), "link rastreado");
assert.ok(threads.text.length <= 500, "threads <= 500 chars");
assert.ok(instagram.text.includes("#achados"), "instagram tem hashtags");
assert.ok(instagram.text.includes("Caiu de"), "instagram mostra queda real");

// 5) Cupom: entra nos 3 posts quando existe; sem cupom, nada inventado
const withCoupon = { ...product, coupon_code: "ACHADINHO10", coupon_note: "R$ 10 OFF acima de R$ 50" };
const couponPosts = posts.generatePosts(withCoupon, { siteUrl: "https://ofertas.exemplo.com", drop });
assert.equal(couponPosts.length, 3, "threads+instagram+facebook");
for (const post of couponPosts) {
  assert.ok(post.text.includes("🎟️ CUPOM: ACHADINHO10"), `${post.channel} tem cupom`);
  assert.ok(post.text.includes("R$ 10 OFF acima de R$ 50"), `${post.channel} tem nota do cupom`);
  assert.ok(post.text.indexOf("🎟️ CUPOM") < post.text.indexOf("/api/clicks"), `${post.channel} cupom antes do link`);
}
assert.ok(couponPosts[0].text.length <= 500, "threads com cupom <= 500 chars");
assert.equal(couponPosts[2].channel, "facebook");
for (const post of posts.generatePosts(product, { siteUrl: "https://ofertas.exemplo.com" })) {
  assert.ok(!post.text.includes("CUPOM"), `${post.channel} sem cupom não inventa`);
}
assert.ok(page.offers.every((o) => o.couponCode === null), "demo sem cupom inventado");

console.log("✅ test-mock: assinatura, demo, radar, posts e cupom OK");
