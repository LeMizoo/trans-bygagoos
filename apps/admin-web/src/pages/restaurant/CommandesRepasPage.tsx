import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { api } from '../../api/client';
import { heure } from '../../site/outils';
import { ariary, libelle, nombre } from '../../utils/libelles';
import { Alerte, Chargement, Etat, Fenetre, Page, Saisie, telephone, Vide } from '../gestion/commun';
import { SansRestaurant, useRestaurant } from './restaurant';

const SUITE: Record<string, [string, string]> = {
  NOUVELLE: ['EN_PREPARATION', 'Préparer'], EN_PREPARATION: ['PRETE', 'Prête'], PRETE: ['SERVIE', 'Remise au client'],
};
const MODES = ['ESPECES', 'MVOLA', 'ORANGE_MONEY', 'AIRTEL_MONEY'];

export function CommandesRepasPage() {
  const etat = useRestaurant();
  const { r, choix, lecture } = etat;
  const qc = useQueryClient();
  const [closes, setCloses] = useState(false);
  const [comptoir, setComptoir] = useState(false);
  const [panier, setPanier] = useState<Record<string, number>>({});
  const base = `/restaurants/${r?.id}`;
  const lire = (cle: string, frequence?: number) => ({ queryKey: ['restaurant', r?.id, cle], queryFn: () => api.get(`${base}/${cle}`).then((x) => x.data), enabled: !!r, refetchInterval: frequence });
  const { data: commandes = [], isLoading, error } = useQuery<any[]>(lire('commandes', 15_000));
  const { data: resume } = useQuery<any>(lire('resume', 30_000));
  const { data: plats = [] } = useQuery<any[]>(lire('plats'));
  const rafraichir = () => { qc.invalidateQueries({ queryKey: ['restaurant', r?.id] }); qc.invalidateQueries({ queryKey: ['restaurants'] }); };

  const statut = useMutation({ mutationFn: ({ id, statut }: any) => api.put(`${base}/commandes/${id}`, { statut }), onSettled: rafraichir });
  const payer = useMutation({ mutationFn: ({ id, mode }: any) => api.put(`${base}/commandes/${id}/paiement`, { mode }), onSettled: rafraichir });
  const ouvrir = useMutation({ mutationFn: (ouvert: boolean) => api.put(base, { ouvert }), onSettled: rafraichir });
  const creer = useMutation({ mutationFn: (corps: any) => api.post(`${base}/commandes`, corps), onSuccess: () => { setComptoir(false); setPanier({}); rafraichir(); } });
  if (!r) return <SansRestaurant titre="Commandes" etat={etat} />;

  const close = (c: any) => ['SERVIE', 'ANNULEE'].includes(c.statut);
  const visibles = commandes.filter((c) => close(c) === closes);
  if (closes) visibles.reverse();
  const carte = plats.filter((p) => p.disponible);
  const total = carte.reduce((s, p) => s + p.prix * (panier[p.id] || 0), 0);
  const occupe = statut.isPending || payer.isPending;

  const soumettre = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    creer.mutate({ nom: f.nom, mode: f.mode, note: f.note, lignes: carte.filter((p) => panier[p.id]).map((p) => ({ platId: p.id, quantite: panier[p.id] })) });
  };
  return (
    <Page titre="Commandes" sous={`${r.nom} · ${nombre(resume?.enCours ?? 0, 'commande')} en cours`}
      action={<div className="flex flex-wrap gap-2">{choix}
        <button className="btn-leger" aria-pressed={closes} onClick={() => setCloses(!closes)}>{closes ? 'Voir les commandes en cours' : 'Voir les commandes closes'}</button>
        {!lecture && <button className="btn-gestion" onClick={() => { creer.reset(); setPanier({}); setComptoir(true); }}><Plus size={18} /> Commande au comptoir</button>}</div>}>
      <Alerte erreur={error || statut.error || payer.error || ouvrir.error} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="carte">
          <p className="text-sm text-gray-500">Encaissé aujourd'hui</p>
          <p className="text-3xl font-bold">{ariary(resume?.encaisse)}</p>
          <p className="mt-1 text-sm text-gray-500">{resume?.parMode.length ? resume.parMode.map((m: any) => `${libelle(m.mode)} ${ariary(m.montant)}`).join(' · ') : `${nombre(resume?.servies ?? 0, 'commande remise', 'commandes remises')}`}</p>
        </div>
        <div className="carte flex items-center justify-between gap-4">
          <div>
            <p className="font-bold">{r.ouvert ? 'Les commandes du site sont ouvertes' : 'Les commandes du site sont fermées'}</p>
            <p className="text-sm text-gray-500">{r.visible ? 'Fermez-les hors service ou quand la cuisine est débordée.' : "Le restaurant n'est pas encore affiché sur le site : voir « Page publique »."}</p>
          </div>
          {!lecture && <button disabled={ouvrir.isPending} className="btn-leger shrink-0" onClick={() => ouvrir.mutate(!r.ouvert)}>{r.ouvert ? 'Fermer' : 'Ouvrir'}</button>}
        </div>
      </div>

      {isLoading ? <Chargement /> : visibles.length === 0 ? <Vide>{closes ? "Aucune commande close aujourd'hui." : 'Aucune commande en cours.'}</Vide> : (
        <ul className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibles.map((c) => (
            <li key={c.id} className="carte space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div><p className="text-2xl font-bold">N° {c.numero}</p><p className="text-sm text-gray-500">{c.mode === 'SUR_PLACE' ? 'Sur place' : 'À emporter'} · reçue à {heure(c.createdAt)}</p></div>
                <Etat code={c.statut} />
              </div>
              {c.heure && <p className="font-semibold">Pour {c.heure}</p>}
              <ul className="border-y border-gray-200 py-2 dark:border-gray-700">{c.lignes.map((l: any) => <li key={l.id}><strong>{l.quantite}</strong> × {l.nom}</li>)}</ul>
              {c.note && <p className="rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-900">{c.note}</p>}
              <div className="flex items-end justify-between gap-3"><p>{c.nom}<br />{telephone(c.telephone)}</p><p className="text-right font-bold">{ariary(c.total)}<br /><span className="text-sm font-medium text-gray-500">{c.payeLe ? `Payée, ${libelle(c.modePaiement)}` : 'Non payée'}</span></p></div>
              {!lecture && c.statut !== 'ANNULEE' && (
                <div className="flex flex-wrap gap-2">
                  {SUITE[c.statut] && <button disabled={occupe} className="btn-gestion" onClick={() => statut.mutate({ id: c.id, statut: SUITE[c.statut][0] })}>{SUITE[c.statut][1]}</button>}
                  {c.payeLe
                    ? <button disabled={occupe} className="btn-leger" onClick={() => { if (confirm(`Retirer le paiement de la commande n° ${c.numero} ?`)) payer.mutate({ id: c.id, mode: null }); }}>Retirer le paiement</button>
                    : <select aria-label={`Encaisser la commande n° ${c.numero}`} disabled={occupe} value="" onChange={(e) => payer.mutate({ id: c.id, mode: e.target.value })} className="champ-gestion mt-0 w-auto">
                        <option value="">Encaisser...</option>{MODES.map((m) => <option key={m} value={m}>{libelle(m)}</option>)}
                      </select>}
                  {!close(c) && !c.payeLe && <button disabled={occupe} className="btn-leger text-red-700 dark:text-red-300" onClick={() => { if (confirm(`Annuler la commande n° ${c.numero} ?`)) statut.mutate({ id: c.id, statut: 'ANNULEE' }); }}>Annuler</button>}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {comptoir && (
        <Fenetre titre="Commande au comptoir" onFermer={() => setComptoir(false)}>
          <form onSubmit={soumettre} className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              {carte.length === 0 ? <p className="text-gray-500">Aucun plat disponible. Complétez la carte.</p> : (
                <ul className="divide-y divide-gray-200 dark:divide-gray-700">
                  {carte.map((p) => (
                    <li key={p.id}><label className="flex items-center justify-between gap-4 py-2"><span>{p.nom} <span className="text-gray-500">{ariary(p.prix)}</span></span>
                      <input type="number" min={0} max={50} inputMode="numeric" value={panier[p.id] || ''} placeholder="0" onChange={(e) => setPanier({ ...panier, [p.id]: Math.max(0, Math.floor(Number(e.target.value))) })} className="champ-gestion mt-0 w-20 text-right" /></label></li>
                  ))}
                </ul>
              )}
            </div>
            <Saisie label="Nom ou table"><input name="nom" required maxLength={100} className="champ-gestion" /></Saisie>
            <Saisie label="Service"><select name="mode" className="champ-gestion"><option value="SUR_PLACE">Sur place</option><option value="A_EMPORTER">À emporter</option></select></Saisie>
            <Saisie label="Précisions" large><input name="note" maxLength={300} className="champ-gestion" /></Saisie>
            <div className="sm:col-span-2"><Alerte erreur={creer.error} /></div>
            <button disabled={creer.isPending || !Object.values(panier).some(Boolean)} className="btn-gestion sm:col-span-2">{creer.isPending ? 'Envoi...' : `Envoyer en cuisine, ${ariary(total)}`}</button>
          </form>
        </Fenetre>
      )}
    </Page>
  );
}
