import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, Truck, Package, LogOut, Menu, X, Settings, Receipt, Wallet, BarChart3, TrendingUp, LifeBuoy, Smartphone, ExternalLink, Sun, Moon, Monitor } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getTheme, toggleTheme } from '../../stores/themeStore';
import { APPLICATION_MOBILE } from '../../config/applications';
import { nomComplet } from '../../utils/libelles';

export interface PageMenu { icon: React.ElementType; label: string; path: string }
interface LayoutProps { children: React.ReactNode; pages?: PageMenu[] }

const MENU: PageMenu[] = [
    { icon: LayoutDashboard, label: 'Tableau de bord', path: '/dashboard' },
    { icon: Users, label: 'Livreurs', path: '/livreurs' },
    { icon: Truck, label: 'Véhicules', path: '/vehicules' },
    { icon: Package, label: 'Commandes', path: '/commandes' },
    { icon: Receipt, label: 'Dépenses', path: '/depenses' },
    { icon: Wallet, label: 'Versements', path: '/versements' },
    { icon: TrendingUp, label: 'Bilan', path: '/bilan' },
    { icon: BarChart3, label: 'Rapports', path: '/rapports' },
    { icon: LifeBuoy, label: 'Assistance', path: '/assistance' },
    { icon: Settings, label: 'Paramètres', path: '/parametres' },
];

const ligne = 'flex items-center gap-3 w-full px-5 py-2.5 border-l-2 transition-colors text-sm';

export const Layout: React.FC<LayoutProps> = ({ children, pages = [] }) => {
  // Les pages venues du site suivent le tableau de bord ; sans elles, le menu reste celui de l'application seule.
  const menu = [MENU[0], ...pages, ...MENU.slice(1)];
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setTheme] = useState(getTheme());

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');

  useEffect(() => {
    const page = menu.find((m) => isActive(m.path))?.label;
    document.title = page ? `${page} · Ma Coopérative` : 'Ma Coopérative · Trans ByGagoos';
  }, [location.pathname]);

  const ThemeIcon = theme === 'dark' ? Sun : theme === 'light' ? Moon : Monitor;
  const themeLabel = theme === 'dark' ? 'Mode clair' : theme === 'light' ? 'Mode système' : 'Mode sombre';

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-950 dark:text-gray-100 transition-colors duration-200">
      <aside className={`fixed top-0 left-0 z-40 w-64 h-screen bg-green-700 dark:bg-gray-900 text-white transition-transform duration-300 overflow-y-auto flex flex-col ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
        <div className="p-5 border-b border-green-600 dark:border-gray-700 flex-shrink-0">
          <Link to="/dashboard" className="flex items-center gap-3" onClick={() => setSidebarOpen(false)}>
            <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center">
              <span className="text-green-600 font-bold">C</span>
            </div>
            <div><h1 className="text-lg font-bold leading-tight">Ma Coop</h1><p className="text-green-100 dark:text-gray-400 text-xs">Trans ByGagoos</p></div>
          </Link>
        </div>
        <nav className="flex-1 mt-2 pb-4">
          {menu.map((item) => (
            <Link key={item.path} to={item.path} onClick={() => setSidebarOpen(false)}
              className={`${ligne} hover:bg-green-600 dark:hover:bg-gray-800 ${isActive(item.path) ? 'bg-green-600 dark:bg-gray-800 font-bold border-white' : 'border-transparent'}`}>
              <item.icon size={17} />{item.label}
            </Link>
          ))}
        </nav>
        <div className="flex-shrink-0 py-3 border-t border-green-600 dark:border-gray-700">
          <a href={APPLICATION_MOBILE} target="_blank" rel="noopener noreferrer" className={`${ligne} border-transparent hover:bg-green-600 dark:hover:bg-gray-800`}>
            <Smartphone size={17} /> Application mobile <ExternalLink size={12} className="ml-auto" />
          </a>
          <button onClick={() => setTheme(toggleTheme())} className={`${ligne} border-transparent hover:bg-green-600 dark:hover:bg-gray-800`}>
            <ThemeIcon size={17} /> {themeLabel}
          </button>
          <button onClick={() => { logout(); navigate('/login'); }} className={`${ligne} border-transparent hover:bg-red-600`}>
            <LogOut size={17} /> Déconnexion
          </button>
        </div>
      </aside>
      {sidebarOpen && <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />}
      <div className="lg:ml-64">
        <header className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-20">
          <div className="flex items-center justify-between px-4 lg:px-8 h-16">
            <button aria-label={sidebarOpen ? 'Fermer le menu' : 'Ouvrir le menu'} onClick={() => setSidebarOpen(!sidebarOpen)} className="lg:hidden p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg">{sidebarOpen ? <X size={20} /> : <Menu size={20} />}</button>
            <div className="flex items-center gap-3 ml-auto">
              <span className="text-right leading-tight">
                <span className="block text-sm font-medium">{nomComplet(user)}</span>
                <span className="block text-xs text-gray-500">Gérant de coopérative</span>
              </span>
              <div className="w-8 h-8 rounded-full bg-green-600 flex items-center justify-center text-white text-sm font-bold">{(user?.prenom || user?.nom || 'C').charAt(0).toUpperCase()}</div>
            </div>
          </div>
        </header>
        <main className="min-h-[calc(100vh-8rem)]">{children}</main>
        <footer className="text-center py-4 text-xs text-gray-500 border-t border-gray-200 dark:border-gray-700">© {new Date().getFullYear()} Trans ByGagoos · Ma Coop</footer>
      </div>
    </div>
  );
};
