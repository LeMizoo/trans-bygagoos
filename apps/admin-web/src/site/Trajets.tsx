import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { api, messageErreur } from '../api/client';
import {
  Attente, Champ, CodeRecu, EntetePage, Erreur, heure, jour, libres, placesLibres, prixAr, useDeparts, useTitre, type Depart,
} from './outils';

const MAX = 5;
const simple = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export function ListeDeparts({ departs, choisi }: { departs: Depart[]; choisi?: string }) {
  return (
    <ul className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-carte">
      {departs.map((d) => (
        <li key={d.id} className={`grid items-center gap-x-6 gap-y-3 p-4 sm:grid-cols-[6rem_1fr_auto_auto] sm:p-5 ${choisi === d.id ? 'bg-taxi-clair' : ''}`}>
          <div>
            <p className="chiffres text-3xl leading-none text-terre">{heure(d.date)}</p>
            <p className="mt-1 text-slate-600">{jour(d.date)}</p>
          </div>
          <div>
            <p className="text-lg font-medium">{d.villeDepart} <ArrowRight size={17} className="mx-0.5 inline" aria-label="vers" /> {d.villeArrivee}</p>
            <p className="text-slate-600">{d.cooperative.nom}{d.vehicule?.marque && `, ${d.vehicule.marque} ${d.vehicule.modele ?? ''}`}</p>
            {d.note && <p className="mt-1 text-sm text-slate-700">{d.note}</p>}
          </div>
          <div className="sm:text-right">
            <p className="chiffres text-xl">{prixAr(d.prix)}</p>
            <p className="text-slate-600">{placesLibres(d)}{d.quai && `, quai ${d.quai}`}</p>
          </div>
          {libres(d) > 0
            ? <Link to={`/trajets?depart=${d.id}`} className="btn-principal" aria-label={`Choisir ce départ, ${d.villeDepart} vers ${d.villeArrivee}, ${jour(d.date)} à ${heure(d.date)}`}>Choisir</Link>
            : <span className="btn-site border border-slate-300 text-slate-500">Complet</span>}
        </li>
      ))}
    </ul>
  );
}

function Reservation({ depart, onReserve }: { depart: Depart; onReserve: (r: { code: string; places: number[]; depart: Depart; telephone?: string }) => void }) {
  const qc = useQueryClient();
  const [places, setPlaces] = useState<number[]>([]);
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  const basculer = (n: number) => {
    setErreur('');
    if (places.includes(n)) setPlaces(places.filter((p) => p !== n));
    else if (places.length < MAX) setPlaces([...places, n].sort((a, b) => a - b));
    else setErreur(`${MAX} places au maximum par réservation.`);
  };

  const envoyer = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!places.length) return setErreur('Choisissez au moins une place sur le plan.');
    const f = new FormData(e.currentTarget);
    setErreur('');
    setEnvoi(true);
    try {
      const { data } = await api.post(`/public/departs/${depart.id}/reservations`, { nom: f.get('nom'), telephone: f.get('telephone'), places });
      onReserve({ code: data.code, places: data.places, depart, telephone: data.transporteur?.telephone });
    } catch (err: any) {
      setErreur(messageErreur(err));
      if (err.response?.status === 409) setPlaces([]);
    } finally {
      setEnvoi(false);
      qc.invalidateQueries({ queryKey: ['public', 'departs'] });
    }
  };

  return (
    <form onSubmit={envoyer} className="bloc grid gap-8 lg:grid-cols-[17rem_1fr]">
      <fieldset>
        <legend className="font-medium">Choisissez vos places</legend>
        <div className="mt-3 rounded-t-[2.5rem] rounded-b-2xl border border-slate-400 bg-sable p-4">
          <p className="mb-4 text-center text-sm text-slate-600">Avant du véhicule</p>
          <div className="grid grid-cols-4 gap-2">
            {Array.from({ length: depart.places }, (_, i) => i + 1).map((n) => {
              const prise = depart.prises.includes(n), choisie = places.includes(n);
              return (
                <button key={n} type="button" disabled={prise} aria-pressed={choisie} aria-label={`Place ${n}${prise ? ', déjà réservée' : ''}`} onClick={() => basculer(n)}
                  className={`chiffres h-11 rounded-lg border text-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terre ${prise ? 'cursor-not-allowed border-slate-200 bg-slate-200 text-slate-500 line-through' : choisie ? 'border-terre bg-terre text-white' : 'border-slate-400 bg-white hover:border-encre'}`}>
                  {n}
                </button>
              );
            })}
          </div>
        </div>
        <p className="mt-2 text-sm text-slate-600">Plan indicatif. Les places grisées sont déjà réservées.</p>
      </fieldset>
      <div className="flex flex-col gap-4">
        <h2 className="titre text-3xl">{depart.villeDepart} vers {depart.villeArrivee}</h2>
        <p className="text-lg">{jour(depart.date)} à {heure(depart.date)}, avec {depart.cooperative.nom}</p>
        <Champ label="Votre nom"><input name="nom" required maxLength={100} autoComplete="name" className="champ-site" /></Champ>
        <Champ label="Votre téléphone" aide="La coopérative vous appelle à ce numéro pour confirmer."><input name="telephone" type="tel" required autoComplete="tel" placeholder="034 00 000 00" className="champ-site" /></Champ>
        <p className="flex items-baseline justify-between border-t border-slate-300 pt-4" aria-live="polite">
          <span>{places.length ? `Place${places.length > 1 ? 's' : ''} ${places.join(', ')}` : 'Aucune place choisie'}</span>
          <span className="chiffres text-3xl">{prixAr(places.length * depart.prix)}</span>
        </p>
        <Erreur>{erreur}</Erreur>
        <button disabled={envoi} className="btn-principal">{envoi ? 'Réservation…' : 'Réserver'}</button>
        <p className="text-sm text-slate-600">Vous ne payez rien en ligne : le règlement se fait avec la coopérative.</p>
      </div>
    </form>
  );
}

