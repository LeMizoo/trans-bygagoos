import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Phone } from 'lucide-react';
import apiClient, { messageErreur } from '../api/client';
import { useAuth } from '../stores/authStore';
import { ariary, heure, jour } from '../utils/format';

interface Mission {
  id: string; code: string; type: string; statut: string; nom: string; telephone: string;
  depart: string; arrivee: string | null; dateSouhaitee: string | null; details: string | null; prix: number | null;
}

/** Demandes des clients du site confiées par le gérant ; la carte n'apparaît que s'il y en a. */
export default function Missions({ afficher }: { afficher: (ok: boolean, texte: string) => void }) {
  const qc = useQueryClient();
  const { chauffeur } = useAuth();
  const { data = [] } = useQuery<Mission[]>({
    queryKey: ['missions', chauffeur?.id],
    queryFn: () => apiClient.get('/demandes').then((r) => r.data),
    refetchInterval: 30000,
  });
  const avancer = useMutation({
    mutationFn: ({ id, statut }: { id: string; statut: string }) => apiClient.put(`/demandes/${id}`, { statut }),
    onSuccess: (_, { statut }) => afficher(true, statut === 'EN_COURS' ? 'Bonne route !' : 'Mission terminée, ajoutée à vos recettes.'),
    onError: (err) => afficher(false, messageErreur(err)),
    onSettled: () => ['missions', 'dashboard', 'activite'].forEach((cle) => qc.invalidateQueries({ queryKey: [cle] })),
  });

  const missions = data.filter((m) => m.statut === 'ACCEPTEE' || m.statut === 'EN_COURS');
  if (!missions.length) return null;

  return (
    <section className="card" aria-labelledby="t-missions">
      <h2 id="t-missions" className="card-title">{missions.length > 1 ? `${missions.length} missions à faire` : 'Mission à faire'}</h2>
      {missions.map((m) => {
        const enRoute = m.statut === 'EN_COURS';
        return (
          <article key={m.id} className="mission">
            <strong>{m.depart}{m.arrivee && ` → ${m.arrivee}`}</strong>
            <p>{m.dateSouhaitee ? `${jour(m.dateSouhaitee)}, ${heure(m.dateSouhaitee)}` : 'Dès que possible'} · {m.prix ? ariary(m.prix) : 'prix à fixer par votre gérant'}</p>
            {m.details && <p>{m.details}</p>}
            <a className="mission-tel" href={`tel:${m.telephone.replace(/[^+\d]/g, '')}`}><Phone size={16} aria-hidden="true" /> {m.nom}, {m.telephone}</a>
            <button className="btn-primary" disabled={avancer.isPending || (enRoute && !m.prix)} onClick={() => avancer.mutate({ id: m.id, statut: enRoute ? 'TERMINEE' : 'EN_COURS' })}>
              {enRoute ? 'Terminer la mission' : 'Je suis en route'}
            </button>
          </article>
        );
      })}
    </section>
  );
}
