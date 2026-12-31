import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Bus, CarTaxiFront } from 'lucide-react';
import { Bandeau, jeuDePhotos } from './Bandeau';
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

  const lieux = !['devis', 'repas'].includes(besoin);
  return (
    <form onSubmit={envoyer} className={`bloc grid gap-4 !p-5 text-sm font-medium sm:!p-7 lg:items-end ${lieux ? 'sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_auto]' : 'lg:grid-cols-[1fr_auto]'}`}>
      <label className={lieux ? 'sm:col-span-2 lg:col-span-1' : ''}>
        Il me faut
        <select value={besoin} onChange={(e) => setBesoin(e.target.value)} className="champ-site">
          {[...BESOINS, ...(restaurants.length ? [{ cle: 'repas', label: 'Un repas à la gare' }] : [])].map((b) => <option key={b.cle} value={b.cle}>{b.label}</option>)}
        </select>
      </label>
      {lieux && (
        <>
          <label>De<input value={de} onChange={(e) => setDe(e.target.value)} placeholder={besoin === 'TAXI' ? 'Analakely' : 'Antananarivo'} className="champ-site" /></label>
          <label>À<input value={a} onChange={(e) => setA(e.target.value)} placeholder={besoin === 'TAXI' ? 'Ivato' : 'Toamasina'} className="champ-site" /></label>
        </>
      )}
      <button className={`btn-principal py-3.5 text-base ${lieux ? 'sm:col-span-2 lg:col-span-1' : ''}`}>
        {besoin === 'place' ? 'Voir les départs' : besoin === 'devis' ? "Demander un devis à l'atelier" : besoin === 'repas' ? 'Voir la carte' : 'Faire ma demande'} <ArrowRight size={18} aria-hidden="true" />
      </button>
    </form>
  );
}

const METIERS = [
  { to: '/trajets', nom: 'Voyager', texte: 'Taxi-brousse entre deux villes, taxi ou taxi-moto en ville. Choisissez votre place, réglez au départ.', lien: 'Voir les trajets', photo: 'transports', alt: 'Un taxi-moto, un bajaj, un taxi-brousse chargé et un taxi jaune' },
  { to: '/reserver?type=COLIS', nom: 'Envoyer', texte: 'Un colis à faire partir ? Un livreur vient le chercher et vous suivez son chemin avec un code.', lien: 'Envoyer un colis', photo: 'taxi-motos', alt: 'Des taxis-motos rouges ByGagoos alignés' },
  { to: '/restaurant', nom: 'Manger', texte: 'La cuisine ByGagoos CDA, sur place ou à emporter. Commandez avant votre départ.', lien: 'Voir la carte', photo: 'chef', alt: 'Un cuisinier en tablier ByGagoos CDA', position: 'top' },
  { to: '/atelier', nom: 'Imprimer', texte: 'Tee-shirts, polos et sacs dessinés et sérigraphiés à la main dans notre atelier.', lien: "Visiter l'atelier", photo: 'equipe', alt: "L'équipe de l'atelier imprime des tee-shirts rouges" },
];

