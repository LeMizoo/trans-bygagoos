import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, Truck, Package, LogOut, Menu, X, Settings, Receipt, Wallet, BarChart3, Sun, Moon, Monitor, TrendingUp } from 'lucide-react';

import { useAuth } from '../../context/AuthContext';

interface LayoutProps { children: React.ReactNode; }

function getStoredTheme() { return (localStorage.getItem('theme') as 'light' | 'dark' | 'system') || 'system'; }
function applyTheme(theme: string) {
  if (theme === 'dark') document.documentElement.classList.add('dark');
  else if (theme === 'light') document.documentElement.classList.remove('dark');
  else {
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setThemeState] = useState(getStoredTheme());

  useEffect(() => { applyTheme(theme); }, [theme]);

  const cycleTheme = () => {
    const next = theme === 'dark' ? 'light' : theme === 'light' ? 'system' : 'dark';
    localStorage.setItem('theme', next);
    applyTheme(next);
    setThemeState(next);
  };

  const menuStructure = [
    { icon: LayoutDashboard, label: 'Tableau de bord', path: '/dashboard' },
    { icon: Users, label: 'Livreurs', path: '/livreurs' },
    { icon: Truck, label: 'Véhicules', path: '/vehicules' },
    { icon: Package, label: 'Commandes', path: '/commandes' },
    { icon: Receipt, label: 'Dépenses', path: '/depenses' },
    { icon: Wallet, label: 'Versements', path: '/versements' },
    { icon: TrendingUp, label: 'Bilan', path: '/bilan' },
    { icon: BarChart3, label: 'Rapports', path: '/rapports' },
    { icon: Settings, label: 'Paramètres', path: '/parametres' },
  ];

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  const ThemeIcon = theme === 'dark' ? Sun : theme === 'light' ? Moon : Monitor;
  const themeLabel = theme === 'dark' ? 'Mode clair' : theme === 'light' ? 'Mode système' : 'Mode sombre';

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-950 dark:text-gray-100 transition-colors duration-200">
      <aside className={`fixed top-0 left-0 z-40 w-64 h-screen bg-green-600 dark:bg-gray-900 text-white transition-transform duration-300 overflow-y-auto flex flex-col ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
        <div className="p-5 border-b border-green-500 dark:border-gray-700">
          <Link to="/dashboard" className="flex items-center gap-3" onClick={() => setSidebarOpen(false)}>
            <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center">
              <span className="text-green-600 font-bold">C</span>
            </div>
            <div><h1 className="text-lg font-bold">Ma Coop</h1><p className="text-green-200 text-xs">Gérant Coop</p></div>
          </Link>
        </div>
        <nav className="flex-1 mt-2 pb-4">
          {menuStructure.map((item) => (
            <Link key={item.path} to={item.path} onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-5 py-2.5 hover:bg-green-500 dark:hover:bg-gray-800 transition-colors text-sm ${isActive(item.path) ? 'bg-green-500 dark:bg-gray-800 font-bold border-l-2 border-l-white' : ''}`}>
              <item.icon size={17} />{item.label}
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-green-500 dark:border-gray-700 space-y-2">
          <button onClick={cycleTheme} className="flex items-center gap-2 w-full px-3 py-2 rounded-lg hover:bg-green-500 dark:hover:bg-gray-800 text-xs transition-colors">
            <ThemeIcon size={16} /> {themeLabel}
          </button>
          <button onClick={() => { logout(); navigate('/login'); }}
            className="flex items-center gap-2 w-full px-3 py-2 rounded-lg hover:bg-red-500 transition-colors text-xs">
            <LogOut size={16} /> Déconnexion
          </button>
        </div>
      </aside>
      {sidebarOpen && <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />}
      <div className="lg:ml-64">
        <header className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-20">
          <div className="flex items-center justify-between px-4 lg:px-8 h-16">
            <button aria-label="Menu" onClick={() => setSidebarOpen(!sidebarOpen)} className="lg:hidden p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg">{sidebarOpen ? <X size={20} /> : <Menu size={20} />}</button>
            <div className="flex items-center gap-2 ml-auto">
              <span className="text-sm text-gray-500">{[user?.prenom, user?.nom].filter(Boolean).join(' ') || 'Gérant Coop'}</span>
              <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center text-white text-sm font-bold">{(user?.prenom || user?.nom || 'C').charAt(0)}</div>
            </div>
          </div>
        </header>
        <main className="p-4 lg:p-8 min-h-[calc(100vh-8rem)]">{children}</main>
        <footer className="text-center py-4 text-xs text-gray-400 border-t">© {new Date().getFullYear()} Trans ByGagoos · Coop</footer>
      </div>
    </div>
  );
};
