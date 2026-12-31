import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { heure, jour, parCategorie, placesLibres, prixAr, urlRealisation, useDeparts, useRealisations, useRestaurants, useTitre, useTransporteurs } from './outils';
import { CarteTransporteur } from './Transporteurs';

const BESOINS = [
  { cle: 'place', label: 'Une place entre deux villes' },
  { cle: 'TAXI', label: 'Un taxi en ville' },
  { cle: 'COLIS', label: 'Un colis à envoyer' },
  { cle: 'devis', label: 'Des tee-shirts imprimés' },
];

function Recherche() {
  const { data: restaurants = [] } = useRestaurants();
  const naviguer = useNavigate();
  const [besoin, setBesoin] = useState('place');
  const [de, setDe] = useState('');
  const [a, setA] = useState('');

  const envoyer = (e: FormEvent) => {
    e.preventDefault();
    if (besoin === 'devis') return naviguer('/atelier#devis');
    if (besoin === 'repas') return naviguer('/restaurant');
    const p = new URLSearchParams(Object.entries({ de: de.trim(), a: a.trim() }).filter(([, v]) => v));
    if (besoin !== 'place') p.set('type', besoin);
    naviguer(`${besoin === 'place' ? '/trajets' : '/reserver'}?${p}`);
  };

  return (
    <form onSubmit={envoyer} className="rounded-2xl bg-white p-5 shadow-[0_18px_40px_-18px_rgba(20,25,28,0.5)] sm:p-6">
      <label className="block text-sm font-semibold">
        Il me faut
        <select value={besoin} onChange={(e) => setBesoin(e.target.value)} className="champ-site font-semibold">
          {[...BESOINS, ...(restaurants.length ? [{ cle: 'repas', label: 'Un repas à la gare' }] : [])].map((b) => <option key={b.cle} value={b.cle}>{b.label}</option>)}
        </select>
      </label>
      {!['devis', 'repas'].includes(besoin) && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">De<input value={de} onChange={(e) => setDe(e.target.value)} placeholder={besoin === 'TAXI' ? 'Analakely' : 'Antananarivo'} className="champ-site font-normal" /></label>
          <label className="block text-sm font-semibold">À<input value={a} onChange={(e) => setA(e.target.value)} placeholder={besoin === 'TAXI' ? 'Ivato' : 'Toamasina'} className="champ-site font-normal" /></label>
        </div>
      )}
      <button className="btn-principal mt-5 w-full">
        {besoin === 'place' ? 'Voir les départs' : besoin === 'devis' ? "Demander un devis à l'atelier" : besoin === 'repas' ? 'Voir la carte' : 'Faire ma demande'} <ArrowRight size={18} aria-hidden="true" />
      </button>
    </form>
  );
}

