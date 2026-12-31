import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { api } from '../../api/client';
import { nombre } from '../../utils/libelles';
import { Alerte, Chargement, Fenetre, leJour, Page, quand, Saisie, Vide } from '../gestion/commun';
import { SansRestaurant, useRestaurant } from './restaurant';

const MOTIFS: [string, string][] = [['ACHAT', 'Achat, entrée'], ['CONSOMMATION', 'Utilisé en cuisine'], ['PERTE', 'Perte ou casse'], ['INVENTAIRE', 'Inventaire, quantité comptée']];
const COURT: Record<string, string> = { ACHAT: 'Achat', CONSOMMATION: 'Cuisine', PERTE: 'Perte', INVENTAIRE: 'Inventaire' };
const qte = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 3 });
/** « 12 bouteilles », mais « 12 kg ». */
const unite = (n: number, u: string) => (n >= 2 && u.length > 3 && !/[sxz]$/.test(u) ? `${u}s` : u);
const SEMAINE = 7 * 86400_000;

export function StockPage() {
  const etat = useRestaurant();
  const { r, choix, lecture } = etat;
  const qc = useQueryClient();
  const [form, setForm] = useState<any>(null);
  const [mouvement, setMouvement] = useState<any>(null);
  const [motif, setMotif] = useState('ACHAT');
  const base = `/restaurants/${r?.id}/stock`;
  const { data = [], isLoading, error } = useQuery<any[]>({ queryKey: ['restaurant', r?.id, 'stock'], queryFn: () => api.get(base).then((x) => x.data), enabled: !!r });
  const { data: historique = [] } = useQuery<any[]>({ queryKey: ['restaurant', r?.id, 'mouvements'], queryFn: () => api.get(`${base}/mouvements`).then((x) => x.data), enabled: !!r });
  const fini = () => { setForm(null); setMouvement(null); qc.invalidateQueries({ queryKey: ['restaurant', r?.id] }); };
  const enregistrer = useMutation({ mutationFn: ({ id, ...corps }: any) => (id ? api.put(`${base}/${id}`, corps) : api.post(base, corps)), onSuccess: fini });
  const retirer = useMutation({ mutationFn: (id: string) => api.delete(`${base}/${id}`), onSuccess: fini });
  const bouger = useMutation({ mutationFn: ({ id, ...corps }: any) => api.post(`${base}/${id}/mouvements`, corps), onSuccess: fini });
  if (!r) return <SansRestaurant titre="Stock" etat={etat} />;

  const bas = (a: any) => a.quantite <= a.seuil;
  const perime = (a: any) => a.peremption && new Date(a.peremption).getTime() - Date.now() < SEMAINE;
  const articles = [...data].sort((a, b) => Number(bas(b)) - Number(bas(a)));
  const champs = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>; };
  return (
    <Page titre="Stock" sous={`${r.nom} · ${nombre(data.filter(bas).length, 'article')} à racheter`}
      action={<div className="flex flex-wrap gap-2">{choix}{!lecture && <button className="btn-gestion" onClick={() => { enregistrer.reset(); setForm({}); }}><Plus size={18} /> Nouvel article</button>}</div>}>
      <Alerte erreur={error || retirer.error} />
      {isLoading ? <Chargement /> : data.length === 0 ? <Vide>Aucun article. Ajoutez vos ingrédients et boissons, puis enregistrez les achats et les sorties.</Vide> : (
        <ul className="carte divide-y divide-gray-200 py-2 dark:divide-gray-700">
          {articles.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-semibold">{a.nom}{bas(a) && <span className="ml-2 rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-800">{a.quantite === 0 ? 'Épuisé' : 'À racheter'}</span>}</p>
                <p className="text-sm text-gray-500">{[a.categorie, `alerte à ${qte(a.seuil)} ${unite(a.seuil, a.unite)}`, a.fournisseur].filter(Boolean).join(' · ')}</p>
                {a.peremption && <p className={`text-sm ${perime(a) ? 'font-bold text-red-700 dark:text-red-300' : 'text-gray-500'}`}>À utiliser avant le {leJour(a.peremption)}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2"><span className="mr-2 text-xl font-bold">{qte(a.quantite)} <span className="text-sm font-medium">{unite(a.quantite, a.unite)}</span></span>
                {!lecture && <><button className="btn-leger" onClick={() => { bouger.reset(); setMotif('ACHAT'); setMouvement(a); }}>Entrée ou sortie</button><button className="btn-leger" onClick={() => { enregistrer.reset(); setForm(a); }}>Modifier</button></>}
              </div>
            </li>
          ))}
        </ul>
      )}
      {historique.length > 0 && (
        <details className="carte">
          <summary className="cursor-pointer font-bold">Derniers mouvements</summary>
          <ul className="mt-3 divide-y divide-gray-200 text-sm dark:divide-gray-700">
            {historique.map((m) => <li key={m.id} className="flex flex-wrap justify-between gap-x-4 py-2"><span><strong>{m.article.nom}</strong> · {COURT[m.motif]} · {qte(m.avant)} puis {qte(m.apres)} {unite(m.apres, m.article.unite)}{m.note && ` · ${m.note}`}</span><span className="text-gray-500">{quand(m.createdAt)}{m.auteur && `, ${m.auteur}`}</span></li>)}
          </ul>
        </details>
      )}
      {mouvement && (
        <Fenetre titre={mouvement.nom} onFermer={() => setMouvement(null)}>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { const f = champs(e); bouger.mutate({ id: mouvement.id, motif, quantite: Number(f.quantite), note: f.note }); }}>
            <p className="sm:col-span-2">En stock : <strong>{qte(mouvement.quantite)} {unite(mouvement.quantite, mouvement.unite)}</strong></p>
            <Saisie label="Motif"><select name="motif" value={motif} onChange={(e) => setMotif(e.target.value)} className="champ-gestion">{MOTIFS.map(([c, l]) => <option key={c} value={c}>{l}</option>)}</select></Saisie>
            <Saisie label={`${motif === 'INVENTAIRE' ? 'Quantité comptée' : 'Quantité'} (${mouvement.unite})`}><input name="quantite" type="number" required min={motif === 'INVENTAIRE' ? 0 : 0.001} step="any" className="champ-gestion" /></Saisie>
            <Saisie label="Note (facultatif)" large><input name="note" maxLength={200} className="champ-gestion" /></Saisie>
            <div className="sm:col-span-2"><Alerte erreur={bouger.error} /></div>
            <button disabled={bouger.isPending} className="btn-gestion sm:col-span-2">Enregistrer</button>
          </form>
        </Fenetre>
      )}
      {form && (
        <Fenetre titre={form.id ? "Modifier l'article" : 'Nouvel article'} onFermer={() => setForm(null)}>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { const f = champs(e); enregistrer.mutate({ ...f, id: form.id, seuil: Number(f.seuil) }); }}>
            <Saisie label="Nom"><input name="nom" required maxLength={100} defaultValue={form.nom} className="champ-gestion" /></Saisie>
            <Saisie label="Unité"><input name="unite" required maxLength={20} defaultValue={form.unite} placeholder="kg, litre, bouteille" className="champ-gestion" /></Saisie>
            <Saisie label="M'alerter à partir de"><input name="seuil" type="number" required min={0} step="any" defaultValue={form.seuil ?? 5} className="champ-gestion" /></Saisie>
            <Saisie label="Rubrique (facultatif)"><input name="categorie" maxLength={50} defaultValue={form.categorie ?? ''} className="champ-gestion" /></Saisie>
            <Saisie label="Fournisseur (facultatif)"><input name="fournisseur" maxLength={100} defaultValue={form.fournisseur ?? ''} className="champ-gestion" /></Saisie>
            <Saisie label="Péremption (facultatif)"><input name="peremption" type="date" defaultValue={form.peremption?.slice(0, 10) ?? ''} className="champ-gestion" /></Saisie>
            {!form.id && <p className="text-sm text-gray-500 sm:col-span-2">L'article démarre à zéro : enregistrez ensuite une entrée ou un inventaire.</p>}
            <div className="sm:col-span-2"><Alerte erreur={enregistrer.error} /></div>
            <button disabled={enregistrer.isPending} className="btn-gestion">Enregistrer</button>
            {form.id && <button type="button" className="btn-leger text-red-700 dark:text-red-300" onClick={() => { if (confirm(`Retirer « ${form.nom} » du stock ?`)) retirer.mutate(form.id); }}>Retirer</button>}
          </form>
        </Fenetre>
      )}
    </Page>
  );
}
