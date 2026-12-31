import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { ariary, nombre } from '../../utils/libelles';
import { Alerte, Chargement, Fenetre, leJour, Page, Saisie, Vide } from './commun';

const TYPES: Record<string, string> = {
  VIDANGE: 'Vidange', PNEUS: 'Pneus', FREINS: 'Freins', REPARATION: 'Réparation', ASSURANCE: 'Assurance', VIGNETTE: 'Vignette',
  VISITE_TECHNIQUE: 'Visite technique', AUTRE: 'Autre',
};
const JOUR = 86_400_000;
const engin = (e: any) => { const v = e.moto ?? e.vehicule; return `${v.immatriculation} ${v.marque ?? ''} ${v.modele ?? ''}`.trim(); };

function echeance(date: string): { texte: string; style: string } {
  const jours = Math.ceil((new Date(date).getTime() - Date.now()) / JOUR);
  if (jours < 0) return { texte: `Dépassée depuis ${nombre(-jours, 'jour')}`, style: 'bg-red-100 text-red-800' };
  if (jours <= 30) return { texte: jours === 0 ? "Aujourd'hui" : `Dans ${nombre(jours, 'jour')}`, style: 'bg-amber-100 text-amber-900' };
  return { texte: leJour(date), style: 'bg-gray-200 text-gray-800' };
}

