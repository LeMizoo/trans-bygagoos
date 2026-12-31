import React, { useState, useEffect, useCallback } from 'react';
import { Building2, Users, Bike, Package, DollarSign, AlertTriangle, ShoppingCart, Bell, Clock, Activity, TrendingUp, TrendingDown, MessageSquare, LogIn, Wifi, WifiOff, RefreshCw, MapPin } from 'lucide-react';
import { api } from '../../api/client';

export const DashboardPage = () => {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [apiStatus, setApiStatus] = useState<'online' | 'offline'>('online');
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  const fetchDashboard = useCallback(async () => {
    try {
      const [dashboardRes, logsRes, pointagesRes] = await Promise.all([
        api.get('/rapports/dashboard'),
        api.get('/logs/recent?limit=10'),
        api.get('/pointages/today'),
      ]);
      setStats({ ...dashboardRes.data, recentActivities: logsRes.data || [], lastPointages: pointagesRes.data || [] });
      setApiStatus('online');
      setLastRefresh(new Date());
    } catch (err) {
      setApiStatus('offline');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
    const interval = setInterval(fetchDashboard, 30000);
    return () => clearInterval(interval);
  }, [fetchDashboard]);

  if (loading) return <div className="flex items-center justify-center h-96"><div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-600 mx-auto mb-4"></div></div>;
  if (!stats) return <div className="flex items-center justify-center h-96"><AlertTriangle size={48} className="mx-auto text-red-500 mb-4" /><button onClick={fetchDashboard} className="px-4 py-2 bg-indigo-600 text-white rounded-lg">Réessayer</button></div>;

  const formatAr = (val: number) => `${(val || 0).toLocaleString()} Ar`;
  const r = stats.ressources || {};
  const a = stats.activite || {};
  const f = stats.finances || {};
  const s = stats.support || {};

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm border border-l-4 border-l-indigo-500">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Tableau de bord</h2>
          <p className="text-gray-500 text-sm mt-1">{new Date().toLocaleDateString('fr', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold ${apiStatus === 'online' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
            {apiStatus === 'online' ? <Wifi size={14} /> : <WifiOff size={14} />} API {apiStatus}
          </div>
          <button onClick={fetchDashboard} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><RefreshCw size={18} /></button>
          <span className="text-xs text-gray-400">Mis à jour à {lastRefresh.toLocaleTimeString('fr', { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { label: "Revenus aujourd'hui", value: formatAr(f.revenusCoursesToday), icon: DollarSign, color: 'from-green-500 to-emerald-600' },
          { label: "Courses aujourd'hui", value: a.coursesToday || 0, icon: ShoppingCart, color: 'from-blue-500 to-cyan-600' },
          { label: 'Chauffeurs', value: r.chauffeurs || 0, sub: `${r.livreurs || 0} livreurs`, icon: Users, color: 'from-orange-500 to-amber-600' },
          { label: 'Flottes & Coops', value: `${r.flottes || 0} / ${r.cooperatives || 0}`, icon: Building2, color: 'from-purple-500 to-pink-600' },
        ].map((card, i) => (
          <div key={i} className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border hover:shadow-md transition-all">
            <div className={`bg-gradient-to-br ${card.color} w-11 h-11 rounded-xl flex items-center justify-center shadow-lg mb-3`}><card.icon size={22} className="text-white" /></div>
            <div className="text-3xl font-extrabold mb-1">{card.value}</div>
            <div className="text-sm font-medium text-gray-500">{card.label}</div>
            {card.sub && <div className="text-xs text-gray-400 mt-1">{card.sub}</div>}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { label: 'Tickets support', value: s.ticketsEnAttente || 0, icon: AlertTriangle, color: (s.ticketsEnAttente || 0) > 0 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700' },
          { label: 'Commandes jour', value: a.commandesToday || 0, icon: Package, color: 'bg-indigo-100 text-indigo-700' },
          { label: 'Pointages jour', value: a.pointagesToday || 0, icon: Clock, color: 'bg-cyan-100 text-cyan-700' },
          { label: 'Véhicules', value: (r.motos || 0) + (r.vehicules || 0), icon: Bike, color: 'bg-amber-100 text-amber-700' },
        ].map((card, i) => (
          <div key={i} className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${card.color}`}><card.icon size={20} /></div>
            <div className="text-2xl font-extrabold mb-1">{card.value}</div>
            <div className="text-sm font-medium text-gray-500">{card.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border">
          <h3 className="font-bold text-lg mb-4">Activités récentes</h3>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {(!stats.recentActivities || stats.recentActivities.length === 0) ? <p className="text-gray-400 text-center py-4">Aucune activité</p> : stats.recentActivities.slice(0, 8).map((activity: any, i: number) => (
              <div key={i} className="flex items-start gap-3 p-2 hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded-lg">
                <div className="mt-1">{(activity.action || '').includes('LOGIN') ? <LogIn size={16} className="text-blue-500" /> : <Activity size={16} className="text-gray-400" />}</div>
                <div className="flex-1 min-w-0"><p className="text-sm truncate">{activity.details || activity.action}</p><p className="text-xs text-gray-400">{activity.user?.nom} · {new Date(activity.createdAt).toLocaleTimeString('fr', { hour: '2-digit', minute: '2-digit' })}</p></div>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border">
          <h3 className="font-bold text-lg mb-4">Derniers pointages</h3>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {(!stats.lastPointages || stats.lastPointages.length === 0) ? <p className="text-gray-400 text-center py-4">Aucun pointage</p> : stats.lastPointages.slice(0, 8).map((p: any, i: number) => (
              <div key={i} className="flex items-center gap-3 p-2 hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded-lg">
                <div className={`p-2 rounded-lg ${p.type === 'ENTREE' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}><MapPin size={16} /></div>
                <div className="flex-1 min-w-0"><p className="text-sm font-medium truncate">{p.user?.nom} {p.user?.prenom}</p><p className="text-xs text-gray-400">{p.type === 'ENTREE' ? 'Entrée' : 'Sortie'} · {new Date(p.date).toLocaleTimeString('fr', { hour: '2-digit', minute: '2-digit' })}</p></div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm border text-center">
        <p className="text-xs text-gray-400">Actualisé toutes les 30 secondes · {stats.date}</p>
      </div>
    </div>
  );
};
