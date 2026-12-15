import WatchLoader from "@/components/loading/WatchLoader";

export default function Loading() {
  return (
    <div className="container-x pb-20 pt-24 sm:pb-24 sm:pt-28 lg:pt-32" aria-busy="true" aria-label="Loading brand index">
      <WatchLoader variant="inline" tone="light" label="Loading brand index" className="mb-8 justify-start" />
      <div className="h-4 w-24 animate-pulse bg-bone" />
      <div className="mt-4 h-16 w-72 animate-pulse bg-bone" />
      <div className="mt-12 space-y-6 border-t border-charcoal/15 pt-6">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-16 animate-pulse border-b border-charcoal/10 bg-bone/50" />
        ))}
      </div>
    </div>
  );
}
