import Link from "next/link";
import { discountPercent, formatBRL, NETWORK_LABELS } from "@/lib/format";
import type { Product } from "@/lib/supabase/database";

export default function OfferCard({ product }: { product: Product }) {
  const discount = discountPercent(product.original_price, product.current_price);
  return (
    <article className="card">
      {product.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={product.image_url} alt={product.title} />
      ) : null}
      <div className="body">
        <span className="badge store">{NETWORK_LABELS[product.affiliate_network] ?? "Loja"}</span>
        <h3 style={{ margin: 0, fontSize: 16 }}>
          <Link href={`/produto/${product.slug}`}>{product.title}</Link>
        </h3>
        {product.original_price ? (
          <span className="old">De {formatBRL(product.original_price)}</span>
        ) : null}
        <span className="price">{formatBRL(product.current_price)}</span>
        {discount ? <span className="badge">-{discount}%</span> : null}
        <a className="btn green" href={`/api/clicks?product=${product.id}`}>
          Ver oferta
        </a>
      </div>
    </article>
  );
}
