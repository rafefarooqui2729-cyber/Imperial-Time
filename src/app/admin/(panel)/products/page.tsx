import Link from "next/link";
import Pagination from "@/components/Pagination";
import ProductRowActions from "@/components/admin/ProductRowActions";
import { ColorDots } from "@/components/ColorSwatches";
import { getAllColorOptions, listBrands, listCategories, listProducts, parseFilters } from "@/lib/queries";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Products" };

export default async function AdminProducts({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const filters = parseFilters(sp);
  const [result, brands, categories, allColors] = await Promise.all([
    listProducts({ ...filters, pageSize: 15 }),
    listBrands(),
    listCategories(),
    getAllColorOptions(),
  ]);
  const values: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp)) {
    const s = Array.isArray(v) ? v[0] : v;
    if (s && k !== "page" && k !== "saved") values[k] = s;
  }
  const saved = (Array.isArray(sp.saved) ? sp.saved[0] : sp.saved) ?? "";

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="display text-[clamp(2.25rem,5vw,3.75rem)]">Products</h1>
        <Link href="/admin/products/new" className="btn btn-solid">Add product</Link>
      </div>

      {(saved === "created" || saved === "updated") && (
        <p role="status" className="mt-8 border-l-2 border-burgundy bg-burgundy/5 px-4 py-3 text-sm text-burgundy">
          Product {saved === "created" ? "created" : "updated"} successfully.
        </p>
      )}

      <form method="get" role="search" className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-2">
          <label className="label" htmlFor="q">Search</label>
          <input id="q" name="q" defaultValue={values.q} className="field" placeholder="Name, brand or reference" />
        </div>
        <div>
          <label className="label" htmlFor="brand">Brand</label>
          <select id="brand" name="brand" defaultValue={values.brand ?? ""} className="field">
            <option value="">All</option>
            {brands.map((b) => <option key={b.id} value={b.slug}>{b.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="category">Category</label>
          <select id="category" name="category" defaultValue={values.category ?? ""} className="field">
            <option value="">All</option>
            {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="availability">Status</label>
          <select id="availability" name="availability" defaultValue={values.availability ?? "all"} className="field">
            <option value="all">All</option>
            <option value="available">Available</option>
            <option value="sold_out">Sold out</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="color">Colour</label>
          <select id="color" name="color" defaultValue={values.color ?? ""} className="field">
            <option value="">All</option>
            {allColors.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </div>
        <div className="flex items-end gap-4 sm:col-span-2 lg:col-span-6">
          <button className="btn btn-line">Filter</button>
          {Object.keys(values).length > 0 && <Link href="/admin/products" className="eyebrow link-u pb-3">Clear</Link>}
        </div>
      </form>

      <div className="mt-10 overflow-x-auto">
        {result.items.length === 0 ? (
          <p className="border-y border-charcoal/15 py-16 text-center text-stone">
            {Object.keys(values).length ? "No products match these filters." : "No products yet — add your first one."}
          </p>
        ) : (
          <table className="w-full min-w-[56rem] text-left text-sm">
            <caption className="sr-only">Products</caption>
            <thead className="eyebrow border-b border-charcoal/30 text-stone">
              <tr>
                <th className="py-3 pr-4 font-medium">Product</th>
                <th className="py-3 pr-4 font-medium">Category</th>
                <th className="py-3 pr-4 font-medium">Price</th>
                <th className="py-3 pr-4 font-medium">Status</th>
                <th className="py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((p) => (
                <tr key={p.id} className="border-b border-charcoal/15 align-middle">
                  <td className="py-4 pr-4">
                    <div className="flex items-center gap-4">
                      <div className="h-14 w-14 shrink-0 bg-bone">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {p.images[0] && <img src={p.images[0].replace(/-1600\.webp$/, "-480.webp")} alt="" className="h-full w-full object-cover" />}
                      </div>
                      <div>
                        <p className="eyebrow text-stone">{p.brandName}</p>
                        <Link href={`/admin/products/${p.id}/edit`} className="serif text-xl link-u">{p.name}</Link>
                        <ColorDots colors={p.colors} colorOptions={allColors} size={10} className="mt-1.5" />
                      </div>
                    </div>
                  </td>
                  <td className="py-4 pr-4 text-stone">{p.categoryName ?? "—"}</td>
                  <td className="py-4 pr-4 tabular-nums">{formatPrice(p.price)}</td>
                  <td className="py-4 pr-4">
                    <span className={p.soldOut ? "text-burgundy" : ""}>{p.soldOut ? "Sold out" : "Available"}</span>
                    {p.featured && <span className="eyebrow ml-2 bg-burgundy px-2 py-1 text-[0.55rem] text-paper">Featured</span>}
                  </td>
                  <td className="py-4 text-right">
                    <ProductRowActions id={p.id} name={p.name} slug={p.slug} featured={p.featured} soldOut={p.soldOut} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <Pagination page={result.page} pageCount={result.pageCount} basePath="/admin/products" params={values} />
    </div>
  );
}
