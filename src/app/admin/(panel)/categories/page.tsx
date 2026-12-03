import TaxonomyManager from "@/components/admin/TaxonomyManager";
import { listCategories } from "@/lib/queries";

export const metadata = { title: "Categories" };

export default async function AdminCategories() {
  const items = await listCategories();
  return (
    <div>
      <h1 className="display text-[clamp(2.25rem,5vw,3.75rem)]">Categories</h1>
      <TaxonomyManager kind="categories" singular="category" items={items} />
    </div>
  );
}
