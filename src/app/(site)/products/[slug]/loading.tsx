import WatchLoader from "@/components/loading/WatchLoader";

export default function Loading() {
  return (
    <div className="pt-24 sm:pt-28 lg:pt-32" aria-busy="true" aria-label="Loading timepiece">
      <div className="container-x pb-16 sm:pb-20">
        <WatchLoader variant="inline" tone="light" label="Loading timepiece" className="mb-8 justify-start" />
        <div className="mb-6 h-4 w-48 animate-pulse bg-bone sm:mb-8" />
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-7">
            <div className="aspect-[4/5] w-full animate-pulse bg-bone sm:aspect-square lg:aspect-[4/5]" />
          </div>
          <div className="space-y-6 lg:col-span-5">
            <div className="h-4 w-24 animate-pulse bg-bone" />
            <div className="h-12 w-3/4 animate-pulse bg-bone" />
            <div className="h-4 w-32 animate-pulse bg-bone" />
            <div className="h-24 w-full animate-pulse bg-bone" />
            <div className="h-12 w-full animate-pulse bg-bone" />
          </div>
        </div>
      </div>
    </div>
  );
}
