import React, { useCallback, useState, useEffect } from 'react';
import { Truck, Search, Plus } from 'lucide-react';
import { api, messageErreur } from '../../api/client';
import { libelle, nombre } from '../../utils/libelles';

const VIDE = { immatriculation: '', marque: '', modele: '', annee: '' };
const champ = 'w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600';

export const VehiculesPage: React.FC = () => {
  const [vehicules, setVehicules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<typeof VIDE | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');

  const charger = useCallback(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const coopId = user.cooperativeId || user.cooperative?.id;
    if (coopId) {
      api.get('/coops/' + coopId).then(res => {
        const raw = res.data.vehicules || [];
        setVehicules(raw);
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
      const { annee, ...textes } = form;
      const corps = Object.fromEntries(Object.entries(textes).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v));
      await api.post('/vehicules', { ...corps, ...(annee && { annee: parseInt(annee) }) });
      setForm(null);
      charger();
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  };

  const changerStatut = (id: string, statut: string) => {
    setErreur('');
    api.put('/vehicules/' + id, { statut }).then(charger).catch((err) => setErreur(messageErreur(err)));
  };

  const filtered = vehicules.filter((v: any) =>
    [v.marque, v.modele, v.immatriculation].filter(Boolean).join(' ').toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500"></div></div>;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Véhicules</h2>
          <p className="text-gray-500">{nombre(vehicules.length, 'véhicule')} · {vehicules.filter(v => v.statut === 'ACTIF').length} en service</p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher..."
              className="pl-10 pr-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 w-48" />
          </div>
          <button onClick={() => setForm(form ? null : VIDE)} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"><Plus size={18} /> Ajouter</button>
        </div>
      </div>

      {erreur && <div role="alert" className="mb-4 p-3 rounded-xl text-sm bg-red-100 text-red-700">{erreur}</div>}
      {form && (
        <form onSubmit={ajouter} className="mb-6 p-4 bg-white dark:bg-gray-800 rounded-xl border grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input aria-label="Immatriculation" placeholder="Immatriculation" required maxLength={20} value={form.immatriculation} onChange={(e) => setForm({ ...form, immatriculation: e.target.value })} className={champ} />
          <input aria-label="Marque" placeholder="Marque" maxLength={50} value={form.marque} onChange={(e) => setForm({ ...form, marque: e.target.value })} className={champ} />
          <input aria-label="Modèle" placeholder="Modèle" maxLength={50} value={form.modele} onChange={(e) => setForm({ ...form, modele: e.target.value })} className={champ} />
          <input aria-label="Année" placeholder="Année" type="number" min={1950} max={2100} value={form.annee} onChange={(e) => setForm({ ...form, annee: e.target.value })} className={champ} />
          <button disabled={envoi} className="py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50">{envoi ? 'Ajout...' : 'Enregistrer'}</button>
        </form>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400">
                <th className="text-left py-3 px-4">Immatriculation</th>
                <th className="text-left py-3 px-4">Marque / Modèle</th>
                <th className="text-center py-3 px-4">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {filtered.length === 0 ? (
                <tr><td colSpan={3} className="py-12 text-center text-gray-400">Aucun véhicule</td></tr>
              ) : (
                filtered.map((v: any) => {
                  return (
                    <tr key={v.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                      <td className="py-3 px-4 font-bold text-green-600"><Truck size={14} className="inline mr-1" />{v.immatriculation}</td>
                      <td className="py-3 px-4">{[v.marque, v.modele].filter(Boolean).join(' ') || 'Non précisé'} {v.annee && <span className="text-xs text-gray-400">({v.annee})</span>}</td>
                      <td className="py-3 px-4 text-center">
                        <select aria-label={`Statut de ${v.immatriculation}`} value={v.statut} onChange={(e) => changerStatut(v.id, e.target.value)} className="px-2 py-1 border rounded-lg text-xs font-bold dark:bg-gray-700">
                          {['ACTIF', 'MAINTENANCE', 'INACTIF'].map((x) => <option key={x} value={x}>{libelle(x)}</option>)}
                        </select>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
