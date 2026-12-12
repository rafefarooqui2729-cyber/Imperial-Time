export default function Loading() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading admin view">
      <div className="h-12 w-56 animate-pulse bg-bone" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-24 animate-pulse bg-bone" />
        ))}
      </div>
      <div className="h-64 w-full animate-pulse bg-bone" />
    </div>
  );
}
