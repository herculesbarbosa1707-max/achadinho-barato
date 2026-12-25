/**
 * Deduplicação da vitrine (25/12/2026): importações por palavra-chave
 * traziam o mesmo produto em bloco (ex.: 7+ porta-ovos, 10+ lanternas).
 * Agrupa variantes do mesmo item e mantém só a melhor oferta (menor
 * preço; desempate por avaliação/vendidos). Usado na home e no
 * importador (variante nova de produto já ativo não entra).
 */

export interface Dedupable {
  title: string;
  current_price?: number | null;
  price?: number | null;
  rating?: number | null;
  sales?: number | null;
  image_url?: string | null;
  category_id?: string | null;
  source_keyword?: string | null;
  categories?: { name?: string | null; slug?: string | null } | null;
}

const STOP = new Set([
  "de","da","do","das","dos","para","pra","com","sem","em","no","na","nos","nas",
  "e","a","o","as","os","um","uma","uns","umas","por","ao","aos","kit","conjunto",
  "completo","completa","premium","grande","grandes","alta","alto","qualidade",
  "promocao","novo","nova","original","importado","importada","multiuso",
  "ideal","perfeito","super","mega","top","luxo","profissional","resistente",
  "duravel","pratico","pratica","facil","melhor","oferta","achado","unidade",
  "unidades","peca","pecas","pcs","pçs","modelo","tipo","uso","casa",
]);

