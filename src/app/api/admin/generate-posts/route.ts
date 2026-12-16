import { NextRequest, NextResponse } from "next/server";
import { generateDraftsFromProducts } from "@/lib/ofertas/importer";
import { createClient } from "@/lib/supabase/server";

/** POST /api/admin/generate-posts — gera rascunhos (pendentes) dos produtos ativos. */
export async function POST(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");
  let ok = Boolean(cronSecret && auth === `Bearer ${cronSecret}`);
  if (!ok) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase
        .from("profiles").select("role").eq("id", user.id).single();
      ok = profile?.role === "admin";
    }
  }
  if (!ok) return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const result = await generateDraftsFromProducts(Number(body.limit) || 10);
  return NextResponse.json(result);
}
