import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { ariary, libelle, nombre, nomComplet } from '../../utils/libelles';
import { Alerte, Chargement, Etat, Fenetre, leJour, nomEtat, Page, quand, Saisie, telephone, Vide } from '../gestion/commun';

const ETAPES = ['DEVIS', 'VALIDEE', 'CREATION', 'PRODUCTION', 'PRETE', 'LIVREE'];
const CLOSES = ['LIVREE', 'ANNULEE'];
const ARTICLE = { designation: '', quantite: '1', prixUnitaire: '' };
const lire = (chemin: string) => () => api.get(chemin).then((r) => r.data);

function Formulaire({ commande, clients, onFini }: { commande: any; clients: any[]; onFini: () => void }) {
  const [articles, setArticles] = useState<any[]>(commande.articles?.map((a: any) => ({ designation: a.designation, quantite: String(a.quantite), prixUnitaire: String(a.prixUnitaire) })) ?? [ARTICLE]);
  const [remise, setRemise] = useState(String(commande.remise || ''));
  const total = Math.max(0, articles.reduce((s, a) => s + (Number(a.quantite) || 0) * (Number(a.prixUnitaire) || 0), 0) - (Number(remise) || 0));
  const enregistrer = useMutation({
    mutationFn: (corps: any) => (commande.id ? api.put(`/atelier/commandes/${commande.id}`, corps) : api.post('/atelier/commandes', corps)),
    onSuccess: onFini,
  });
  const changer = (i: number, cle: string, v: string) => setArticles(articles.map((a, n) => (n === i ? { ...a, [cle]: v } : a)));
  const soumettre = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    enregistrer.mutate({
      clientId: f.clientId, titre: f.titre, description: f.description, priorite: f.priorite, echeance: f.echeance, remise: Number(remise) || 0,
      articles: articles.map((a) => ({ designation: a.designation, quantite: Number(a.quantite), prixUnitaire: Number(a.prixUnitaire) })),
    });
  };
  return (
    <form onSubmit={soumettre} className="grid gap-4 sm:grid-cols-2">
      <Saisie label="Client">
        <select name="clientId" required defaultValue={commande.clientId ?? ''} className="champ-gestion"><option value="" disabled>Choisir</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.nom}{c.societe && c.societe !== c.nom ? ` (${c.societe})` : ''}</option>)}</select>
      </Saisie>
      <Saisie label="Titre"><input name="titre" required maxLength={150} defaultValue={commande.titre} placeholder="Tee-shirts de fin d'année" className="champ-gestion" /></Saisie>
      <Saisie label="Pour le (facultatif)"><input name="echeance" type="date" defaultValue={commande.echeance?.slice(0, 10)} className="champ-gestion" /></Saisie>
      <Saisie label="Priorité"><select name="priorite" defaultValue={commande.priorite ?? 'NORMALE'} className="champ-gestion"><option value="BASSE">Basse</option><option value="NORMALE">Normale</option><option value="URGENTE">Urgente</option></select></Saisie>
      <Saisie label="Description (facultatif)" large><textarea name="description" rows={2} maxLength={2000} defaultValue={commande.description ?? ''} placeholder="Tailles, couleurs, emplacement du visuel..." className="champ-gestion" /></Saisie>
      <fieldset className="sm:col-span-2">
        <legend className="text-sm font-medium">Articles</legend>
        {articles.map((a, i) => (
          <div key={i} className="mt-2 grid grid-cols-[1fr_1fr_auto] gap-2 sm:grid-cols-[1fr_6rem_9rem_auto]">
            <input aria-label={`Article ${i + 1}, désignation`} placeholder="Désignation" required maxLength={200} value={a.designation} onChange={(e) => changer(i, 'designation', e.target.value)} className="champ-gestion col-span-3 !mt-0 sm:col-span-1" />
            <input aria-label={`Article ${i + 1}, quantité`} placeholder="Quantité" type="number" required min={1} value={a.quantite} onChange={(e) => changer(i, 'quantite', e.target.value)} className="champ-gestion !mt-0" />
            <input aria-label={`Article ${i + 1}, prix unitaire`} placeholder="Prix unitaire" type="number" required min={0} value={a.prixUnitaire} onChange={(e) => changer(i, 'prixUnitaire', e.target.value)} className="champ-gestion !mt-0" />
            <button type="button" aria-label={`Retirer l'article ${i + 1}`} disabled={articles.length === 1} onClick={() => setArticles(articles.filter((_, n) => n !== i))} className="rounded-lg p-2 text-red-600 disabled:opacity-30"><Trash2 size={17} /></button>
          </div>
        ))}
        <button type="button" onClick={() => setArticles([...articles, ARTICLE])} className="btn-leger mt-3"><Plus size={16} /> Ajouter un article</button>
      </fieldset>
      <Saisie label="Remise (Ar)"><input type="number" min={0} value={remise} onChange={(e) => setRemise(e.target.value)} className="champ-gestion" /></Saisie>
      <p className="self-end text-right text-2xl font-extrabold" aria-live="polite">{ariary(total)}</p>
      <div className="sm:col-span-2"><Alerte erreur={enregistrer.error} /></div>
      <button disabled={enregistrer.isPending} className="btn-gestion sm:col-span-2">{enregistrer.isPending ? 'Enregistrement...' : commande.id ? 'Enregistrer' : 'Créer le devis'}</button>
    </form>
  );
}

