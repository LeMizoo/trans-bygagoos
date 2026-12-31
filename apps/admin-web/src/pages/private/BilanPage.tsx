import React, { useState, useEffect } from 'react';
import { DollarSign, TrendingUp, TrendingDown, Package, Bike, Users, ArrowUp, ArrowDown } from 'lucide-react';
import { api } from '../../api/client';
import { commission } from '../../utils/commission';

export const BilanPage: React.FC = () => {
  const [bilan, setBilan] = useState<any>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/rapports/dashboard'),
      api.get('/courses'),
      api.get('/depenses'),
      api.get('/versements'),
      api.get('/flottes'),
      api.get('/coops'),
      api.get('/parametres'),
    ]).then(([dash, courses, depenses, versements, flottes, coops, parametres]) => {
      const cmd = (Array.isArray(courses.data) ? courses.data : []).filter((c: any) => !['ANNULEE', 'ANNULE'].includes(c.statut));
      const dep = Array.isArray(depenses.data) ? depenses.data : [];
      const ver = Array.isArray(versements.data) ? versements.data : [];
      const fl = Array.isArray(flottes.data) ? flottes.data : [];
      const co = Array.isArray(coops.data) ? coops.data : [];

      const now = new Date();
      const mois = now.getMonth();
      const annee = now.getFullYear();

      const cmdMois = cmd.filter((c: any) => c.dateCourse && new Date(c.dateCourse).getMonth() === mois && new Date(c.dateCourse).getFullYear() === annee);
      const depMois = dep.filter((d: any) => d.date && new Date(d.date).getMonth() === mois && new Date(d.date).getFullYear() === annee);
      const verMois = ver.filter((v: any) => v.statut === 'VALIDE' && v.date && new Date(v.date).getMonth() === mois && new Date(v.date).getFullYear() === annee);

      const caMois = cmdMois.reduce((s: number, c: any) => s + (c.prix || 0), 0);
      const depensesMois = depMois.reduce((s: number, d: any) => s + (d.montant || 0), 0);
      const versementsMois = verMois.reduce((s: number, v: any) => s + (v.montant || 0), 0);
      const commissionMois = commission(cmdMois, parametres.data.commissionFlotte);
      const beneficeMois = caMois - depensesMois;

      // Données mensuelles (6 derniers mois)
      const moisNoms = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
      const historique: any[] = [];
      for (let i = 5; i >= 0; i--) {
        const m = mois - i;
        const a = m < 0 ? annee - 1 : annee;
        const mMois = m < 0 ? 12 + m : m;
        const ca = cmd.filter((c: any) => c.dateCourse && new Date(c.dateCourse).getMonth() === mMois && new Date(c.dateCourse).getFullYear() === a).reduce((s: number, c: any) => s + (c.prix || 0), 0);
        const depHist = dep.filter((d: any) => d.date && new Date(d.date).getMonth() === mMois && new Date(d.date).getFullYear() === a).reduce((s: number, d: any) => s + (d.montant || 0), 0);
        historique.push({ mois: moisNoms[mMois], ca, depenses: depHist, benefice: ca - depHist });
      }

      setBilan({
        caMois, depensesMois, versementsMois, commissionMois, beneficeMois,
        nbFlottes: fl.length, nbCoops: co.length,
        nbCoursesMois: cmdMois.length, nbDepensesMois: depMois.length,
        historique,
      });
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-96"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div></div>;

  const b = bilan;
  const maxBar = Math.max(...(b.historique?.map((h: any) => Math.max(h.ca, h.depenses)) || [0]), 1);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm border border-l-4 border-l-indigo-500">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Bilan global</h2>
        <p className="text-gray-500 text-sm">{new Date().toLocaleDateString('fr', { month: 'long', year: 'numeric' })}</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Chiffre d'affaires du mois", value: `${(b.caMois || 0).toLocaleString()} Ar`, icon: DollarSign, color: 'from-green-500 to-emerald-600' },
          { label: 'Dépenses', value: `${(b.depensesMois || 0).toLocaleString()} Ar`, icon: TrendingDown, color: 'from-red-500 to-pink-600' },
          { label: 'Bénéfice', value: `${(b.beneficeMois || 0).toLocaleString()} Ar`, icon: TrendingUp, color: b.beneficeMois >= 0 ? 'from-emerald-500 to-green-600' : 'from-red-500 to-pink-600' },
          { label: 'Commission', value: `${(b.commissionMois || 0).toLocaleString()} Ar`, icon: Package, color: 'from-blue-500 to-cyan-600' },
        ].map((card, i) => (
          <div key={i} className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border">
            <div className={`bg-gradient-to-br ${card.color} w-11 h-11 rounded-xl flex items-center justify-center mb-3`}>
              <card.icon size={22} className="text-white" />
            </div>
            <div className="text-2xl font-extrabold text-gray-900 dark:text-white">{card.value}</div>
            <div className="text-sm text-gray-500">{card.label}</div>
          </div>
        ))}
      </div>

      {/* Graphique historique */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border">
        <h3 className="font-bold text-lg mb-6 text-gray-900 dark:text-white">Évolution sur 6 mois</h3>
        <div className="flex items-end gap-3 h-56">
          {b.historique?.map((h: any, i: number) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-1">
              <div className="flex items-end justify-center gap-1 w-full h-40 border-b border-gray-200">
                <div title={`Chiffre d'affaires : ${h.ca.toLocaleString('fr-FR')} Ar`} className="w-1/3 max-w-8 bg-gradient-to-t from-green-500 to-green-400 rounded-t-lg" style={{ height: `${(h.ca / maxBar) * 150}px` }} />
                <div title={`Dépenses : ${h.depenses.toLocaleString('fr-FR')} Ar`} className="w-1/3 max-w-8 bg-gradient-to-t from-red-500 to-red-400 rounded-t-lg" style={{ height: `${(h.depenses / maxBar) * 150}px` }} />
              </div>
              <span className="text-xs font-bold mt-1">{h.mois}</span>
              <span className="text-[10px] text-gray-400">{h.benefice >= 0 ? '+' : ''}{h.benefice.toLocaleString()} Ar</span>
            </div>
          ))}
        </div>
        <div className="flex justify-center gap-6 mt-4 text-xs">
          <span className="flex items-center gap-1"><div className="w-3 h-3 bg-green-500 rounded" /> Chiffre d'affaires</span>
          <span className="flex items-center gap-1"><div className="w-3 h-3 bg-red-500 rounded" /> Dépenses</span>
        </div>
      </div>

      {/* Résumé */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Flottes', value: b.nbFlottes || 0, icon: Bike },
          { label: 'Coopératives', value: b.nbCoops || 0, icon: Package },
          { label: 'Courses du mois', value: b.nbCoursesMois || 0, icon: TrendingUp },
          { label: 'Versements validés du mois', value: `${(b.versementsMois || 0).toLocaleString()} Ar`, icon: DollarSign },
        ].map((s, i) => (
          <div key={i} className="bg-white dark:bg-gray-800 rounded-xl p-4 border text-center">
            <s.icon size={20} className="mx-auto mb-1 text-indigo-500" />
            <div className="text-xl font-bold text-gray-900 dark:text-white">{s.value}</div>
            <div className="text-xs text-gray-400">{s.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
