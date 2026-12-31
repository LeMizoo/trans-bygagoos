import type { FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Alerte, Chargement, Page, Saisie, Vide } from './commun';

/** Fiche d'une structure sur le site public. Utilisée par son gérant, ou par l'équipe avec `ressource` et `id`. */
export function FichePublique({ ressource, id }: { ressource: 'flottes' | 'coops'; id: string }) {
  const qc = useQueryClient();
  const { data: s, isLoading, error } = useQuery<any>({ queryKey: ['structure', ressource, id], queryFn: () => api.get(`/${ressource}/${id}`).then((r) => r.data) });
  const enregistrer = useMutation({
    mutationFn: (corps: any) => api.put(`/${ressource}/${id}`, corps),
    onSuccess: ({ data }) => {
      qc.setQueryData(['structure', ressource, id], data);
      qc.invalidateQueries({ queryKey: ['public'] });
    },
  });
  if (isLoading) return <Chargement />;
  if (!s) return <Alerte erreur={error} />;

  const soumettre = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    enregistrer.mutate({ nom: f.nom, ville: f.ville.trim(), telephone: f.telephone.trim(), adresse: f.adresse.trim(), description: f.description.trim(), visible: f.visible === 'on' });
  };
  return (
    <form key={s.updatedAt} onSubmit={soumettre} onChange={() => enregistrer.isSuccess && enregistrer.reset()} className="carte grid max-w-3xl gap-4 sm:grid-cols-2">
      <label className="flex items-start gap-3 rounded-xl bg-gray-100 p-4 dark:bg-gray-700/50 sm:col-span-2">
        <input name="visible" type="checkbox" defaultChecked={s.visible} className="mt-1 h-5 w-5" />
        <span><strong className="block">Afficher sur le site</strong><span className="text-sm text-gray-500">Le nom, la ville, l'adresse, le téléphone et la présentation deviennent visibles de tous, et les clients peuvent envoyer des demandes.</span></span>
      </label>
      <Saisie label="Nom"><input name="nom" required maxLength={100} defaultValue={s.nom} className="champ-gestion" /></Saisie>
      <Saisie label="Ville"><input name="ville" maxLength={80} defaultValue={s.ville ?? ''} className="champ-gestion" /></Saisie>
      <Saisie label="Téléphone pour les clients"><input name="telephone" type="tel" maxLength={30} defaultValue={s.telephone ?? ''} className="champ-gestion" /></Saisie>
      <Saisie label="Adresse"><input name="adresse" maxLength={200} defaultValue={s.adresse ?? ''} className="champ-gestion" /></Saisie>
      <Saisie label="Présentation" large><textarea name="description" rows={4} maxLength={600} defaultValue={s.description ?? ''} placeholder="Vos services, vos horaires, vos lignes habituelles." className="champ-gestion" /></Saisie>
      <div className="sm:col-span-2"><Alerte erreur={enregistrer.error} />{enregistrer.isSuccess && <p role="status" className="rounded-xl bg-green-100 p-3 text-sm text-green-800">Page enregistrée.</p>}</div>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button disabled={enregistrer.isPending} className="btn-gestion">{enregistrer.isPending ? 'Enregistrement...' : 'Enregistrer'}</button>
        {s.visible && <a href={`/transporteurs/${s.code}`} target="_blank" rel="noopener noreferrer" className="btn-leger">Voir la page <ExternalLink size={14} /></a>}
      </div>
    </form>
  );
}

export function PagePubliquePage() {
  const { user } = useAuth();
  const flotte = user?.role === 'GERANT_FLOTTE';
  const id = flotte ? user?.flotteId : user?.cooperativeId;
  return (
    <Page titre="Page publique" sous="Ce que les clients voient de votre structure sur le site.">
      {id ? <FichePublique ressource={flotte ? 'flottes' : 'coops'} id={id} /> : <Vide>Votre compte n'est rattaché à aucune structure. Contactez l'équipe ByGagoos.</Vide>}
    </Page>
  );
}
