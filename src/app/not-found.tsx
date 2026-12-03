import Link from "next/link";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main">
        <section id="site-error" className="container-x grid min-h-[70svh] place-items-center pt-24 text-center">
          <div>
            <p className="eyebrow text-burgundy">404</p>
            <h1 className="display mt-4 text-4xl sm:text-6xl">
              This page has
              <br />
              slipped out of time.
            </h1>
            <p className="mx-auto mt-6 max-w-md text-stone">
              The address may be incorrect, or the page may have moved.
            </p>
            <div className="mt-10 flex flex-wrap justify-center gap-4">
              <Link href="/" className="btn btn-solid">
                Return home
              </Link>
              <Link href="/products" className="btn btn-line">
                Explore the collection
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
