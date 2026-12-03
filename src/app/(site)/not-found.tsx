import Link from "next/link";

export default function NotFound() {
  return (
    <section id="site-error" className="container-x grid min-h-[70svh] place-items-center pt-24 text-center">
      <div>
        <p className="eyebrow text-burgundy">404</p>
        <h1 className="display mt-4 text-4xl sm:text-6xl">This page has<br />slipped out of time.</h1>
        <Link href="/products" className="btn btn-solid mt-10">Explore the collection</Link>
      </div>
    </section>
  );
}
