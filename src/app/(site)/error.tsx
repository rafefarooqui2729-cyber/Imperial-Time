"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <section id="site-error" className="container-x grid min-h-[70svh] place-items-center pt-24 text-center">
      <div>
        <p className="eyebrow text-burgundy">Something went wrong</p>
        <h1 className="display mt-4 text-4xl sm:text-6xl">We couldn&apos;t load this page.</h1>
        <p className="mx-auto mt-6 max-w-md text-stone">The catalogue is temporarily unavailable. Please try again in a moment.</p>
        <button onClick={reset} className="btn btn-solid mt-10">Try again</button>
      </div>
    </section>
  );
}
