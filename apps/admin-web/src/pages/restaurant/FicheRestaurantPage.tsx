import type { FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import { api } from '../../api/client';
import { Alerte, Page, Saisie } from '../gestion/commun';
import { SansRestaurant, useRestaurant } from './restaurant';

export function FicheRestaurantPage() {
  const etat = useRestaurant();
  const { r, choix, lecture, equipe } = etat;
  const qc = useQueryClient();
  const enregistrer = useMutation({
    mutationFn: (corps: any) => api.put(`/restaurants/${r.id}`, corps),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['restaurants'] }); qc.invalidateQueries({ queryKey: ['public', 'restaurants'] }); },
  });
  if (!r) return <SansRestaurant titre="Page publique" etat={etat} />;
  const actif = r.statut === 'ACTIF';
  const soumettre = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    enregistrer.mutate({ nom: f.nom, emplacement: f.emplacement, horaires: f.horaires, telephone: f.telephone, description: f.description, visible: f.visible === 'on', reservations: f.reservations === 'on' });
  };
  return (
    <Page titre="Page publique" sous={`${r.nom}${actif ? '' : ' · suspendu'}`}
      action={<div className="flex flex-wrap gap-2">{choix}{equipe && !lecture && <button className="btn-leger" onClick={() => { if (!actif || confirm(`Suspendre ${r.nom} ? Il disparaît du site public.`)) enregistrer.mutate({ statut: actif ? 'INACTIF' : 'ACTIF' }); }}>{actif ? 'Suspendre' : 'Réactiver'}</button>}</div>}>
      <form key={r.id + r.updatedAt} onSubmit={soumettre} onChange={() => enregistrer.isSuccess && enregistrer.reset()} className="carte max-w-3xl">
        <fieldset disabled={lecture} className="grid gap-4 sm:grid-cols-2">
          <label className="flex items-start gap-3 rounded-xl bg-gray-100 p-4 dark:bg-gray-700/50 sm:col-span-2">
            <input name="visible" type="checkbox" defaultChecked={r.visible} className="mt-1 h-5 w-5" />
            <span><strong className="block">Afficher sur le site</strong><span className="text-sm text-gray-500">La carte et ces informations deviennent visibles de tous, et les voyageurs peuvent commander.</span></span>
          </label>
          <label className="flex items-start gap-3 rounded-xl bg-gray-100 p-4 dark:bg-gray-700/50 sm:col-span-2">
            <input name="reservations" type="checkbox" defaultChecked={r.reservations} className="mt-1 h-5 w-5" />
            <span><strong className="block">Accepter les réservations de table sur le site</strong><span className="text-sm text-gray-500">Chaque demande arrive dans « Salle » ; vous la confirmez par téléphone.</span></span>
          </label>
          <Saisie label="Nom"><input name="nom" required maxLength={100} defaultValue={r.nom} className="champ-gestion" /></Saisie>
          <Saisie label="Téléphone"><input name="telephone" type="tel" defaultValue={r.telephone ?? ''} className="champ-gestion" /></Saisie>
          <Saisie label="Emplacement dans la gare"><input name="emplacement" maxLength={150} defaultValue={r.emplacement ?? ''} className="champ-gestion" /></Saisie>
          <Saisie label="Horaires"><input name="horaires" maxLength={150} defaultValue={r.horaires ?? ''} placeholder="Tous les jours, 5 h à 21 h" className="champ-gestion" /></Saisie>
          <Saisie label="Présentation" large><textarea name="description" rows={3} maxLength={600} defaultValue={r.description ?? ''} className="champ-gestion" /></Saisie>
          <div className="sm:col-span-2"><Alerte erreur={enregistrer.error} />{enregistrer.isSuccess && <p role="status" className="rounded-xl bg-green-100 p-3 text-sm text-green-800">Page enregistrée.</p>}</div>
          {!lecture && <button disabled={enregistrer.isPending} className="btn-gestion justify-self-start">{enregistrer.isPending ? 'Enregistrement...' : 'Enregistrer'}</button>}
        </fieldset>
        {r.visible && actif && <a href={`/restaurant/${r.code}`} target="_blank" rel="noopener noreferrer" className="btn-leger mt-4">Voir la page <ExternalLink size={14} /></a>}
      </form>
    </Page>
  );
}
