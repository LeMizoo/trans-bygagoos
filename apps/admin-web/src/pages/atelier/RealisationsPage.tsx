import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { urlRealisation, type Realisation } from '../../site/outils';
import { nombre } from '../../utils/libelles';
import { Alerte, Chargement, Fenetre, Page, Saisie, Vide } from '../gestion/commun';

/** Réduit la photo dans le navigateur : un cliché de téléphone pèse plusieurs mégaoctets. */
async function reduire(fichier: File): Promise<string> {
  const image = await createImageBitmap(fichier).catch(() => { throw new Error('Image illisible : utilisez une photo JPEG, PNG ou WebP.'); });
  const echelle = Math.min(1, 1000 / Math.max(image.width, image.height));
  const toile = document.createElement('canvas');
  toile.width = Math.round(image.width * echelle);
  toile.height = Math.round(image.height * echelle);
  const dessin = toile.getContext('2d')!;
  dessin.fillStyle = '#fff';
  dessin.fillRect(0, 0, toile.width, toile.height);
  dessin.drawImage(image, 0, 0, toile.width, toile.height);
  for (const qualite of [0.82, 0.65, 0.45]) {
    const donnees = toile.toDataURL('image/jpeg', qualite);
    if (donnees.length < 600_000) return donnees;
  }
  throw new Error("L'image reste trop lourde. Choisissez-en une plus petite.");
}

export function RealisationsPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const lecture = user?.role === 'SUPPORT';
  const [form, setForm] = useState<any>(null);
  const { data = [], isLoading, error } = useQuery<Realisation[]>({ queryKey: ['atelier', 'realisations'], queryFn: () => api.get('/atelier/realisations').then((r) => r.data) });
  const fini = () => { setForm(null); qc.invalidateQueries({ queryKey: ['atelier'] }); qc.invalidateQueries({ queryKey: ['public', 'realisations'] }); };
  const enregistrer = useMutation({
    mutationFn: async ({ id, fichier, ...corps }: any) => {
      if (fichier?.size) corps.photo = await reduire(fichier);
      return id ? api.put(`/atelier/realisations/${id}`, corps) : api.post('/atelier/realisations', corps);
    },
    onSuccess: fini,
  });
  const supprimer = useMutation({ mutationFn: (id: string) => api.delete(`/atelier/realisations/${id}`), onSuccess: fini });
  const lireErreur = (e: any) => (e && !e.isAxiosError ? e.message : e);

  return (
    <Page titre="Créations" sous={`${nombre(data.filter((r) => r.publiee).length, 'création visible', 'créations visibles')} sur le site`}
      action={!lecture && <button className="btn-gestion" onClick={() => { enregistrer.reset(); setForm({ publiee: true }); }}><Plus size={18} /> Ajouter une création</button>}>
      <Alerte erreur={error || supprimer.error} />
      {isLoading ? <Chargement /> : data.length === 0 ? <Vide>Aucune création. Ajoutez une photo pour la montrer sur le site.</Vide> : (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {data.map((r) => (
            <li key={r.id} className={`carte p-3 ${r.publiee ? '' : 'opacity-60'}`}>
              <img src={urlRealisation(r)} alt="" loading="lazy" className="aspect-square w-full rounded-xl object-cover" />
              <p className="mt-2 font-bold">{r.titre}</p>
              <p className="text-sm text-gray-500">{r.categorie}{!r.publiee && ' (masquée)'}</p>
              {!lecture && <button className="btn-leger mt-2 w-full" onClick={() => { enregistrer.reset(); setForm(r); }}>Modifier</button>}
            </li>
          ))}
        </ul>
      )}
      {form && (
        <Fenetre titre={form.id ? 'Modifier la création' : 'Nouvelle création'} onFermer={() => setForm(null)}>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e: FormEvent<HTMLFormElement>) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            enregistrer.mutate({ id: form.id, titre: f.get('titre'), categorie: f.get('categorie'), description: f.get('description'), publiee: f.get('publiee') === 'on', fichier: f.get('photo') });
          }}>
            <Saisie label="Titre"><input name="titre" required maxLength={100} defaultValue={form.titre} className="champ-gestion" /></Saisie>
            <Saisie label="Thème"><input name="categorie" maxLength={50} defaultValue={form.categorie ?? ''} list="themes" className="champ-gestion" /></Saisie>
            <datalist id="themes">{[...new Set(data.map((r) => r.categorie).filter(Boolean))].map((c) => <option key={c} value={c!} />)}</datalist>
            <Saisie label="Description" large><textarea name="description" rows={2} maxLength={500} defaultValue={form.description ?? ''} className="champ-gestion" /></Saisie>
            <Saisie label={form.id ? 'Remplacer la photo (facultatif)' : 'Photo'} large><input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required={!form.id} className="champ-gestion" /></Saisie>
            <label className="flex items-center gap-2 sm:col-span-2"><input name="publiee" type="checkbox" defaultChecked={form.publiee} className="h-5 w-5" /> Visible sur le site</label>
            <div className="sm:col-span-2"><Alerte erreur={lireErreur(enregistrer.error)} /></div>
            <button disabled={enregistrer.isPending} className="btn-gestion">{enregistrer.isPending ? 'Envoi...' : 'Enregistrer'}</button>
            {form.id && <button type="button" className="btn-leger text-red-700 dark:text-red-300" onClick={() => { if (confirm(`Supprimer « ${form.titre} » ?`)) supprimer.mutate(form.id); }}>Supprimer</button>}
          </form>
        </Fenetre>
      )}
    </Page>
  );
}
