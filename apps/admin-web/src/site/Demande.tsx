import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, messageErreur } from '../api/client';
import { Champ, CodeRecu, EntetePage, Erreur, prixAr, useTitre, useTransporteurs } from './outils';

const TYPES = {
  TAXI: { label: 'Taxi ou moto en ville', depart: 'Où venir vous chercher', arrivee: 'Où allez-vous', details: 'Précisions', aide: 'Un repère, le nombre de personnes, des bagages…' },
  COLIS: { label: 'Envoi de colis', depart: 'Où récupérer le colis', arrivee: 'Où le livrer', details: 'Le colis', aide: 'Contenu, taille, poids, nom et téléphone du destinataire.' },
  LONGUE_DISTANCE: { label: 'Trajet entre deux villes', depart: 'Ville de départ', arrivee: "Ville d'arrivée", details: 'Précisions', aide: 'Nombre de voyageurs, bagages, horaire souhaité…' },
  LOCATION: { label: 'Location de véhicule avec chauffeur', depart: 'Lieu de prise en charge', arrivee: 'Destination', details: 'Votre besoin', aide: 'Type de véhicule, durée, nombre de personnes…' },
};
type Type = keyof typeof TYPES;

export function Demande() {
  useTitre('Taxi, colis et location');
  const [params] = useSearchParams();
  const initial = params.get('type') as Type;
  const [type, setType] = useState<Type>(TYPES[initial] ? initial : 'TAXI');
  const [transporteur, setTransporteur] = useState(params.get('transporteur') ?? '');
  const [distance, setDistance] = useState('');
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [code, setCode] = useState('');
  const { data: transporteurs = [] } = useTransporteurs();
  const { data: tarifs } = useQuery({ queryKey: ['public', 'tarifs'], queryFn: () => api.get('/public/tarifs').then((r) => r.data), staleTime: 300_000 });

  const t = TYPES[type];
  const km = parseFloat(distance.replace(',', '.'));
  const proposes = transporteurs.filter((x) => (type === 'TAXI' ? x.type === 'FLOTTE' : type === 'LONGUE_DISTANCE' ? x.type === 'COOPERATIVE' : true));

  const envoyer = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const date = String(f.get('date') || '');
    setErreur('');
    setEnvoi(true);
    try {
      const { data } = await api.post('/public/demandes', {
        type, nom: f.get('nom'), telephone: f.get('telephone'), depart: f.get('depart'), arrivee: f.get('arrivee'), details: f.get('details'),
        // L'heure saisie est celle de Madagascar, où que soit le téléphone.
        ...(date && { dateSouhaitee: `${date}:00+03:00` }),
        ...(proposes.some((x) => x.code === transporteur) && { transporteur }),
      });
      setCode(data.code);
      window.scrollTo(0, 0);
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <>
      <EntetePage surtitre="Sur demande" titre={<>Taxi, colis et <em>location</em></>} photo={{ src: '/assets/site/gare.webp', alt: "Un minibus chargé, un bajaj, des taxis et une moto sur la gare", position: '55% 60%' }}>Décrivez votre besoin, un transporteur vous rappelle avec un prix.</EntetePage>
      <div className="largeur max-w-4xl py-12 sm:py-16">
        {code ? (
          <CodeRecu code={code} titre="Votre demande est envoyée">
            <p>Restez joignable : le transporteur vous appelle au numéro indiqué. Notez ce code pour suivre ou annuler la demande.</p>
          </CodeRecu>
        ) : (
          <form onSubmit={envoyer} className="bloc space-y-5">
            <Champ label="Votre besoin">
              <select value={type} onChange={(e) => setType(e.target.value as Type)} className="champ-site">
                {Object.entries(TYPES).map(([cle, v]) => <option key={cle} value={cle}>{v.label}</option>)}
              </select>
            </Champ>
            <div className="grid gap-5 sm:grid-cols-2">
              <Champ label={t.depart}><input name="depart" required maxLength={200} defaultValue={params.get('de') ?? ''} className="champ-site" /></Champ>
              <Champ label={t.arrivee}><input name="arrivee" required={type !== 'LOCATION'} maxLength={200} defaultValue={params.get('a') ?? ''} className="champ-site" /></Champ>
            </div>
            <Champ label="Quand (facultatif)" aide="Laissez vide pour dès que possible."><input name="date" type="datetime-local" className="champ-site sm:max-w-xs" /></Champ>
            <Champ label={t.details} aide={t.aide}><textarea name="details" rows={3} maxLength={500} className="champ-site" /></Champ>
            {proposes.length > 0 && (
              <Champ label="Transporteur">
                <select value={proposes.some((x) => x.code === transporteur) ? transporteur : ''} onChange={(e) => setTransporteur(e.target.value)} className="champ-site">
                  <option value="">Le premier disponible</option>
                  {proposes.map((x) => <option key={x.code} value={x.code}>{x.nom}{x.ville ? ` (${x.ville})` : ''}</option>)}
                </select>
              </Champ>
            )}
            {type === 'TAXI' && tarifs && (
              <div className="rounded-2xl bg-sable p-5">
                <div className="flex flex-wrap items-end gap-4">
                  <label className="text-sm font-medium">Distance approximative, en km
                    <input inputMode="decimal" value={distance} onChange={(e) => setDistance(e.target.value)} className="champ-site w-40 font-normal" />
                  </label>
                  <p aria-live="polite" className="chiffres text-3xl text-terre">{km > 0 && km <= 2000 ? `environ ${prixAr(Math.round(tarifs.prixBaseKm + km * tarifs.prixParKm))}` : ''}</p>
                </div>
                <p className="mt-2 text-slate-700">Tarif indicatif : {prixAr(tarifs.prixBaseKm)} de prise en charge, puis {prixAr(tarifs.prixParKm)} par kilomètre.</p>
              </div>
            )}
            <div className="grid gap-5 border-t border-slate-300 pt-5 sm:grid-cols-2">
              <Champ label="Votre nom"><input name="nom" required maxLength={100} autoComplete="name" className="champ-site" /></Champ>
              <Champ label="Votre téléphone"><input name="telephone" type="tel" required autoComplete="tel" placeholder="034 00 000 00" className="champ-site" /></Champ>
            </div>
            <Erreur>{erreur}</Erreur>
            <button disabled={envoi} className="btn-principal w-full sm:w-auto">{envoi ? 'Envoi…' : 'Envoyer ma demande'}</button>
          </form>
        )}
      </div>
    </>
  );
}
