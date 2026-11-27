function OrderSkeleton() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-8 flex flex-col gap-6">
      <span className="skeleton-line w-24 h-5" />

      <h1 className="text-3xl font-bold tracking-tight m-0">
        <span className="skeleton-line w-52 h-9" />
      </h1>

      <div className="flex items-center gap-4 flex-wrap">
        <span className="skeleton-line w-40 h-5" />
        <span className="skeleton-line w-20 h-6 rounded-full" />
      </div>

      <section className="card flex flex-col gap-2">
        <span className="skeleton-line w-44 h-5" />
        <span className="skeleton-line w-3/4 h-5" />
      </section>

      <section className="card flex flex-col gap-2">
        <span className="skeleton-line w-36 h-5" />
        <span className="skeleton-line w-48 h-5" />
      </section>

      <section className="card flex flex-col gap-2">
        <span className="skeleton-line w-44 h-5" />
        {[1, 2, 3].map((i) => (
          <span key={i} className="skeleton-line w-full h-8" />
        ))}
        <div className="flex justify-between items-baseline pt-3 mt-2 border-t-2 border-border">
          <span className="skeleton-line w-16 h-5" />
          <span className="skeleton-line w-24 h-7" />
        </div>
      </section>

      <span className="skeleton-line w-56 h-10 rounded-md" />
    </div>
  );
}
export default OrderSkeleton;