function Metiers() {
  const { data: restaurants = [] } = useRestaurants();
  const visibles = METIERS.filter((m) => m.to !== '/restaurant' || restaurants.length);
  return (
    <section aria-labelledby="t-metiers" className="section">
      <div className="largeur">
        <div className="mx-auto max-w-2xl text-center">
          <p className="surtitre">Ce que nous faisons</p>
          <h2 id="t-metiers" className="titre mt-3 text-4xl sm:text-5xl">Tout ByGagoos <em>au même endroit</em></h2>
        </div>
        <ul className={`mt-12 grid gap-6 sm:grid-cols-2 ${visibles.length === 4 ? 'xl:grid-cols-4' : 'lg:grid-cols-3'}`}>
          {visibles.map((m) => (
            <li key={m.nom} className="grid">
              <Link to={m.to} className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-carte focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terre">
                <span className="block overflow-hidden"><img src={`/assets/site/${m.photo}-m.webp`} alt={m.alt} loading="lazy" style={{ objectPosition: m.position }} className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105" /></span>
                <span className="flex flex-1 flex-col p-6">
                  <h3 className="font-accent text-3xl font-medium italic text-terre">{m.nom}</h3>
                  <span className="mt-2 font-light leading-relaxed text-slate-600">{m.texte}</span>
                  <span className="mt-auto flex items-center gap-2 pt-5 font-medium">{m.lien}<ArrowRight size={17} aria-hidden="true" className="transition-transform group-hover:translate-x-1" /></span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function TableauDeparts() {
  const { data = [], isLoading, error } = useDeparts();
  return (
    <section aria-labelledby="t-departs" className="section fond-nuit bg-encre text-white">
      <div className="largeur">
        <p className="surtitre">À la gare</p>
        <h2 id="t-departs" className="titre mt-3 text-4xl sm:text-5xl">Prochains <em>départs</em></h2>
        {isLoading ? <p role="status" className="mt-6 text-white/70">Chargement des départs…</p> : error ? (
          <p className="mt-6 max-w-xl text-lg text-white/70">Les départs ne s'affichent pas pour le moment. Rechargez la page dans une minute.</p>
        ) : data.length === 0 ? (
          <p className="mt-6 max-w-xl text-lg text-white/70">
            Aucun départ n'est publié pour le moment. <Link to="/reserver?type=LONGUE_DISTANCE" className="lien-site">Dites-nous où vous allez</Link>, un transporteur vous rappelle.
          </p>
        ) : (
          <>
            <ul className="mt-8 divide-y divide-white/15 border-y border-white/15">
              {data.slice(0, 6).map((d) => (
                <li key={d.id}>
                  <Link to={`/trajets?depart=${d.id}`} className="grid grid-cols-[4.5rem_1fr] items-center gap-x-4 gap-y-1 py-4 hover:bg-white/5 sm:grid-cols-[5rem_7rem_1fr_9rem_8rem] sm:px-3">
                    <span className="chiffres text-3xl text-taxi">{heure(d.date)}</span>
                    <span className="hidden text-white/70 sm:block">{jour(d.date)}</span>
                    <span className="text-lg">{d.villeDepart} <ArrowRight size={16} className="mx-1 inline" aria-label="vers" /> {d.villeArrivee}</span>
                    <span className="col-start-2 text-white/70 sm:hidden">{jour(d.date)}, {prixAr(d.prix)}, {placesLibres(d).toLowerCase()}</span>
                    <span className="hidden text-white/70 sm:block">{placesLibres(d)}</span>
                    <span className="chiffres hidden text-right text-xl sm:block">{prixAr(d.prix)}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link to="/trajets" className="btn-or mt-10">Tous les départs</Link>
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
    <section aria-labelledby="t-repas" className="section bg-sable">
      <div className="largeur grid items-center gap-14 lg:grid-cols-[1fr_1.35fr]">
        <img src="/assets/site/chef-m.webp" alt="Un cuisinier en tablier ByGagoos CDA" loading="lazy" width={800} height={1200} className="mx-auto aspect-[4/5] w-full max-w-sm -rotate-[4deg] rounded-2xl object-cover object-top shadow-carte" />
        <div>
          <p className="surtitre">Restaurant</p>
          <h2 id="t-repas" className="titre mt-3 text-4xl sm:text-5xl">Mangez <em>avant le départ</em></h2>
          <p className="mt-4 text-lg font-light text-slate-600">Commandez depuis votre téléphone, sur place ou à emporter, et payez au restaurant.</p>
          <ul className="mt-7 divide-y divide-slate-300 border-y border-slate-300">
            {data.flatMap((r) => parCategorie(r.plats).flatMap(([, plats]) => plats).slice(0, data.length > 1 ? 2 : 5).map((p) => (
              <li key={p.id} className="flex items-baseline justify-between gap-4 py-3.5">
                <span className="text-lg">{p.nom}{data.length > 1 && <span className="font-light text-slate-600">, {r.nom}</span>}</span>
                <span className="chiffres whitespace-nowrap text-lg text-terre">{prixAr(p.prix)}</span>
              </li>
            ))).slice(0, 6)}
          </ul>
          <Link to="/restaurant" className="btn-principal mt-8">{data.length > 1 ? 'Voir les restaurants' : 'Voir la carte'}</Link>
        </div>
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
      <Bandeau accueil surtitre="Trans ByGagoos, Madagascar" titre={<>On vous conduit, on livre, <em>on imprime</em></>}
        photo={{ src: '/assets/site/analakely.webp', alt: 'Une moto-taxi ByGagoos avec sa passagère devant les arcades d’Analakely', position: '86% 50%' }}>
        <p>Taxi-brousse, taxi-moto, envoi de colis et atelier de sérigraphie : une seule adresse, partout à Madagascar.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/trajets" className="btn-principal"><Bus size={18} aria-hidden="true" />Réserver une place</Link>
          <Link to="/reserver" className="btn-discret"><CarTaxiFront size={18} aria-hidden="true" />Demander un taxi</Link>
        </div>
      </Bandeau>
      <div className="largeur relative z-10 -mt-14"><Recherche /></div>

      <Metiers />
      <TableauDeparts />

      {(transporteurs.length > 0 || transporteursLus) && <section aria-labelledby="t-transporteurs" className="section">
        <div className="largeur">
          <p className="surtitre">Nos partenaires</p>
          <h2 id="t-transporteurs" className="titre mt-3 text-4xl sm:text-5xl">Avec qui <em>voyager</em></h2>
          {transporteurs.length ? (
            <>
              <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {transporteurs.slice(0, 6).map((t) => <li key={t.code} className="grid"><CarteTransporteur t={t} /></li>)}
              </ul>
              {transporteurs.length > 6 && <Link to="/transporteurs" className="btn-discret mt-8">Voir les {transporteurs.length} transporteurs</Link>}
            </>
          ) : transporteursLus && (
            <p className="mt-5 max-w-xl text-lg font-light text-slate-600">Les flottes et coopératives partenaires ouvrent leur page au fur et à mesure. En attendant, <Link to="/reserver" className="lien-site">envoyez votre demande</Link> : notre équipe trouve le transporteur.</p>
          )}
        </div>
      </section>}

      <RepasDeLaGare />

      <section aria-labelledby="t-atelier" className="section">
        <div className="largeur grid items-center gap-14 lg:grid-cols-2">
          <div>
            <p className="surtitre">ByGagoos Ink</p>
            <h2 id="t-atelier" className="titre mt-3 text-4xl sm:text-5xl">L'atelier imprime <em>vos idées</em></h2>
            <p className="mt-5 text-lg font-light leading-relaxed text-slate-600">Tee-shirts, polos, sweats, sacs : nous dessinons et sérigraphions à la main, pour une école, une association, une entreprise ou une fête de famille.</p>
            {realisations.length > 0 && (
              <ul className="mt-7 grid grid-cols-4 gap-3">
                {realisations.slice(0, 4).map((r) => <li key={r.id}><img src={urlRealisation(r)} alt={r.titre} loading="lazy" className="aspect-square w-full rounded-xl border border-slate-200 bg-white object-cover" /></li>)}
              </ul>
            )}
            <Link to="/atelier" className="btn-sombre mt-8">Voir nos créations</Link>
          </div>
          <div className="relative mb-5 mr-5">
            <div aria-hidden="true" className="absolute inset-0 translate-x-5 translate-y-5 rounded-2xl border border-terre" />
            <img src="/assets/site/atelier.webp" srcSet={jeuDePhotos('/assets/site/atelier.webp')} sizes="(min-width: 1024px) 50vw, 100vw" alt="Quatre personnes de l'atelier impriment un tissu rouge au cadre de sérigraphie" loading="lazy" width={1200} height={900} className="relative w-full rounded-2xl" />
          </div>
        </div>
      </section>

      <section aria-labelledby="t-pro" className="pb-20 sm:pb-28">
        <div className="largeur">
          <div className="fond-nuit relative isolate overflow-hidden rounded-3xl bg-encre px-6 py-14 text-white sm:px-14 sm:py-20">
            <img src="/assets/site/gare.webp" srcSet={jeuDePhotos('/assets/site/gare.webp')} sizes="100vw" alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover" />
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-encre via-encre/90 to-encre/40" />
            <div className="max-w-xl">
              <p className="surtitre">Transporteurs</p>
              <h2 id="t-pro" className="titre mt-3 text-4xl sm:text-5xl">Vous gérez une flotte ou <em>une coopérative</em> ?</h2>
              <p className="mt-5 text-lg font-light leading-relaxed text-white/85">Recevez les demandes du site, publiez vos départs, suivez vos chauffeurs, vos recettes et l'entretien des véhicules dans un seul espace.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/register" className="btn-or">Inscrire ma structure</Link>
                <Link to="/login" className="btn-site border border-white/50 text-white hover:bg-white/10">J'ai déjà un compte</Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
