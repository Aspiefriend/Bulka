import { useFavorites } from '../context/FavoritesContext';
import './FavoritesErrorBanner.css';
import { X } from 'lucide-react';

function FavoritesErrorBanner() {
  const { error, clearError } = useFavorites();

  if (!error) return null;

  return (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-200 flex items-center gap-4 px-4 py-3 bg-white border border-[#e0b4b4] border-l-4 border-l-[#c0392b] rounded-lg shadow-lg max-w-120 w-[calc(100%-40px)] text-sm text-text animate-[slideDown_0.3s_ease-out]">
      <span className="flex-1">{error}</span>
      <button
        className="flex items-center justify-center w-6 h-6 bg-transparent text-text-muted rounded hover:bg-bg hover:text-text transition-colors shrink-0 border-none cursor-pointer"
        type="button"
        onClick={clearError}
        aria-label="Закрыть"
      >
        <X size={16} />
      </button>
    </div>
  );
}

export default FavoritesErrorBanner;
