"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/format";

/** Garante que o usuário logado é admin; senão, redireciona para o login. */
export async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") redirect("/login?next=/admin");
  return { supabase, user };
}

function toNumber(value: FormDataEntryValue | null): number | null {
  if (value === null || value === "") return null;
  const n = Number(String(value).replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

export async function saveProduct(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get("id") ?? "") || null;
  const title = String(formData.get("title") ?? "").trim();
  const currentPrice = toNumber(formData.get("current_price"));
  if (!title || currentPrice === null) throw new Error("Título e preço atual são obrigatórios.");

  const slug = slugify(String(formData.get("slug") ?? "") || title);
  const payload = {
    title,
    slug,
    description: String(formData.get("description") ?? ""),
    image_url: String(formData.get("image_url") ?? "") || null,
    original_price: toNumber(formData.get("original_price")),
    current_price: currentPrice,
    affiliate_url: String(formData.get("affiliate_url") ?? "").trim(),
    affiliate_network: String(formData.get("affiliate_network") ?? "other") as
      | "shopee" | "mercado_livre" | "amazon" | "magalu" | "other",
    category_id: String(formData.get("category_id") ?? "") || null,
    coupon_code: String(formData.get("coupon_code") ?? "").trim() || null,
    coupon_note: String(formData.get("coupon_note") ?? "").trim() || null,
    is_active: formData.get("is_active") === "on",
  };

  if (id) {
    // Se o preço mudou, registra no histórico antes de atualizar.
    const { data: before } = await supabase
      .from("products")
      .select("current_price")
      .eq("id", id)
      .single();
    const { error } = await supabase.from("products").update(payload).eq("id", id);
    if (error) throw new Error(error.message);
    if (before && before.current_price !== currentPrice) {
      await supabase.from("price_history").insert({ product_id: id, price: currentPrice });
    }
  } else {
    const { data, error } = await supabase.from("products").insert(payload).select("id").single();
    if (error) throw new Error(error.message);
    // Primeiro registro do histórico de preço.
    await supabase.from("price_history").insert({ product_id: data.id, price: currentPrice });
  }

  revalidatePath("/admin");
  revalidatePath("/");
  redirect("/admin/ofertas");
}

export async function deleteProduct(id: string) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin");
  revalidatePath("/");
}

export async function saveCategory(formData: FormData) {
  const { supabase } = await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new Error("Nome da categoria é obrigatório.");
  const slug = slugify(String(formData.get("slug") ?? "") || name);
  const { error } = await supabase.from("categories").insert({ name, slug });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/categorias");
}

export async function deleteCategory(id: string) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/categorias");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
