import Link from "next/link";
import { discountPercent, formatBRL, NETWORK_LABELS } from "@/lib/format";
import type { Product } from "@/lib/supabase/database";

function formatSales(sales: number): string {
  if (sales >= 1000) {
    const k = sales / 1000;
    return `${k >= 10 ? Math.round(k) : k.toFixed(1).replace(".", ",")} mil vendidos`;
  }
  return `${sales} vendidos`;
}

export default function OfferCard({ product }: { product: Product }) {
  const discount = discountPercent(product.original_price, product.current_price);
  const savings =
    product.original_price && product.original_price > product.current_price
      ? product.original_price - product.current_price
      : null;
  const rating = product.rating ? Number(product.rating) : null;
  const sales = product.sales ? Number(product.sales) : null;

  return (
    <article className="card">
      <Link href={`/produto/${product.slug}`} className="thumb" aria-label={product.title}>
        {discount ? <span className="off-badge">-{discount}% OFF</span> : null}
        <span className="store-badge">
          {NETWORK_LABELS[product.affiliate_network] ?? "Loja"}
        </span>
        {product.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.image_url} alt={product.title} loading="lazy" />
        ) : (
          <span className="no-img" aria-hidden="true">🛍️</span>
        )}
      </Link>
      <div className="body">
        <h3>
          <Link href={`/produto/${product.slug}`}>{product.title}</Link>
        </h3>
        {rating || sales ? (
          <div className="meta-row">
            {rating ? (
              <span className="rating">★ {rating.toFixed(1).replace(".", ",")}</span>
            ) : null}
            {rating && sales ? <span className="dot">•</span> : null}
            {sales ? <span>{formatSales(sales)}</span> : null}
          </div>
        ) : null}
        <div className="price-row">
          <span className="price">{formatBRL(product.current_price)}</span>
          {product.original_price ? (
            <span className="old">{formatBRL(product.original_price)}</span>
          ) : null}
        </div>
        {savings ? (
          <span className="save-line">Você economiza {formatBRL(savings)}</span>
        ) : null}
        <div className="spacer" />
        <a className="btn" href={`/api/clicks?product=${product.id}`}>
          Ver oferta →
        </a>
      </div>
    </article>
  );
}
