import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import { heure, jour, libres, type Depart } from './outils';

const simple = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** Panneau des départs, à laisser ouvert sur un écran de la gare. « ?ville=Antananarivo » limite aux départs de cette ville. */
export function Gare() {
  const [params, setParams] = useSearchParams();
  const ville = params.get('ville') ?? '';
  const [maintenant, setMaintenant] = useState(() => new Date().toISOString());
  const { data = [], isLoading, isError } = useQuery<Depart[]>({
    queryKey: ['public', 'departs'], queryFn: () => api.get('/public/departs').then((r) => r.data), refetchInterval: 30_000, refetchIntervalInBackground: true,
  });
  useEffect(() => {
    document.title = 'Départs de la gare · Trans ByGagoos';
    const t = setInterval(() => setMaintenant(new Date().toISOString()), 5_000);
    return () => clearInterval(t);
  }, []);

  const villes = [...new Set(data.map((d) => d.villeDepart))].sort();
  const lignes = data.filter((d) => (!ville || simple(d.villeDepart) === simple(ville)) && d.date > maintenant).slice(0, 10);
  const colonnes = 'grid grid-cols-[5.5rem_1fr] gap-x-4 md:grid-cols-[9rem_1fr_16rem_7rem_9rem] md:gap-x-8';
  return (
    <div className="flex min-h-screen flex-col fond-nuit bg-encre text-white">
      <header className="flex flex-wrap items-center justify-between gap-4 px-5 py-5 md:px-10">
        <div>
          <h1 className="titre text-5xl md:text-7xl"><em>Départs</em></h1>
          <p className="mt-1 text-lg text-white/70">{ville ? `Depuis ${ville}` : 'Toutes les villes'}, {jour(maintenant)}</p>
        </div>
        <p className="chiffres text-5xl text-taxi md:text-7xl" aria-label={`Il est ${heure(maintenant)}`}>{heure(maintenant)}</p>
      </header>
      <div className="h-px bg-gradient-to-r from-taxi via-taxi/50 to-transparent" aria-hidden="true" />
      <main className="flex-1 px-5 py-4 md:px-10">
        <div aria-hidden="true" className={`${colonnes} hidden py-2 text-lg text-white/60 md:grid`}><span>Heure</span><span>Destination</span><span>Coopérative</span><span>Quai</span><span className="text-right">Places</span></div>
        {isError && <p role="alert" className="my-3 rounded-lg bg-red-800 px-4 py-3 text-lg">Connexion perdue. Ces horaires peuvent avoir changé : renseignez-vous au guichet.</p>}
        {isLoading ? <p role="status" className="py-10 text-2xl text-white/70">Chargement des départs…</p> : lignes.length === 0 ? (
          !isError && <p className="py-10 text-2xl text-white/70">Aucun départ annoncé pour le moment.</p>
        ) : (
          <ul className="divide-y divide-white/15 border-y border-white/15">
            {lignes.map((d) => {
              const n = libres(d), autreJour = jour(d.date) !== jour(maintenant);
              return (
                <li key={d.id} className={`${colonnes} items-center py-4`}>
                  <span><span className="chiffres text-3xl text-taxi md:text-5xl">{heure(d.date)}</span>{autreJour && <span className="block text-white/70">{jour(d.date)}</span>}</span>
                  <span><span className="titre block text-2xl md:text-4xl">{d.villeArrivee}</span>{!ville && <span className="text-white/70">depuis {d.villeDepart}</span>}{d.note && <span className="block text-white/70">{d.note}</span>}</span>
                  <span className="col-start-2 text-lg md:col-start-auto md:text-2xl">{d.cooperative.nom}</span>
                  <span className="col-start-2 md:col-start-auto"><span className="md:hidden">Quai </span><span className="chiffres text-xl md:text-4xl">{d.quai ?? '–'}</span></span>
                  <span className={`col-start-2 text-lg md:col-start-auto md:text-right md:text-2xl ${n ? '' : 'font-bold text-taxi'}`}>{n ? <>{n}<span className="md:hidden"> places libres</span></> : 'Complet'}</span>
                </li>
              );
            })}
          </ul>
        )}
      </main>
      <footer className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 text-white/70 md:px-10">
        <label>Gare de{' '}
          <select value={ville} onChange={(e) => setParams(e.target.value ? { ville: e.target.value } : {}, { replace: true })} className="ml-1 rounded-full border border-white/30 bg-encre px-3 py-1.5 text-white">
            <option value="">toutes les villes</option>
            {[...new Set([...villes, ...(ville ? [ville] : [])])].map((v) => <option key={v}>{v}</option>)}
          </select>
        </label>
        <span>Réservez votre place sur <Link to="/trajets" className="font-semibold text-white underline underline-offset-4">trans-bygagoos.netlify.app</Link></span>
      </footer>
    </div>
  );
}
