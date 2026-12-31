import { useEffect, useLayoutEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { APPLICATION_MOBILE } from '../config/applications';
import { getTheme, setTheme } from '../stores/themeStore';
import { useRestaurants } from './outils';

const MENU = [
  { to: '/trajets', label: 'Trajets' },
  { to: '/reserver', label: 'Taxi et colis' },
  { to: '/transporteurs', label: 'Transporteurs' },
  { to: '/atelier', label: 'Atelier' },
  { to: '/suivi', label: 'Suivi' },
];

export function Site() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [ouvert, setOuvert] = useState(false);
  // L'entrée apparaît dès qu'un restaurant publie sa carte.
  const { data: restaurants = [] } = useRestaurants();
  const menu = restaurants.length ? [...MENU.slice(0, 3), { to: '/restaurant', label: restaurants.length > 1 ? 'Restaurants' : 'Restaurant' }, ...MENU.slice(3)] : MENU;

  // Le mode sombre est un réglage des espaces de gestion : le site public reste clair.
  useLayoutEffect(() => {
    document.documentElement.classList.remove('dark');
    return () => setTheme(getTheme());
  }, []);
  useEffect(() => setOuvert(false), [pathname]);

  const espace = user ? { to: '/dashboard', label: 'Mon espace' } : { to: '/login', label: 'Se connecter' };
  const lien = ({ isActive }: { isActive: boolean }) =>
    `font-semibold underline-offset-8 decoration-4 hover:underline ${isActive ? 'underline decoration-taxi' : 'decoration-slate-300'}`;

  return (
    <div className="flex min-h-screen flex-col bg-white text-encre">
      <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded-lg focus:bg-white focus:p-3">Aller au contenu</a>
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="largeur flex h-16 items-center justify-between gap-6">
          <Link to="/" className="flex items-center gap-2.5">
            <img src="/assets/logo/b-trans.png" alt="" width={46} height={40} className="h-10 w-auto" />
            <span className="titre text-lg">Trans ByGagoos</span>
          </Link>
          <nav aria-label="Menu principal" className="hidden items-center gap-7 lg:flex">
            {menu.map((m) => <NavLink key={m.to} to={m.to} className={lien}>{m.label}</NavLink>)}
            <Link to={espace.to} className="btn-sombre px-4 py-2">{espace.label}</Link>
          </nav>
          <button type="button" aria-expanded={ouvert} aria-label={ouvert ? 'Fermer le menu' : 'Ouvrir le menu'} onClick={() => setOuvert(!ouvert)} className="-mr-2 rounded-lg p-2 lg:hidden">
            {ouvert ? <X size={26} /> : <Menu size={26} />}
          </button>
        </div>
        {ouvert && (
          <nav aria-label="Menu principal" className="largeur border-t border-slate-200 pb-5 pt-2 lg:hidden">
            {menu.map((m) => <NavLink key={m.to} to={m.to} className={(e) => `block py-3 text-lg ${lien(e)}`}>{m.label}</NavLink>)}
            <Link to={espace.to} className="btn-sombre mt-3 w-full">{espace.label}</Link>
          </nav>
        )}
      </header>

      <main id="contenu" className="flex-1"><Outlet /></main>

      <footer className="bg-encre text-slate-300">
        <div className="damier" aria-hidden="true" />
        <div className="largeur grid gap-8 py-12 sm:grid-cols-3">
          <div>
            <p className="titre text-xl !text-white">Trans ByGagoos</p>
            <p className="mt-2 max-w-xs">Transport, livraison et sérigraphie à Madagascar.</p>
          </div>
          <ul className="space-y-2">
            <li><Link to="/trajets" className="hover:text-white hover:underline">Réserver une place</Link></li>
            <li><Link to="/reserver" className="hover:text-white hover:underline">Demander un taxi ou un envoi</Link></li>
            <li><Link to="/gare" className="hover:text-white hover:underline">Panneau des départs</Link></li>
            <li><Link to="/suivi" className="hover:text-white hover:underline">Suivre un dossier</Link></li>
            <li><Link to="/contact" className="hover:text-white hover:underline">Nous écrire</Link></li>
          </ul>
          <ul className="space-y-2">
            <li><Link to={espace.to} className="hover:text-white hover:underline">{user ? 'Mon espace' : 'Espace gérant et équipe'}</Link></li>
            <li><a href={APPLICATION_MOBILE} className="hover:text-white hover:underline">Application chauffeur et livreur</a></li>
            <li><Link to="/register" className="hover:text-white hover:underline">Inscrire ma structure</Link></li>
            <li><Link to="/confidentialite" className="hover:text-white hover:underline">Vos données</Link></li>
          </ul>
        </div>
        <p className="largeur border-t border-white/15 py-5 text-sm">© {new Date().getFullYear()} ByGagoos</p>
      </footer>
    </div>
  );
}
