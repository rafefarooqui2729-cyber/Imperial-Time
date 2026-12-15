import WatchLoader from "@/components/loading/WatchLoader";

export default function Loading() {
  return (
    <div className="pt-24 sm:pt-28 lg:pt-32" aria-busy="true" aria-label="Loading brand collection">
      <div className="container-x pb-10 sm:pb-12">
        <WatchLoader variant="inline" tone="light" label="Loading maison pieces" className="mb-8 justify-start" />
        <div className="mb-6 h-4 w-40 animate-pulse bg-bone" />
        <div className="h-16 w-64 animate-pulse bg-bone" />
      </div>
      <div className="container-x border-t border-charcoal/15 py-10">
        <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="space-y-3">
              <div className="aspect-square animate-pulse bg-bone" />
              <div className="h-4 w-1/2 animate-pulse bg-bone" />
              <div className="h-5 w-3/4 animate-pulse bg-bone" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
