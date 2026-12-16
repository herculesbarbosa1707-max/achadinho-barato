import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * GET /api/clicks?product=<id>
 * Registra o clique (produto, referrer, user-agent) e redireciona
 * para a URL de afiliado. A inserção em `clicks` é permitida a
 * visitantes pela política RLS "Visitante registra clique".
 */
export async function GET(request: NextRequest) {
  const productId = request.nextUrl.searchParams.get("product");
  if (!productId) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const supabase = await createClient();
  const { data: product } = await supabase
    .from("products")
    .select("id, affiliate_url, is_active")
    .eq("id", productId)
    .single();

  if (!product || !product.is_active) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  // Registra o clique; se falhar, ainda redireciona (não trava a venda).
  await supabase.from("clicks").insert({
    product_id: product.id,
    referrer: request.headers.get("referer"),
    user_agent: request.headers.get("user-agent"),
  });

  return NextResponse.redirect(product.affiliate_url);
}
