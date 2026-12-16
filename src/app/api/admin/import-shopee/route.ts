import { NextRequest, NextResponse } from "next/server";
import { importShopeeOffers } from "@/lib/ofertas/importer";
import { createClient } from "@/lib/supabase/server";

/**
 * POST /api/admin/import-shopee
 * Body JSON: { keyword?, productCatId?, categorySlug?, limit?, pages?, generateDrafts? }
 * Acesso: admin logado OU header Authorization: Bearer $CRON_SECRET
 * (para cron da Vercel). Nunca expõe a chave Shopee.
 */
async function authorized(request: NextRequest): Promise<boolean> {
  const cronSecret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");
  if (cronSecret && auth === `Bearer ${cronSecret}`) return true;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;
  const { data: profile } = await supabase
    .from("profiles").select("role").eq("id", user.id).single();
  return profile?.role === "admin";
}

export async function POST(request: NextRequest) {
  if (!(await authorized(request))) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  try {
    const result = await importShopeeOffers({
      keyword: typeof body.keyword === "string" ? body.keyword : undefined,
      productCatId: Number(body.productCatId) || undefined,
      categorySlug: typeof body.categorySlug === "string" ? body.categorySlug : undefined,
      limit: Number(body.limit) || undefined,
      pages: Number(body.pages) || undefined,
      generateDrafts: body.generateDrafts !== false,
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro na importação." },
      { status: 502 },
    );
  }
}
