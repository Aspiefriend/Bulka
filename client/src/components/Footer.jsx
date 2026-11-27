import './Footer.css';
import { Link } from 'react-router-dom';
import { MapPin, Mail, Phone } from 'lucide-react';

function Footer() {
  return (
    <footer className="bg-surface border-t border-border py-10 mt-auto">
      <div className="max-w-300 mx-auto px-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          <div>
            <h3 className="text-xl font-bold text-text mb-4">Булка</h3>
            <p className="text-sm text-text-muted leading-relaxed">
              Свежая выпечка, ароматный кофе и быстрая доставка. Готовим с
              любовью каждое утро.
            </p>
          </div>

          <div>
            <h4 className="text-[15px] font-semibold text-text mb-4">Меню</h4>
            <ul className="flex flex-col gap-2 text-sm text-text-muted">
              <li>
                <Link
                  to="/catalog"
                  className="hover:text-primary transition-colors"
                >
                  Каталог
                </Link>
              </li>
              <li>
                <Link
                  to="/bakeries"
                  className="hover:text-primary transition-colors"
                >
                  Наши пекарни
                </Link>
              </li>
              <li>
                <Link
                  to="/favorites"
                  className="hover:text-primary transition-colors"
                >
                  Избранное
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-[15px] font-semibold text-text mb-4">
              Контакты
            </h4>
            <ul className="flex flex-col gap-3 text-sm text-text-muted">
              <li className="flex items-center gap-2">
                <MapPin size={16} className="text-primary shrink-0" />
                <span>г. Новосибирск, ул. Ленина, 5</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone size={16} className="text-primary shrink-0" />
                <a
                  href="tel:+79999999999"
                  className="hover:text-primary transition-colors"
                >
                  +7 (999) 999-99-99
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Mail size={16} className="text-primary shrink-0" />
                <a
                  href="mailto:hello@bulka.ru"
                  className="hover:text-primary transition-colors"
                >
                  bulkawebcorporation@gmail.com
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="pt-6 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-text-muted">
          <p>© 2026 Булка. Все права защищены.</p>
          <p className="text-xs text-text-muted/70">Учебный проект</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
