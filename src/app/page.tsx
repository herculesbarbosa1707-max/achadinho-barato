import OfferCard from "@/components/OfferCard";
import { createClient } from "@/lib/supabase/server";

type SearchParams = {
  q?: string;
  categoria?: string;
  ordem?: string;
};

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const q = params.q ?? "";
  const categoria = params.categoria ?? "";
  const ordem = params.ordem ?? "recentes";

  const supabase = await createClient();

  const { data: categories } = await supabase
    .from("categories")
    .select("*")
    .order("name");

  let query = supabase
    .from("products")
    .select("*, categories(name, slug)")
    .eq("is_active", true);

  if (categoria) query = query.eq("category_id", categoria);
  if (q) query = query.ilike("title", `%${q}%`);

  if (ordem === "menor-preco") query = query.order("current_price", { ascending: true });
  else if (ordem === "maior-preco") query = query.order("current_price", { ascending: false });
  else query = query.order("created_at", { ascending: false });

  const { data: products, error } = await query;

  return (
    <div>
      <h1>Achadinho Barato: ofertas do dia</h1>
      <p className="muted">
        Achadinhos com desconto na Shopee, Mercado Livre, Amazon e Magalu.
        Ao clicar em “Ver oferta” você é levado para a loja — e o clique é
        registrado para sabermos quais ofertas funcionam melhor.
      </p>

      <form className="filters" method="get">
        <input
          type="search"
          name="q"
          placeholder="Buscar oferta..."
          defaultValue={q}
        />
        <select name="categoria" defaultValue={categoria}>
          <option value="">Todas as categorias</option>
          {(categories ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select name="ordem" defaultValue={ordem}>
          <option value="recentes">Mais recentes</option>
          <option value="menor-preco">Menor preço</option>
          <option value="maior-preco">Maior preço</option>
        </select>
        <button className="btn" type="submit">
          Filtrar
        </button>
      </form>

      {error ? (
        <p className="error">
          Não foi possível carregar as ofertas. Verifique as variáveis de
          ambiente do Supabase (.env.local).
        </p>
      ) : null}

      {!products?.length && !error ? (
        <p className="muted">Nenhuma oferta encontrada. Cadastre ofertas no painel do admin.</p>
      ) : null}

      <div className="grid">
        {(products ?? []).map((p) => (
          <OfferCard key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
}
