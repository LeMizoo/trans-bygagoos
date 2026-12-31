import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { api } from '../../api/client';
import { parCategorie } from '../../site/outils';
import { ariary, nombre } from '../../utils/libelles';
import { Alerte, Chargement, Fenetre, Page, Saisie, Vide } from '../gestion/commun';
import { SansRestaurant, useRestaurant } from './restaurant';

export function CartePage() {
  const etat = useRestaurant();
  const { r, choix, lecture } = etat;
  const qc = useQueryClient();
  const [form, setForm] = useState<any>(null);
  const cle = ['restaurant', r?.id, 'plats'];
  const { data = [], isLoading, error } = useQuery<any[]>({ queryKey: cle, queryFn: () => api.get(`/restaurants/${r.id}/plats`).then((x) => x.data), enabled: !!r });
  const fini = () => { setForm(null); qc.invalidateQueries({ queryKey: cle }); qc.invalidateQueries({ queryKey: ['public', 'restaurants'] }); };
  const enregistrer = useMutation({ mutationFn: ({ id, ...corps }: any) => (id ? api.put(`/restaurants/${r.id}/plats/${id}`, corps) : api.post(`/restaurants/${r.id}/plats`, corps)), onSuccess: fini });
  const supprimer = useMutation({ mutationFn: (id: string) => api.delete(`/restaurants/${r.id}/plats/${id}`), onSuccess: fini });
  if (!r) return <SansRestaurant titre="Carte" etat={etat} />;

  const soumettre = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    enregistrer.mutate({ id: form.id, nom: f.get('nom'), categorie: f.get('categorie'), description: f.get('description'), prix: Number(f.get('prix')), disponible: f.get('disponible') === 'on' });
  };
  return (
    <Page titre="Carte" sous={`${r.nom} · ${nombre(data.filter((p) => p.disponible).length, 'plat disponible', 'plats disponibles')} sur ${data.length}`}
      action={<div className="flex flex-wrap gap-2">{choix}{!lecture && <button className="btn-gestion" onClick={() => { enregistrer.reset(); setForm({ disponible: true }); }}><Plus size={18} /> Ajouter un plat</button>}</div>}>
      <Alerte erreur={error || supprimer.error || (!form && enregistrer.error)} />
      {isLoading ? <Chargement /> : data.length === 0 ? <Vide>La carte est vide. Ajoutez vos plats et boissons pour prendre des commandes.</Vide> : parCategorie(data).map(([categorie, plats]) => (
        <section key={categorie} className="carte">
          <h3 className="text-lg font-bold">{categorie}</h3>
          <ul className="mt-2 divide-y divide-gray-200 dark:divide-gray-700">
            {plats.map((p: any) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className={p.disponible ? '' : 'opacity-60'}><p className="font-semibold">{p.nom}{!p.disponible && ' (épuisé)'}</p>{p.description && <p className="text-sm text-gray-500">{p.description}</p>}</div>
                <div className="flex items-center gap-2"><span className="font-bold">{ariary(p.prix)}</span>
                  {!lecture && <><button disabled={enregistrer.isPending} className="btn-leger" onClick={() => enregistrer.mutate({ id: p.id, disponible: !p.disponible })}>{p.disponible ? 'Marquer épuisé' : 'Remettre'}</button><button className="btn-leger" onClick={() => { enregistrer.reset(); setForm(p); }}>Modifier</button></>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {form && (
        <Fenetre titre={form.id ? 'Modifier le plat' : 'Nouveau plat'} onFermer={() => setForm(null)}>
          <form onSubmit={soumettre} className="grid gap-4 sm:grid-cols-2">
            <Saisie label="Nom"><input name="nom" required maxLength={100} defaultValue={form.nom} className="champ-gestion" /></Saisie>
            <Saisie label="Prix (Ar)"><input name="prix" type="number" required min={0} step={100} defaultValue={form.prix} className="champ-gestion" /></Saisie>
            <Saisie label="Rubrique" large><input name="categorie" list="rubriques" maxLength={50} defaultValue={form.categorie ?? ''} placeholder="Plats, Boissons, Petit-déjeuner" className="champ-gestion" /></Saisie>
            <datalist id="rubriques">{[...new Set(data.map((p) => p.categorie).filter(Boolean))].map((c) => <option key={c} value={c} />)}</datalist>
            <Saisie label="Description" large><input name="description" maxLength={300} defaultValue={form.description ?? ''} className="champ-gestion" /></Saisie>
            <label className="flex items-center gap-2 sm:col-span-2"><input name="disponible" type="checkbox" defaultChecked={form.disponible} className="h-5 w-5" /> Disponible aujourd'hui</label>
            <div className="sm:col-span-2"><Alerte erreur={enregistrer.error} /></div>
            <button disabled={enregistrer.isPending} className="btn-gestion">{enregistrer.isPending ? 'Enregistrement...' : 'Enregistrer'}</button>
            {form.id && <button type="button" className="btn-leger text-red-700 dark:text-red-300" onClick={() => { if (confirm(`Supprimer « ${form.nom} » de la carte ?`)) supprimer.mutate(form.id); }}>Supprimer</button>}
          </form>
        </Fenetre>
      )}
    </Page>
  );
}
