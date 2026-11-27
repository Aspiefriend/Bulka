function ProductCardSkeleton() {
  return (
    <div className="flex flex-col bg-surface border border-border rounded-lg overflow-hidden">
      <div className="aspect-square bg-gray-200 animate-pulse relative"></div>

      <div className="p-4 flex flex-col gap-2 flex-1">
        <div className="h-5 bg-gray-200 animate-pulse rounded w-3/4"></div>
        <div className="h-3 bg-gray-200 animate-pulse rounded w-full mt-1"></div>
        <div className="h-3 bg-gray-200 animate-pulse rounded w-2/3"></div>
      </div>

      <div className="flex items-center justify-between gap-3 px-4 pb-4 pt-3 border-t border-border">
        <div className="h-6 bg-gray-200 animate-pulse rounded w-16"></div>

        <div className="h-8 bg-gray-200 animate-pulse rounded w-24"></div>
      </div>
    </div>
  );
}

export default ProductCardSkeleton;
