import WatchLoader from "@/components/loading/WatchLoader";

export default function Loading() {
  return (
    <section className="container-x pb-24 pt-28 sm:pt-32 lg:pt-36" aria-busy="true" aria-label="Loading collection">
      <WatchLoader variant="inline" tone="light" label="Loading the collection" className="mb-10 justify-start" />
      <div className="h-24 w-2/3 animate-pulse bg-bone" />
      <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i}>
            <div className="aspect-[4/5] animate-pulse bg-bone" />
            <div className="mt-5 h-4 w-1/3 animate-pulse bg-bone" />
            <div className="mt-3 h-7 w-2/3 animate-pulse bg-bone" />
          </div>
        ))}
      </div>
    </section>
  );
}
