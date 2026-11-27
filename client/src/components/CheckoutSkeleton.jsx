function CheckoutSkeleton() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold tracking-tight mb-6">
        Оформление заказа
      </h1>

      <div className="flex flex-col gap-6">
        <section className="flex flex-col gap-3">
          <span className="skeleton-line w-44 h-6" />
          <span className="skeleton-line w-56 h-10 rounded-lg" />
          <span className="skeleton-line w-64 h-10 rounded-lg" />
          <span className="skeleton-line w-72 h-12 rounded-lg mt-2" />
        </section>

        <section className="flex flex-col gap-3">
          <span className="skeleton-line w-40 h-6" />
          <span className="skeleton-line w-56 h-10 rounded-lg" />
          <span className="skeleton-line w-64 h-10 rounded-lg" />
          <span className="skeleton-line w-60 h-10 rounded-lg" />
        </section>

        <section className="flex flex-col gap-3">
          <span className="skeleton-line w-60 h-6" />
          <span className="skeleton-line w-full h-20 rounded-lg" />
        </section>

        <div className="flex items-baseline justify-between py-4 border-t border-border">
          <span className="skeleton-line w-14 h-5" />
          <span className="skeleton-line w-24 h-7" />
        </div>

        <span className="skeleton-line w-full h-12 rounded-md" />
      </div>
    </div>
  );
}
export default CheckoutSkeleton;
