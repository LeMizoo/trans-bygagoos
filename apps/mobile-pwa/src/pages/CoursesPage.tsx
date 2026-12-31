import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../stores/authStore';
import apiClient, { messageErreur } from '../api/client';
import { useAlerte } from '../components/Alerte';

const TYPES: Record<string, string> = {
  NORMALE: 'Course', ADY_VAROTRA: 'Ady varotra', LOCATION_JOURNALIERE: 'Location à la journée', TOUR: 'Tour', FORFAIT: 'Forfait',
};
const STATUTS: Record<string, string> = {
  EN_ATTENTE: 'En attente', ASSIGNEE: 'Attribuée', EN_COURS: 'En cours', LIVREE: 'Livrée', ANNULEE: 'Annulée',
};

export default function CoursesPage() {
  const { chauffeur, estLivreur } = useAuth();
  const qc = useQueryClient();
  const { alerte, afficher } = useAlerte();
  const { data: liste = [], isLoading, error } = useQuery<any[]>({
    queryKey: ['activite', chauffeur?.id],
    queryFn: () => apiClient.get(estLivreur ? '/commandes' : '/courses').then((r) => r.data),
  });

  const changerStatut = useMutation({
    mutationFn: ({ id, statut }: { id: string; statut: string }) => apiClient.put(`/commandes/${id}/statut`, { statut }),
    onSuccess: () => {
      afficher(true, 'Livraison mise à jour.');
      qc.invalidateQueries({ queryKey: ['activite'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => afficher(false, messageErreur(err)),
  });

  if (isLoading) return <p className="loading">Chargement...</p>;
  if (error) return <p role="alert" className="loading">{messageErreur(error)}</p>;
  if (liste.length === 0) return <p className="loading">{estLivreur ? "Aucune livraison pour l'instant." : "Aucune course pour l'instant."}</p>;

  return (
    <div>
      {alerte}
      {liste.slice(0, 50).map((x) => {
        const suivant = !estLivreur ? null
          : x.statut === 'EN_COURS' ? { statut: 'LIVREE', label: 'Marquer comme livrée' }
            : ['EN_ATTENTE', 'ASSIGNEE'].includes(x.statut) ? { statut: 'EN_COURS', label: 'Commencer la livraison' } : null;
        return (
          <div key={x.id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <div style={{ fontWeight: 'bold', color: '#DAA520', fontSize: 14 }}>{estLivreur ? x.reference : TYPES[x.type] || 'Course'}</div>
                <div style={{ fontSize: 13 }}>{estLivreur ? x.description : [x.depart, x.arrivee].filter((l) => l && l !== 'Non précisé').join(' → ')}</div>
                <div className="course-date">
                  {new Date(estLivreur ? x.createdAt : x.dateCourse).toLocaleString('fr', { dateStyle: 'medium', timeStyle: 'short' })}
                  {estLivreur && ` · ${STATUTS[x.statut] || x.statut}`}
                </div>
              </div>
              <div className="course-price" style={{ whiteSpace: 'nowrap' }}>{x.prix.toLocaleString('fr')} Ar</div>
            </div>
            {suivant && (
              <button className="btn-primary" style={{ marginTop: 10 }} disabled={changerStatut.isPending}
                onClick={() => changerStatut.mutate({ id: x.id, statut: suivant.statut })}>{suivant.label}</button>
            )}
          </div>
        );
      })}
    </div>
  );
}
