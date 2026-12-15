import { Container } from './sections';

export function GridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i}>
          <div className="shimmer aspect-[3/4] rounded-xl" />
          <div className="shimmer mt-2.5 h-2.5 w-1/3 rounded" />
          <div className="shimmer mt-2 h-3 w-4/5 rounded" />
          <div className="shimmer mt-2 h-3.5 w-1/4 rounded" />
        </div>
      ))}
    </div>
  );
}

export function ListingPageSkeleton() {
  return (
    <Container className="pt-5" aria-busy="true">
      <span className="sr-only">Loading</span>
      <div className="shimmer h-3 w-32 rounded" />
      <div className="shimmer mt-3 h-8 w-48 rounded" />
      <div className="mt-5 flex justify-between">
        <div className="shimmer h-4 w-16 rounded" />
        <div className="flex gap-2">
          <div className="shimmer h-9 w-20 rounded-lg" />
          <div className="shimmer h-9 w-20 rounded-lg" />
        </div>
      </div>
      <div className="mt-5">
        <GridSkeleton />
      </div>
    </Container>
  );
}

export function ProductPageSkeleton() {
  return (
    <Container className="px-0 sm:px-6 lg:grid lg:grid-cols-2 lg:gap-12 lg:px-8 lg:pt-10" aria-busy="true">
      <span className="sr-only">Loading</span>
      <div className="shimmer aspect-[3/4] sm:rounded-2xl" />
      <div className="space-y-3 px-4 pt-5 sm:px-0">
        <div className="shimmer h-3 w-28 rounded" />
        <div className="shimmer h-7 w-3/4 rounded" />
        <div className="shimmer h-8 w-32 rounded" />
        <div className="flex gap-2 pt-4">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="shimmer h-11 w-12 rounded-xl" />
          ))}
        </div>
        <div className="shimmer mt-4 h-12 w-full rounded-xl" />
      </div>
    </Container>
  );
}
