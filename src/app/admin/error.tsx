"use client";

export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="container-x grid min-h-[70svh] place-items-center py-16 text-center">
      <div>
        <p className="eyebrow text-burgundy">Admin error</p>
        <h1 className="display mt-4 text-4xl sm:text-5xl">Unable to load this panel.</h1>
        <p className="mx-auto mt-4 max-w-md text-sm text-stone">
          An unexpected database or session error occurred. Please try again.
        </p>
        <button type="button" onClick={reset} className="btn btn-solid mt-8">
          Try again
        </button>
      </div>
    </section>
  );
}
