import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { discountPercent, formatBRL, NETWORK_LABELS } from "@/lib/format";
import { absoluteUrl, OG_IMAGE, SITE_NAME, truncate } from "@/lib/seo";
import { createClient } from "@/lib/supabase/server";
import CopyCoupon from "@/components/CopyCoupon";
import JsonLd from "@/components/JsonLd";
import OfferCard from "@/components/OfferCard";

async function getProduct(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("*, categories(name, slug)")
    .eq("slug", slug)
    .eq("is_active", true)
    .single();
  return data;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: "Oferta não encontrada", robots: { index: false } };

  const discount = discountPercent(product.original_price, product.current_price);
  const store = NETWORK_LABELS[product.affiliate_network] ?? "loja";
  const price = formatBRL(product.current_price);
  const title = truncate(
    `${product.title} por ${price}${discount ? ` (${discount}% OFF)` : ""} na ${store}`,
    110,
  );
  const description = truncate(
    `${product.title} em promoção na ${store} por ${price}${
      product.original_price ? `, de ${formatBRL(product.original_price)}` : ""
    }${discount ? ` — ${discount}% de desconto` : ""}${
      product.coupon_code ? ", com cupom disponível" : ""
    }. Achado com preço conferido no ${SITE_NAME}, link direto para a oferta.`,
    300,
  );
  const url = absoluteUrl(`/produto/${product.slug}`);
  const image = product.image_url ?? OG_IMAGE;

  return {
    title,
    description,
    alternates: { canonical: `/produto/${product.slug}` },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      url,
      siteName: SITE_NAME,
      title,
      description,
      images: [{ url: image, alt: product.title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const product = await getProduct(slug);

  if (!product) notFound();

  const { data: related } = product.category_id
    ? await supabase
        .from("products")
        .select("*, categories(name, slug)")
        .eq("is_active", true)
        .eq("category_id", product.category_id)
        .neq("id", product.id)
        .order("created_at", { ascending: false })
        .limit(4)
    : { data: [] };

  const { data: history } = await supabase
    .from("price_history")
    .select("*")
    .eq("product_id", product.id)
    .order("recorded_at", { ascending: false })
    .limit(10);

  const discount = discountPercent(product.original_price, product.current_price);
  const savings =
    product.original_price && product.original_price > product.current_price
      ? product.original_price - product.current_price
      : null;
  const rating = product.rating ? Number(product.rating) : null;
  const sales = product.sales ? Number(product.sales) : null;
  const lowest =
    history && history.length
      ? Math.min(...history.map((h) => Number(h.price)))
      : null;
  const isLowestPrice = Boolean(
    history && history.length >= 2 && lowest !== null &&
      Number(product.current_price) <= lowest,
  );
  const checkedLabel = new Date(
    history?.[0]?.recorded_at ?? product.updated_at,
  ).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

  const productJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    url: absoluteUrl(`/produto/${product.slug}`),
    ...(product.description ? { description: product.description } : {}),
    ...(product.image_url ? { image: [product.image_url] } : {}),
    ...(product.categories ? { category: product.categories.name } : {}),
    offers: {
      "@type": "Offer",
      url: absoluteUrl(`/produto/${product.slug}`),
      priceCurrency: "BRL",
      price: Number(product.current_price).toFixed(2),
      availability: "https://schema.org/InStock",
      seller: {
        "@type": "Organization",
        name: NETWORK_LABELS[product.affiliate_network] ?? "Loja",
      },
    },
    ...(rating
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: rating.toFixed(1),
            ...(sales ? { ratingCount: sales } : {}),
          },
        }
      : {}),
  };
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Ofertas", item: absoluteUrl("/") },
      ...(product.categories && product.category_id
        ? [
            {
              "@type": "ListItem",
              position: 2,
              name: product.categories.name,
              item: absoluteUrl(`/?categoria=${product.category_id}`),
            },
          ]
        : []),
      {
        "@type": "ListItem",
        position: product.categories ? 3 : 2,
        name: truncate(product.title, 80),
        item: absoluteUrl(`/produto/${product.slug}`),
      },
    ],
  };

  return (
    <div className="container">
      <JsonLd data={productJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      <p className="breadcrumb">
        <Link href="/">← Voltar para as ofertas</Link>
        {product.categories && product.category_id ? (
          <>
            {" · "}
            <Link href={`/?categoria=${product.category_id}`}>
              {product.categories.name}
            </Link>
          </>
        ) : null}
      </p>

      <div className="detail">
        <div className="photo">
          {discount ? <span className="off-badge pulse">-{discount}% OFF</span> : null}
          {isLowestPrice ? <span className="lowest-badge">🏆 MENOR PREÇO</span> : null}
          <span className="store-badge">
            {NETWORK_LABELS[product.affiliate_network] ?? "Loja"}
          </span>
          {product.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.image_url} alt={`${product.title} em promoção`} />
          ) : (
            <span className="no-img" aria-hidden="true">🛍️</span>
          )}
        </div>
        <div>
          <span className="badge store">
            {NETWORK_LABELS[product.affiliate_network] ?? "Loja"}
          </span>
          {product.categories ? (
            <span className="muted" style={{ fontWeight: 700, fontSize: 13.5 }}>
              {" "}· {product.categories.name}
            </span>
          ) : null}
          <h1 style={{ marginTop: 10 }}>{product.title}</h1>

          {rating || sales ? (
            <div className="meta-row" style={{ fontSize: 14 }}>
              {rating ? (
                <span className="rating">★ {rating.toFixed(1).replace(".", ",")}</span>
              ) : null}
              {rating && sales ? <span className="dot">•</span> : null}
              {sales ? <span>{sales.toLocaleString("pt-BR")} vendidos</span> : null}
            </div>
          ) : null}

          {product.description ? <p className="desc">{product.description}</p> : null}

          <div className="savings-block">
            {product.original_price && savings ? (
              <div className="old-row">
                De <span className="old big">{formatBRL(product.original_price)}</span> por apenas
              </div>
            ) : null}
            <div className="price">{formatBRL(product.current_price)}</div>
            {savings ? (
              <div className="save-line strong big-save">
                💰 Você economiza {formatBRL(savings)}
                {discount ? ` (${discount}% OFF)` : ""}
              </div>
            ) : null}
            {isLowestPrice ? (
              <div className="lowest-note">🏆 É o menor preço já registrado aqui!</div>
            ) : null}
          </div>

          {product.coupon_code ? (
            <div style={{ margin: "12px 0" }}>
              <CopyCoupon code={product.coupon_code} note={product.coupon_note} />
              <p className="muted" style={{ fontSize: 13, margin: "6px 0 0" }}>
                🎟️ Copie o código e aplique no carrinho da loja para pagar ainda menos.
              </p>
            </div>
          ) : null}

          <div className="cta-row">
            <a className="btn" href={`/api/clicks?product=${product.id}`}>
              🛒 Pegar essa oferta
            </a>
          </div>
          <p className="muted" style={{ fontSize: 13.5, margin: 0 }}>
            ⚡ Preço conferido em {checkedLabel}; na loja ele pode mudar —
            aproveite enquanto estiver assim.
          </p>

          <div className="trust-row">
            <span>✅ Preço conferido em {checkedLabel}</span>
            <span>🔒 Compra direto na loja</span>
            <span>🔗 Link direto para a loja</span>
          </div>

          <p className="affiliate-note">
            🎁 Você finaliza a compra direto na loja, com toda a segurança
            dela — a gente só te mostra o caminho do preço bom.
          </p>
        </div>
      </div>

      <h2 style={{ marginTop: 36 }}>📈 Histórico de preço</h2>
      {!history?.length ? (
        <p className="muted">
          Ainda não há histórico registrado para esta oferta — estamos de olho
          nela para você.
        </p>
      ) : (
        <>
          {lowest !== null ? (
            <p className="muted" style={{ marginTop: 0 }}>
              Menor preço já registrado: <b>{formatBRL(lowest)}</b>
              {Number(product.current_price) <= lowest
                ? " — o preço atual é o menor já visto! 🔥"
                : ""}
            </p>
          ) : null}
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Preço</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id} className={lowest !== null && Number(h.price) <= lowest ? "lowest-row" : undefined}>
                    <td>{new Date(h.recorded_at).toLocaleDateString("pt-BR")}</td>
                    <td style={{ fontWeight: 800 }}>
                      {formatBRL(h.price)}
                      {lowest !== null && Number(h.price) <= lowest ? " 🏆 menor preço" : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {related && related.length ? (
        <section aria-label="Achados relacionados">
          <h2 style={{ marginTop: 36 }}>🛍️ Mais achados parecidos</h2>
          <div className="grid">
            {related.map((p) => (
              <OfferCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