export function EntretiensPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [form, setForm] = useState(false);
  const sources = user?.role === 'GERANT_FLOTTE' ? ['flottes'] : user?.role === 'GERANT_COOP' ? ['coops'] : ['flottes', 'coops'];

  const { data = [], isLoading, error } = useQuery<any[]>({ queryKey: ['entretiens'], queryFn: () => api.get('/entretiens').then((r) => r.data) });
  const { data: engins = [] } = useQuery<{ cle: string; nom: string }[]>({
    queryKey: ['engins', user?.role],
    queryFn: async () => (await Promise.all(sources.map((s) => api.get(`/${s}`)))).flatMap(({ data: structures }) =>
      structures.flatMap((s: any) => [
        ...(s.motos ?? []).map((m: any) => ({ cle: `motoId:${m.id}`, nom: `${m.immatriculation} ${m.marque ?? ''} ${m.modele ?? ''}` })),
        ...(s.vehicules ?? []).map((v: any) => ({ cle: `vehiculeId:${v.id}`, nom: `${v.immatriculation} ${v.marque ?? ''} ${v.modele ?? ''}` })),
      ])),
  });
  const fini = () => qc.invalidateQueries({ queryKey: ['entretiens'] });
  const ajouter = useMutation({ mutationFn: (corps: any) => api.post('/entretiens', corps), onSuccess: () => { setForm(false); fini(); } });
  const supprimer = useMutation({ mutationFn: (id: string) => api.delete(`/entretiens/${id}`), onSuccess: fini });

  // Seule la dernière opération d'un type compte : une échéance renouvelée n'est plus à surveiller.
  const vus = new Set<string>();
  const aSurveiller = data
    .filter((e) => { const cle = `${e.motoId ?? e.vehiculeId}|${e.type}`; return !vus.has(cle) && vus.add(cle); })
    .filter((e) => e.echeance && new Date(e.echeance).getTime() < Date.now() + 30 * JOUR)
    .sort((a, b) => a.echeance.localeCompare(b.echeance));

  const soumettre = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const [cle, id] = f.engin.split(':');
    ajouter.mutate({
      [cle]: id, type: f.type, date: f.date, echeance: f.echeance, prestataire: f.prestataire, notes: f.notes,
      ...(f.cout && { cout: Number(f.cout) }), ...(f.kilometrage && { kilometrage: Number(f.kilometrage) }),
    });
  };
  const lecture = user?.role === 'SUPPORT';

  return (
    <Page titre="Entretien des véhicules" sous={`${nombre(data.length, 'opération')} · ${ariary(data.reduce((s, e) => s + e.cout, 0))} au total`}
      action={!lecture && <button className="btn-gestion" onClick={() => { ajouter.reset(); setForm(true); }}><Plus size={18} /> Ajouter</button>}>
      <Alerte erreur={error || supprimer.error} />
      {aSurveiller.length > 0 && (
        <section className="carte">
          <h3 className="text-lg font-bold">À prévoir dans les 30 jours</h3>
          <ul className="mt-3 divide-y">
            {aSurveiller.map((e) => {
              const x = echeance(e.echeance);
              return <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span><strong>{TYPES[e.type]}</strong> · {engin(e)}</span><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${x.style}`}>{x.texte}</span></li>;
            })}
          </ul>
        </section>
      )}
      {isLoading ? <Chargement /> : data.length === 0 ? <Vide>Aucune opération enregistrée. Ajoutez une vidange, une assurance ou une vignette pour être prévenu avant l'échéance.</Vide> : (
        <div className="carte overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b text-gray-500"><th className="px-4 py-3">Date</th><th className="px-4 py-3">Véhicule</th><th className="px-4 py-3">Opération</th><th className="px-4 py-3">Coût</th><th className="px-4 py-3">Prochaine échéance</th><th className="px-4 py-3"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {data.map((e) => (
                <tr key={e.id} className="border-b align-top last:border-0">
                  <td className="whitespace-nowrap px-4 py-3">{leJour(e.date)}</td>
                  <td className="px-4 py-3">{engin(e)}{e.kilometrage != null && <span className="block text-gray-500">{e.kilometrage.toLocaleString('fr-FR')} km</span>}</td>
                  <td className="px-4 py-3 font-medium">{TYPES[e.type] ?? e.type}{(e.prestataire || e.notes) && <span className="block font-normal text-gray-500">{[e.prestataire, e.notes].filter(Boolean).join(' · ')}</span>}</td>
                  <td className="whitespace-nowrap px-4 py-3">{ariary(e.cout)}</td>
                  <td className="whitespace-nowrap px-4 py-3">{e.echeance ? leJour(e.echeance) : ''}</td>
                  <td className="px-4 py-3">{!lecture && <button aria-label={`Supprimer ${TYPES[e.type]} du ${leJour(e.date)}`} onClick={() => { if (confirm('Supprimer cette opération ?')) supprimer.mutate(e.id); }} className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-gray-700"><Trash2 size={17} /></button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {form && (
        <Fenetre titre="Nouvelle opération" onFermer={() => setForm(false)}>
          <form onSubmit={soumettre} className="grid gap-4 sm:grid-cols-2">
            <Saisie label="Véhicule" large>
              <select name="engin" required defaultValue="" className="champ-gestion">
                <option value="" disabled>Choisir</option>
                {engins.map((v) => <option key={v.cle} value={v.cle}>{v.nom}</option>)}
              </select>
            </Saisie>
            <Saisie label="Opération"><select name="type" className="champ-gestion">{Object.entries(TYPES).map(([c, l]) => <option key={c} value={c}>{l}</option>)}</select></Saisie>
            <Saisie label="Coût (Ar)"><input name="cout" type="number" min={0} step={100} className="champ-gestion" /></Saisie>
            <Saisie label="Date"><input name="date" type="date" required defaultValue={new Date().toLocaleDateString('fr-CA')} className="champ-gestion" /></Saisie>
            <Saisie label="Prochaine échéance (facultatif)"><input name="echeance" type="date" className="champ-gestion" /></Saisie>
            <Saisie label="Kilométrage (facultatif)"><input name="kilometrage" type="number" min={0} className="champ-gestion" /></Saisie>
            <Saisie label="Garage ou assureur (facultatif)"><input name="prestataire" maxLength={100} className="champ-gestion" /></Saisie>
            <Saisie label="Remarques (facultatif)" large><textarea name="notes" rows={2} maxLength={500} className="champ-gestion" /></Saisie>
            <div className="sm:col-span-2"><Alerte erreur={ajouter.error} /></div>
            <button disabled={ajouter.isPending} className="btn-gestion sm:col-span-2">{ajouter.isPending ? 'Enregistrement...' : 'Enregistrer'}</button>
          </form>
        </Fenetre>
      )}
    </Page>
  );
}
