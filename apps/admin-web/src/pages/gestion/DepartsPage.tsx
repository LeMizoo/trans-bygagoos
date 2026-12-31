import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Printer } from 'lucide-react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { ariary, nombre } from '../../utils/libelles';
import { Alerte, Chargement, Etat, Fenetre, Page, quand, Saisie, telephone, versIso, versSaisie, Vide } from './commun';

const prises = (d: any) => d.reservations.filter((r: any) => r.statut !== 'ANNULEE').flatMap((r: any) => r.places) as number[];

export function DepartsPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const equipe = user?.role !== 'GERANT_COOP';
  const lecture = user?.role === 'SUPPORT';
  const [form, setForm] = useState<any>(null);
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [passes, setPasses] = useState(false);
  const [coopId, setCoopId] = useState('');

  const { data = [], isLoading, error } = useQuery<any[]>({ queryKey: ['departs'], queryFn: () => api.get('/departs').then((r) => r.data), refetchInterval: 60_000 });
  const { data: coops = [] } = useQuery<any[]>({ queryKey: ['coops'], queryFn: () => api.get('/coops').then((r) => r.data) });
  const rafraichir = () => qc.invalidateQueries({ queryKey: ['departs'] });
  const enregistrer = useMutation({
    mutationFn: ({ id, ...corps }: any) => (id ? api.put(`/departs/${id}`, corps) : api.post('/departs', corps)),
    onSuccess: () => { setForm(null); rafraichir(); },
  });
  const reserver = useMutation({ mutationFn: ({ id, ...corps }: any) => api.post(`/departs/${id}/reservations`, corps), onSettled: rafraichir });
  const reservation = useMutation({ mutationFn: ({ id, statut }: any) => api.put(`/departs/reservations/${id}`, { statut }), onSettled: rafraichir });

  const actif = (d: any) => ['PUBLIE', 'BROUILLON'].includes(d.statut) && new Date(d.date).getTime() > Date.now() - 6 * 3600_000;
  const visibles = data.filter((d) => actif(d) !== passes).sort((a, b) => (passes ? -1 : 1) * a.date.localeCompare(b.date));
  const aConfirmer = data.filter(actif).flatMap((d) => d.reservations).filter((r: any) => r.statut === 'EN_ATTENTE').length;
  const detail = data.find((d) => d.id === ouvert);
  const coop = coops.find((c) => c.id === (form?.cooperativeId ?? (equipe ? coopId : user?.cooperativeId)));

  const soumettre = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    enregistrer.mutate({
      id: form.id, villeDepart: f.villeDepart, villeArrivee: f.villeArrivee, date: versIso(f.date), prix: Number(f.prix), places: Number(f.places),
      vehiculeId: f.vehiculeId, note: f.note, quai: f.quai, statut: f.statut, ...(equipe && !form.id && { cooperativeId: coopId }),
    });
  };
  const guichet = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formulaire = e.currentTarget, f = new FormData(formulaire);
    const places = String(f.get('places')).split(/[ ,;]+/).filter(Boolean).map(Number);
    reserver.mutate({ id: detail.id, nom: f.get('nom'), telephone: f.get('telephone'), places }, { onSuccess: () => formulaire.reset() });
  };

  return (
    <Page titre="Départs" sous={`${nombre(data.filter(actif).length, 'départ')} à venir · ${nombre(aConfirmer, 'réservation')} à confirmer`}
      action={
        <div className="flex gap-2">
          <button className="btn-leger" aria-pressed={passes} onClick={() => setPasses(!passes)}>{passes ? 'Voir les départs à venir' : 'Voir les départs passés'}</button>
          {!lecture && <button className="btn-gestion" onClick={() => { enregistrer.reset(); setCoopId(''); setForm({}); }}><Plus size={18} /> Nouveau départ</button>}
        </div>
      }>
      <Alerte erreur={error} />
      {isLoading ? <Chargement /> : visibles.length === 0 ? <Vide>{passes ? 'Aucun départ passé.' : 'Aucun départ prévu. Publiez-en un pour ouvrir les réservations sur le site.'}</Vide> : (
        <ul className="space-y-3">
          {visibles.map((d) => {
            const n = prises(d).length, attente = d.reservations.filter((r: any) => r.statut === 'EN_ATTENTE').length;
            return (
              <li key={d.id} className="carte grid items-center gap-3 md:grid-cols-[11rem_1fr_11rem_auto]">
                <div><p className="font-bold">{quand(d.date)}</p><Etat code={d.statut} /></div>
                <div>
                  <p className="text-lg font-bold">{d.villeDepart} → {d.villeArrivee}</p>
                  <p className="text-sm text-gray-500">{[equipe && d.cooperative.nom, d.vehicule && `${d.vehicule.marque ?? ''} ${d.vehicule.immatriculation}`.trim(), ariary(d.prix), d.quai && `quai ${d.quai}`].filter(Boolean).join(' · ')}</p>
                </div>
                <div>
                  <p className="text-sm">{n} / {d.places} places</p>
                  <div className="mt-1 h-2 rounded bg-gray-200 dark:bg-gray-700"><div className="h-2 rounded" style={{ width: `${(n / d.places) * 100}%`, background: 'var(--espace, #0F6563)' }} /></div>
                  {attente > 0 && <p className="mt-1 text-sm font-semibold text-amber-800 dark:text-amber-300">{attente} à confirmer</p>}
                </div>
                <div className="flex gap-2">
                  <button className="btn-leger" onClick={() => { reserver.reset(); reservation.reset(); setOuvert(d.id); }}>Passagers</button>
                  {!lecture && <button className="btn-leger" onClick={() => { enregistrer.reset(); setForm(d); }}>Modifier</button>}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {form && (
        <Fenetre titre={form.id ? 'Modifier le départ' : 'Nouveau départ'} onFermer={() => setForm(null)}>
          <form onSubmit={soumettre} className="grid gap-4 sm:grid-cols-2">
            {equipe && !form.id && (
              <Saisie label="Coopérative" large>
                <select required value={coopId} onChange={(e) => setCoopId(e.target.value)} className="champ-gestion">
                  <option value="">Choisir</option>
                  {coops.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
                </select>
              </Saisie>
            )}
            <Saisie label="Ville de départ"><input name="villeDepart" required maxLength={80} defaultValue={form.villeDepart} className="champ-gestion" /></Saisie>
            <Saisie label="Ville d'arrivée"><input name="villeArrivee" required maxLength={80} defaultValue={form.villeArrivee} className="champ-gestion" /></Saisie>
            <Saisie label="Date et heure (Madagascar)"><input name="date" type="datetime-local" required defaultValue={form.date && versSaisie(form.date)} className="champ-gestion" /></Saisie>
            <Saisie label="Prix par place (Ar)"><input name="prix" type="number" required min={0} step={100} defaultValue={form.prix} className="champ-gestion" /></Saisie>
            <Saisie label="Nombre de places"><input name="places" type="number" required min={1} max={80} defaultValue={form.places ?? 14} className="champ-gestion" /></Saisie>
            <Saisie label="Véhicule">
              <select name="vehiculeId" key={coop?.id} defaultValue={form.vehiculeId ?? ''} className="champ-gestion">
                <option value="">À préciser</option>
                {(coop?.vehicules ?? []).map((v: any) => <option key={v.id} value={v.id}>{v.immatriculation} {v.marque} {v.modele}</option>)}
              </select>
            </Saisie>
            <Saisie label="Quai ou emplacement dans la gare" large><input name="quai" maxLength={20} defaultValue={form.quai ?? ''} className="champ-gestion" /></Saisie>
            <Saisie label="Information pour les voyageurs" large><input name="note" maxLength={300} defaultValue={form.note ?? ''} placeholder="Lieu de rendez-vous, bagages acceptés..." className="champ-gestion" /></Saisie>
            <Saisie label="État" large>
              <select name="statut" defaultValue={form.statut ?? 'PUBLIE'} className="champ-gestion">
                <option value="PUBLIE">Publié : réservable sur le site</option>
                <option value="BROUILLON">Brouillon : visible par vous seulement</option>
                {form.id && <option value="PARTI">Parti</option>}
                {form.id && <option value="ANNULE">Annulé : toutes les réservations sont annulées</option>}
              </select>
            </Saisie>
            <div className="sm:col-span-2"><Alerte erreur={enregistrer.error} /></div>
            <button disabled={enregistrer.isPending} className="btn-gestion sm:col-span-2">{enregistrer.isPending ? 'Enregistrement...' : form.id ? 'Enregistrer' : 'Créer le départ'}</button>
          </form>
        </Fenetre>
      )}

      {detail && (
        <Fenetre titre={`${detail.villeDepart} → ${detail.villeArrivee}, ${quand(detail.date)}`} onFermer={() => setOuvert(null)}>
          <Alerte erreur={reservation.error || reserver.error} />
          <div className="zone-impression">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b"><th className="py-2 pr-3">Places</th><th className="py-2 pr-3">Passager</th><th className="py-2 pr-3">État</th><th className="py-2"><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {detail.reservations.length === 0 && <tr><td colSpan={4} className="py-6 text-center text-gray-500">Aucune réservation.</td></tr>}
                {[...detail.reservations].sort((a: any, b: any) => a.places[0] - b.places[0]).map((r: any) => (
                  <tr key={r.id} className={`border-b align-top ${r.statut === 'ANNULEE' ? 'opacity-60' : ''}`}>
                    <td className="py-3 pr-3 font-bold">{r.places.join(', ')}</td>
                    <td className="py-3 pr-3">{r.nom}<br />{telephone(r.telephone)}<br /><span className="text-gray-500">{r.code}</span></td>
                    <td className="py-3 pr-3"><Etat code={r.statut} /></td>
                    <td className="py-3">
                      {!lecture && detail.statut !== 'ANNULE' && (
                        <div className="flex flex-wrap justify-end gap-2">
                          {r.statut !== 'CONFIRMEE' && <button className="btn-leger" onClick={() => reservation.mutate({ id: r.id, statut: 'CONFIRMEE' })}>{r.statut === 'ANNULEE' ? 'Rétablir' : 'Confirmer'}</button>}
                          {r.statut !== 'ANNULEE' && <button className="btn-leger text-red-700 dark:text-red-300" onClick={() => { if (confirm(`Annuler la réservation de ${r.nom} ?`)) reservation.mutate({ id: r.id, statut: 'ANNULEE' }); }}>Annuler</button>}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!lecture && ['PUBLIE', 'BROUILLON'].includes(detail.statut) && (
            <form onSubmit={guichet} className="mt-5 grid items-end gap-3 rounded-xl bg-gray-100 p-4 dark:bg-gray-700/50 sm:grid-cols-3">
              <p className="font-bold sm:col-span-3">Ajouter un passager au guichet</p>
              <Saisie label="Nom"><input name="nom" required maxLength={100} className="champ-gestion" /></Saisie>
              <Saisie label="Téléphone"><input name="telephone" type="tel" required className="champ-gestion" /></Saisie>
              <Saisie label="Places (ex. 3, 4)"><input name="places" required pattern="[0-9 ,;]+" className="champ-gestion" /></Saisie>
              <button disabled={reserver.isPending} className="btn-gestion sm:col-span-3">Ajouter</button>
            </form>
          )}
          <button onClick={() => window.print()} className="btn-leger mt-4"><Printer size={16} /> Imprimer la liste</button>
        </Fenetre>
      )}
    </Page>
  );
}