function normalize(text: string): string {
  return text
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function stem(token: string): string {
  let t = token;
  if (t.length > 4 && t.endsWith("oes")) t = t.slice(0, -3) + "ao";
  else if (t.length > 3 && t.endsWith("s")) t = t.slice(0, -1);
  if (t.length > 5 && (t.endsWith("a") || t.endsWith("o"))) t = t.slice(0, -1);
  return t;
}

export function titleTokens(title: string): Set<string> {
  return new Set(
    normalize(title).split(" ").map(stem)
      .filter((t) => t.length > 2 && !STOP.has(t)),
  );
}

/** Família de produto conhecida: variantes do mesmo item caem juntas. */
export function productFamily(title: string): string | null {
  const t = ` ${normalize(title)} `;
  const has = (...words: string[]) => words.every((w) => t.includes(w));
  const count = t.match(/(\d+)\s*(pecas|pcs|pçs)/)?.[1];

  if (has("porta", "ovo")) return "porta-ovos";
  if (has("quebra", "cabeca")) return `quebra-cabeca-${t.match(/(\d{3,4})/)?.[1] ?? ""}`;
  if (has("suporte", "celular") && (t.includes("carro") || t.includes("veicular"))) return "suporte-celular-carro";
  if (has("bolsa", "termic") || (has("bolsa", "praia") && t.includes("termic"))) return "bolsa-termica-praia";
  if (has("utensilio", "cozinha")) return `utensilios-cozinha-${count ?? ""}`;
  if (has("jogo", "panela")) return "jogo-panelas";
  if (t.includes("lanterna") || t.includes("lampiao")) {
    if (t.includes("cabeca")) return "lanterna-cabeca";
    if (t.includes("radio")) return "radio-lanterna";
    return "lanterna";
  }
  if (t.includes("toalha")) {
    if (t.includes("touca") || t.includes("cabelo")) return "toalha-touca-cabelo";
    if (t.includes("praia")) return "toalha-praia";
    if (t.includes("bebe") || t.includes("infantil")) return "toalha-bebe";
    if (t.includes("banho")) return "toalha-banho";
  }
  if (t.includes("perfume") && t.includes("yara")) return "perfume-yara";
  if (has("organizador", "geladeira")) return "organizador-geladeira";
  if (has("garrafa", "termic")) return "garrafa-termica";
  if (has("fone", "bluetooth")) return "fone-bluetooth";
  if (has("air", "fryer")) return "air-fryer";
  if (has("body", "splash")) return "body-splash";
  if (has("copo", "termic")) return "copo-termico";
  if (has("escova", "eletric")) return "escova-eletrica";
  if (has("bolsa", "termic")) return "bolsa-termica";
  return null;
}

/** Dois títulos são variantes do mesmo produto? */
export function isSameProduct(a: string, b: string): boolean {
  const na = normalize(a), nb = normalize(b);
  if (na === nb) return true;
  const fa = productFamily(a), fb = productFamily(b);
  if (fa && fb) return fa === fb;
  const ta = titleTokens(a), tb = titleTokens(b);
  if (!ta.size || !tb.size) return false;
  let shared = 0;
  for (const token of ta) if (tb.has(token)) shared++;
  const containment = shared / Math.min(ta.size, tb.size);
  const jaccard = shared / (ta.size + tb.size - shared);
  return shared >= 3 && (containment >= 0.55 || jaccard >= 0.4);
}

function priceOf(p: Dedupable): number {
  return Number(p.current_price ?? p.price ?? Number.POSITIVE_INFINITY);
}

function better<T extends Dedupable>(a: T, b: T): T {
  if (priceOf(b) !== priceOf(a)) return priceOf(b) < priceOf(a) ? b : a;
  if ((b.rating ?? 0) !== (a.rating ?? 0)) return (b.rating ?? 0) > (a.rating ?? 0) ? b : a;
  return (b.sales ?? 0) > (a.sales ?? 0) ? b : a;
}

/**
 * Colapsa variantes mantendo a melhor oferta de cada produto.
 * A posição na lista é a da variante mais bem colocada (ex.: a mais
 * recente), mas o card exibido é o de menor preço do grupo.
 */
export function dedupeProducts<T extends Dedupable>(products: T[]): T[] {
  const clusters: { rep: T; best: T }[] = [];
  for (const p of products) {
    const cluster = clusters.find(
      (c) =>
        (p.image_url && c.rep.image_url && p.image_url === c.rep.image_url) ||
        isSameProduct(p.title, c.rep.title),
    );
    if (cluster) cluster.best = better(cluster.best, p);
    else clusters.push({ rep: p, best: p });
  }
  return clusters.map((c) => c.best);
}

/** Tema/categoria do card, para intercalar a vitrine. */
export function themeOf(p: Dedupable): string {
  if (p.categories?.slug) return p.categories.slug;
  const t = normalize(p.title);
  const rules: [string, string[]][] = [
    ["bebe", ["bebe", "infantil", "crianca", "fralda"]],
    ["praia-verao", ["praia", "piscina", "verao", "boia", "termic"]],
    ["beleza", ["perfume", "body splash", "skincare", "maquiagem", "cabelo", "creme"]],
    ["moda", ["vestido", "camisa", "chinelo", "tenis", "bolsa feminina", "roupa"]],
    ["eletronicos", ["fone", "celular", "usb", "bluetooth", "lanterna", "carregador"]],
    ["brinquedo", ["brinquedo", "quebra cabeca", "puzzle", "jogo infantil"]],
    ["cozinha", ["cozinha", "panela", "utensilio", "geladeira", "air fryer", "copo", "garrafa"]],
    ["casa", ["toalha", "cama", "banho", "organizador", "suporte", "tapete"]],
  ];
  for (const [theme, words] of rules) {
    if (words.some((w) => t.includes(w))) return theme;
  }
  return normalize(p.source_keyword ?? "") || "achados";
}

/**
 * Intercala por tema (round-robin): os primeiros cards misturam
 * categorias em vez de vir em bloco da mesma importação.
 */
export function interleaveByTheme<T extends Dedupable>(products: T[]): T[] {
  const buckets = new Map<string, T[]>();
  for (const p of products) {
    const theme = themeOf(p);
    if (!buckets.has(theme)) buckets.set(theme, []);
    buckets.get(theme)!.push(p);
  }
  const queues = [...buckets.values()];
  const out: T[] = [];
  let added = true;
  while (added) {
    added = false;
    for (const queue of queues) {
      const item = queue.shift();
      if (item) { out.push(item); added = true; }
    }
  }
  return out;
}
