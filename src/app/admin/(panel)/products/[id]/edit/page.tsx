import { notFound } from "next/navigation";
import ProductForm from "@/components/admin/ProductForm";
import { getAllColorOptions, getProductById, listBrands, listCategories } from "@/lib/queries";

export const metadata = { title: "Edit product" };

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  const [p, brands, categories, colors] = await Promise.all([
    getProductById(id),
    listBrands(),
    listCategories(),
    getAllColorOptions(),
  ]);
  if (!p) notFound();
  return (
    <div>
      <h1 className="display text-[clamp(2.25rem,5vw,3.75rem)]">Edit product</h1>
      <p className="mt-2 text-stone">{p.brandName} — {p.name}</p>
      <ProductForm
        brands={brands}
        categories={categories}
        colors={colors}
        initial={{
          id: p.id,
          name: p.name,
          slug: p.slug,
          reference: p.reference ?? "",
          brandId: String(p.brandId),
          categoryId: p.categoryId ? String(p.categoryId) : "",
          price: p.price === null ? "" : String(p.price),
          description: p.description,
          images: p.images,
          model3d: p.model3d ?? "",
          colors: p.colors,
          colorImages: p.colorImages,
          specifications: p.specifications,
          availability: p.availability,
          soldOut: p.soldOut,
          featured: p.featured,
        }}
      />
    </div>
  );
}
