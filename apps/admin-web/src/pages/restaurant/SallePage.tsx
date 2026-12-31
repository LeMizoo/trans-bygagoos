import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { api } from '../../api/client';
import { heure } from '../../site/outils';
import { nombre } from '../../utils/libelles';
import { Alerte, Chargement, Etat, Fenetre, Page, quand, Saisie, telephone, versIso, Vide } from '../gestion/commun';
import { SansRestaurant, useRestaurant } from './restaurant';

const ATTENDUE = ['EN_ATTENTE', 'CONFIRMEE'];
const BORD: Record<string, string> = { LIBRE: 'border-green-600', OCCUPEE: 'border-amber-500', HORS_SERVICE: 'border-gray-400' };

export function SallePage() {
  const etat = useRestaurant();
  const { r, choix, lecture } = etat;
  const qc = useQueryClient();
  const [table, setTable] = useState<any>(null);
  const [installer, setInstaller] = useState<any>(null);
  const [nouvelle, setNouvelle] = useState(false);
  const base = `/restaurants/${r?.id}`;
  const lire = (cle: string) => ({ queryKey: ['restaurant', r?.id, cle], queryFn: () => api.get(`${base}/${cle}`).then((x) => x.data), enabled: !!r, refetchInterval: 30_000 });
  const { data: tables = [], isLoading, error } = useQuery<any[]>(lire('tables'));
  const { data: reservations = [], isLoading: attente, error: erreurResa } = useQuery<any[]>(lire('reservations'));
  const rafraichir = () => qc.invalidateQueries({ queryKey: ['restaurant', r?.id] });

  const majTable = useMutation({
    mutationFn: ({ id, ...corps }: any) => (id ? api.put(`${base}/tables/${id}`, corps) : api.post(`${base}/tables`, corps)),
    onSuccess: () => { setTable(null); setInstaller(null); }, onSettled: rafraichir,
  });
  const supprimer = useMutation({ mutationFn: (id: string) => api.delete(`${base}/tables/${id}`), onSuccess: () => setTable(null), onSettled: rafraichir });
  const majResa = useMutation({ mutationFn: ({ id, ...corps }: any) => api.put(`${base}/reservations/${id}`, corps), onSettled: rafraichir });
  const reserver = useMutation({ mutationFn: (corps: any) => api.post(`${base}/reservations`, corps), onSuccess: () => { setNouvelle(false); rafraichir(); } });
  if (!r) return <SansRestaurant titre="Salle" etat={etat} />;

  const libres = tables.filter((t) => t.statut === 'LIBRE');
  const attendues = reservations.filter((x) => ATTENDUE.includes(x.statut));
  const occupe = majTable.isPending || majResa.isPending;
  const champs = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>; };

  return (
    <Page titre="Salle" sous={`${r.nom} · ${nombre(libres.length, 'table libre', 'tables libres')} sur ${tables.length}`}
      action={<div className="flex flex-wrap gap-2">{choix}{!lecture && <>
        <button className="btn-leger" onClick={() => { majTable.reset(); setTable({}); }}>Ajouter une table</button>
        <button className="btn-gestion" onClick={() => { reserver.reset(); setNouvelle(true); }}><Plus size={18} /> Nouvelle réservation</button></>}</div>}>
      <Alerte erreur={error || erreurResa || majResa.error || supprimer.error || (!table && !installer && majTable.error)} />

      <section aria-labelledby="t-resa" className="space-y-3">
        <h3 id="t-resa" className="text-xl font-bold">Réservations à venir</h3>
        {attente ? <Chargement /> : attendues.length === 0 ? <Vide>Aucune réservation attendue.{!r.reservations && ' Les demandes depuis le site sont fermées : voir « Page publique ».'}</Vide> : (
          <ul className="space-y-3">
            {attendues.map((x) => (
              <li key={x.id} className="carte flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1"><strong className="text-lg">{quand(x.date)}</strong><Etat code={x.statut} /></p>
                  <p>{x.nom}, {nombre(x.personnes, 'personne')} · {telephone(x.telephone)}</p>
                  {x.note && <p className="text-sm text-gray-500">{x.note}</p>}
                </div>
                {lecture ? <p>{x.table ? `Table ${x.table.nom}` : 'Sans table'}</p> : (
                  <div className="flex flex-wrap items-center gap-2">
                    <select aria-label={`Table pour ${x.nom}`} disabled={occupe} value={x.table?.id ?? ''} onChange={(e) => majResa.mutate({ id: x.id, tableId: e.target.value || null })} className="champ-gestion mt-0 w-auto">
                      <option value="">Sans table</option>
                      {tables.filter((t) => t.id === x.table?.id || (t.places >= x.personnes && t.statut !== 'HORS_SERVICE')).map((t) => <option key={t.id} value={t.id}>{t.nom}, {t.places} places</option>)}
                    </select>
                    {x.statut === 'EN_ATTENTE'
                      ? <button disabled={occupe} className="btn-gestion" onClick={() => majResa.mutate({ id: x.id, statut: 'CONFIRMEE' })}>Confirmer</button>
                      : <><button disabled={occupe} className="btn-gestion" onClick={() => majResa.mutate({ id: x.id, statut: 'ARRIVEE' })}>Arrivée</button>
                          {new Date(x.date) < new Date() && <button disabled={occupe} className="btn-leger" onClick={() => majResa.mutate({ id: x.id, statut: 'ABSENTE' })}>Absente</button>}</>}
                    <button disabled={occupe} className="btn-leger text-red-700 dark:text-red-300" onClick={() => { if (confirm(`Annuler la réservation de ${x.nom} ? Prévenez la personne par téléphone.`)) majResa.mutate({ id: x.id, statut: 'ANNULEE' }); }}>Annuler</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="t-tables" className="space-y-3">
        <h3 id="t-tables" className="text-xl font-bold">Tables</h3>
        {isLoading ? <Chargement /> : tables.length === 0 ? <Vide>Aucune table. Ajoutez-les pour suivre les places libres et placer les réservations.</Vide> : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {tables.map((t) => (
              <li key={t.id} className={`carte flex flex-col gap-3 border-2 ${BORD[t.statut]}`}>
                <div className="flex items-start justify-between gap-3"><div><p className="text-2xl font-bold">{t.nom}</p><p className="text-sm text-gray-500">{nombre(t.places, 'place')}{t.zone && ` · ${t.zone}`}</p></div><Etat code={t.statut} /></div>
                {t.statut === 'OCCUPEE' && <p>{t.occupant || 'Clients'} depuis {heure(t.occupeeLe)}</p>}
                {!lecture && (
                  <div className="mt-auto flex flex-wrap gap-2">
                    {t.statut === 'LIBRE'
                      ? <button disabled={occupe} className="btn-gestion" onClick={() => { majTable.reset(); setInstaller(t); }}>Installer</button>
                      : <button disabled={occupe} className="btn-gestion" onClick={() => majTable.mutate({ id: t.id, statut: 'LIBRE' })}>{t.statut === 'OCCUPEE' ? 'Libérer' : 'Remettre en service'}</button>}
                    <button className="btn-leger" onClick={() => { majTable.reset(); setTable(t); }}>Modifier</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {installer && (
        <Fenetre titre={`Installer à la table ${installer.nom}`} onFermer={() => setInstaller(null)}>
          <form className="grid gap-4" onSubmit={(e) => majTable.mutate({ id: installer.id, statut: 'OCCUPEE', occupant: champs(e).occupant })}>
            <Saisie label="Nom (facultatif)"><input name="occupant" maxLength={100} className="champ-gestion" /></Saisie>
            <Alerte erreur={majTable.error} />
            <button disabled={occupe} className="btn-gestion">Occuper la table</button>
          </form>
        </Fenetre>
      )}
      {table && (
        <Fenetre titre={table.id ? `Modifier la table ${table.nom}` : 'Nouvelle table'} onFermer={() => setTable(null)}>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { const f = champs(e); majTable.mutate({ id: table.id, nom: f.nom, places: Number(f.places), zone: f.zone }); }}>
            <Saisie label="Nom ou numéro"><input name="nom" required maxLength={30} defaultValue={table.nom} className="champ-gestion" /></Saisie>
            <Saisie label="Places"><input name="places" type="number" required min={1} max={50} defaultValue={table.places ?? 4} className="champ-gestion" /></Saisie>
            <Saisie label="Emplacement (facultatif)" large><input name="zone" maxLength={50} defaultValue={table.zone ?? ''} placeholder="Salle, Terrasse, Bar" className="champ-gestion" /></Saisie>
            <div className="sm:col-span-2"><Alerte erreur={majTable.error} /></div>
            <button disabled={occupe} className="btn-gestion">Enregistrer</button>
            {table.id && <div className="flex flex-wrap gap-2">
              {table.statut === 'LIBRE' && <button type="button" className="btn-leger" onClick={() => majTable.mutate({ id: table.id, statut: 'HORS_SERVICE' })}>Mettre hors service</button>}
              <button type="button" className="btn-leger text-red-700 dark:text-red-300" onClick={() => { if (confirm(`Supprimer la table ${table.nom} ? Ses réservations restent, sans table.`)) supprimer.mutate(table.id); }}>Supprimer</button>
            </div>}
          </form>
        </Fenetre>
      )}
      {nouvelle && (
        <Fenetre titre="Nouvelle réservation" onFermer={() => setNouvelle(false)}>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { const f = champs(e); reserver.mutate({ nom: f.nom, telephone: f.telephone, date: versIso(f.date), personnes: Number(f.personnes), note: f.note }); }}>
            <Saisie label="Nom"><input name="nom" required maxLength={100} className="champ-gestion" /></Saisie>
            <Saisie label="Téléphone"><input name="telephone" type="tel" required className="champ-gestion" /></Saisie>
            <Saisie label="Date et heure"><input name="date" type="datetime-local" required className="champ-gestion" /></Saisie>
            <Saisie label="Personnes"><input name="personnes" type="number" required min={1} max={50} defaultValue={2} className="champ-gestion" /></Saisie>
            <Saisie label="Précisions (facultatif)" large><input name="note" maxLength={300} className="champ-gestion" /></Saisie>
            <div className="sm:col-span-2"><Alerte erreur={reserver.error} /></div>
            <button disabled={reserver.isPending} className="btn-gestion sm:col-span-2">Enregistrer la réservation</button>
          </form>
        </Fenetre>
      )}
    </Page>
  );
}
