// Grey placeholder cards shown while a list of posts loads.
export function FeedSkeleton() {
  return (
    <div
      className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
      aria-busy="true"
      aria-label="Loading posts"
    >
      {[0, 1, 2].map((key) => (
        <div
          key={key}
          className="flex animate-pulse flex-col overflow-hidden rounded-3xl border border-charcoal/10 bg-white/70"
        >
          <div className="aspect-[4/5] bg-charcoal/10" />
          <div className="flex flex-col gap-3 p-5">
            <div className="h-3 w-1/2 rounded-full bg-charcoal/10" />
            <div className="h-3 w-full rounded-full bg-charcoal/10" />
            <div className="h-3 w-3/4 rounded-full bg-charcoal/10" />
          </div>
        </div>
      ))}
    </div>
  );
}
