import React, { useState, useEffect, useCallback } from 'react';
import { Building2, Users, Bike, Package, DollarSign, AlertTriangle, ShoppingCart, Bell, Clock, Activity, TrendingUp, TrendingDown, MessageSquare, LogIn, Wifi, WifiOff, RefreshCw, MapPin, ArrowRight, UserCheck, Wallet, Circle, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import { ariary, libelle, nombre, nomComplet } from '../../utils/libelles';

export const DashboardPage = () => {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [apiStatus, setApiStatus] = useState<'online' | 'offline'>('online');
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  const fetchDashboard = useCallback(async () => {
    try {
      const [dashboardRes, logsRes, pointagesRes, comptesRes, versementsRes] = await Promise.all([
        api.get('/rapports/dashboard'),
        api.get('/logs/recent?limit=10'),
        api.get('/pointages/today'),
        api.get('/utilisateurs'),
        api.get('/versements'),
      ]);
      setStats({ ...dashboardRes.data, recentActivities: logsRes.data || [], lastPointages: pointagesRes.data || [],
        comptesAValider: (comptesRes.data || []).filter((u: any) => u.statut === 'EN_ATTENTE').length,
        gerants: (comptesRes.data || []).filter((u: any) => ['GERANT_FLOTTE', 'GERANT_COOP'].includes(u.role)).length,
        versementsAValider: (versementsRes.data || []).filter((v: any) => v.statut === 'EN_ATTENTE').length,
      });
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
    // Rien n'est demandé au serveur quand l'onglet est en arrière-plan.
    const actualiser = () => { if (!document.hidden) fetchDashboard(); };
    const interval = setInterval(actualiser, 60000);
    document.addEventListener('visibilitychange', actualiser);
    return () => { clearInterval(interval); document.removeEventListener('visibilitychange', actualiser); };
  }, [fetchDashboard]);

  if (loading) return <div className="flex items-center justify-center h-96"><div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-600 mx-auto mb-4"></div></div>;
  if (!stats) return <div className="flex items-center justify-center h-96"><div className="text-center"><AlertTriangle size={48} className="mx-auto text-red-500 mb-4" /><p className="mb-4 text-gray-500">Le tableau de bord n'a pas pu être chargé.</p><button onClick={fetchDashboard} className="px-4 py-2 bg-indigo-600 text-white rounded-lg">Réessayer</button></div></div>;

  const r = stats.ressources || {};
  const a = stats.activite || {};
  const f = stats.finances || {};
  const s = stats.support || {};

  const aTraiter = [
    { n: stats.comptesAValider, texte: nombre(stats.comptesAValider, 'compte à valider', 'comptes à valider'), icon: UserCheck, lien: '/utilisateurs' },
    { n: stats.versementsAValider, texte: nombre(stats.versementsAValider, 'versement à valider', 'versements à valider'), icon: Wallet, lien: '/versements' },
    { n: s.ticketsEnAttente || 0, texte: nombre(s.ticketsEnAttente || 0, "demande d'aide", "demandes d'aide"), icon: MessageSquare, lien: '/assistance' },
  ].filter((t) => t.n > 0);

  const etapes = [
    { texte: 'Créer une flotte ou une coopérative', fait: (r.flottes || 0) + (r.cooperatives || 0) > 0, lien: '/flottes' },
    { texte: 'Créer le compte de son gérant', fait: stats.gerants > 0, lien: '/utilisateurs' },
    { texte: 'Ajouter un chauffeur ou un livreur', fait: (r.chauffeurs || 0) + (r.livreurs || 0) > 0, lien: '/utilisateurs' },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm border border-l-4 border-l-indigo-500">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Tableau de bord</h2>
          <p className="text-gray-500 text-sm mt-1">{new Date().toLocaleDateString('fr', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold ${apiStatus === 'online' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
            {apiStatus === 'online' ? <Wifi size={14} /> : <WifiOff size={14} />} {apiStatus === 'online' ? 'En ligne' : 'Hors ligne'}
          </div>
          <button onClick={fetchDashboard} aria-label="Actualiser" title="Actualiser" className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><RefreshCw size={18} /></button>
          <span className="text-xs text-gray-400">Mis à jour à {lastRefresh.toLocaleTimeString('fr', { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
      </div>

      {etapes.some((e) => !e.fait) && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border">
          <h3 className="font-bold text-lg">Premiers pas</h3>
          <p className="text-sm text-gray-500 mb-3">Trois étapes suffisent pour commencer.</p>
          <div className="grid md:grid-cols-3 gap-3">
            {etapes.map((e) => (
              <Link key={e.texte} to={e.lien} className="flex items-center gap-3 p-3 rounded-xl border hover:border-indigo-400 transition-colors">
                {e.fait ? <CheckCircle2 size={20} className="text-green-500 flex-shrink-0" /> : <Circle size={20} className="text-gray-400 flex-shrink-0" />}
                <span className={`text-sm ${e.fait ? 'text-gray-500 line-through' : 'font-medium'}`}>{e.texte}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {aTraiter.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-900/20 rounded-2xl p-5 border border-amber-200 dark:border-amber-700/50">
          <h3 className="font-bold text-lg mb-3">À traiter</h3>
          <div className="grid md:grid-cols-3 gap-3">
            {aTraiter.map((t) => (
              <Link key={t.lien} to={t.lien} className="flex items-center gap-3 p-3 rounded-xl bg-white dark:bg-gray-800 border hover:border-amber-400 transition-colors">
                <t.icon size={20} className="text-amber-600 flex-shrink-0" />
                <span className="text-sm font-medium flex-1">{t.texte}</span>
                <ArrowRight size={16} className="text-gray-400" />
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { label: "Revenus aujourd'hui", value: ariary(f.revenusCoursesToday), icon: DollarSign, lien: '/bilan', color: 'from-green-500 to-emerald-600' },
          { label: "Courses aujourd'hui", value: a.coursesToday || 0, icon: ShoppingCart, lien: '/courses', color: 'from-blue-500 to-cyan-600' },
          { label: 'Chauffeurs', value: r.chauffeurs || 0, sub: nombre(r.livreurs || 0, 'livreur'), icon: Users, lien: '/chauffeurs', color: 'from-orange-500 to-amber-600' },
          { label: 'Flottes / coopératives', value: `${r.flottes || 0} / ${r.cooperatives || 0}`, icon: Building2, lien: '/flottes', color: 'from-purple-500 to-pink-600' },
        ].map((card, i) => (
          <Link key={i} to={card.lien} className="block bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border hover:shadow-md hover:border-indigo-400 transition-all">
            <div className={`bg-gradient-to-br ${card.color} w-11 h-11 rounded-xl flex items-center justify-center shadow-lg mb-3`}><card.icon size={22} className="text-white" /></div>
            <div className="text-3xl font-extrabold mb-1">{card.value}</div>
            <div className="text-sm font-medium text-gray-500">{card.label}</div>
            {card.sub && <div className="text-xs text-gray-400 mt-1">{card.sub}</div>}
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { label: "Demandes d'aide en attente", lien: '/assistance', value: s.ticketsEnAttente || 0, icon: AlertTriangle, color: (s.ticketsEnAttente || 0) > 0 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700' },
          { label: "Commandes aujourd'hui", lien: '/commandes', value: a.commandesToday || 0, icon: Package, color: 'bg-indigo-100 text-indigo-700' },
          { label: "Pointages aujourd'hui", lien: '/logs', value: a.pointagesToday || 0, icon: Clock, color: 'bg-cyan-100 text-cyan-700' },
          { label: 'Motos et véhicules', lien: '/vehicules', value: (r.motos || 0) + (r.vehicules || 0), icon: Bike, color: 'bg-amber-100 text-amber-700' },
        ].map((card, i) => (
          <Link key={i} to={card.lien} className="block bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border hover:shadow-md hover:border-indigo-400 transition-all">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${card.color}`}><card.icon size={20} /></div>
            <div className="text-2xl font-extrabold mb-1">{card.value}</div>
            <div className="text-sm font-medium text-gray-500">{card.label}</div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border">
          <h3 className="font-bold text-lg mb-4">Activités récentes</h3>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {(!stats.recentActivities || stats.recentActivities.length === 0) ? <p className="text-gray-400 text-center py-4">Aucune activité</p> : stats.recentActivities.slice(0, 8).map((activity: any, i: number) => (
              <div key={i} className="flex items-start gap-3 p-2 hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded-lg">
                <div className="mt-1">{(activity.action || '').includes('LOGIN') ? <LogIn size={16} className="text-blue-500" /> : <Activity size={16} className="text-gray-400" />}</div>
                <div className="flex-1 min-w-0"><p className="text-sm truncate">{activity.details || libelle(activity.action)}</p><p className="text-xs text-gray-400">{nomComplet(activity.user)} · {new Date(activity.createdAt).toLocaleTimeString('fr', { hour: '2-digit', minute: '2-digit' })}</p></div>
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
                <div className="flex-1 min-w-0"><p className="text-sm font-medium truncate">{nomComplet(p.user)}</p><p className="text-xs text-gray-400">{p.type === 'ENTREE' ? 'Début de service' : 'Fin de service'} · {new Date(p.date).toLocaleTimeString('fr', { hour: '2-digit', minute: '2-digit' })}</p></div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm border text-center">
        <p className="text-xs text-gray-400">Actualisé chaque minute</p>
      </div>
    </div>
  );
};
