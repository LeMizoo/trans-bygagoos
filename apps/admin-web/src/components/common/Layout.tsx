import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Building2, Package, LogOut, Menu, X, Bike, Bell, Sun, Moon, Monitor,
  Settings, CreditCard, ChevronDown, ChevronRight, Wrench, ScrollText, ExternalLink,
  Users, ShoppingCart, MapPin, Receipt, Wallet, BarChart3, TrendingUp,
  Smartphone, UserCog, LifeBuoy, List, Inbox, CalendarClock, Mail, Palette, Globe, Image, FileText, UtensilsCrossed, BookOpen, Tv, Armchair, Boxes
} from 'lucide-react';
import { accueilDe, estEquipe, useAuth } from '../../context/AuthContext';
import { getTheme, toggleTheme } from '../../stores/themeStore';
import { APPLICATION_MOBILE } from '../../config/applications';

const applications = [
  { label: 'Voir le site', icon: Globe, url: '/', survol: 'hover:bg-indigo-100 dark:hover:bg-indigo-900/30 hover:text-indigo-700' },
  { label: 'Panneau de la gare', icon: Tv, url: '/gare', survol: 'hover:bg-indigo-100 dark:hover:bg-indigo-900/30 hover:text-indigo-700' },
  { label: 'Application mobile', icon: Smartphone, url: APPLICATION_MOBILE, survol: 'hover:bg-indigo-100 dark:hover:bg-indigo-900/30 hover:text-indigo-700' },
];

const MENU_ATELIER = [
  { label: 'Vue d\'ensemble', path: '/gestion-atelier', icon: Palette },
  { label: 'Devis demandés', path: '/gestion-atelier/devis', icon: FileText },
  { label: 'Commandes', path: '/gestion-atelier/commandes', icon: ShoppingCart },
  { label: 'Clients', path: '/gestion-atelier/clients', icon: Users },
  { label: 'Créations', path: '/gestion-atelier/creations', icon: Image },
];

const MENU_RESTAURANT = [
  { label: 'Commandes', path: '/gestion-restaurant/commandes', icon: UtensilsCrossed },
  { label: 'Carte', path: '/gestion-restaurant/carte', icon: BookOpen },
  { label: 'Salle', path: '/gestion-restaurant/salle', icon: Armchair },
  { label: 'Stock', path: '/gestion-restaurant/stock', icon: Boxes },
  { label: 'Page publique', path: '/gestion-restaurant/fiche', icon: Globe },
];

