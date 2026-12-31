import React, { useState, useEffect } from 'react';
import { Package, Search, Clock, CheckCircle, Truck, User, DollarSign } from 'lucide-react';
import { api } from '../api/client';

export const CommandesPage: React.FC = () => {
  const [commandes, setCommandes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.get('/commandes').then(res => setCommandes(Array.isArray(res.data) ? res.data : [])).finally(() => setLoading(false));
  }, []);

  const filtered = commandes.filter((c: any) =>
    (c.reference + c.description + c.user?.nom).toLowerCase().includes(search.toLowerCase())
  );

  const enAttente = commandes.filter(c => c.statut === 'EN_ATTENTE').length;
  const enCours = commandes.filter(c => c.statut === 'EN_COURS').length;
  const livrees = commandes.filter(c => c.statut === 'LIVREE').length;

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500"></div></div>;

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
        <div>
          <h2 className="text-3xl font-bold">Commandes</h2>
          <p className="text-gray-500">{commandes.length} commande(s)</p>
        </div>
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher..."
            className="pl-10 pr-4 py-2 border rounded-lg dark:bg-gray-700 w-48" />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-6">
        {[
          { label: 'En attente', value: enAttente, color: 'bg-yellow-100 text-yellow-700' },
          { label: 'En cours', value: enCours, color: 'bg-blue-100 text-blue-700' },
          { label: 'Livrées', value: livrees, color: 'bg-green-100 text-green-700' },
        ].map(s => (
          <div key={s.label} className="bg-white dark:bg-gray-800 rounded-xl p-4 border text-center">
            <div className="text-2xl font-bold">{s.value}</div>
            <div className={`text-xs px-2 py-0.5 rounded-full inline-block mt-1 ${s.color}`}>{s.label}</div>
          </div>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-2xl border">
          <Package size={48} className="mx-auto text-gray-300 mb-4" />
          <p className="text-gray-400">Aucune commande</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((c: any) => (
            <div key={c.id} className="bg-white dark:bg-gray-800 rounded-xl p-4 border flex items-center justify-between">
              <div>
                <div className="font-bold">{c.reference}</div>
                <div className="text-sm text-gray-500">{c.description}</div>
                <div className="text-xs text-gray-400 flex items-center gap-1 mt-1"><User size={12} /> {c.user?.nom || 'Non renseigné'}</div>
              </div>
              <div className="text-right">
                <div className="font-bold text-green-600">{(c.prix || 0).toLocaleString()} Ar</div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${
                  c.statut === 'LIVREE' ? 'bg-green-100 text-green-700' : c.statut === 'EN_COURS' ? 'bg-blue-100 text-blue-700' : 'bg-yellow-100 text-yellow-700'
                }`}>{({ EN_ATTENTE: 'En attente', ASSIGNEE: 'Attribuée', EN_COURS: 'En cours', LIVREE: 'Livrée', ANNULEE: 'Annulée' } as any)[c.statut] || c.statut}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
