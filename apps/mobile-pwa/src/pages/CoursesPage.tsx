import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../stores/authStore';
import apiClient, { messageErreur } from '../api/client';
import { useAlerte } from '../components/Alerte';
import { ariary, heure, jour, nombre } from '../utils/format';

const TYPES: Record<string, string> = {
  NORMALE: 'Course', ADY_VAROTRA: 'Ady varotra', LOCATION_JOURNALIERE: 'Location à la journée', TOUR: 'Tour', FORFAIT: 'Forfait',
};
const STATUTS: Record<string, string> = {
  TERMINE: 'Terminée', EN_ATTENTE: 'En attente', ASSIGNEE: 'Attribuée', EN_COURS: 'En cours', LIVREE: 'Livrée', ANNULEE: 'Annulée', ANNULE: 'Annulée',
};

const annulee = (x: any) => ['ANNULEE', 'ANNULE'].includes(x.statut);
const aLivrer = (x: any) => ['EN_ATTENTE', 'ASSIGNEE', 'EN_COURS'].includes(x.statut);
const PAR_PAGE = 30;

export default function CoursesPage() {
  const { chauffeur, estLivreur } = useAuth();
  const qc = useQueryClient();
  const { alerte, afficher } = useAlerte();
  const [vue, setVue] = useState<'encours' | 'terminees'>('encours');
  const [visibles, setVisibles] = useState(PAR_PAGE);
  const { data: tout = [], isLoading, error } = useQuery<any[]>({
    queryKey: ['activite', chauffeur?.id],
    queryFn: () => apiClient.get(estLivreur ? '/commandes' : '/courses').then((r) => r.data),
    refetchInterval: 60000,
  });

  const changerStatut = useMutation({
    mutationFn: ({ id, statut }: { id: string; statut: string }) => apiClient.put(`/commandes/${id}/statut`, { statut }),
    onSuccess: (_, { statut }) => {
      afficher(true, statut === 'LIVREE' ? 'Livraison terminée. Bravo !' : 'Livraison commencée. Bonne route !');
      qc.invalidateQueries({ queryKey: ['activite'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => afficher(false, messageErreur(err)),
  });

  const avancer = (x: any, statut: string) => {
    // Un livreur ne peut pas rouvrir une livraison terminée.
    if (statut === 'LIVREE' && !confirm(`Confirmer la livraison ${x.reference} ? Vous ne pourrez pas revenir en arrière.`)) return;
    changerStatut.mutate({ id: x.id, statut });
  };

  if (isLoading) return <p className="loading">Chargement...</p>;
  if (error) return <p role="alert" className="loading">{messageErreur(error)}</p>;

  const dateDe = (x: any): string => (estLivreur ? x.createdAt : x.dateCourse);
  const enCours = tout.filter(aLivrer);
  const liste = !estLivreur ? tout : vue === 'encours' ? enCours : tout.filter((x) => !aLivrer(x));
  const jours: { titre: string; lignes: any[] }[] = [];
  for (const x of liste.slice(0, visibles)) {
    const titre = jour(dateDe(x));
    const dernier = jours[jours.length - 1];
    if (dernier?.titre === titre) dernier.lignes.push(x);
    else jours.push({ titre, lignes: [x] });
  }

  return (
    <div>
      {alerte}
      {estLivreur && (
        <div className="finances-tabs">
          <button className={`finances-tab ${vue === 'encours' ? 'active' : ''}`} aria-pressed={vue === 'encours'} onClick={() => { setVue('encours'); setVisibles(PAR_PAGE); }}>À livrer ({enCours.length})</button>
          <button className={`finances-tab ${vue === 'terminees' ? 'active' : ''}`} aria-pressed={vue === 'terminees'} onClick={() => { setVue('terminees'); setVisibles(PAR_PAGE); }}>Terminées ({tout.length - enCours.length})</button>
        </div>
      )}
      {liste.length === 0 && (
        <p className="loading">{!estLivreur ? "Aucune course pour l'instant." : vue === 'encours' ? 'Aucune livraison à faire.' : "Aucune livraison terminée pour l'instant."}</p>
      )}
      {jours.map(({ titre, lignes }) => (
        <section key={titre + dateDe(lignes[0])}>
          <h3 className="jour">{titre}</h3>
          {lignes.map((x) => {
            const suivant = !estLivreur ? null
              : x.statut === 'EN_COURS' ? { statut: 'LIVREE', label: 'Marquer comme livrée' }
                : aLivrer(x) ? { statut: 'EN_COURS', label: 'Commencer la livraison' } : null;
            const trajet = [x.depart, x.arrivee].filter((l) => l && l !== 'Non précisé').join(' → ');
            return (
              <div key={x.id} className="card">
                <div className="ligne">
                  <div style={{ minWidth: 0 }}>
                    <div className="course-titre">{estLivreur ? x.reference : TYPES[x.type] || 'Course'}</div>
                    {(estLivreur ? x.description : trajet) && <div className="course-detail">{estLivreur ? x.description : trajet}</div>}
                    <div className="course-date">
                      {[heure(dateDe(x)), !estLivreur && x.distance > 0 && `${x.distance.toLocaleString('fr-FR')} km`, estLivreur && x.vehicule?.immatriculation].filter(Boolean).join(' · ')}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="course-price" style={annulee(x) ? { textDecoration: 'line-through', color: '#50605A' } : undefined}>{ariary(x.prix)}</div>
                    {(estLivreur || x.statut !== 'TERMINE') && <span className={`etiquette ${x.statut}`}>{STATUTS[x.statut] || x.statut}</span>}
                  </div>
                </div>
                {suivant && (
                  <button className="btn-primary" style={{ marginTop: 12 }} disabled={changerStatut.isPending} onClick={() => avancer(x, suivant.statut)}>{suivant.label}</button>
                )}
              </div>
            );
          })}
        </section>
      ))}
      {liste.length > visibles && (
        <button className="back-btn large" onClick={() => setVisibles(visibles + PAR_PAGE)}>Afficher {nombre(Math.min(PAR_PAGE, liste.length - visibles), 'ligne')} de plus</button>
      )}
    </div>
  );
}