interface LayoutProps { children: React.ReactNode; }

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [expanded, setExpanded] = useState<string[]>(['CLIENTS', 'RESTAURANT', 'ATELIER', 'OPERATIONS']);
  const [theme, setThemeState] = useState<'light' | 'dark' | 'system'>(getTheme());

  const handleThemeToggle = () => {
    const newTheme = toggleTheme();
    setThemeState(newTheme);
  };

  const toggleExpand = (key: string) => {
    setExpanded(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]);
  };

  const isActive = (path: string) => {
    if (path.includes('?')) return location.pathname + location.search === path;
    // Les variantes « ?type=… » ont leur propre entrée de menu.
    if (location.pathname === path) return !new URLSearchParams(location.search).has('type');
    // La vue d'ensemble de l'atelier ne s'allume pas sur ses sous-pages.
    return path !== '/gestion-atelier' && location.pathname.startsWith(path + '/');
  };

  const equipe = estEquipe(user?.role || '');
  const restaurant = user?.role === 'GERANT_RESTAURANT';
  const menuStructure: any[] = !equipe ? (restaurant ? MENU_RESTAURANT : MENU_ATELIER) : [
    { icon: LayoutDashboard, label: 'Tableau de bord', path: '/dashboard' },
    { icon: UserCog, label: 'Utilisateurs', path: '/utilisateurs' },
    {
      key: 'CLIENTS', icon: Inbox, label: 'Clients du site', children: [
        { label: 'Demandes', path: '/demandes', icon: Inbox },
        { label: 'Départs', path: '/departs', icon: CalendarClock },
        { label: 'Messages', path: '/messages', icon: Mail },
      ]
    },
    { key: 'RESTAURANT', icon: UtensilsCrossed, label: 'Restaurants', children: [{ label: 'Liste des restaurants', path: '/restaurants', icon: List }, ...MENU_RESTAURANT] },
    { key: 'ATELIER', icon: Palette, label: 'Atelier', children: MENU_ATELIER },
    {
      key: 'FLOTTES', icon: Bike, label: 'Flottes', children: [
        { label: 'Liste des flottes', path: '/flottes', icon: List },
        { label: 'Abonnements', path: '/abonnements?type=FLOTTE', icon: CreditCard },
        { label: 'Paramètres', path: '/parametres?type=FLOTTE', icon: Settings },
      ]
    },
    {
      key: 'COOPS', icon: Package, label: 'Coops', children: [
        { label: 'Liste des coops', path: '/coops', icon: List },
        { label: 'Abonnements', path: '/abonnements?type=COOP', icon: CreditCard },
        { label: 'Paramètres', path: '/parametres?type=COOP', icon: Settings },
      ]
    },
    {
      key: 'OPERATIONS', icon: Wrench, label: 'Opérations', children: [
        { label: 'Chauffeurs', path: '/chauffeurs', icon: Users },
        { label: 'Livreurs', path: '/livreurs', icon: Users },
        { label: 'Véhicules', path: '/vehicules', icon: Bike },
        { label: 'Entretien', path: '/entretiens', icon: Wrench },
        { label: 'Commandes', path: '/commandes', icon: ShoppingCart },
        { label: 'Courses', path: '/courses', icon: MapPin },
      ]
    },
    {
      key: 'FINANCES', icon: Wallet, label: 'Finances', children: [
        { label: 'Dépenses', path: '/depenses', icon: Receipt },
        { label: 'Versements', path: '/versements', icon: Wallet },
        { label: 'Bilan', path: '/bilan', icon: TrendingUp },
      ]
    },
    { icon: ScrollText, label: 'Journal d\'activité', path: '/logs' },
    { icon: BarChart3, label: 'Rapports', path: '/rapports' },
    { icon: LifeBuoy, label: 'Assistance', path: '/assistance' },
    { icon: Settings, label: 'Paramètres généraux', path: '/parametres' },
  ];

  // Titre de l'onglet du navigateur selon la page ouverte.
  useEffect(() => {
    const entrees = menuStructure.flatMap((m: any) => m.children?.map((e: any) => ({ ...e, label: e.path.includes('?') ? `${e.label} ${m.label}` : e.label })) ?? [m]);
    const titre = location.pathname === '/notifications' ? 'Notifications' : entrees.find((e: any) => isActive(e.path))?.label;
    document.title = titre ? `${titre} · Trans ByGagoos` : 'Trans ByGagoos';
  }, [location.pathname, location.search]);

  const roles: Record<string, string> = { SUPER_ADMIN: 'Super administrateur', ADMIN: 'Administrateur', SUPPORT: 'Support', GERANT_ATELIER: "Responsable de l'atelier", GERANT_RESTAURANT: 'Gérant de restaurant' };
  const ThemeIcon = theme === 'dark' ? Sun : theme === 'light' ? Moon : Monitor;
  const themeLabel = theme === 'dark' ? 'Mode clair' : theme === 'light' ? 'Mode système' : 'Mode sombre';

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-950 dark:text-gray-100 transition-colors duration-200">
      <aside className={`fixed top-0 left-0 z-40 w-64 h-screen bg-indigo-700 dark:bg-gray-900 text-white transition-transform duration-300 overflow-y-auto sidebar-scroll flex flex-col ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
        <div className="p-5 border-b border-indigo-600 dark:border-gray-700 flex-shrink-0">
          <Link to={accueilDe(user?.role || '')} className="flex items-center gap-3" onClick={() => setSidebarOpen(false)}>
            <img src="/assets/logo/b-trans.png" alt="Trans ByGagoos" className="w-10 h-10 object-contain rounded-lg" />
            <div>
              <h1 className="text-lg font-bold leading-tight">Trans ByGagoos</h1>
              <p className="text-indigo-200 dark:text-gray-400 text-xs">{equipe ? 'Administration' : restaurant ? 'Restaurant' : 'Atelier'}</p>
            </div>
          </Link>
        </div>
        <nav className="flex-1 mt-2 pb-4">
          {menuStructure.map((item: any) => {
            if (item.children) {
              const isExpanded = expanded.includes(item.key);
              const hasActiveChild = item.children.some((child: any) => isActive(child.path));
              return (
                <div key={item.key}>
                  <button onClick={() => toggleExpand(item.key)}
                    className={`w-full flex items-center justify-between px-5 py-2.5 border-l-2 border-transparent hover:bg-indigo-600 dark:hover:bg-gray-800 transition-colors text-sm ${hasActiveChild ? 'bg-indigo-600/50 dark:bg-gray-800/50' : ''}`}>
                    <span className="flex items-center gap-3"><item.icon size={17} />{item.label}</span>
                    {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </button>
                  {isExpanded && (
                    <div className="bg-indigo-800/30 dark:bg-gray-800/30 py-1">
                      {item.children.map((child: any) => (
                        <Link key={child.path} to={child.path} onClick={() => setSidebarOpen(false)}
                          className={`flex items-center gap-3 pl-12 pr-5 py-2 text-xs border-l-2 hover:bg-indigo-600 dark:hover:bg-gray-800 transition-colors ${isActive(child.path) ? 'bg-indigo-600 dark:bg-gray-800 font-bold border-white' : 'border-transparent'}`}>
                          {child.icon && <child.icon size={13} />}{child.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            }
            return (
              <Link key={item.path} to={item.path} onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-5 py-2.5 border-l-2 hover:bg-indigo-600 dark:hover:bg-gray-800 transition-colors text-sm ${isActive(item.path) ? 'bg-indigo-600 dark:bg-gray-800 font-bold border-white' : 'border-transparent'}`}>
                <item.icon size={17} />{item.label}
              </Link>
            );
          })}
          <div className="sm:hidden mt-2 pt-2 border-t border-indigo-600 dark:border-gray-700">
            {applications.map((app) => (
              <a key={app.url} href={app.url} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-3 px-5 py-2.5 border-l-2 border-transparent hover:bg-indigo-600 dark:hover:bg-gray-800 transition-colors text-sm">
                <app.icon size={17} />{app.label}<ExternalLink size={12} className="ml-auto" />
              </a>
            ))}
          </div>
        </nav>
        <div className="flex-shrink-0 py-3 border-t border-indigo-600 dark:border-gray-700 bg-indigo-700 dark:bg-gray-900">
          <button onClick={handleThemeToggle} className="flex items-center gap-3 w-full px-5 py-2.5 border-l-2 border-transparent hover:bg-indigo-600 dark:hover:bg-gray-800 text-sm transition-colors">
            <ThemeIcon size={17} /> {themeLabel}
          </button>
          <button onClick={() => { logout(); navigate('/login'); }} className="flex items-center gap-3 w-full px-5 py-2.5 border-l-2 border-transparent hover:bg-red-600 transition-colors text-sm">
            <LogOut size={17} /> Déconnexion
          </button>
        </div>
      </aside>
      {sidebarOpen && <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />}
      <div className="lg:ml-64">
        <header className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-20 transition-colors duration-200">
          <div className="flex items-center justify-between px-4 lg:px-8 h-16">
            <div className="flex items-center gap-1">
              <button onClick={() => setSidebarOpen(!sidebarOpen)} aria-label={sidebarOpen ? 'Fermer le menu' : 'Ouvrir le menu'} className="lg:hidden p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg mr-2">{sidebarOpen ? <X size={20} /> : <Menu size={20} />}</button>
              <span className="hidden sm:flex items-center gap-1 text-xs font-medium">
                                {applications.map((app) => (
                  <a key={app.url} href={app.url} target="_blank" rel="noopener noreferrer" className={`px-3 py-1.5 text-gray-500 dark:text-gray-400 rounded-lg transition-colors flex items-center gap-1 ${app.survol}`}>{app.label} <ExternalLink size={10} /></a>
                ))}
              </span>
            </div>
            <div className="flex items-center gap-3">
              {equipe && <Link to="/notifications" aria-label="Notifications" className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg relative"><Bell size={18} /></Link>}
              <div className="flex items-center gap-2">
                <span className="hidden sm:block text-right leading-tight">
                  <span className="block text-sm font-medium">{[user?.prenom, user?.nom].filter(Boolean).join(' ')}</span>
                  <span className="block text-xs text-gray-500">{roles[user?.role || ''] || ''}</span>
                </span>
                <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-white text-sm font-bold">{user?.nom?.charAt(0) || 'A'}</div>
              </div>
            </div>
          </div>
        </header>
        <main className="min-h-[calc(100vh-8rem)]">{children}</main>
        <footer className="text-center py-4 text-xs text-gray-400 border-t border-gray-200 dark:border-gray-700">
          <img src="/assets/logo/b-trans.png" alt="ByGagoos" className="w-4 h-4 object-contain inline rounded mr-1" /> 
          © {new Date().getFullYear()} Trans ByGagoos · Tous droits réservés
        </footer>
      </div>
    </div>
  );
};
