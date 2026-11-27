import { Link } from 'react-router-dom';

function CartSkeleton() {
  return (
    <>
      <title>Загрузка — Булка</title>
      <meta name="robots" content="noindex" />
      <div className="flex flex-col gap-6">
        <h1 className="text-3xl font-bold tracking-tight">Корзина</h1>

        <ul className="flex flex-col gap-3">
          {[...Array(5)].map((_, i) => (
            <li
              key={i}
              className="grid grid-cols-[80px_1fr_auto] md:grid-cols-[80px_1fr_100px_140px_100px_40px] gap-4 md:gap-5 items-center p-4 bg-surface border border-border rounded-lg animate-pulse"
            >
              <div className="w-20 h-20 rounded-md bg-gray-200 shrink-0" />

              <div className="h-5 bg-gray-200 rounded w-3/4 col-span-2 md:col-span-1" />

              <div className="h-4 bg-gray-200 rounded w-16 hidden md:block" />

              <div className="w-[104px] h-10 bg-gray-200 rounded-lg w-fit" />

              <div className="h-5 bg-gray-200 rounded w-20 hidden md:block" />

              <div className="w-8 h-8 bg-gray-200 rounded-md justify-self-end" />
            </li>
          ))}
        </ul>

        <div className="flex flex-col md:flex-row items-center justify-between gap-6 p-5 md:p-6 bg-surface border border-border rounded-lg animate-pulse">
          <div className="flex items-baseline gap-3">
            <div className="h-5 bg-gray-200 rounded w-16" />
            <div className="h-7 bg-gray-200 rounded w-24" />
          </div>
          <div className="h-12 bg-gray-200 rounded-lg w-full md:w-48" />
        </div>
      </div>
    </>
  );
}

export default CartSkeleton;
