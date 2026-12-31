import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { ariary } from '../../utils/libelles';
import { Alerte, Chargement, Etat, leJour, Page, Vide } from '../gestion/commun';

export function AtelierResumePage() {
  const { data: r, isLoading, error } = useQuery<any>({ queryKey: ['atelier', 'resume'], queryFn: () => api.get('/atelier/resume').then((x) => x.data) });
  const { data: commandes = [] } = useQuery<any[]>({ queryKey: ['atelier', 'commandes'], queryFn: () => api.get('/atelier/commandes').then((x) => x.data) });
  const prochaines = commandes
    .filter((c) => !['DEVIS', 'LIVREE', 'ANNULEE'].includes(c.statut))
    .sort((a, b) => (a.echeance ?? '9').localeCompare(b.echeance ?? '9')).slice(0, 8);

  return (
    <Page titre="Atelier" sous="Commandes de sérigraphie, clients et créations.">
      <Alerte erreur={error} />
      {isLoading ? <Chargement /> : r && (
        <>
          <ul className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            {[
              ['/gestion-atelier/devis', 'Devis à préparer', r.devisRecus], ['/gestion-atelier/commandes', 'Commandes en cours', r.enCours],
              ['/gestion-atelier/commandes', 'En retard', r.enRetard], ['/gestion-atelier/commandes', 'Encaissé ce mois', ariary(r.encaisseMois)],
              ['/gestion-atelier/commandes', 'Reste à encaisser', ariary(r.resteAPayer)],
            ].map(([lien, label, valeur]) => (
              <li key={label as string}><Link to={lien as string} className="carte block h-full hover:border-indigo-500"><span className="block text-2xl font-extrabold">{valeur}</span><span className="text-sm text-gray-500">{label}</span></Link></li>
            ))}
          </ul>
          <section>
            <h3 className="mb-3 text-lg font-bold">À livrer</h3>
            {prochaines.length === 0 ? <Vide>Aucune commande en cours.</Vide> : (
              <ul className="carte divide-y py-2">
                {prochaines.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <span><strong>{c.titre}</strong><span className="block text-sm text-gray-500">{c.client.nom}{c.echeance && ` · pour le ${leJour(c.echeance)}`}</span></span>
                    <Etat code={c.statut} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </Page>
  );
}
