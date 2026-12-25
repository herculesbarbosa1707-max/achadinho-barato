import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import OfferCard from "@/components/OfferCard";
import OfertasDoDia from "@/components/OfertasDoDia";
import { discountPercent, formatBRL } from "@/lib/format";
import { dedupeProducts, interleaveByTheme } from "@/lib/ofertas/dedup";
import { absoluteUrl, SITE_NAME } from "@/lib/seo";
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

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}): Promise<Metadata> {
  const params = await searchParams;
  const q = params.q?.trim();
  const categoria = params.categoria;

  if (q) {
    // Busca interna: fora do índice para não gerar páginas duplicadas.
    return {
      title: `Achados de “${q}” em promoção`,
      description: `Ofertas e achados de ${q} com desconto na Shopee e em outras lojas, preço conferido no ${SITE_NAME}.`,
      robots: { index: false, follow: true },
      alternates: { canonical: "/" },
    };
  }

  if (categoria) {
    try {
      const supabase = await createClient();
      const { data: cat } = await supabase
        .from("categories")
        .select("name")
        .eq("id", categoria)
        .single();
      if (cat) {
        const title = `${cat.name} em promoção: achados e ofertas`;
        const description = `Achados de ${cat.name} com desconto real na Shopee e em outras lojas: promoção, cupom quando tem e preço conferido todo dia no ${SITE_NAME}.`;
        return {
          title,
          description,
          alternates: { canonical: `/?categoria=${categoria}` },
          openGraph: { title, description, url: absoluteUrl(`/?categoria=${categoria}`) },
        };
      }
    } catch {
      // cai no metadata global
    }
  }

  return { alternates: { canonical: "/" } };
}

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

  const { data: fetched, error } = await query;
  const sorted =
    ordem === "maior-desconto"
      ? [...(fetched ?? [])].sort(
          (a, b) =>
            (discountPercent(b.original_price, b.current_price) ?? 0) -
            (discountPercent(a.original_price, a.current_price) ?? 0),
        )
      : (fetched ?? []);
  // Vitrine sem repetição em bloco: variantes do mesmo produto viram um
  // card só (o de menor preço). Na busca, mantém as variantes para
  // comparar preço. Na ordem padrão, intercala temas/categorias para os
  // primeiros cards virem misturados, não em bloco de importação.
  const deduped = q ? sorted : dedupeProducts(sorted);
  const products =
    !q && ordem === "recentes" ? interleaveByTheme(deduped) : deduped;
  const total = products.length;

  // Menor preço real por produto (histórico) + economia total das ofertas exibidas.
  const ids = (products ?? []).map((p) => p.id);
  const { data: history } = ids.length
    ? await supabase.from("price_history").select("product_id, price").in("product_id", ids)
    : { data: [] as { product_id: string; price: number }[] };
  const lowestById = new Map<string, { min: number; count: number }>();
  for (const h of history ?? []) {
    const cur = lowestById.get(h.product_id);
    const price = Number(h.price);
    if (!cur) lowestById.set(h.product_id, { min: price, count: 1 });
    else lowestById.set(h.product_id, { min: Math.min(cur.min, price), count: cur.count + 1 });
  }
  const isLowest = (p: { id: string; current_price: number }) => {
    const h = lowestById.get(p.id);
    return Boolean(h && h.count >= 2 && Number(p.current_price) <= h.min);
  };
  const totalSavings = (products ?? []).reduce(
    (sum, p) =>
      p.original_price && p.original_price > p.current_price
        ? sum + (p.original_price - p.current_price)
        : sum,
    0,
  );
  const topDiscounts = [...(products ?? [])]
    .filter((p) => discountPercent(p.original_price, p.current_price))
    .sort(
      (a, b) =>
        (discountPercent(b.original_price, b.current_price) ?? 0) -
        (discountPercent(a.original_price, a.current_price) ?? 0),
    )
    .slice(0, 8);
  // Quem já aparece na faixa de maior desconto não repete na grade.
  const showTopDiscounts = !q && !categoria && topDiscounts.length >= 4;
  const topIds = new Set(topDiscounts.map((p) => p.id));
  const gridProducts = showTopDiscounts
    ? products.filter((p) => !topIds.has(p.id))
    : products;
  const todayLabel = new Date().toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
  const activeCategory = (categories ?? []).find((c) => c.id === categoria);

  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: activeCategory
      ? `Achados de ${activeCategory.name} em promoção`
      : "Achados e ofertas do dia",
    numberOfItems: total,
    itemListElement: (products ?? []).slice(0, 30).map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: absoluteUrl(`/produto/${p.slug}`),
      name: p.title,
    })),
  };

  return (
    <div>
      <JsonLd data={itemListJsonLd} />
      <OfertasDoDia />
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
            {totalSavings > 0 ? (
              <span className="stat save-stat">
                💰 <b>{formatBRL(totalSavings)}</b>&nbsp;de economia somando os achados
              </span>
            ) : null}
            <span className="stat">✅ Preço conferido hoje, {todayLabel}</span>
            <span className="stat">🔗 Link direto para a Shopee</span>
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

        {showTopDiscounts ? (
          <section className="top-discounts" aria-label="Achados com maior desconto">
            <div className="section-head">
              <h2>⚡ Achados com maior desconto</h2>
              <span className="count">os maiores % reais de hoje</span>
            </div>
            <div className="grid">
              {topDiscounts.map((p) => (
                <OfferCard key={`top-${p.id}`} product={p} isLowestPrice={isLowest(p)} />
              ))}
            </div>
          </section>
        ) : null}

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
            <option value="maior-desconto">Maior desconto %</option>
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
          {gridProducts.map((p) => (
            <OfferCard key={p.id} product={p} isLowestPrice={isLowest(p)} />
          ))}
        </div>
      </div>
    </div>
  );
}
