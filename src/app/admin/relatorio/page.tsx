import { getConversionReport, shopeeMode } from "@/lib/affiliates/shopee";
import { formatBRL } from "@/lib/format";
import { requireAdmin } from "../actions";

type ConversionRow = {
  conversionId?: string;
  purchaseTime?: number;
  totalCommission?: string | number;
  netCommission?: string | number;
  orders?: Array<{ orderId?: string; orderStatus?: string }>;
};

export default async function RelatorioPage() {
  const { supabase } = await requireAdmin();

  const [{ count: clicksTotal }, { data: clicks30 }, { data: topClicked }] =
    await Promise.all([
      supabase.from("clicks").select("*", { count: "exact", head: true }),
      supabase
        .from("clicks")
        .select("id, clicked_at")
        .gte("clicked_at", new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()),
      supabase
        .from("clicks")
        .select("product_id, products(title)")
        .order("clicked_at", { ascending: false })
        .limit(200),
    ]);

  const byProduct = new Map<string, { title: string; clicks: number }>();
  for (const c of topClicked ?? []) {
    const title = (c.products as { title: string } | null)?.title ?? "—";
    const entry = byProduct.get(c.product_id) ?? { title, clicks: 0 };
    entry.clicks++;
    byProduct.set(c.product_id, entry);
  }
  const ranking = [...byProduct.values()].sort((a, b) => b.clicks - a.clicks).slice(0, 10);

  const conversion = await getConversionReport(30);
  const rows = conversion.rows as ConversionRow[];
  const totalCommission = rows.reduce(
    (sum, r) => sum + (Number(r.netCommission ?? r.totalCommission ?? 0) || 0), 0,
  );

  return (
    <div>
      <h1>Relatório</h1>
      <p className="muted">
        Cliques do site (tabela clicks) + conversão/comissão da Shopee
        {shopeeMode() === "demo" ? " (modo demo: sem chave, comissão indisponível)" : ""}.
      </p>

      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))" }}>
        <div className="card"><div className="body"><strong style={{ fontSize: 28 }}>{clicksTotal ?? 0}</strong><span>Cliques totais</span></div></div>
        <div className="card"><div className="body"><strong style={{ fontSize: 28 }}>{clicks30?.length ?? 0}</strong><span>Cliques (30 dias)</span></div></div>
        <div className="card"><div className="body"><strong style={{ fontSize: 28 }}>{rows.length}</strong><span>Conversões Shopee (30 dias)</span></div></div>
        <div className="card"><div className="body"><strong style={{ fontSize: 28 }}>{formatBRL(totalCommission)}</strong><span>Comissão Shopee (30 dias)</span></div></div>
      </div>

      {conversion.note ? <p className="muted" style={{ marginTop: 12 }}>{conversion.note}</p> : null}

      <h2 style={{ marginTop: 32 }}>Produtos mais clicados</h2>
      {!ranking.length ? (
        <p className="muted">Nenhum clique registrado ainda.</p>
      ) : (
        <table>
          <thead><tr><th>Produto</th><th>Cliques recentes</th></tr></thead>
          <tbody>
            {ranking.map((r, i) => (
              <tr key={i}><td>{r.title}</td><td>{r.clicks}</td></tr>
            ))}
          </tbody>
        </table>
      )}

      {rows.length ? (
        <>
          <h2 style={{ marginTop: 32 }}>Conversões Shopee</h2>
          <table>
            <thead><tr><th>Data</th><th>Pedidos</th><th>Comissão</th></tr></thead>
            <tbody>
              {rows.slice(0, 30).map((r, i) => (
                <tr key={r.conversionId ?? i}>
                  <td>{r.purchaseTime ? new Date(r.purchaseTime * 1000).toLocaleString("pt-BR") : "—"}</td>
                  <td>{r.orders?.length ?? 0}</td>
                  <td>{formatBRL(Number(r.netCommission ?? r.totalCommission ?? 0) || 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : null}
    </div>
  );
}
