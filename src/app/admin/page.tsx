import Link from "next/link";
import { formatBRL } from "@/lib/format";
import { requireAdmin } from "./actions";

export default async function AdminDashboard() {
  const { supabase } = await requireAdmin();

  const [{ count: productsCount }, { count: activeCount }, { count: clicksCount }, { data: recentClicks }] =
    await Promise.all([
      supabase.from("products").select("*", { count: "exact", head: true }),
      supabase.from("products").select("*", { count: "exact", head: true }).eq("is_active", true),
      supabase.from("clicks").select("*", { count: "exact", head: true }),
      supabase
        .from("clicks")
        .select("id, clicked_at, products(title)")
        .order("clicked_at", { ascending: false })
        .limit(10),
    ]);

  return (
    <div>
      <h1>Painel do admin</h1>
      <p className="muted">Resumo das ofertas e dos cliques em links de afiliados.</p>
      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))" }}>
        <div className="card"><div className="body"><strong style={{ fontSize: 28 }}>{productsCount ?? 0}</strong><span>Ofertas cadastradas</span></div></div>
        <div className="card"><div className="body"><strong style={{ fontSize: 28 }}>{activeCount ?? 0}</strong><span>Ofertas ativas</span></div></div>
        <div className="card"><div className="body"><strong style={{ fontSize: 28 }}>{clicksCount ?? 0}</strong><span>Cliques totais</span></div></div>
      </div>

      <h2 style={{ marginTop: 32 }}>Últimos cliques</h2>
      {!recentClicks?.length ? (
        <p className="muted">Nenhum clique registrado ainda.</p>
      ) : (
        <table>
          <thead><tr><th>Oferta</th><th>Data</th></tr></thead>
          <tbody>
            {recentClicks.map((c: { id: string; clicked_at: string; products: { title: string } | null }) => (
              <tr key={c.id}>
                <td>{c.products?.title ?? "—"}</td>
                <td>{new Date(c.clicked_at).toLocaleString("pt-BR")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p style={{ marginTop: 16 }}>
        <Link className="btn" href="/admin/ofertas/nova">Cadastrar nova oferta</Link>
      </p>
    </div>
  );
}
