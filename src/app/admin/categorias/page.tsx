import { deleteCategory, requireAdmin, saveCategory } from "../actions";

export default async function AdminCategories() {
  const { supabase } = await requireAdmin();
  const { data: categories } = await supabase
    .from("categories")
    .select("*")
    .order("name");

  return (
    <div>
      <h1>Categorias</h1>
      <form className="form" action={saveCategory}>
        <label>
          Nome da categoria *
          <input name="name" placeholder="Ex.: Eletrônicos" required />
        </label>
        <label>
          Slug (opcional — gerado do nome se vazio)
          <input name="slug" placeholder="ex.: eletronicos" />
        </label>
        <button className="btn" type="submit">Adicionar categoria</button>
      </form>

      <h2 style={{ marginTop: 32 }}>Categorias cadastradas</h2>
      {!categories?.length ? (
        <p className="muted">Nenhuma categoria.</p>
      ) : (
        <table>
          <thead><tr><th>Nome</th><th>Slug</th><th>Ações</th></tr></thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td>{c.slug}</td>
                <td>
                  <form action={deleteCategory.bind(null, c.id)} style={{ display: "inline" }}>
                    <button type="submit" style={{ background: "none", border: 0, color: "#dc2626", cursor: "pointer", padding: 0, fontSize: 14 }}>
                      Excluir
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="muted" style={{ fontSize: 13 }}>
        Excluir uma categoria deixa as ofertas dela sem categoria (não apaga as ofertas).
      </p>
    </div>
  );
}
