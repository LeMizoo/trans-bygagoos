import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DollarSign, Users, Truck, Package, TrendingUp, TrendingDown, Wallet, LifeBuoy, ArrowRight, RefreshCw, AlertTriangle, Circle, CheckCircle2 } from 'lucide-react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { ceMoisCi } from '../../utils/date';
import { ariary, nombre } from '../../utils/libelles';

const liste = (r: any): any[] => (Array.isArray(r.data) ? r.data : []);
const somme = (l: any[], champ: string) => l.reduce((s, x) => s + (x[champ] || 0), 0);
const leJour = (d: string | undefined, jour: Date) => !!d && new Date(d).toDateString() === jour.toDateString();

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const structureId = user?.cooperativeId;
  const [s, setStats] = useState<any>(null);
  const [erreur, setErreur] = useState(false);

  const charger = useCallback(async () => {
    if (!structureId) return;
    try {
      const [structure, activite, depenses, versements, tickets] = await Promise.all([
        api.get('/coops/' + structureId), api.get('/commandes'), api.get('/depenses'), api.get('/versements'), api.get('/assistance'),
      ]);
      const actives = liste(activite).filter((x) => !['ANNULEE', 'ANNULE'].includes(x.statut));
      const duMois = actives.filter((x) => ceMoisCi(x.createdAt));
      const duJour = actives.filter((x) => leJour(x.createdAt, new Date()));
      const semaine = [6, 5, 4, 3, 2, 1, 0].map((n) => {
        const jour = new Date();
        jour.setDate(jour.getDate() - n);
        const lignes = actives.filter((x) => leJour(x.createdAt, jour));
        return { nom: jour.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }), revenus: somme(lignes, 'prix'), n: lignes.length };
      });
      const parc: any[] = structure.data.vehicules || [];
      setStats({
        nom: structure.data.nom,
        membres: (structure.data.users || []).filter((u: any) => u.role === 'LIVREUR').length,
        parc: parc.length,
        parcActif: parc.filter((v) => v.statut === 'ACTIF').length,
        nJour: duJour.length, nMois: duMois.length, total: actives.length,
        revJour: somme(duJour, 'prix'), revMois: somme(duMois, 'prix'),
        depMois: somme(liste(depenses).filter((x) => ceMoisCi(x.date)), 'montant'),
        aValider: liste(versements).filter((v) => v.statut === 'EN_ATTENTE').length,
        aides: liste(tickets).filter((t) => t.statut === 'EN_ATTENTE').length,
        enAttente: actives.filter((x) => x.statut === 'EN_ATTENTE').length,
        semaine, maj: new Date(),
      });
      setErreur(false);
    } catch {
      setErreur(true);
    }
  }, [structureId]);

  useEffect(() => {
    charger();
    // Rien n'est demandé au serveur quand l'onglet est en arrière-plan.
    const actualiser = () => { if (!document.hidden) charger(); };
    const minuterie = setInterval(actualiser, 60000);
    document.addEventListener('visibilitychange', actualiser);
    return () => { clearInterval(minuterie); document.removeEventListener('visibilitychange', actualiser); };
  }, [charger]);

  if (!structureId) return (
    <div className="p-8 max-w-xl mx-auto text-center">
      <AlertTriangle size={48} className="mx-auto text-amber-500 mb-4" />
      <h2 className="text-2xl font-bold mb-2">Compte sans coopérative</h2>
      <p className="text-gray-500">Votre compte n'est rattaché à aucune coopérative. Contactez l'administration ByGagoos.</p>
    </div>
  );
  if (!s && erreur) return (
    <div className="p-8 text-center">
      <AlertTriangle size={48} className="mx-auto text-red-500 mb-4" />
      <p className="mb-4 text-gray-500">Le tableau de bord n'a pas pu être chargé.</p>
      <button onClick={charger} className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">Réessayer</button>
    </div>
  );
  if (!s) return <div className="flex items-center justify-center h-96"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500"></div></div>;

  const aTraiter = [
    { n: s.enAttente, texte: nombre(s.enAttente, 'commande en attente', 'commandes en attente'), icon: Package, lien: '/commandes' },
    { n: s.aValider, texte: nombre(s.aValider, 'versement à valider', 'versements à valider'), icon: Wallet, lien: '/versements' },
    { n: s.aides, texte: nombre(s.aides, "demande d'aide", "demandes d'aide"), icon: LifeBuoy, lien: '/assistance' },
  ].filter((t) => t.n > 0);

  const etapes = [
    { texte: 'Ajouter un livreur', fait: s.membres > 0, lien: '/livreurs' },
    { texte: 'Ajouter un véhicule', fait: s.parc > 0, lien: '/vehicules' },
    { texte: 'Créer une commande', fait: s.total > 0, lien: '/commandes' },
  ];

  const benefice = s.revMois - s.depMois;
  const cartes = [
    { label: "Revenus aujourd'hui", value: ariary(s.revJour), sub: nombre(s.nJour, 'commande'), icon: DollarSign, color: 'from-green-500 to-emerald-600', lien: '/commandes' },
    { label: 'Revenus du mois', value: ariary(s.revMois), sub: nombre(s.nMois, 'commande'), icon: Package, color: 'from-blue-500 to-cyan-600', lien: '/bilan' },
    { label: 'Dépenses du mois', value: ariary(s.depMois), icon: TrendingDown, color: 'from-red-500 to-pink-600', lien: '/depenses' },
    { label: 'Bénéfice du mois', value: ariary(benefice), sub: 'Revenus moins dépenses', icon: TrendingUp, color: benefice >= 0 ? 'from-emerald-500 to-green-600' : 'from-red-500 to-pink-600', lien: '/bilan' },
    { label: 'Livreurs', value: s.membres, icon: Users, color: 'from-orange-500 to-amber-600', lien: '/livreurs' },
    { label: 'Véhicules', value: s.parc, sub: `${s.parcActif} en service`, icon: Truck, color: 'from-purple-500 to-pink-600', lien: '/vehicules' },
  ];
  const max = Math.max(...s.semaine.map((j: any) => j.revenus), 1);
  const carte = 'bg-white dark:bg-gray-800 rounded-2xl shadow-sm border';

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className={`${carte} p-5 border-l-4 border-l-green-500 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4`}>
        <div>
          <h2 className="text-2xl font-bold">{s.nom || 'Ma Coopérative'}</h2>
          <p className="text-gray-500 text-sm mt-1">{new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-500">
          Mis à jour à {s.maj.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
          <button onClick={charger} aria-label="Actualiser" title="Actualiser" className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><RefreshCw size={16} /></button>
        </div>
      </div>

      {etapes.some((e) => !e.fait) && (
        <div className={`${carte} p-5`}>
          <h3 className="font-bold text-lg mb-3">Premiers pas</h3>
          <div className="grid md:grid-cols-3 gap-3">
            {etapes.map((e) => (
              <Link key={e.lien} to={e.lien} className="flex items-center gap-3 p-3 rounded-xl border hover:border-green-400 transition-colors">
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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {cartes.map((x) => (
          <Link key={x.label} to={x.lien} className={`${carte} block p-5 hover:shadow-md hover:border-green-400 transition-all`}>
            <div className={`bg-gradient-to-br ${x.color} w-11 h-11 rounded-xl flex items-center justify-center mb-3`}><x.icon size={22} className="text-white" /></div>
            <div className="text-2xl font-extrabold">{x.value}</div>
            <div className="text-sm font-medium text-gray-500">{x.label}</div>
            {x.sub && <div className="text-xs text-gray-400 mt-1">{x.sub}</div>}
          </Link>
        ))}
      </div>

      <div className={`${carte} p-6`}>
        <h3 className="font-bold text-lg mb-4">Revenus des 7 derniers jours</h3>
        <div className="flex items-end gap-2">
          {s.semaine.map((j: any) => (
            <div key={j.nom} title={`${ariary(j.revenus)} · ${nombre(j.n, 'commande')}`} className="flex-1 min-w-0 flex flex-col items-center gap-1">
              <span className="text-[10px] sm:text-xs font-bold text-gray-500">{j.revenus ? j.revenus.toLocaleString('fr-FR') : ''}</span>
              <div className="w-full h-36 flex items-end border-b border-gray-200">
                <div className="w-full bg-gradient-to-t from-green-500 to-green-400 rounded-t-lg" style={{ height: `${(j.revenus / max) * 100}%` }} />
              </div>
              <span className="text-[10px] sm:text-xs text-gray-500">{j.nom}</span>
            </div>
          ))}
        </div>
        <p className="text-xs text-gray-500 mt-3 text-center">Montants en ariary, commandes annulées exclues</p>
      </div>
    </div>
  );
};
