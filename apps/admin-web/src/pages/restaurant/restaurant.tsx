import { type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { estEquipe, useAuth } from '../../context/AuthContext';
import { Alerte, Chargement, Page, Vide } from '../gestion/commun';

/** Restaurant affiché : celui du compte, ou celui que l'équipe choisit dans la liste. */
export function useRestaurant() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const { data = [], isLoading, error } = useQuery<any[]>({ queryKey: ['restaurants'], queryFn: () => api.get('/restaurants').then((r) => r.data) });
  const r = data.find((x) => x.id === params.get('r')) ?? data[0];
  const choix = data.length > 1 && (
    <select aria-label="Restaurant" value={r.id} onChange={(e) => setParams({ r: e.target.value }, { replace: true })} className="champ-gestion mt-0 w-auto">
      {data.map((x) => <option key={x.id} value={x.id}>{x.nom}</option>)}
    </select>
  );
  return { r, choix, isLoading, error, lecture: user?.role === 'SUPPORT', equipe: estEquipe(user?.role ?? '') };
}

export function SansRestaurant({ titre, etat }: { titre: string; etat: ReturnType<typeof useRestaurant> }): ReactNode {
  return (
    <Page titre={titre}>
      <Alerte erreur={etat.error} />
      {etat.isLoading ? <Chargement /> : !etat.error && <Vide>{etat.equipe ? 'Aucun restaurant. Créez-en un depuis « Restaurants ».' : "Votre compte n'est rattaché à aucun restaurant. Contactez l'équipe ByGagoos."}</Vide>}
    </Page>
  );
}
