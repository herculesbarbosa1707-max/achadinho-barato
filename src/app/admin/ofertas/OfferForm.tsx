import { NETWORK_LABELS } from "@/lib/format";
import type { Category, Product } from "@/lib/supabase/database";
import { saveProduct } from "../actions";

export default function OfferForm({
  product,
  categories,
}: {
  product?: Product;
  categories: Category[];
}) {
  return (
    <form className="form" action={saveProduct}>
      {product ? <input type="hidden" name="id" value={product.id} /> : null}
      <label>
        Título *
        <input name="title" defaultValue={product?.title ?? ""} required />
      </label>
      <label>
        Slug (deixe em branco para gerar do título)
        <input name="slug" defaultValue={product?.slug ?? ""} placeholder="ex.: fone-bluetooth-x" />
      </label>
      <label>
        Descrição
        <textarea name="description" rows={4} defaultValue={product?.description ?? ""} />
      </label>
      <label>
        URL da imagem
        <input name="image_url" defaultValue={product?.image_url ?? ""} placeholder="https://..." />
      </label>
      <label>
        Preço original (R$) — opcional, para mostrar o desconto
        <input
          name="original_price"
          type="number"
          step="0.01"
          min="0"
          defaultValue={product?.original_price ?? ""}
        />
      </label>
      <label>
        Preço atual (R$) *
        <input
          name="current_price"
          type="number"
          step="0.01"
          min="0"
          defaultValue={product?.current_price ?? ""}
          required
        />
      </label>
      <label>
        URL de afiliado *
        <input name="affiliate_url" type="url" defaultValue={product?.affiliate_url ?? ""} required />
      </label>
      <label>
        Loja / rede de afiliado
        <select name="affiliate_network" defaultValue={product?.affiliate_network ?? "other"}>
          {Object.entries(NETWORK_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </label>
      <label>
        Categoria
        <select name="category_id" defaultValue={product?.category_id ?? ""}>
          <option value="">Sem categoria</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </label>
      <label>
        🎟️ Código do cupom (se tiver — entra no site e nos posts)
        <input
          name="coupon_code"
          defaultValue={product?.coupon_code ?? ""}
          placeholder="ex.: ACHADINHO10 (deixe vazio se não tiver cupom real)"
        />
      </label>
      <label>
        Nota do cupom (opcional)
        <input
          name="coupon_note"
          defaultValue={product?.coupon_note ?? ""}
          placeholder="ex.: R$ 10 OFF acima de R$ 50, até domingo"
        />
      </label>
      <label style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: 8 }}>
        <input
          type="checkbox"
          name="is_active"
          defaultChecked={product ? product.is_active : true}
        />
        Oferta ativa (visível no site)
      </label>
      <button className="btn" type="submit">
        {product ? "Salvar alterações" : "Cadastrar oferta"}
      </button>
      <p className="muted" style={{ fontSize: 13 }}>
        Ao mudar o preço atual, um novo registro é criado automaticamente no
        histórico de preço.
      </p>
    </form>
  );
}
