import Link from "next/link";
import { formatBRL, NETWORK_LABELS } from "@/lib/format";
import { deleteProduct, requireAdmin } from "../actions";

export default async function AdminOffers() {
  const { supabase } = await requireAdmin();
  const { data: products } = await supabase
    .from("products")
    .select("*, categories(name)")
    .order("created_at", { ascending: false });

  return (
    <div>
      <h1>Ofertas</h1>
      <p>
        <Link className="btn" href="/admin/ofertas/nova">+ Nova oferta</Link>
      </p>
      {!products?.length ? (
        <p className="muted">Nenhuma oferta cadastrada ainda.</p>
      ) : (
        <table>
          <thead>
            <tr><th>Título</th><th>Loja</th><th>Categoria</th><th>Preço</th><th>Ativa</th><th>Ações</th></tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td><Link href={`/produto/${p.slug}`}>{p.title}</Link></td>
                <td>{NETWORK_LABELS[p.affiliate_network] ?? p.affiliate_network}</td>
                <td>{p.categories?.name ?? "—"}</td>
                <td>{formatBRL(p.current_price)}</td>
                <td>{p.is_active ? "Sim" : "Não"}</td>
                <td>
                  <Link href={`/admin/ofertas/${p.id}/editar`}>Editar</Link>
                  {" · "}
                  <form
                    action={deleteProduct.bind(null, p.id)}
                    style={{ display: "inline" }}
                  >
                    <button type="submit" style={{ background: "none", border: 0, color: "#dc2626", cursor: "pointer", padding: 0, fontSize: 14 }}>
                      Excluir
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
