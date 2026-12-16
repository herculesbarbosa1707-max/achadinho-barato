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

  return (
    <div>
      <div className="detail">
        <div>
          {product.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.image_url} alt={product.title} />
          ) : (
            <p className="muted">Sem imagem.</p>
          )}
        </div>
        <div>
          <span className="badge store">
            {NETWORK_LABELS[product.affiliate_network] ?? "Loja"}
          </span>
          {product.categories ? <span className="muted"> · {product.categories.name}</span> : null}
          <h1>{product.title}</h1>
          <p>{product.description}</p>
          {product.original_price ? (
            <p className="old">De {formatBRL(product.original_price)}</p>
          ) : null}
          <p className="price" style={{ fontSize: 28 }}>
            {formatBRL(product.current_price)}
          </p>
          {discount ? <p><span className="badge">-{discount}% de desconto</span></p> : null}
          <a className="btn green" href={`/api/clicks?product=${product.id}`}>
            Ir para a loja
          </a>
          <p className="muted" style={{ fontSize: 13 }}>
            Link de afiliado: ao comprar pela loja, o site pode receber uma
            comissão, sem custo extra para você.
          </p>
        </div>
      </div>

      <h2 style={{ marginTop: 32 }}>Histórico de preço</h2>
      {!history?.length ? (
        <p className="muted">Ainda não há histórico registrado para esta oferta.</p>
      ) : (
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
                <td>{formatBRL(h.price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
