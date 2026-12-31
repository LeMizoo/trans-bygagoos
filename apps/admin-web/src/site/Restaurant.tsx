import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Clock, MapPin, Minus, Phone, Plus } from 'lucide-react';
import { api, messageErreur } from '../api/client';
import { Attente, Champ, CodeRecu, EntetePage, Erreur, parCategorie, prixAr, useRestaurants, useTitre, type Restaurant } from './outils';
import { ReserverTable } from './ReserverTable';

function Infos({ r }: { r: Restaurant }) {
  return (
    <ul className="flex flex-wrap gap-x-8 gap-y-2 text-slate-700">
      {r.emplacement && <li className="flex gap-2"><MapPin size={18} className="mt-1 shrink-0" aria-hidden="true" />{r.emplacement}</li>}
      {r.horaires && <li className="flex gap-2"><Clock size={18} className="mt-1 shrink-0" aria-hidden="true" />{r.horaires}</li>}
      {r.telephone && <li className="flex gap-2"><Phone size={18} className="mt-1 shrink-0" aria-hidden="true" /><a className="lien-site" href={`tel:${r.telephone.replace(/[^+\d]/g, '')}`}>{r.telephone}</a></li>}
    </ul>
  );
}

function Carte({ r }: { r: Restaurant }) {
  const [panier, setPanier] = useState<Record<string, number>>({});
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [recu, setRecu] = useState<{ code: string; numero: number; total: number } | null>(null);

  // Un plat retiré de la carte entre-temps ne compte plus.
  const lignes = r.plats.filter((p) => panier[p.id]).map((p) => ({ ...p, quantite: panier[p.id] }));
  const total = lignes.reduce((s, l) => s + l.prix * l.quantite, 0);
  const changer = (id: string, n: number) => { setErreur(''); setPanier({ ...panier, [id]: Math.min(50, Math.max(0, (panier[id] ?? 0) + n)) }); };

  const envoyer = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!lignes.length) return setErreur('Choisissez au moins un plat.');
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setErreur('');
    setEnvoi(true);
    try {
      const { data } = await api.post(`/public/restaurants/${r.code}/commandes`, { ...f, lignes: lignes.map((l) => ({ platId: l.id, quantite: l.quantite })) });
      setRecu(data);
      setPanier({});
      window.scrollTo({ top: 0 });
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  };

  if (recu) return (
    <div className="max-w-2xl">
      <CodeRecu code={recu.code} titre={`Commande n° ${recu.numero} envoyée`}>
        <p>Total : <strong>{prixAr(recu.total)}</strong>, à régler au restaurant.</p>
        <p>Donnez le numéro {recu.numero} au comptoir. Le code sert à suivre la préparation.</p>
      </CodeRecu>
      <button type="button" onClick={() => setRecu(null)} className="btn-discret mt-6">Revenir à la carte</button>
    </div>
  );

  return (
    <div className={r.ouvert ? 'grid items-start gap-10 lg:grid-cols-[1fr_22rem]' : ''}>
      <div className="space-y-10">
        {!r.ouvert && <p role="status" className="avis">Le restaurant ne prend pas de commande sur le site en ce moment. La carte reste servie sur place.</p>}
        {r.plats.length === 0 && <p className="text-lg text-slate-700">La carte du jour n'est pas encore publiée.</p>}
        {parCategorie(r.plats).map(([categorie, plats]) => (
          <section key={categorie} aria-label={categorie}>
            <h2 className="font-accent text-3xl font-medium italic text-terre">{categorie}</h2>
            <ul className="bloc mt-4 divide-y divide-slate-200 !px-6 !py-2">
              {plats.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-4 py-4">
                  <div>
                    <p className="text-lg font-medium">{p.nom}</p>
                    {p.description && <p className="font-light text-slate-600">{p.description}</p>}
                    <p className="chiffres mt-1 text-lg">{prixAr(p.prix)}</p>
                  </div>
                  {r.ouvert && (panier[p.id] ? (
                    <div className="flex shrink-0 items-center gap-1">
                      <button type="button" aria-label={`Retirer un ${p.nom}`} onClick={() => changer(p.id, -1)} className="grid h-11 w-11 place-items-center rounded-full border border-slate-400 bg-white"><Minus size={18} /></button>
                      <span aria-live="polite" className="chiffres w-9 text-center text-xl">{panier[p.id]}</span>
                      <button type="button" aria-label={`Ajouter un ${p.nom}`} onClick={() => changer(p.id, 1)} className="grid h-11 w-11 place-items-center rounded-full bg-terre text-white"><Plus size={18} /></button>
                    </div>
                  ) : <button type="button" aria-label={`Ajouter ${p.nom}`} onClick={() => changer(p.id, 1)} className="btn-discret shrink-0">Ajouter</button>)}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {r.ouvert && r.plats.length > 0 && (
        <form onSubmit={envoyer} className="bloc space-y-4 !p-6 lg:sticky lg:top-24">
          <h2 className="titre text-3xl">Votre <em>commande</em></h2>
          {lignes.length ? (
            <ul className="space-y-1">{lignes.map((l) => <li key={l.id} className="flex justify-between gap-3"><span>{l.quantite} × {l.nom}</span><span className="chiffres whitespace-nowrap">{prixAr(l.quantite * l.prix)}</span></li>)}</ul>
          ) : <p className="text-slate-600">Ajoutez des plats depuis la carte.</p>}
          <p className="flex items-baseline justify-between border-t border-slate-300 pt-3" aria-live="polite"><span>Total</span><span className="chiffres text-3xl text-terre">{prixAr(total)}</span></p>
          <Champ label="Où mangez-vous ?"><select name="mode" className="champ-site"><option value="SUR_PLACE">Sur place</option><option value="A_EMPORTER">À emporter</option></select></Champ>
          <Champ label="Prêt pour (facultatif)" aide="Laissez vide pour dès que possible."><input name="heure" type="time" className="champ-site" /></Champ>
          <Champ label="Votre nom"><input name="nom" required maxLength={100} autoComplete="name" className="champ-site" /></Champ>
          <Champ label="Votre téléphone"><input name="telephone" type="tel" required autoComplete="tel" placeholder="034 00 000 00" className="champ-site" /></Champ>
          <Champ label="Précisions (facultatif)"><input name="note" maxLength={300} placeholder="Sans piment, départ à 11 h..." className="champ-site" /></Champ>
          <Erreur>{erreur}</Erreur>
          <button disabled={envoi} className="btn-principal w-full">{envoi ? 'Envoi…' : 'Commander'}</button>
          <p className="text-sm text-slate-600">Vous payez au restaurant.</p>
        </form>
      )}
    </div>
  );
}

/** Avec un seul restaurant, sa carte s'ouvre directement. */
export function RestaurantPage() {
  const { code } = useParams();
  const { data = [], isLoading, error } = useRestaurants();
  const r = code ? data.find((x) => x.code === code.toUpperCase()) : data.length === 1 ? data[0] : undefined;
  useTitre(r?.nom ?? 'Restaurants de la gare');

  return (
    <>
      <EntetePage surtitre={r ? 'Restaurant de la gare' : 'Sur place ou à emporter'} titre={r?.nom ?? <>Restaurants <em>de la gare</em></>} photo={{ src: '/assets/site/chef.webp', alt: "Un cuisinier en tablier ByGagoos CDA", position: '50% 18%' }}>{r ? r.description ?? 'Sur place ou à emporter avant le départ.' : 'Commandez avant votre départ, sur place ou à emporter.'}</EntetePage>
      <div className="largeur py-12 sm:py-16">
        {isLoading ? <Attente texte="Chargement de la carte…" /> : error ? <Erreur>{messageErreur(error)}</Erreur> : r ? (
          <>
            {data.length > 1 && <Link to="/restaurant" className="lien-site mb-6 inline-block">Tous les restaurants</Link>}
            <div className={r.image ? 'grid items-center gap-8 md:grid-cols-[1.2fr_1fr]' : ''}>
              <div className="space-y-5">
                <Infos r={r} />
                {r.reservations && <a href="#table" className="btn-discret">Réserver une table</a>}
              </div>
              {r.image && <img src={r.image} alt="" width={1100} height={733} className="w-full rounded-2xl shadow-carte" />}
            </div>
            <div className="mt-10"><Carte key={r.code} r={r} /></div>
            {r.reservations && <ReserverTable key={`t-${r.code}`} r={r} />}
          </>
        ) : data.length ? (
          <>
            {code && <p role="status" className="avis mb-6">Ce restaurant n'est plus affiché. Voici les autres.</p>}
            <ul className="grid gap-4 sm:grid-cols-2">
              {data.map((x) => (
                <li key={x.code} className="bloc">
                  <h2 className="titre text-3xl">{x.nom}</h2>
                  {x.description && <p className="mt-2 text-slate-700">{x.description}</p>}
                  <div className="mt-4"><Infos r={x} /></div>
                  <Link to={`/restaurant/${x.code}`} className="btn-principal mt-5">{x.ouvert ? 'Voir la carte et commander' : 'Voir la carte'}</Link>
                </li>
              ))}
            </ul>
          </>
        ) : <p className="max-w-xl text-lg text-slate-700">Aucun restaurant n'a encore publié sa carte. Revenez bientôt.</p>}
      </div>
    </>
  );
}
