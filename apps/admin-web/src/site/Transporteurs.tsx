import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MapPin, Phone } from 'lucide-react';
import { Attente, EntetePage, Erreur, useDeparts, useTitre, useTransporteurs, type Transporteur } from './outils';
import { messageErreur } from '../api/client';
import { ListeDeparts } from './Trajets';

const TYPE = { FLOTTE: 'Taxi-motos et taxis', COOPERATIVE: 'Trajets entre villes et colis' };
const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`;

export function CarteTransporteur({ t }: { t: Transporteur }) {
  return (
    <Link to={`/transporteurs/${t.code}`} className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-carte transition hover:-translate-y-0.5 hover:border-terre focus-visible:outline focus-visible:outline-2 focus-visible:outline-terre">
      <span className="titre text-3xl transition-colors group-hover:text-terre">{t.nom}</span>
      <span className="mt-1 text-slate-600">{TYPE[t.type]}{t.ville && `, ${t.ville}`}</span>
      {t.description && <span className="mt-3 line-clamp-2 font-light text-slate-700">{t.description}</span>}
      <span className="mt-auto pt-4 text-sm font-medium text-terre">
        {t.departs > 0 ? pluriel(t.departs, 'départ prévu').replace('départ prévus', 'départs prévus') : t.vehicules > 0 ? pluriel(t.vehicules, 'véhicule') : 'Sur demande'}
      </span>
    </Link>
  );
}

export function Transporteurs() {
  useTitre('Transporteurs');
  const { data = [], isLoading, error } = useTransporteurs();
  const [type, setType] = useState('');
  const [recherche, setRecherche] = useState('');
  const visibles = data.filter((t) => (!type || t.type === type) && `${t.nom} ${t.ville ?? ''}`.toLowerCase().includes(recherche.trim().toLowerCase()));

  return (
    <>
      <EntetePage surtitre="Nos partenaires" titre={<>Avec qui <em>voyager</em></>} photo={{ src: '/assets/site/taxi-motos.webp', alt: "Des taxis-motos rouges ByGagoos alignés sur leur parking" }}>Les flottes et coopératives qui travaillent avec nous.</EntetePage>
      <div className="largeur py-12 sm:py-16">
        {isLoading ? <Attente /> : error ? <Erreur>{messageErreur(error)}</Erreur> : data.length === 0 ? (
          <p className="max-w-xl text-lg text-slate-700">Aucun transporteur n'a encore ouvert sa page. <Link to="/reserver" className="lien-site">Envoyez votre demande</Link>, notre équipe s'en occupe.</p>
        ) : (
          <>
            <div className="flex flex-col gap-4 sm:flex-row">
              <label className="text-sm font-medium sm:w-72">Nom ou ville<input type="search" value={recherche} onChange={(e) => setRecherche(e.target.value)} className="champ-site font-normal" /></label>
              <label className="text-sm font-medium sm:w-72">Service
                <select value={type} onChange={(e) => setType(e.target.value)} className="champ-site font-normal">
                  <option value="">Tous</option><option value="FLOTTE">En ville</option><option value="COOPERATIVE">Entre villes et colis</option>
                </select>
              </label>
            </div>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibles.map((t) => <li key={t.code} className="grid"><CarteTransporteur t={t} /></li>)}
            </ul>
            {visibles.length === 0 && <p className="text-slate-700">Aucun transporteur ne correspond à cette recherche.</p>}
          </>
        )}
      </div>
    </>
  );
}

export function FicheTransporteur() {
  const { code } = useParams();
  const { data = [], isLoading, error } = useTransporteurs();
  const { data: departs = [] } = useDeparts();
  const t = data.find((x) => x.code === code?.toUpperCase());
  useTitre(t?.nom ?? 'Transporteur');

  if (!t) {
    return (
      <div className="largeur py-16">
        {isLoading ? <Attente /> : error ? <Erreur>{messageErreur(error)}</Erreur> : (
          <><h1 className="titre text-3xl">Transporteur introuvable</h1><p className="mt-3"><Link to="/transporteurs" className="lien-site">Voir tous les transporteurs</Link></p></>
        )}
      </div>
    );
  }
  const siens = departs.filter((d) => d.cooperative.code === t.code);
  return (
    <>
      <EntetePage surtitre="Transporteur partenaire" titre={t.nom}>{TYPE[t.type]}</EntetePage>
      <div className="largeur grid gap-10 py-12 sm:py-16 lg:grid-cols-[1fr_20rem]">
        <div>
          {t.description && <p className="max-w-2xl whitespace-pre-line text-lg">{t.description}</p>}
          {t.type === 'COOPERATIVE' && (
            <section className={t.description ? 'mt-10' : ''}>
              <h2 className="titre text-3xl">Départs prévus</h2>
              <div className="mt-4">{siens.length ? <ListeDeparts departs={siens} /> : <p className="text-slate-700">Aucun départ publié pour le moment. Faites une demande : la coopérative vous rappelle.</p>}</div>
            </section>
          )}
        </div>
        <aside className="bloc h-fit !p-6">
          <Link to={`/reserver?transporteur=${t.code}&type=${t.type === 'FLOTTE' ? 'TAXI' : 'COLIS'}`} className="btn-principal w-full">Faire une demande</Link>
          <ul className="mt-5 space-y-3">
            {t.telephone && <li><a href={`tel:${t.telephone.replace(/[^+\d]/g, '')}`} className="lien-site flex items-center gap-2"><Phone size={18} aria-hidden="true" />{t.telephone}</a></li>}
            {(t.adresse || t.ville) && <li className="flex gap-2"><MapPin size={18} className="mt-1 shrink-0" aria-hidden="true" />{t.adresse && t.ville && !t.adresse.includes(t.ville) ? `${t.adresse}, ${t.ville}` : t.adresse || t.ville}</li>}
          </ul>
        </aside>
      </div>
    </>
  );
}
