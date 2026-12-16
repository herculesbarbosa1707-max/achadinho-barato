import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Painel",
  robots: { index: false, follow: false },
};
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "./actions";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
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

  if (profile?.role !== "admin") {
    return (
      <div className="container" style={{ paddingTop: 32 }}>
        <h1>Acesso negado</h1>
        <p className="muted">
          Este usuário ({user.email}) não é administrador. Peça para um admin
          marcar o papel dele como <code>admin</code> na tabela{" "}
          <code>profiles</code> — veja o README.
        </p>
        <form action={signOut}>
          <button className="btn secondary" type="submit">Sair</button>
        </form>
      </div>
    );
  }

  return (
    <div className="container">
      <nav className="admin-nav">
        <Link className="btn secondary" href="/admin">Dashboard</Link>
        <Link className="btn secondary" href="/admin/ofertas">Ofertas</Link>
        <Link className="btn secondary" href="/admin/categorias">Categorias</Link>
        <Link className="btn secondary" href="/admin/importar">Importar Shopee</Link>
        <Link className="btn secondary" href="/admin/posts">Posts</Link>
        <Link className="btn secondary" href="/admin/relatorio">Relatório</Link>
        <Link className="btn" href="/admin/ofertas/nova">+ Nova oferta</Link>
        <form action={signOut} style={{ marginLeft: "auto" }}>
          <button className="btn secondary" type="submit">Sair ({user.email})</button>
        </form>
      </nav>
      {children}
    </div>
  );
}
