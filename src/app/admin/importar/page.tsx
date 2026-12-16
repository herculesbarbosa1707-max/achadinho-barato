import { shopeeMode } from "@/lib/affiliates/shopee";
import { requireAdmin } from "../actions";
import { runImport } from "../shopee-actions";

export default async function ImportarPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const { data: categories } = await supabase
    .from("categories").select("name, slug").order("name");
  const mode = shopeeMode();

  return (
    <div>
      <h1>Importar ofertas da Shopee</h1>
      <p className="muted">
        {mode === "real"
          ? "✅ Chave Shopee ligada (modo real): busca ofertas de verdade na API de afiliado."
          : "⚠️ Modo demo: sem SHOPEE_AFFILIATE_APP_ID/SECRET nas variáveis de ambiente. A importação grava produtos fictícios como inativos, só para testar o fluxo."}
      </p>

      {params.found ? (
        <p className="card" style={{ padding: 16 }}>
          Última importação ({params.mode}): {params.found} encontradas,{" "}
          {params.created} novas, {params.updated} atualizadas,{" "}
          {params.drafts} rascunhos de post gerados (pendentes de aprovação em Posts).
        </p>
      ) : null}

      <form action={runImport} className="card" style={{ padding: 16, display: "grid", gap: 12, maxWidth: 560 }}>
        <label>
          Palavra-chave (ex.: camiseta, air fryer, fone bluetooth)
          <input name="keyword" type="text" placeholder="Deixe vazio para ofertas gerais" style={{ width: "100%" }} />
        </label>
        <label>
          Categoria do site
          <select name="categorySlug" style={{ width: "100%" }}>
            <option value="">— sem categoria —</option>
            {(categories ?? []).map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
          </select>
        </label>
        <label>
          Quantidade (máx. 50)
          <input name="limit" type="number" min={1} max={50} defaultValue={20} style={{ width: "100%" }} />
        </label>
        <label>
          <input name="generateDrafts" type="checkbox" defaultChecked />{" "}
          Gerar rascunhos de achados (Threads/Instagram) para aprovação
        </label>
        <button className="btn" type="submit">Importar agora</button>
      </form>

      <p className="muted" style={{ marginTop: 16 }}>
        A importação atualiza preço e histórico, e o radar marca queda real
        de 10% ou mais. Nada é postado em rede social automaticamente.
      </p>
    </div>
  );
}
