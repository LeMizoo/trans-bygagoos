import React, { useState, useEffect } from 'react';
import { Package, Users, Truck, DollarSign, CheckCircle, TrendingUp, TrendingDown, Clock, Wallet } from 'lucide-react';
import { api } from '../../api/client';
import { ceMoisCi } from '../../utils/date';

export const DashboardPage: React.FC = () => {
  const [stats, setStats] = useState<any>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const coopId = user.cooperativeId || user.cooperative?.id;
    if (coopId) {
      localStorage.setItem('user', JSON.stringify(user));
      Promise.all([
        api.get('/coops/' + coopId),
        api.get('/commandes'),
        api.get('/depenses'),
        api.get('/versements'),
      ]).then(([coopRes, cmdRes, depRes, verRes]) => {
        const c = coopRes.data;
        const commandes = Array.isArray(cmdRes.data) ? cmdRes.data : [];
        const depenses = Array.isArray(depRes.data) ? depRes.data : [];
        const versements = Array.isArray(verRes.data) ? verRes.data : [];
        
        const today = new Date().toDateString();
        const cmdToday = commandes.filter((x: any) => x.createdAt && new Date(x.createdAt).toDateString() === today);
        const cmdMonth = commandes.filter((x: any) => ceMoisCi(x.createdAt));
        const revMonth = cmdMonth.reduce((s: number, x: any) => s + (x.prix || 0), 0);
        const depMonth = depenses.filter((x: any) => ceMoisCi(x.date)).reduce((s: number, x: any) => s + (x.montant || 0), 0);
        const verMonth = versements.filter((x: any) => ceMoisCi(x.date)).reduce((s: number, x: any) => s + (x.montant || 0), 0);

        // Données 7 jours pour graphique
        const revenus7Jours = [];
        for (let i = 6; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          const ds = d.toDateString();
          const ca = commandes.filter((x: any) => x.createdAt && new Date(x.createdAt).toDateString() === ds).reduce((s: number, x: any) => s + (x.prix || 0), 0);
          revenus7Jours.push({ date: d.toLocaleDateString('fr', { weekday: 'short', day: 'numeric' }), revenus: ca, commandes: commandes.filter((x: any) => x.createdAt && new Date(x.createdAt).toDateString() === ds).length });
        }

        setStats({
          coopNom: c.nom,
          totalVehicules: c.vehicules?.length || c._count?.vehicules || 0,
          totalLivreurs: c.users?.filter((u: any) => u.role === 'LIVREUR').length || 0,
          vehiculesActifs: c.vehicules?.filter((v: any) => v.statut === 'ACTIF').length || 0,
          cmdToday: cmdToday.length,
          cmdMonth: cmdMonth.length,
          revMonth,
          depMonth,
          verMonth,
          benefice: revMonth - depMonth,
          revenus7Jours,
        });
      }).finally(() => setLoading(false));
    } else setLoading(false);
  }, []);

  if (loading) return <div className="flex items-center justify-center h-96"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500"></div></div>;

  const s = stats;
  const maxRevenu = Math.max(...(s.revenus7Jours?.map((d: any) => d.revenus) || [0]), 1);

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* En-tête */}
      <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm border border-l-4 border-l-green-500">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{s.coopNom || 'Ma Coopérative'}</h2>
            <p className="text-gray-500 text-sm mt-1">{new Date().toLocaleDateString('fr', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
          </div>
          <div className="flex gap-2 text-xs">
            <span className="px-3 py-1.5 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 rounded-full font-bold">{s.totalLivreurs || 0} livreurs</span>
            <span className="px-3 py-1.5 bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 rounded-full font-bold">{s.totalVehicules || 0} véhicules</span>
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Revenus/mois', value: `${(s.revMonth || 0).toLocaleString()} Ar`, icon: DollarSign, color: 'from-green-500 to-emerald-600' },
          { label: 'Commandes/jour', value: s.cmdToday || 0, icon: Package, color: 'from-blue-500 to-cyan-600', sub: `${s.cmdMonth || 0} ce mois` },
          { label: 'Dépenses/mois', value: `${(s.depMonth || 0).toLocaleString()} Ar`, icon: TrendingDown, color: 'from-red-500 to-pink-600' },
          { label: 'Bénéfice', value: `${(s.benefice || 0).toLocaleString()} Ar`, icon: TrendingUp, color: s.benefice >= 0 ? 'from-emerald-500 to-green-600' : 'from-red-500 to-pink-600' },
        ].map((card, i) => (
          <div key={i} className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border hover:shadow-md transition-all group">
            <div className="flex items-center justify-between mb-3">
              <div className={`bg-gradient-to-br ${card.color} w-11 h-11 rounded-xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform`}>
                <card.icon size={22} className="text-white" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-gray-900 dark:text-white">{card.value}</div>
            <div className="text-sm text-gray-500">{card.label}</div>
            {card.sub && <div className="text-xs text-gray-400 mt-1">{card.sub}</div>}
          </div>
        ))}
      </div>

      {/* Graphique revenus 7 jours */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border">
        <h3 className="font-bold text-lg mb-6 flex items-center gap-2 text-gray-900 dark:text-white">Revenus des 7 derniers jours</h3>
        <div className="flex items-end gap-2 h-48">
          {s.revenus7Jours?.map((day: any, i: number) => {
            const h = (day.revenus / maxRevenu) * 100;
            return (
              <div key={i} className="flex-1 flex flex-col items-center gap-2">
                <span className="text-xs font-bold text-gray-600 dark:text-gray-400">{day.revenus.toLocaleString()} Ar</span>
                <div className="w-full bg-gradient-to-t from-green-500 to-green-400 rounded-t-lg hover:from-green-600 hover:to-green-500 transition-all cursor-pointer relative group" style={{ height: `${h}%` }}>
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-800 text-white px-2 py-1 rounded text-xs opacity-0 group-hover:opacity-100 whitespace-nowrap">{day.commandes} cmd</div>
                </div>
                <span className="text-xs text-gray-500 mt-1">{day.date}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Alerts & Accès rapides */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {[
          { label: 'Véhicules', value: s.totalVehicules || 0, sub: `${s.vehiculesActifs || 0} actifs`, icon: Truck, color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400', link: '/vehicules' },
          { label: 'Livreurs', value: s.totalLivreurs || 0, icon: Users, color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400', link: '/livreurs' },
          { label: 'Versements', value: `${(s.verMonth || 0).toLocaleString()} Ar`, icon: Wallet, color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400', link: '/versements' },
        ].map((card, i) => (
          <a key={i} href={card.link} className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border hover:shadow-md transition-all cursor-pointer">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${card.color}`}><card.icon size={20} /></div>
            <div className="text-2xl font-extrabold text-gray-900 dark:text-white">{card.value}</div>
            <div className="text-sm text-gray-500">{card.label}</div>
            {card.sub && <div className="text-xs text-gray-400 mt-1">{card.sub}</div>}
          </a>
        ))}
      </div>

    </div>
  );
};
