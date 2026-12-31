import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { nombre } from '../../utils/libelles';
import { Alerte, Chargement, Etat, Page, quand, telephone, Vide } from './commun';

export function MessagesPage({ devis = false }: { devis?: boolean }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [traites, setTraites] = useState(false);
  const { data = [], isLoading, error } = useQuery<any[]>({ queryKey: ['messages'], queryFn: () => api.get('/messages').then((r) => r.data) });
  const modifier = useMutation({ mutationFn: ({ id, statut }: any) => api.put(`/messages/${id}`, { statut }), onSuccess: () => qc.invalidateQueries({ queryKey: ['messages'] }) });
  const liste = data.filter((m) => m.type === (devis ? 'DEVIS' : 'CONTACT'));
  const visibles = liste.filter((m) => (m.statut === 'TRAITE') === traites);

  return (
    <Page titre={devis ? 'Demandes de devis' : 'Messages du site'} sous={`${nombre(liste.filter((m) => m.statut === 'NOUVEAU').length, 'message')} à traiter`}
      action={<button className="btn-leger" aria-pressed={traites} onClick={() => setTraites(!traites)}>{traites ? 'Voir les messages à traiter' : 'Voir les messages traités'}</button>}>
      <Alerte erreur={error || modifier.error} />
      {isLoading ? <Chargement /> : visibles.length === 0 ? <Vide>{traites ? 'Aucun message traité.' : 'Tout est traité.'}</Vide> : (
        <ul className="space-y-3">
          {visibles.map((m) => (
            <li key={m.id} className="carte">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <p><strong>{m.nom}</strong> <span className="text-gray-500">· {quand(m.createdAt)}</span></p>
                <Etat code={m.statut} />
              </div>
              <p className="mt-2 whitespace-pre-line">{m.message}</p>
              <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
                {telephone(m.telephone)}
                {m.email && <a href={`mailto:${m.email}`} className="underline underline-offset-2">{m.email}</a>}
                {user?.role !== 'SUPPORT' && <button disabled={modifier.isPending} className="btn-leger ml-auto" onClick={() => modifier.mutate({ id: m.id, statut: traites ? 'NOUVEAU' : 'TRAITE' })}>{traites ? 'Remettre à traiter' : 'Marquer comme traité'}</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