function Detail({ c, lecture, onChange, onModifier }: { c: any; lecture: boolean; onChange: () => void; onModifier: () => void }) {
  const etape = useMutation({ mutationFn: (corps: any) => api.post(`/atelier/commandes/${c.id}/etapes`, corps), onSuccess: onChange });
  const paiement = useMutation({ mutationFn: (corps: any) => api.post(`/atelier/commandes/${c.id}/paiements`, corps), onSuccess: onChange });
  const suivante = ETAPES[ETAPES.indexOf(c.statut) + 1];
  const close = CLOSES.includes(c.statut);
  return (
    <div className="space-y-5">
      <Alerte erreur={etape.error || paiement.error} />
      <div className="flex flex-wrap items-center gap-3 text-sm"><Etat code={c.statut} /><span>{c.client.nom}</span>{telephone(c.client.telephone)}<span className="text-gray-500">Code de suivi à donner au client : <strong className="select-all text-gray-900 dark:text-white">{c.code}</strong></span></div>
      {c.description && <p className="whitespace-pre-line rounded-lg bg-gray-100 p-3 text-sm dark:bg-gray-700">{c.description}</p>}
      <table className="w-full text-left text-sm">
        <thead><tr className="border-b text-gray-500"><th className="py-2">Article</th><th className="py-2 text-right">Quantité</th><th className="py-2 text-right">Prix</th><th className="py-2 text-right">Total</th></tr></thead>
        <tbody>{c.articles.map((a: any) => <tr key={a.id} className="border-b"><td className="py-2 pr-2">{a.designation}</td><td className="py-2 text-right">{a.quantite}</td><td className="whitespace-nowrap py-2 text-right">{ariary(a.prixUnitaire)}</td><td className="whitespace-nowrap py-2 text-right">{ariary(a.quantite * a.prixUnitaire)}</td></tr>)}</tbody>
        <tfoot className="text-right">
          {c.remise > 0 && <tr><td colSpan={3} className="pt-2">Remise</td><td className="pt-2">- {ariary(c.remise)}</td></tr>}
          <tr className="font-bold"><td colSpan={3} className="pt-2">Total</td><td className="whitespace-nowrap pt-2">{ariary(c.total)}</td></tr>
          <tr><td colSpan={3}>Payé</td><td className="whitespace-nowrap">{ariary(c.paye)}</td></tr>
          <tr className="font-bold"><td colSpan={3}>Reste à payer</td><td className="whitespace-nowrap">{ariary(c.reste)}</td></tr>
        </tfoot>
      </table>
      {!lecture && !close && (
        <div className="flex flex-wrap gap-2">
          {suivante && <button disabled={etape.isPending} className="btn-gestion" onClick={() => etape.mutate({ statut: suivante })}>Passer à : {nomEtat(suivante)}</button>}
          <button className="btn-leger" onClick={onModifier}>Modifier</button>
          <button className="btn-leger text-red-700 dark:text-red-300" onClick={() => { if (confirm('Annuler cette commande ? Le client le verra dans son suivi.')) etape.mutate({ statut: 'ANNULEE' }); }}>Annuler la commande</button>
        </div>
      )}
      {!lecture && c.statut !== 'ANNULEE' && c.reste > 0 && (
        <form className="grid items-end gap-3 rounded-xl bg-gray-100 p-4 dark:bg-gray-700/50 sm:grid-cols-[1fr_1fr_auto]"
          onSubmit={(e) => { e.preventDefault(); const formulaire = e.currentTarget, f = new FormData(formulaire); paiement.mutate({ montant: Number(f.get('montant')), mode: f.get('mode') }, { onSuccess: () => formulaire.reset() }); }}>
          <Saisie label="Paiement reçu (Ar)"><input name="montant" type="number" required min={1} max={c.reste} className="champ-gestion" /></Saisie>
          <Saisie label="Mode"><select name="mode" className="champ-gestion">{['ESPECES', 'MVOLA', 'ORANGE_MONEY', 'AIRTEL_MONEY', 'VIREMENT'].map((m) => <option key={m} value={m}>{libelle(m)}</option>)}</select></Saisie>
          <button disabled={paiement.isPending} className="btn-gestion">Enregistrer</button>
        </form>
      )}
      <section className="text-sm">
        <h4 className="font-bold">Historique</h4>
        <ul className="mt-2 space-y-1">
          {[...c.etapes.map((x: any) => ({ d: x.createdAt, t: `${nomEtat(x.statut)}${x.auteur ? `, par ${nomComplet(x.auteur)}` : ''}` })), ...c.paiements.map((p: any) => ({ d: p.date, t: `Paiement de ${ariary(p.montant)} (${libelle(p.mode)})` }))]
            .sort((a, b) => a.d.localeCompare(b.d)).map((x, i) => <li key={i}><span className="text-gray-500">{quand(x.d)}</span> · {x.t}</li>)}
        </ul>
      </section>
    </div>
  );
}

