import { notFound } from "next/navigation";
import OfferForm from "../../OfferForm";
import { requireAdmin } from "../../../actions";

export default async function EditOfferPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase } = await requireAdmin();

  const [{ data: product }, { data: categories }, { data: history }] = await Promise.all([
    supabase.from("products").select("*").eq("id", id).single(),
    supabase.from("categories").select("*").order("name"),
    supabase
      .from("price_history")
      .select("*")
      .eq("product_id", id)
      .order("recorded_at", { ascending: false })
      .limit(20),
  ]);

  if (!product) notFound();

  return (
    <div>
      <h1>Editar oferta</h1>
      <OfferForm product={product} categories={categories ?? []} />

      <h2 style={{ marginTop: 32 }}>Histórico de preço</h2>
      {!history?.length ? (
        <p className="muted">Sem registros.</p>
      ) : (
        <table>
          <thead><tr><th>Data</th><th>Preço</th></tr></thead>
          <tbody>
            {history.map((h: { id: string; recorded_at: string; price: number }) => (
              <tr key={h.id}>
                <td>{new Date(h.recorded_at).toLocaleString("pt-BR")}</td>
                <td>R$ {Number(h.price).toFixed(2).replace(".", ",")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
