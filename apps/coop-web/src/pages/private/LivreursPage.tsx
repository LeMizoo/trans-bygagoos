import React, { useCallback, useState, useEffect } from 'react';
import { UserPlus, Users, Search, CheckCircle, TrendingUp, DollarSign } from 'lucide-react';
import { api, messageErreur } from '../../api/client';
import { ceMoisCi } from '../../utils/date';
import { nombre, nomComplet } from '../../utils/libelles';
import { CodesAcces, type Codes } from '../../components/common/CodesAcces';

const VIDE = { prenom: '', nom: '', email: '' };
const champ = 'w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600';

export const LivreursPage: React.FC = () => {
  const [livreurs, setLivreurs] = useState<any[]>([]);
  const [commandes, setCommandes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [codes, setCodes] = useState<Codes | null>(null);
  const [form, setForm] = useState<typeof VIDE | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');

  const charger = useCallback(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const coopId = user.cooperativeId || user.cooperative?.id;
    if (coopId) {
      Promise.all([
        api.get('/coops/' + coopId),
        api.get('/commandes'),
      ]).then(([coopRes, cmdRes]) => {
        setLivreurs(coopRes.data.users?.filter((u: any) => u.role === 'LIVREUR') || []);
        setCommandes((Array.isArray(cmdRes.data) ? cmdRes.data : []).filter((x: any) => !['ANNULEE', 'ANNULE'].includes(x.statut)));
      }).finally(() => setLoading(false));
    } else setLoading(false);
  }, []);

  useEffect(charger, [charger]);

  const ajouter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setEnvoi(true);
    setErreur('');
    try {
      const { data } = await api.post('/livreurs', Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v)));
      setCodes({ nom: nomComplet(data), codeAcces: data.codeAcces, pin: data.pin });
      setForm(null);
      charger();
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  };

  const changerStatut = async (l: any) => {
    const actif = l.statut === 'ACTIF';
    if (!confirm(`${actif ? 'Désactiver' : 'Réactiver'} le compte de ${nomComplet(l)} ?`)) return;
    try {
      await api.put('/livreurs/' + l.id, { statut: actif ? 'INACTIF' : 'ACTIF' });
      charger();
    } catch (err) {
      setErreur(messageErreur(err));
    }
  };

  const renouvelerPin = async (p: any) => {
    if (!confirm(`Créer un nouveau PIN pour ${p.prenom || ''} ${p.nom} ? L'ancien ne fonctionnera plus.`)) return;
    try {
      const { data } = await api.post('/auth/generate-codes/' + p.id);
      setCodes({ nom: nomComplet(p), codeAcces: data.codeAcces, pin: data.pin });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      alert(messageErreur(err));
    }
  };

  const livreursWithStats = livreurs.map((l: any) => {
    const cmds = commandes.filter((c: any) => c.userId === l.id);
    const cmdsMonth = cmds.filter((c: any) => ceMoisCi(c.createdAt));
    return {
      ...l,
      nbCommandes: cmds.length,
      nbCommandesMois: cmdsMonth.length,
      caMois: cmdsMonth.reduce((s: number, c: any) => s + (c.prix || 0), 0),
    };
  });

  const filtered = livreursWithStats.filter((l: any) =>
    [l.prenom, l.nom, l.email, l.codeAcces].filter(Boolean).join(' ').toLowerCase().includes(search.toLowerCase())
  );

  const totalCAMois = filtered.reduce((s, l) => s + l.caMois, 0);
  const totalCmdMois = filtered.reduce((s, l) => s + l.nbCommandesMois, 0);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500"></div></div>;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Livreurs</h2>
          <p className="text-gray-500">{nombre(filtered.length, 'livreur')} · {nombre(totalCmdMois, 'commande')} ce mois</p>
        </div>
        <div className="flex flex-wrap gap-2">
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher..."
            className="pl-10 pr-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 w-56" />
        </div>
          <button onClick={() => setForm(form ? null : VIDE)} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"><UserPlus size={18} /> Nouveau livreur</button>
        </div>
      </div>

      {erreur && <div role="alert" className="mb-4 p-3 rounded-xl text-sm bg-red-100 text-red-700">{erreur}</div>}
      {codes && <CodesAcces codes={codes} onClose={() => setCodes(null)} />}
      {form && (
        <form onSubmit={ajouter} className="mb-6 p-4 bg-white dark:bg-gray-800 rounded-xl border grid sm:grid-cols-3 gap-3">
          <input aria-label="Prénom" placeholder="Prénom" maxLength={100} value={form.prenom} onChange={(e) => setForm({ ...form, prenom: e.target.value })} className={champ} />
          <input aria-label="Nom" placeholder="Nom" required maxLength={100} value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} className={champ} />
          <input aria-label="Email" type="email" placeholder="Email (facultatif)" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={champ} />
          <p className="sm:col-span-2 text-sm text-gray-500 self-center">Un code d'accès et un PIN seront créés automatiquement.</p>
          <button disabled={envoi} className="py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50">{envoi ? 'Création...' : 'Créer le compte'}</button>
        </form>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Livreurs', value: filtered.length, icon: Users, color: 'bg-green-100 text-green-700' },
          { label: 'Actifs', value: filtered.filter(l => l.statut === 'ACTIF').length, icon: CheckCircle, color: 'bg-emerald-100 text-emerald-700' },
          { label: 'Revenus du mois', value: `${totalCAMois.toLocaleString()} Ar`, icon: DollarSign, color: 'bg-blue-100 text-blue-700' },
          { label: 'Commandes du mois', value: totalCmdMois, icon: TrendingUp, color: 'bg-purple-100 text-purple-700' },
        ].map((s, i) => (
          <div key={i} className="bg-white dark:bg-gray-800 rounded-xl p-4 border text-center">
            <s.icon size={20} className={`mx-auto mb-1 ${s.color} p-1 rounded-lg`} />
            <div className="text-xl font-bold text-gray-900 dark:text-white">{s.value}</div>
            <div className="text-xs text-gray-400">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400">
                <th className="text-left py-3 px-4">Livreur</th>
                <th className="text-center py-3 px-4">Code</th>
                <th className="text-center py-3 px-4">Commandes du mois</th>
                <th className="text-center py-3 px-4">Revenus du mois</th>
                <th className="text-center py-3 px-4">Total commandes</th>
                <th className="text-center py-3 px-4">Statut</th>
                <th className="text-center py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {filtered.length === 0 ? (
                <tr><td colSpan={7} className="py-12 text-center text-gray-400">Aucun livreur</td></tr>
              ) : (
                filtered.map((l: any) => (
                  <tr key={l.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="py-3 px-4">
                      <div className="font-bold text-gray-900 dark:text-white">{nomComplet(l)}</div>
                      <div className="text-xs text-gray-400">{l.email}</div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="font-mono font-bold text-sm whitespace-nowrap bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-lg">{l.codeAcces || '---'}</span>
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-green-600">{l.nbCommandesMois}</td>
                    <td className="py-3 px-4 text-center font-bold text-amber-600">{l.caMois.toLocaleString()} Ar</td>
                    <td className="py-3 px-4 text-center">{l.nbCommandes}</td>
                    <td className="py-3 px-4 text-center">
                      <span className={`px-2 py-1 rounded-full text-xs font-bold ${l.statut === 'ACTIF' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {l.statut === 'ACTIF' ? 'Actif' : 'Inactif'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-center"><button onClick={() => renouvelerPin(l)} className="px-2 py-1 text-xs rounded-lg border hover:bg-green-50 dark:hover:bg-gray-700">Nouveau PIN</button>{' '}<button onClick={() => changerStatut(l)} className="px-2 py-1 text-xs rounded-lg border hover:bg-green-50 dark:hover:bg-gray-700">{l.statut === 'ACTIF' ? 'Désactiver' : 'Réactiver'}</button></div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {filtered.length > 0 && (
              <tfoot>
                <tr className="bg-green-50/50 dark:bg-green-900/10 font-bold">
                  <td className="py-3 px-4">Totaux</td>
                  <td className="py-3 px-4 text-center">-</td>
                  <td className="py-3 px-4 text-center text-green-600">{totalCmdMois}</td>
                  <td className="py-3 px-4 text-center text-amber-600">{totalCAMois.toLocaleString()} Ar</td>
                  <td className="py-3 px-4 text-center">{filtered.reduce((s, l) => s + l.nbCommandes, 0)}</td>
                  <td className="py-3 px-4 text-center">-</td>
                  <td className="py-3 px-4 text-center">-</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
};
