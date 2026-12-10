import Link from "next/link";
import { ArrowUpRight, FolderTree, Plus, Settings, Tags } from "lucide-react";
import { getDashboardStats } from "@/lib/queries";
import { getWhatsappNumber } from "@/lib/settings";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const [s, number] = await Promise.all([getDashboardStats(), getWhatsappNumber()]);
  const cards = [
    ["Total products", s.total],
    ["Available", s.available],
    ["Sold out", s.soldOut],
    ["Featured", s.featured],
    ["Brands", s.totalBrands],
    ["Categories", s.totalCategories],
  ] as const;

  const quick = [
    { href: "/admin/products/new", label: "Add product", Icon: Plus },
    { href: "/admin/brands", label: "Manage brands", Icon: Tags },
    { href: "/admin/categories", label: "Manage categories", Icon: FolderTree },
    { href: "/admin/settings", label: "Website settings", Icon: Settings },
  ] as const;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-burgundy">Overview</p>
          <h1 className="display mt-2 text-[clamp(2.25rem,5vw,3.75rem)]">Dashboard</h1>
        </div>
        <Link href="/admin/products/new" className="btn btn-solid">Add product</Link>
      </div>

      {!number && (
        <p role="status" className="mt-8 border-l-2 border-burgundy bg-burgundy/5 px-4 py-3 text-sm text-burgundy">
          The business WhatsApp number is not configured. <Link className="underline" href="/admin/settings">Set it in Settings</Link> so customer enquiries reach you.
        </p>
      )}

      <dl className="mt-10 grid grid-cols-2 gap-px bg-charcoal/15 sm:mt-12 sm:grid-cols-3 lg:grid-cols-6">
        {cards.map(([label, n]) => (
          <div key={label} className="bg-paper p-4 sm:p-6">
            <dt className="eyebrow text-stone">{label}</dt>
            <dd className="display mt-2 text-4xl sm:mt-3 sm:text-5xl">{n}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-12" aria-labelledby="quick-h">
        <h2 id="quick-h" className="eyebrow mb-4 text-stone">Quick actions</h2>
        <ul className="grid gap-px bg-charcoal/15 sm:grid-cols-2 lg:grid-cols-4">
          {quick.map(({ href, label, Icon }) => (
            <li key={href} className="bg-paper">
              <Link href={href} className="group flex min-h-20 items-center justify-between gap-4 px-4 py-5 transition-colors hover:bg-bone/40">
                <span className="flex items-center gap-3">
                  <Icon size={16} className="text-burgundy" aria-hidden />
                  <span className="eyebrow">{label}</span>
                </span>
                <ArrowUpRight size={15} className="text-stone transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-16 grid gap-14 lg:grid-cols-2">
        <section aria-labelledby="recent-h">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 id="recent-h" className="eyebrow text-stone">Recently added</h2>
            <Link href="/admin/products" className="eyebrow link-u">All products</Link>
          </div>
          {s.recent.length === 0 ? (
            <p className="border-y border-charcoal/15 py-10 text-stone">No products yet.</p>
          ) : (
            <ul className="border-t border-charcoal/15">
              {s.recent.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-4 border-b border-charcoal/15 py-4">
                  <div className="min-w-0">
                    <p className="eyebrow text-stone">{p.brandName}</p>
                    <Link href={`/admin/products/${p.id}/edit`} className="serif link-u break-words text-2xl">{p.name}</Link>
                  </div>
                  <p className="shrink-0 text-sm tabular-nums">{formatPrice(p.price)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="updated-h">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 id="updated-h" className="eyebrow text-stone">Recently updated</h2>
            <span className="eyebrow text-stone/70">Latest edits</span>
          </div>
          {s.recentUpdated.length === 0 ? (
            <p className="border-y border-charcoal/15 py-10 text-stone">No product updates yet.</p>
          ) : (
            <ul className="border-t border-charcoal/15">
              {s.recentUpdated.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-4 border-b border-charcoal/15 py-4">
                  <div className="min-w-0">
                    <p className="eyebrow text-stone">{p.soldOut ? "Sold out" : "Available"}</p>
                    <Link href={`/admin/products/${p.id}/edit`} className="serif link-u break-words text-2xl">{p.name}</Link>
                  </div>
                  <time dateTime={p.updatedAt.toISOString()} className="shrink-0 text-xs text-stone">
                    {new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(p.updatedAt)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
