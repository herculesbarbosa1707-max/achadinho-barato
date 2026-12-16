"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { importShopeeOffers, generateDraftsFromProducts } from "@/lib/ofertas/importer";
import { requireAdmin } from "./actions";

/** Importa ofertas da Shopee a partir do formulário do painel. */
export async function runImport(formData: FormData) {
  await requireAdmin();
  const keyword = String(formData.get("keyword") ?? "").trim();
  const categorySlug = String(formData.get("categorySlug") ?? "").trim() || undefined;
  const limit = Number(formData.get("limit")) || 20;
  const result = await importShopeeOffers({
    keyword: keyword || undefined,
    categorySlug,
    limit,
    generateDrafts: formData.get("generateDrafts") === "on",
  });
  revalidatePath("/admin");
  revalidatePath("/admin/posts");
  revalidatePath("/");
  const params = new URLSearchParams({
    mode: result.mode,
    found: String(result.found),
    created: String(result.created),
    updated: String(result.updated),
    drafts: String(result.draftsCreated),
  });
  redirect(`/admin/importar?${params.toString()}`);
}

export async function runGenerateDrafts() {
  await requireAdmin();
  await generateDraftsFromProducts(10);
  revalidatePath("/admin/posts");
  redirect("/admin/posts");
}

/** Aprova/descarta/marca postado — postar de verdade é manual (aprovação dele). */
export async function setDraftStatus(id: string, status: string) {
  const { supabase } = await requireAdmin();
  if (!["pendente", "aprovado", "postado", "descartado"].includes(status)) return;
  await supabase
    .from("post_drafts")
    .update({ status: status as "pendente" | "aprovado" | "postado" | "descartado" })
    .eq("id", id);
  revalidatePath("/admin/posts");
}
