import TaxonomyManager from "@/components/admin/TaxonomyManager";
import { listBrands } from "@/lib/queries";

export const metadata = { title: "Brands" };

export default async function AdminBrands() {
  const items = await listBrands();
  return (
    <div>
      <h1 className="display text-[clamp(2.25rem,5vw,3.75rem)]">Brands</h1>
      <TaxonomyManager kind="brands" singular="brand" items={items} />
    </div>
  );
}