function TableauDeparts() {
  const { data = [], isLoading, error } = useDeparts();
  return (
    <section aria-labelledby="t-departs" className="bg-encre py-16 text-white">
      <div className="largeur">
        <h2 id="t-departs" className="titre text-3xl !text-white sm:text-4xl">Prochains départs</h2>
        {isLoading ? <p role="status" className="mt-6 text-slate-300">Chargement des départs…</p> : error ? (
          <p className="mt-6 max-w-xl text-lg text-slate-300">Les départs ne s'affichent pas pour le moment. Rechargez la page dans une minute.</p>
        ) : data.length === 0 ? (
          <p className="mt-6 max-w-xl text-lg text-slate-300">
            Aucun départ n'est publié pour le moment. <Link to="/reserver?type=LONGUE_DISTANCE" className="font-semibold text-taxi underline underline-offset-4">Dites-nous où vous allez</Link>, un transporteur vous rappelle.
          </p>
        ) : (
          <>
            <ul className="mt-8 divide-y divide-white/15 border-y border-white/15">
              {data.slice(0, 6).map((d) => (
                <li key={d.id}>
                  <Link to={`/trajets?depart=${d.id}`} className="grid grid-cols-[4.5rem_1fr] items-center gap-x-4 gap-y-1 py-4 hover:bg-white/5 sm:grid-cols-[5rem_7rem_1fr_9rem_8rem] sm:px-3">
                    <span className="chiffres text-3xl text-taxi">{heure(d.date)}</span>
                    <span className="hidden text-slate-300 sm:block">{jour(d.date)}</span>
                    <span className="text-lg font-semibold">{d.villeDepart} <ArrowRight size={16} className="mx-1 inline" aria-label="vers" /> {d.villeArrivee}</span>
                    <span className="col-start-2 text-slate-300 sm:hidden">{jour(d.date)}, {prixAr(d.prix)}, {placesLibres(d).toLowerCase()}</span>
                    <span className="hidden text-slate-300 sm:block">{placesLibres(d)}</span>
                    <span className="chiffres hidden text-right text-xl sm:block">{prixAr(d.prix)}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link to="/trajets" className="btn-site mt-8 bg-taxi text-encre hover:bg-taxi-vif">Tous les départs</Link>
          </>
        )}
      </div>
    </section>
  );
}

function RepasDeLaGare() {
  const { data = [] } = useRestaurants();
  if (!data.length) return null;
  return (
    <section aria-labelledby="t-repas" className="bg-taxi-clair py-16">
      <div className="largeur grid items-start gap-10 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <h2 id="t-repas" className="titre text-3xl sm:text-4xl">Mangez avant le départ</h2>
          <p className="mt-4 text-lg text-slate-700">Commandez depuis votre téléphone, sur place ou à emporter, et payez au restaurant.</p>
          <Link to="/restaurant" className="btn-principal mt-6">{data.length > 1 ? 'Voir les restaurants' : 'Voir la carte'}</Link>
        </div>
        <ul className="divide-y divide-encre/15 border-y border-encre/15">
          {data.flatMap((r) => parCategorie(r.plats).flatMap(([, plats]) => plats).slice(0, data.length > 1 ? 2 : 5).map((p) => (
            <li key={p.id} className="flex items-baseline justify-between gap-4 py-3">
              <span className="text-lg font-semibold">{p.nom}{data.length > 1 && <span className="font-normal text-slate-700">, {r.nom}</span>}</span>
              <span className="chiffres whitespace-nowrap text-lg">{prixAr(p.prix)}</span>
            </li>
          ))).slice(0, 6)}
        </ul>
      </div>
    </section>
  );
}

export function Accueil() {
  useTitre('Transport, livraison et sérigraphie à Madagascar');
  const { data: transporteurs = [], isSuccess: transporteursLus } = useTransporteurs();
  const { data: realisations = [] } = useRealisations();

  return (
    <>
      <section className="bg-taxi">
        <div className="largeur grid items-center gap-10 py-10 lg:grid-cols-[1.05fr_1fr] lg:py-16">
          <div>
            <h1 className="titre text-[2.6rem] leading-[1.02] sm:text-6xl">On vous conduit, on livre, on imprime.</h1>
            <p className="mt-5 max-w-lg text-lg">Taxi-brousse, taxi-moto, envoi de colis et atelier de sérigraphie : tout ByGagoos au même endroit, partout à Madagascar.</p>
            <img src="/assets/site/transports.webp" alt="Un taxi-moto, un bajaj, un taxi-brousse chargé et un taxi jaune côte à côte" width={1536} height={1024} className="mt-8 aspect-[2/1] w-full rounded-2xl object-cover object-bottom" />
          </div>
          <Recherche />
        </div>
        <div className="damier" aria-hidden="true" />
      </section>

      <TableauDeparts />

      {(transporteurs.length > 0 || transporteursLus) && <section aria-labelledby="t-transporteurs" className="py-16">
        <div className="largeur">
          <h2 id="t-transporteurs" className="titre text-3xl sm:text-4xl">Avec qui voyager</h2>
          {transporteurs.length ? (
            <>
              <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {transporteurs.slice(0, 6).map((t) => <li key={t.code} className="grid"><CarteTransporteur t={t} /></li>)}
              </ul>
              {transporteurs.length > 6 && <Link to="/transporteurs" className="lien-site mt-6 inline-block">Voir les {transporteurs.length} transporteurs</Link>}
            </>
          ) : transporteursLus && (
            <p className="mt-4 max-w-xl text-lg text-slate-700">Les flottes et coopératives partenaires ouvrent leur page au fur et à mesure. En attendant, <Link to="/reserver" className="lien-site">envoyez votre demande</Link> : notre équipe trouve le transporteur.</p>
          )}
        </div>
      </section>}

      <RepasDeLaGare />

      <section aria-labelledby="t-atelier" className="bg-indigo-900 py-16 text-white">
        <div className="largeur grid items-center gap-10 lg:grid-cols-[1fr_1.3fr]">
          <div>
            <h2 id="t-atelier" className="titre text-3xl !text-white sm:text-4xl">L'atelier imprime vos idées</h2>
            <p className="mt-4 text-lg text-indigo-100">Tee-shirts, polos, sweats, sacs : nous dessinons et sérigraphions à la main, pour une école, une association, une entreprise ou une fête de famille.</p>
            <Link to="/atelier" className="btn-site mt-6 bg-taxi text-encre hover:bg-taxi-vif">Voir nos créations</Link>
          </div>
          <ul className="grid grid-cols-3 gap-3">
            {realisations.slice(0, 6).map((r) => (
              <li key={r.id}><img src={urlRealisation(r)} alt={r.titre} loading="lazy" className="aspect-square w-full rounded-xl bg-white object-cover" /></li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="t-pro" className="py-16">
        <div className="largeur grid items-center gap-10 lg:grid-cols-2">
          <img src="/assets/site/motos.webp" alt="Des motos rouges ByGagoos alignées sur un parking" loading="lazy" width={1000} height={667} className="rounded-2xl" />
          <div>
            <h2 id="t-pro" className="titre text-3xl sm:text-4xl">Vous gérez une flotte ou une coopérative ?</h2>
            <p className="mt-4 text-lg text-slate-700">Recevez les demandes du site, publiez vos départs, suivez vos chauffeurs, vos recettes et l'entretien des véhicules dans un seul espace.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/register" className="btn-principal">Inscrire ma structure</Link>
              <Link to="/login" className="btn-discret">J'ai déjà un compte</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
