import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Bus, CarTaxiFront, Menu, PackageSearch, Shirt, Users, UtensilsCrossed, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { APPLICATION_MOBILE } from '../config/applications';
import { getTheme, setTheme } from '../stores/themeStore';
import { useRestaurants } from './outils';

const MENU = [
  { to: '/trajets', label: 'Trajets', icon: Bus },
  { to: '/reserver', label: 'Taxi et colis', icon: CarTaxiFront },
  { to: '/transporteurs', label: 'Transporteurs', icon: Users },
  { to: '/atelier', label: 'Atelier', icon: Shirt },
  { to: '/suivi', label: 'Suivi', icon: PackageSearch },
];

/** L'en-tête passe du crème au vert forêt dès qu'on descend ; le filet du haut montre l'avancée dans la page. */
function useDefilement() {
  const [descendu, setDescendu] = useState(false);
  const filet = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const suivre = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      setDescendu(scrollY > 24);
      if (filet.current) filet.current.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
    };
    suivre();
    addEventListener('scroll', suivre, { passive: true });
    addEventListener('resize', suivre);
    return () => { removeEventListener('scroll', suivre); removeEventListener('resize', suivre); };
  }, []);
  return { descendu, filet };
}

const PIED = 'hover:text-white hover:underline underline-offset-4';

export function Site() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [ouvert, setOuvert] = useState(false);
  const { descendu, filet } = useDefilement();
  // L'entrée apparaît dès qu'un restaurant publie sa carte.
  const { data: restaurants = [] } = useRestaurants();
  const menu = restaurants.length ? [...MENU.slice(0, 3), { to: '/restaurant', label: restaurants.length > 1 ? 'Restaurants' : 'Restaurant', icon: UtensilsCrossed }, ...MENU.slice(3)] : MENU;

  // Le mode sombre est un réglage des espaces de gestion : le site public reste clair.
  useLayoutEffect(() => {
    document.documentElement.classList.remove('dark');
    return () => setTheme(getTheme());
  }, []);
  useEffect(() => setOuvert(false), [pathname]);

  const espace = user ? { to: '/dashboard', label: 'Mon espace' } : { to: '/login', label: 'Se connecter' };
  const nuit = descendu || ouvert;
  const lien = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-1.5 whitespace-nowrap transition-colors ${isActive ? (nuit ? 'text-taxi' : 'text-terre') : nuit ? 'text-white/85 hover:text-white' : 'text-slate-700 hover:text-terre'}`;

  return (
    <div className="flex min-h-screen flex-col bg-creme text-encre">
      <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded-lg focus:bg-white focus:p-3">Aller au contenu</a>
      <header className={`sticky top-0 z-30 border-b transition-colors duration-300 ${nuit ? 'fond-nuit border-white/10 bg-encre text-white' : 'border-slate-200 bg-creme'}`}>
        <div ref={filet} aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] origin-left scale-x-0 bg-terre" />
        <div className="largeur flex h-[4.5rem] items-center justify-between gap-5">
          <Link to="/" className="flex shrink-0 items-center gap-2.5">
            <img src="/assets/logo/b-trans.png" alt="" width={46} height={40} className="h-10 w-auto" />
            <span className="titre text-xl !font-medium">Trans <em>ByGagoos</em></span>
          </Link>
          <nav aria-label="Menu principal" className="hidden items-center gap-6 lg:flex xl:gap-7">
            {menu.map((m) => <NavLink key={m.to} to={m.to} className={lien}><m.icon size={17} strokeWidth={1.6} aria-hidden="true" className="hidden xl:block" />{m.label}</NavLink>)}
          </nav>
          <Link to={espace.to} className={`btn-site hidden px-5 py-2 lg:inline-flex ${nuit ? 'bg-white text-encre hover:bg-taxi' : 'bg-encre text-white hover:bg-encre-doux'}`}>{espace.label}</Link>
          <button type="button" aria-expanded={ouvert} aria-label={ouvert ? 'Fermer le menu' : 'Ouvrir le menu'} onClick={() => setOuvert(!ouvert)} className="-mr-2 rounded-full p-2 lg:hidden">
            {ouvert ? <X size={26} strokeWidth={1.7} /> : <Menu size={26} strokeWidth={1.7} />}
          </button>
        </div>
        {ouvert && (
          <nav aria-label="Menu principal" className="largeur max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-t border-white/10 pb-7 pt-3 lg:hidden">
            {menu.map((m) => <NavLink key={m.to} to={m.to} className={(e) => `${lien(e)} gap-3.5 border-b border-white/10 py-4 text-xl font-light`}><m.icon size={21} strokeWidth={1.5} aria-hidden="true" />{m.label}</NavLink>)}
            <Link to={espace.to} className="btn-or mt-6 w-full">{espace.label}</Link>
          </nav>
        )}
      </header>

      <main id="contenu" className="flex-1"><Outlet /></main>

      <footer className="fond-nuit bg-encre font-light text-white/75">
        <div className="largeur grid gap-10 py-16 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <img src="/assets/logo/b-trans.png" alt="" width={74} height={64} loading="lazy" className="h-16 w-auto" />
            <p className="titre mt-5 max-w-sm text-3xl">On vous conduit, on livre, <em>on imprime</em>.</p>
          </div>
          <div>
            <h2 className="surtitre">Voyageurs et clients</h2>
            <ul className="mt-4 space-y-2.5">
              <li><Link to="/trajets" className={PIED}>Réserver une place</Link></li>
              <li><Link to="/reserver" className={PIED}>Demander un taxi ou un envoi</Link></li>
              <li><Link to="/gare" className={PIED}>Panneau des départs</Link></li>
              <li><Link to="/suivi" className={PIED}>Suivre un dossier</Link></li>
              <li><Link to="/contact" className={PIED}>Nous écrire</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="surtitre">Partenaires et équipe</h2>
            <ul className="mt-4 space-y-2.5">
              <li><Link to={espace.to} className={PIED}>{user ? 'Mon espace' : 'Espace gérant et équipe'}</Link></li>
              <li><a href={APPLICATION_MOBILE} className={PIED}>Application chauffeur et livreur</a></li>
              <li><Link to="/register" className={PIED}>Inscrire ma structure</Link></li>
              <li><Link to="/confidentialite" className={PIED}>Vos données</Link></li>
            </ul>
          </div>
        </div>
        <div className="largeur"><p className="border-t border-white/15 py-6 text-sm">© {new Date().getFullYear()} ByGagoos, Madagascar</p></div>
      </footer>
    </div>
  );
}
