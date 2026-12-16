import Link from "next/link";
import OfferCard from "@/components/OfferCard";
import { createClient } from "@/lib/supabase/server";

type SearchParams = {
  q?: string;
  categoria?: string;
  ordem?: string;
};

const CATEGORY_ICONS: Record<string, string> = {
  eletronicos: "📱",
  "casa-e-cozinha": "🏠",
  moda: "👗",
  beleza: "💄",
  games: "🎮",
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
  const total = products?.length ?? 0;
  const activeCategory = (categories ?? []).find((c) => c.id === categoria);

  return (
    <div>
      <section className="hero">
        <div className="container">
          <span className="kicker">🔥 Achados do dia</span>
          <h1>
            Os melhores achados, <span className="hl">pelo menor preço</span>
          </h1>
          <p className="lead">
            Garimpamos ofertas com desconto real na Shopee e em outras lojas,
            conferimos o preço e deixamos o link direto para você aproveitar
            antes que acabe.
          </p>
          <form className="searchbar" method="get" role="search">
            {categoria ? <input type="hidden" name="categoria" value={categoria} /> : null}
            {ordem !== "recentes" ? <input type="hidden" name="ordem" value={ordem} /> : null}
            <input
              type="search"
              name="q"
              placeholder="Buscar achadinho... ex.: fone bluetooth"
              defaultValue={q}
              aria-label="Buscar oferta"
            />
            <button type="submit">Buscar</button>
          </form>
          <div className="hero-stats">
            <span className="stat">🏷️ <b>{total}</b>&nbsp;ofertas no ar</span>
            <span className="stat">✅ Preço conferido</span>
            <span className="stat">🚚 Link direto para a loja</span>
          </div>
        </div>
      </section>

      <div className="container">
        <nav className="cat-pills" aria-label="Categorias">
          <Link href="/" className={!categoria ? "active" : undefined}>
            ✨ Todas
          </Link>
          {(categories ?? []).map((c) => (
            <Link
              key={c.id}
              href={`/?categoria=${c.id}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              className={categoria === c.id ? "active" : undefined}
            >
              {CATEGORY_ICONS[c.slug] ?? "🛍️"} {c.name}
            </Link>
          ))}
        </nav>

        <div className="section-head">
          <h2>
            {q
              ? `Resultados para “${q}”`
              : activeCategory
                ? `${CATEGORY_ICONS[activeCategory.slug] ?? "🛍️"} ${activeCategory.name}`
                : "⚡ Ofertas em destaque"}
          </h2>
          <span className="count">
            <b>{total}</b> {total === 1 ? "achadinho encontrado" : "achadinhos encontrados"}
          </span>
        </div>

        <form className="filters" method="get">
          {q ? <input type="hidden" name="q" value={q} /> : null}
          {categoria ? <input type="hidden" name="categoria" value={categoria} /> : null}
          <label className="muted" htmlFor="ordem" style={{ fontWeight: 700, fontSize: 14 }}>
            Ordenar por
          </label>
          <select id="ordem" name="ordem" defaultValue={ordem}>
            <option value="recentes">Mais recentes</option>
            <option value="menor-preco">Menor preço</option>
            <option value="maior-preco">Maior preço</option>
          </select>
          <button className="btn secondary" type="submit">
            Aplicar
          </button>
          {q || categoria ? (
            <Link className="btn secondary" href="/">
              Limpar filtros
            </Link>
          ) : null}
        </form>

        {error ? (
          <p className="error">
            Não foi possível carregar as ofertas agora. Tente novamente em
            instantes.
          </p>
        ) : null}

        {!total && !error ? (
          <div className="empty">
            <div className="big" aria-hidden="true">🔍</div>
            <h3>Nenhum achadinho por aqui... ainda</h3>
            <p>
              {q || categoria
                ? "Não encontramos ofertas com esse filtro. Tente outra busca ou veja todas as ofertas."
                : "Novas ofertas são garimpadas todo dia. Volte daqui a pouco!"}
            </p>
            {q || categoria ? (
              <p style={{ marginTop: 16 }}>
                <Link className="btn" href="/">
                  Ver todas as ofertas
                </Link>
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="grid">
          {(products ?? []).map((p) => (
            <OfferCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </div>
  );
}
