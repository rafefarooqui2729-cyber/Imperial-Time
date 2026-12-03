import Link from "next/link";

export default function AdminNotFound() {
  return (
    <section className="container-x grid min-h-svh place-items-center py-16 text-center">
      <div>
        <p className="eyebrow text-burgundy">Admin · 404</p>
        <h1 className="display mt-4 text-4xl sm:text-5xl">This panel does not exist.</h1>
        <p className="mx-auto mt-4 max-w-md text-sm text-stone">
          The admin page may have been moved, or the link may be incorrect.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <Link href="/admin/dashboard" className="btn btn-solid">
            Back to dashboard
          </Link>
          <Link href="/" className="btn btn-line">
            View the site
          </Link>
        </div>
      </div>
    </section>
  );
}
