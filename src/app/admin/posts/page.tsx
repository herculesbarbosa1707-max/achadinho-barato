import { requireAdmin } from "../actions";
import { runGenerateDrafts, setDraftStatus } from "../shopee-actions";

const STATUS_LABEL: Record<string, string> = {
  pendente: "🕐 Pendente",
  aprovado: "✅ Aprovado",
  postado: "📣 Postado",
  descartado: "🗑️ Descartado",
};

export default async function PostsPage() {
  const { supabase } = await requireAdmin();
  const { data: drafts } = await supabase
    .from("post_drafts")
    .select("id, channel, text, image_url, link, status, price_drop_percent, created_at, products(title)")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <div>
      <h1>Posts de achados (rascunhos)</h1>
      <p className="muted">
        Nada é postado automaticamente. Revise, aprove e poste você mesmo
        (ou peça para postar). O texto já vem pronto para copiar.
      </p>
      <form action={runGenerateDrafts} style={{ marginBottom: 16 }}>
        <button className="btn secondary" type="submit">
          Gerar rascunhos dos produtos ativos
        </button>
      </form>

      {!drafts?.length ? (
        <p className="muted">Nenhum rascunho ainda. Importe ofertas em Importar Shopee.</p>
      ) : (
        <div style={{ display: "grid", gap: 16 }}>
          {drafts.map((d) => (
            <article key={d.id} className="card" style={{ padding: 16 }}>
              <header style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                <strong>{d.channel === "threads" ? "Threads" : d.channel === "facebook" ? "Facebook" : "Instagram"}</strong>
                <span>{STATUS_LABEL[d.status] ?? d.status}</span>
                {d.price_drop_percent ? <span>📉 queda real de {d.price_drop_percent}%</span> : null}
                <span className="muted">{new Date(d.created_at).toLocaleString("pt-BR")}</span>
              </header>
              {d.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={d.image_url} alt="" style={{ maxWidth: 220, borderRadius: 8, marginTop: 8 }} />
              ) : null}
              <pre style={{ whiteSpace: "pre-wrap", fontFamily: "inherit" }}>{d.text}</pre>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <form action={setDraftStatus.bind(null, d.id, "aprovado")}>
                  <button className="btn" type="submit">Aprovar</button>
                </form>
                <form action={setDraftStatus.bind(null, d.id, "postado")}>
                  <button className="btn secondary" type="submit">Marcar postado</button>
                </form>
                <form action={setDraftStatus.bind(null, d.id, "descartado")}>
                  <button className="btn secondary" type="submit">Descartar</button>
                </form>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