export function CommandesAtelierPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const lecture = user?.role === 'SUPPORT';
  const [form, setForm] = useState<any>(null);
  const [ouverte, setOuverte] = useState<string | null>(null);
  const [filtre, setFiltre] = useState('EN_COURS');
  const [recherche, setRecherche] = useState('');
  const { data = [], isLoading, error } = useQuery<any[]>({ queryKey: ['atelier', 'commandes'], queryFn: lire('/atelier/commandes') });
  const { data: clients = [] } = useQuery<any[]>({ queryKey: ['atelier', 'clients'], queryFn: lire('/atelier/clients') });
  const rafraichir = () => qc.invalidateQueries({ queryKey: ['atelier'] });
  const visibles = data.filter((c) =>
    (filtre === '' || (filtre === 'EN_COURS' ? !CLOSES.includes(c.statut) : c.statut === filtre)) &&
    `${c.titre} ${c.client.nom} ${c.code}`.toLowerCase().includes(recherche.trim().toLowerCase()));
  const detail = data.find((c) => c.id === ouverte);

  return (
    <Page titre="Commandes de l'atelier" sous={nombre(visibles.length, 'commande')}
      action={!lecture && (clients.length ? <button className="btn-gestion" onClick={() => setForm({})}><Plus size={18} /> Nouveau devis</button> : <p className="text-sm text-gray-500">Ajoutez d'abord un client.</p>)}>
      <Alerte erreur={error} />
      <div className="flex flex-col gap-3 sm:flex-row">
        <input type="search" aria-label="Rechercher une commande" placeholder="Titre, client ou code" value={recherche} onChange={(e) => setRecherche(e.target.value)} className="champ-gestion !mt-0 flex-1" />
        <select aria-label="Filtrer par étape" value={filtre} onChange={(e) => setFiltre(e.target.value)} className="champ-gestion !mt-0 sm:w-60">
          <option value="EN_COURS">En cours</option><option value="">Toutes</option>{[...ETAPES, 'ANNULEE'].map((s) => <option key={s} value={s}>{nomEtat(s)}</option>)}
        </select>
      </div>
      {isLoading ? <Chargement /> : visibles.length === 0 ? <Vide>Aucune commande.</Vide> : (
        <ul className="space-y-3">
          {visibles.map((c) => {
            const retard = c.echeance && !CLOSES.includes(c.statut) && new Date(c.echeance) < new Date();
            return (
              <li key={c.id} className="carte grid items-center gap-3 md:grid-cols-[1fr_9rem_11rem_auto]">
                <div>
                  <p className="text-lg font-bold">{c.titre}{c.priorite === 'URGENTE' && <span className="ml-2 rounded bg-red-100 px-2 py-0.5 text-xs text-red-800">Urgent</span>}</p>
                  <p className="text-sm text-gray-500">{c.client.nom} · {c.code}{c.echeance && <span className={retard ? 'font-bold text-red-700 dark:text-red-300' : ''}> · pour le {leJour(c.echeance)}{retard && ' (en retard)'}</span>}</p>
                </div>
                <div><Etat code={c.statut} /></div>
                <div className="text-sm"><strong className="block text-base">{ariary(c.total)}</strong>{c.reste > 0 ? `Reste ${ariary(c.reste)}` : 'Payé'}</div>
                <button className="btn-leger" onClick={() => setOuverte(c.id)}>Ouvrir</button>
              </li>
            );
          })}
        </ul>
      )}
      {detail && !form && <Fenetre titre={detail.titre} onFermer={() => setOuverte(null)}><Detail c={detail} lecture={lecture} onChange={rafraichir} onModifier={() => setForm(detail)} /></Fenetre>}
      {form && <Fenetre titre={form.id ? 'Modifier la commande' : 'Nouveau devis'} onFermer={() => setForm(null)}><Formulaire commande={form} clients={clients} onFini={() => { setForm(null); rafraichir(); }} /></Fenetre>}
    </Page>
  );
}
