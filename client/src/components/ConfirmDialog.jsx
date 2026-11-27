import './ConfirmDialog.css';

function ConfirmDialog({ open, title, message, onConfirm, onCancel, loading }) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 bg-black/40 flex items-center justify-center z-1000 p-5"
      onClick={onCancel}
    >
      <div
        className="bg-surface rounded-lg p-6 max-w-100 w-full shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-lg font-semibold m-0 mb-2 text-text">{title}</h3>
        <p className="text-[15px] text-text-muted m-0 mb-5 leading-relaxed">
          {message}
        </p>

        <div className="flex gap-3 justify-end">
          <button
            type="button"
            className="btn btn-md btn-outline"
            onClick={onCancel}
            disabled={loading}
          >
            Отмена
          </button>
          <button
            type="button"
            className="btn btn-md btn-danger"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Отменяем...' : 'Да, отменить'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDialog;
