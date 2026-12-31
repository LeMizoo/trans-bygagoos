import React, { useCallback, useEffect, useState } from 'react';
import { Package, Plus, Search, Truck, User } from 'lucide-react';
import { api, messageErreur } from '../api/client';
import { ariary, libelle, nombre, nomComplet } from '../utils/libelles';

const STATUTS = ['EN_ATTENTE', 'ASSIGNEE', 'EN_COURS', 'LIVREE', 'ANNULEE'];
const COULEURS: Record<string, string> = {
  EN_ATTENTE: 'bg-yellow-100 text-yellow-700', ASSIGNEE: 'bg-purple-100 text-purple-700', EN_COURS: 'bg-blue-100 text-blue-700',
  LIVREE: 'bg-green-100 text-green-700', ANNULEE: 'bg-red-100 text-red-700',
};
const VIDE = { description: '', prix: '', userId: '', vehiculeId: '' };
const champ = 'w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600';
const liste = (r: any): any[] => (Array.isArray(r.data) ? r.data : []);

export const CommandesPage: React.FC = () => {
  const [commandes, setCommandes] = useState<any[]>([]);
  const [livreurs, setLivreurs] = useState<any[]>([]);
  const [vehicules, setVehicules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filtre, setFiltre] = useState('');
  const [form, setForm] = useState<typeof VIDE | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; texte: string } | null>(null);

  const charger = useCallback(() => api.get('/commandes').then((r) => setCommandes(liste(r))), []);

  useEffect(() => {
    Promise.all([charger(), api.get('/livreurs'), api.get('/vehicules')])
      .then(([, l, v]) => {
        setLivreurs(liste(l).filter((x) => x.statut === 'ACTIF'));
        setVehicules(liste(v).filter((x) => x.statut === 'ACTIF'));
      })
      .catch((err) => setMsg({ ok: false, texte: messageErreur(err) }))
      .finally(() => setLoading(false));
  }, [charger]);

  const creer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setEnvoi(true);
    try {
      const { data } = await api.post('/commandes', {
        description: form.description.trim(), prix: parseFloat(form.prix), userId: form.userId, statut: 'ASSIGNEE',
        ...(form.vehiculeId && { vehiculeId: form.vehiculeId }),
      });
      setMsg({ ok: true, texte: `Commande ${data.reference} créée et confiée à ${nomComplet(data.user)}.` });
      setForm(null);
      await charger();
    } catch (err) {
      setMsg({ ok: false, texte: messageErreur(err) });
    } finally {
      setEnvoi(false);
    }
  };

  const changerStatut = async (c: any, statut: string) => {
    if (statut === 'ANNULEE' && !confirm(`Annuler la commande ${c.reference} ?`)) return;
    try {
      await api.put(`/commandes/${c.id}/statut`, { statut });
      setMsg({ ok: true, texte: `Commande ${c.reference} : ${libelle(statut).toLowerCase()}.` });
      await charger();
    } catch (err) {
      setMsg({ ok: false, texte: messageErreur(err) });
    }
  };

  const visibles = commandes.filter((c) =>
    (!filtre || c.statut === filtre) &&
    [c.reference, c.description, nomComplet(c.user)].filter(Boolean).join(' ').toLowerCase().includes(search.trim().toLowerCase()));
  const compter = (...s: string[]) => commandes.filter((c) => s.includes(c.statut)).length;

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500"></div></div>;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
        <div>
          <h2 className="text-3xl font-bold">Commandes</h2>
          <p className="text-gray-500">{nombre(commandes.length, 'commande')}</p>
        </div>
        <button onClick={() => setForm(form ? null : VIDE)} disabled={!livreurs.length} className="flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50">
          <Plus size={18} /> Nouvelle commande
        </button>
      </div>

      {msg && <div role="status" className={`mb-4 p-3 rounded-xl text-sm ${msg.ok ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{msg.texte}</div>}
      {!livreurs.length && <p className="mb-4 p-3 rounded-xl text-sm bg-amber-100 text-amber-800">Ajoutez d'abord un livreur : chaque commande lui est confiée dès sa création.</p>}

      {form && (
        <form onSubmit={creer} className="mb-6 p-4 bg-white dark:bg-gray-800 rounded-xl border grid sm:grid-cols-2 gap-3">
          <input aria-label="Description" placeholder="Contenu et adresse de livraison" required maxLength={500} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={`${champ} sm:col-span-2`} />
          <select aria-label="Livreur" required value={form.userId} onChange={(e) => setForm({ ...form, userId: e.target.value })} className={champ}>
            <option value="">Choisir un livreur</option>
            {livreurs.map((l) => <option key={l.id} value={l.id}>{nomComplet(l)}</option>)}
          </select>
          <select aria-label="Véhicule" value={form.vehiculeId} onChange={(e) => setForm({ ...form, vehiculeId: e.target.value })} className={champ}>
            <option value="">Véhicule (facultatif)</option>
            {vehicules.map((v) => <option key={v.id} value={v.id}>{[v.immatriculation, v.marque, v.modele].filter(Boolean).join(' ')}</option>)}
          </select>
          <input aria-label="Prix en ariary" placeholder="Prix (Ar)" type="number" min={0} required value={form.prix} onChange={(e) => setForm({ ...form, prix: e.target.value })} className={champ} />
          <button disabled={envoi} className="py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50">{envoi ? 'Création...' : 'Créer la commande'}</button>
        </form>
      )}

      <div className="grid grid-cols-3 gap-3 mb-6">
        {[
          { label: 'À livrer', value: compter('EN_ATTENTE', 'ASSIGNEE'), color: COULEURS.EN_ATTENTE },
          { label: 'En cours', value: compter('EN_COURS'), color: COULEURS.EN_COURS },
          { label: 'Livrées', value: compter('LIVREE'), color: COULEURS.LIVREE },
        ].map((s) => (
          <div key={s.label} className="bg-white dark:bg-gray-800 rounded-xl p-4 border text-center">
            <div className="text-2xl font-bold">{s.value}</div>
            <div className={`text-xs px-2 py-0.5 rounded-full inline-block mt-1 ${s.color}`}>{s.label}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input aria-label="Rechercher une commande" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Référence, contenu ou livreur" className={`${champ} pl-10`} />
        </div>
        <select aria-label="Filtrer par statut" value={filtre} onChange={(e) => setFiltre(e.target.value)} className={`${champ} sm:w-52`}>
          <option value="">Tous les statuts</option>
          {STATUTS.map((s) => <option key={s} value={s}>{libelle(s)}</option>)}
        </select>
      </div>

      {visibles.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-2xl border">
          <Package size={48} className="mx-auto text-gray-300 mb-4" />
          <p className="text-gray-500">{commandes.length ? 'Aucune commande ne correspond.' : 'Aucune commande pour le moment'}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibles.map((c) => (
            <div key={c.id} className="bg-white dark:bg-gray-800 rounded-xl p-4 border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="min-w-0">
                <div className="font-bold">{c.reference}</div>
                <div className="text-sm text-gray-500">{c.description}</div>
                <div className="text-xs text-gray-400 flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
                  <span className="flex items-center gap-1"><User size={12} /> {nomComplet(c.user)}</span>
                  {c.vehicule && <span className="flex items-center gap-1"><Truck size={12} /> {c.vehicule.immatriculation}</span>}
                  <span>{new Date(c.createdAt).toLocaleDateString('fr-FR')}</span>
                </div>
              </div>
              <div className="flex items-center gap-3 sm:justify-end">
                <span className="font-bold text-green-600 whitespace-nowrap">{ariary(c.prix)}</span>
                <select aria-label={`Statut de ${c.reference}`} value={c.statut} onChange={(e) => changerStatut(c, e.target.value)}
                  className={`px-2 py-1 rounded-lg text-xs font-bold border-0 dark:!text-gray-900 ${COULEURS[c.statut] || COULEURS.EN_ATTENTE}`}>
                  {STATUTS.map((s) => <option key={s} value={s}>{libelle(s)}</option>)}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
