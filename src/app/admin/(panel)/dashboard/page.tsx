import Link from "next/link";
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
  ] as const;
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="display text-[clamp(2.25rem,5vw,3.75rem)]">Dashboard</h1>
        <Link href="/admin/products/new" className="btn btn-solid">Add product</Link>
      </div>

      {!number && (
        <p role="status" className="mt-8 border-l-2 border-burgundy bg-burgundy/5 px-4 py-3 text-sm text-burgundy">
          The business WhatsApp number is not configured. <Link className="underline" href="/admin/settings">Set it in Settings</Link> so customer enquiries reach you.
        </p>
      )}

      <dl className="mt-10 grid grid-cols-2 gap-px bg-charcoal/15 sm:mt-12 lg:grid-cols-4">
        {cards.map(([label, n]) => (
          <div key={label} className="bg-paper p-4 sm:p-6">
            <dt className="eyebrow text-stone">{label}</dt>
            <dd className="display mt-2 text-4xl sm:mt-3 sm:text-5xl lg:text-6xl">{n}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-16" aria-labelledby="recent-h">
        <h2 id="recent-h" className="eyebrow mb-4 text-stone">Recently added</h2>
        {s.recent.length === 0 ? (
          <p className="text-stone">No products yet.</p>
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
    </div>
  );
}
