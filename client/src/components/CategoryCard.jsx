import { Link } from 'react-router-dom';
import {Croissant,Wheat,PieChart, Cake,Coffee,Package}  from 'lucide-react';
import './CategoryCard.css';

function getIcon(name) {
  if (!name) {
    return Package
  }

  const pascal = name
    .split('-')
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join('');
  const icons = {
    Croissant,
    Wheat,
    PieChart, 
    Cake,
    Coffee,
  }

  return icons[pascal] || icons.Package;
}

function CategoryCard({ category, isActive = false }) {
  const Icon = getIcon(category.icon);

  return (
    <Link
      to={`/catalog?category=${category.categoryId}`}
      className={`flex flex-col items-center justify-center gap-3 p-6 bg-surface border rounded-lg text-center transition-all min-h-30 hover:border-primary hover:-translate-y-0.5 hover:shadow-md ${
        isActive ? 'border-primary bg-primary-light' : 'border-border'
      }`}
    >
      <div
        className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${
          isActive ? 'bg-primary text-white' : 'bg-primary-light text-primary'
        }`}
      >
        <Icon size={28} strokeWidth={1.5} />
      </div>

      <h3 className="text-sm font-medium text-text m-0">{category.name}</h3>
    </Link>
  );
}

export default CategoryCard;
