import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { LifeBuoy, CheckCircle, Clock, XCircle } from 'lucide-react';
import { api, messageErreur } from '../api/client';
import { libelle, nomComplet } from '../utils/libelles';

export function AssistancePage() {
  const qc = useQueryClient();
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [reponse, setReponse] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['assistance'],
    queryFn: () => api.get('/assistance').then(r => r.data),
    refetchInterval: 30000,
  });

  const closeTicket = useMutation({
    mutationFn: (id: string) => api.put(`/assistance/${id}/status`, { statut: 'RESOLU' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['assistance'] }),
  });

  const repondre = useMutation({
    mutationFn: (id: string) => api.put(`/assistance/${id}/respond`, { reponse: reponse.trim() }),
    onSuccess: () => { setOuvert(null); setReponse(''); qc.invalidateQueries({ queryKey: ['assistance'] }); },
  });
  const erreur = repondre.error || closeTicket.error;

  const tickets = Array.isArray(data) ? data : (data?.items || []);

  const statutBadge = (statut: string) => {
    switch (statut) {
      case 'RESOLU': return <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded text-xs flex items-center gap-1"><CheckCircle size={12}/> Résolu</span>;
      case 'EN_ATTENTE': return <span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded text-xs flex items-center gap-1"><Clock size={12} /> En attente</span>;
      default: return <span className="px-2 py-0.5 bg-red-100 text-red-700 rounded text-xs flex items-center gap-1"><XCircle size={12} /> {libelle(statut)}</span>;
    }
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-gray-400">Chargement...</div>;
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
        <LifeBuoy size={26} /> Assistance
      </h1>
      {erreur && <div role="alert" className="mb-4 p-3 rounded-xl text-sm bg-red-100 text-red-700">{messageErreur(erreur)}</div>}
      <div className="space-y-3">
        {tickets.map((t: any) => (
          <div key={t.id} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-bold">{libelle(t.type) || 'Demande'}</div>
                <div className="text-sm text-gray-500 mt-1">{t.message}</div>
                <div className="text-xs text-gray-400 mt-2">
                  {nomComplet(t.user)} · {new Date(t.createdAt).toLocaleString('fr')}
                </div>
                {t.reponse && (
                  <div className="mt-2 p-2 bg-blue-50 dark:bg-blue-900/20 rounded text-sm">
                    Réponse : {t.reponse}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                {statutBadge(t.statut)}
                {t.statut !== 'RESOLU' && (
                  <button onClick={() => { setOuvert(ouvert === t.id ? null : t.id); setReponse(''); }}
                    className="px-3 py-1 bg-orange-600 text-white rounded-lg text-xs hover:bg-orange-700">
                    Répondre
                  </button>
                )}
                {t.statut !== 'RESOLU' && (
                  <button onClick={() => closeTicket.mutate(t.id)}
                    className="px-3 py-1 bg-green-100 text-green-700 rounded-lg text-xs hover:bg-green-200">
                    Résoudre
                  </button>
                )}
              </div>
            </div>
            {ouvert === t.id && (
              <form className="mt-3 flex flex-col sm:flex-row gap-2" onSubmit={(e: FormEvent) => { e.preventDefault(); if (reponse.trim()) repondre.mutate(t.id); }}>
                <input aria-label="Votre réponse" autoFocus required maxLength={2000} value={reponse} onChange={(e) => setReponse(e.target.value)}
                  placeholder="Votre réponse, visible par le demandeur" className="flex-1 px-3 py-2 border rounded-lg dark:bg-gray-700" />
                <button disabled={repondre.isPending} className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50">
                  {repondre.isPending ? 'Envoi...' : 'Envoyer et résoudre'}
                </button>
              </form>
            )}
          </div>
        ))}
        {tickets.length === 0 && (
          <p className="text-center text-gray-400 py-8">Aucune demande d'assistance pour le moment</p>
        )}
      </div>
    </div>
  );
}
