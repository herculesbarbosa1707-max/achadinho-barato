import Link from "next/link";
import { notFound } from "next/navigation";
import { discountPercent, formatBRL, NETWORK_LABELS } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: product } = await supabase
    .from("products")
    .select("*, categories(name, slug)")
    .eq("slug", slug)
    .eq("is_active", true)
    .single();

  if (!product) notFound();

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

  return (
    <div className="container">
      <p className="breadcrumb">
        <Link href="/">← Voltar para as ofertas</Link>
        {product.categories ? <> · {product.categories.name}</> : null}
      </p>

      <div className="detail">
        <div className="photo">
          {discount ? <span className="off-badge">-{discount}% OFF</span> : null}
          <span className="store-badge">
            {NETWORK_LABELS[product.affiliate_network] ?? "Loja"}
          </span>
          {product.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.image_url} alt={product.title} />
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

          <div style={{ marginTop: 14 }}>
            {product.original_price ? (
              <div className="old" style={{ fontSize: 16 }}>
                De {formatBRL(product.original_price)}
              </div>
            ) : null}
            <div className="price">{formatBRL(product.current_price)}</div>
            {savings ? (
              <div className="save-line" style={{ fontSize: 14.5 }}>
                Você economiza {formatBRL(savings)}
                {discount ? ` (${discount}% de desconto)` : ""}
              </div>
            ) : null}
          </div>

          <div className="cta-row">
            <a className="btn" href={`/api/clicks?product=${product.id}`}>
              🛒 Ir para a loja e aproveitar
            </a>
          </div>
          <p className="muted" style={{ fontSize: 13.5, margin: 0 }}>
            ⚡ Preço e estoque podem mudar na loja — garanta o seu enquanto
            durar a oferta.
          </p>

          <div className="trust-row">
            <span>✅ Preço conferido</span>
            <span>🔒 Compra direto na loja</span>
            <span>🚚 Entrega pela loja</span>
          </div>

          <p className="affiliate-note">
            Link de afiliado: ao comprar pela loja, o site pode receber uma
            comissão, sem custo extra para você.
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
                  <tr key={h.id}>
                    <td>{new Date(h.recorded_at).toLocaleDateString("pt-BR")}</td>
                    <td style={{ fontWeight: 800 }}>{formatBRL(h.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