export function Trajets() {
  useTitre('Trajets entre villes');
  const [params, setParams] = useSearchParams();
  const { data = [], isLoading, error } = useDeparts();
  const [recu, setRecu] = useState<{ code: string; places: number[]; depart: Depart; telephone?: string } | null>(null);
  const zone = useRef<HTMLDivElement>(null);

  const de = params.get('de') ?? '', a = params.get('a') ?? '', id = params.get('depart') ?? undefined;
  const choisi = data.find((d) => d.id === id);
  const visibles = data.filter((d) => simple(d.villeDepart).includes(simple(de)) && simple(d.villeArrivee).includes(simple(a)));
  const villes = (cle: 'villeDepart' | 'villeArrivee') => [...new Set(data.map((d) => d[cle]))].sort();

  const filtrer = (cle: string, valeur: string) => {
    const p = new URLSearchParams(params);
    p.delete('depart');
    if (valeur) p.set(cle, valeur); else p.delete(cle);
    setParams(p, { replace: true });
  };

  // Ouvrir un autre départ efface le code précédent, mais pas celui qu'on vient de recevoir.
  useEffect(() => { if (id) setRecu(null); }, [id]);
  useEffect(() => {
    if (choisi || recu) zone.current?.scrollIntoView({ block: 'start' });
  }, [id, !!choisi, !!recu]);

  return (
    <>
      <EntetePage surtitre="Taxi-brousse" titre={<>Trajets <em>entre villes</em></>} photo={{ src: '/assets/site/transports.webp', alt: "Un taxi-brousse chargé, un bajaj, un taxi et une moto", position: '62% 60%' }}>Choisissez un départ et votre place. La coopérative confirme par téléphone.</EntetePage>
      <div className="largeur py-12 sm:py-16">
        <div ref={zone} className="scroll-mt-20">
          {recu && (
            <div className="mb-10">
              <CodeRecu code={recu.code} titre="Votre place est retenue">
                <p>{recu.depart.villeDepart} vers {recu.depart.villeArrivee}, {jour(recu.depart.date)} à {heure(recu.depart.date)}. Place{recu.places.length > 1 ? 's' : ''} {recu.places.join(', ')}.</p>
                <p>Notez ce code : il sert à suivre ou annuler la réservation.{recu.telephone && <> Coopérative : <a className="lien-site" href={`tel:${recu.telephone.replace(/[^+\d]/g, '')}`}>{recu.telephone}</a></>}</p>
              </CodeRecu>
            </div>
          )}
          {!recu && choisi && libres(choisi) > 0 && (
            <div className="mb-10">
              <Reservation key={choisi.id} depart={choisi} onReserve={(r) => { setRecu(r); setParams({}, { replace: true }); }} />
            </div>
          )}
          {!recu && id && !choisi && !isLoading && !error && <p role="status" className="avis mb-6">Ce départ n'est plus disponible. Voici les autres.</p>}
        </div>

        {isLoading ? <Attente texte="Chargement des départs…" /> : error ? <Erreur>{messageErreur(error)}</Erreur> : (
          <>
            {data.length > 0 && (
              <div className="mb-6 grid gap-4 sm:max-w-xl sm:grid-cols-2">
                {([['de', 'Ville de départ', 'villeDepart', de], ['a', "Ville d'arrivée", 'villeArrivee', a]] as const).map(([cle, label, champ, valeur]) => (
                  <label key={cle} className="text-sm font-medium">{label}
                    <input list={`l-${cle}`} value={valeur} onChange={(e) => filtrer(cle, e.target.value)} placeholder="Toutes" className="champ-site font-normal" />
                    <datalist id={`l-${cle}`}>{villes(champ).map((v) => <option key={v} value={v} />)}</datalist>
                  </label>
                ))}
              </div>
            )}
            {visibles.length > 0 ? <ListeDeparts departs={visibles} choisi={choisi?.id} /> : (
              <div className="bloc">
                <h2 className="titre text-3xl">{data.length ? 'Aucun départ sur ce trajet' : 'Aucun départ publié pour le moment'}</h2>
                <p className="mt-2 max-w-xl text-lg text-slate-700">Dites-nous où vous allez et quand : un transporteur vous rappelle avec un prix.</p>
                <Link to={`/reserver?${new URLSearchParams({ type: 'LONGUE_DISTANCE', ...(de && { de }), ...(a && { a }) })}`} className="btn-principal mt-5">Demander ce trajet</Link>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
