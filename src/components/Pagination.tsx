import Link from "next/link";

export default function Pagination({
  page,
  pageCount,
  basePath,
  params,
}: {
  page: number;
  pageCount: number;
  basePath: string;
  params: Record<string, string | undefined>;
}) {
  if (pageCount <= 1) return null;
  const href = (n: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (!v || k === "page") continue;
      if (k === "availability" && v === "all") continue;
      if (k === "sort" && v === "newest") continue;
      sp.set(k, v);
    }
    if (n > 1) sp.set("page", String(n));
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  return (
    <nav aria-label="Pagination" className="mt-16 flex flex-wrap items-center justify-between gap-3 border-t border-charcoal/15 pt-6">
      {page > 1 ? (
        <Link href={href(page - 1)} className="link-u eyebrow" rel="prev">← Previous</Link>
      ) : (
        <span className="eyebrow opacity-30">← Previous</span>
      )}
      <p className="eyebrow text-stone">
        Page {page} of {pageCount}
      </p>
      {page < pageCount ? (
        <Link href={href(page + 1)} className="link-u eyebrow" rel="next">Next →</Link>
      ) : (
        <span className="eyebrow opacity-30">Next →</span>
      )}
    </nav>
  );
}
