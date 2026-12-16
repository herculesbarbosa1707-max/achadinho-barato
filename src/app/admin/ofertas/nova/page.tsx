import OfferForm from "../OfferForm";
import { requireAdmin } from "../../actions";

export default async function NewOfferPage() {
  const { supabase } = await requireAdmin();
  const { data: categories } = await supabase.from("categories").select("*").order("name");
  return (
    <div>
      <h1>Nova oferta</h1>
      <OfferForm categories={categories ?? []} />
    </div>
  );
}
