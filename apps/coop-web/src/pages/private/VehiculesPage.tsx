import React, { useState, useEffect } from 'react';
import { Truck, Search, CheckCircle, XCircle, Eye, Edit3, AlertTriangle } from 'lucide-react';
import { api } from '../../api/client';

export const VehiculesPage: React.FC = () => {
  const [vehicules, setVehicules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const coopId = user.cooperativeId || user.cooperative?.id;
    if (coopId) {
      api.get('/coops/' + coopId).then(res => {
        const raw = res.data.vehicules || [];
        setVehicules(raw);
      }).finally(() => setLoading(false));
    } else setLoading(false);
  }, []);

  const filtered = vehicules.filter((v: any) =>
    (v.marque + v.modele + v.immatriculation).toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500"></div></div>;

  return (
    <div className="p-6 lg:p-8 max-w-full mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Gestion des véhicules</h2>
          <p className="text-gray-500">{vehicules.length} véhicule(s) · {vehicules.filter(v => v.statut === 'ACTIF').length} actif(s)</p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher..."
              className="pl-10 pr-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 w-48" />
          </div>
        </div>
      </div>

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
                      <td className="py-3 px-4">{v.marque} {v.modele} <span className="text-xs text-gray-400">({v.annee})</span></td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${v.statut === 'ACTIF' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {v.statut === 'ACTIF' ? 'Actif' : 'Inactif'}
                        </span>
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
