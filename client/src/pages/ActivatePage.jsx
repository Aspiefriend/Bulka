import './ActivatePage.css';

function ActivatePage() {
  return (
    <>
      <title>Активация - Булка</title>
      <meta name="robots" content="noindex" />
      <div className="flex items-center justify-center min-h-[60vh] p-5">
        <div className="card max-w-105 w-full p-10 text-center">
          <h1 className="text-2xl font-bold mb-4 text-text">Готово!</h1>

          <p className="text-base text-[#2e7d32] font-medium mb-6">
            Если вы перешли по ссылке FireBase, ваш запрос успешно выполнен.
          </p>
        </div>
      </div>
    </>
  );
}

export default ActivatePage;
