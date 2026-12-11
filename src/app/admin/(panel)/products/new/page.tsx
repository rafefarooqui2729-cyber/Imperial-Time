import ProductForm, { emptyProduct } from "@/components/admin/ProductForm";
import { getAllColorOptions, listBrands, listCategories } from "@/lib/queries";

export const metadata = { title: "New product" };

export default async function NewProduct() {
  const [brands, categories, colors] = await Promise.all([
    listBrands(),
    listCategories(),
    getAllColorOptions(),
  ]);
  return (
    <div>
      <h1 className="display text-[clamp(2.25rem,5vw,3.75rem)]">New product</h1>
      <ProductForm initial={emptyProduct} brands={brands} categories={categories} colors={colors} />
    </div>
  );
}
