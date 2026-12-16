import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";
import { createClient } from "@/lib/supabase/server";

// Regenera no máximo a cada hora, para refletir produtos novos.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    {
      url: absoluteUrl("/"),
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
  ];

  try {
    const supabase = await createClient();
    const [{ data: categories }, { data: products }] = await Promise.all([
      supabase.from("categories").select("id, slug"),
      supabase
        .from("products")
        .select("slug, updated_at")
        .eq("is_active", true)
        .order("updated_at", { ascending: false })
        .limit(5000),
    ]);

    for (const c of categories ?? []) {
      entries.push({
        url: absoluteUrl(`/?categoria=${c.id}`),
        changeFrequency: "daily",
        priority: 0.8,
      });
    }
    for (const p of products ?? []) {
      entries.push({
        url: absoluteUrl(`/produto/${p.slug}`),
        lastModified: p.updated_at ? new Date(p.updated_at) : undefined,
        changeFrequency: "daily",
        priority: 0.7,
      });
    }
  } catch {
    // Sem banco acessível, entrega pelo menos a home (nunca quebra o sitemap).
  }

  return entries;
}
