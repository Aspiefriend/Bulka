import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import './Hero.css';

function Hero() {
  return (
    <section className="bg-surface rounded-3xl p-15 mb-10 shadow-sm overflow-hidden">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
        <div className="flex flex-col gap-6">
          <h1 className="text-[56px] font-extrabold leading-[1.1] tracking-[-1.5px] text-text m-0">
            Утро начинается с Булка
          </h1>
          <p className="text-lg leading-relaxed text-text-muted max-w-120 m-0">
            Свежая выпечка, ароматный кофе и быстрая доставка. Попробуйте наши
            хиты, приготовленные с любовью каждое утро.
          </p>
          <div className="flex gap-4 mt-3">
            <Link
              to="/catalog"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-full text-base font-semibold bg-primary text-white transition-all hover:bg-primary-dark hover:-translate-y-0.5"
            >
              Выбрать выпечку
              <ArrowRight size={18} />
            </Link>
            <Link
              to="/bakeries"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-full text-base font-semibold bg-transparent text-text border border-border transition-all hover:bg-bg hover:border-text-muted"
            >
              Наши пекарни
            </Link>
          </div>
        </div>

        <div className="relative h-full min-h-100 flex justify-end">
          <div className="w-full max-w-125 h-full rounded-[20px] overflow-hidden bg-bg">
            <img
              src="/images/hero-bg.webp"
              alt="Свежий круассан"
              className="w-full h-full object-cover aspect-[4/3] transition-transform duration-500 ease-out hover:scale-105"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;
