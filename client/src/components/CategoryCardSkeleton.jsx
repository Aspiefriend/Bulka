function CategoryCardSkeleton() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 p-6 bg-surface border border-border rounded-lg text-center min-h-30 w-30">
      <div className="w-14 h-14 rounded-full bg-gray-200 animate-pulse" />
      <div className="h-3 w-12 bg-gray-200 animate-pulse rounded" />
    </div>
  );
}

export default CategoryCardSkeleton;
