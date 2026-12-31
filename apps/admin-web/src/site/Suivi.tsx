import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, messageErreur } from '../api/client';
import { Champ, EntetePage, Erreur, heure, jour, prixAr, useTitre } from './outils';

const ETATS: Record<string, Record<string, [string, string]>> = {
  DEMANDE: {
    NOUVELLE: ['Demande reçue', 'Un transporteur va vous appeler.'],
    ACCEPTEE: ['Demande acceptée', 'Restez joignable, votre transporteur prépare la course.'],
    EN_COURS: ['En route', 'La course est en cours.'],
    TERMINEE: ['Terminée', 'Merci de votre confiance.'],
    REFUSEE: ['Demande refusée', 'Vous pouvez en faire une nouvelle auprès d’un autre transporteur.'],
    ANNULEE: ['Demande annulée', ''],
  },
  RESERVATION: {
    EN_ATTENTE: ['Place retenue', 'La coopérative doit encore confirmer par téléphone.'],
    CONFIRMEE: ['Réservation confirmée', "Arrivez un peu en avance pour l'embarquement."],
    ANNULEE: ['Réservation annulée', ''],
  },
  TABLE: {
    EN_ATTENTE: ['Demande de table envoyée', 'Le restaurant vous appelle pour confirmer.'],
    CONFIRMEE: ['Table réservée', 'Le restaurant vous attend.'],
    ARRIVEE: ['Vous êtes installés', 'Bon appétit.'],
    ABSENTE: ['Réservation close', "Vous n'êtes pas venus à l'heure prévue."],
    ANNULEE: ['Réservation annulée', ''],
  },
  REPAS: {
    NOUVELLE: ['Commande envoyée', 'Le restaurant va la prendre en charge.'],
    EN_PREPARATION: ['En préparation', 'La cuisine prépare votre commande.'],
    PRETE: ['Votre commande est prête', 'Présentez votre numéro au comptoir.'],
    SERVIE: ['Commande remise', 'Bon appétit et bon voyage.'],
    ANNULEE: ['Commande annulée', ''],
  },
};
const ETAPES = [
  ['DEVIS', 'Devis'], ['VALIDEE', 'Commande validée'], ['CREATION', 'Création du visuel'], ['PRODUCTION', 'Impression'], ['PRETE', 'Prête à retirer'], ['LIVREE', 'Livrée'],
];

const Ligne = ({ nom, children }: { nom: string; children: ReactNode }) => (
  <div className="flex justify-between gap-6 py-3"><dt className="text-slate-600">{nom}</dt><dd className="text-right font-medium">{children}</dd></div>
);

function AvancementAtelier({ statut }: { statut: string }) {
  const rang = ETAPES.findIndex(([cle]) => cle === statut);
  if (rang < 0) return <p className="mt-4 text-lg">Commande annulée.</p>;
  return (
    <ol className="mt-6 space-y-3">
      {ETAPES.map(([cle, label], i) => (
        <li key={cle} aria-current={i === rang ? 'step' : undefined} className={`flex items-center gap-3 ${i > rang ? 'text-slate-500' : ''} ${i === rang ? 'font-medium' : ''}`}>
          <span aria-hidden="true" className={`h-5 w-5 shrink-0 rounded-full border-2 ${i < rang ? 'border-terre bg-terre' : i === rang ? 'border-terre bg-white ring-4 ring-terre/20' : 'border-slate-300'}`} />
          {label}
        </li>
      ))}
    </ol>
  );
}

export function Suivi() {
  useTitre('Suivre un dossier');
  const [params, setParams] = useSearchParams();
  const demande = params.get('code') ?? '';
  const [saisie, setSaisie] = useState(demande);
  const [dossier, setDossier] = useState<any>(null);
  const [erreur, setErreur] = useState('');
  const [charge, setCharge] = useState(false);
  const [annule, setAnnule] = useState(false);

  const chercher = useCallback(async (code: string) => {
    setErreur('');
    setDossier(null);
    setAnnule(false);
    setCharge(true);
    try {
      setDossier((await api.get(`/public/suivi/${encodeURIComponent(code)}`)).data);
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setCharge(false);
    }
  }, []);

  useEffect(() => { if (demande) { setSaisie(demande); void chercher(demande); } }, [demande, chercher]);

  const envoyer = (e: FormEvent) => {
    e.preventDefault();
    const code = saisie.trim().toUpperCase();
    if (code === demande) void chercher(code); else setParams({ code });
  };

  const annuler = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErreur('');
    setCharge(true);
    try {
      const telephone = new FormData(e.currentTarget).get('telephone');
      setDossier((await api.post(`/public/suivi/${dossier.code}/annuler`, { telephone })).data);
      setAnnule(false);
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setCharge(false);
    }
  };

  const [etat, detail] = (dossier && ETATS[dossier.nature]?.[dossier.statut]) || ['', ''];
  return (
    <>
      <EntetePage surtitre="Avec votre code" titre={<>Suivre <em>un dossier</em></>}>Demande, réservation, table, repas ou commande à l'atelier : entrez le code reçu.</EntetePage>
      <div className="largeur max-w-3xl py-12 sm:py-16">
        <form onSubmit={envoyer} className="bloc flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex-1"><Champ label="Code de suivi"><input value={saisie} onChange={(e) => setSaisie(e.target.value.toUpperCase())} required maxLength={12} placeholder="R-ABCD2345" autoComplete="off" className="champ-site chiffres text-xl !tracking-wide" /></Champ></div>
          <button disabled={charge} className="btn-principal">{charge ? 'Un instant…' : 'Voir où ça en est'}</button>
        </form>
        <div className="mt-5"><Erreur>{erreur}</Erreur></div>

        {dossier && (
          <section aria-live="polite" className="bloc mt-6">
            <h2 className="titre text-3xl">{dossier.nature === 'ATELIER' ? dossier.titre : etat}</h2>
            {detail && <p className="mt-2 text-lg text-slate-700">{detail}</p>}
            {dossier.nature === 'ATELIER' ? (
              <>
                <AvancementAtelier statut={dossier.statut} />
                {dossier.date && !['LIVREE', 'ANNULEE'].includes(dossier.statut) && <p className="mt-5">Date prévue : <strong>{jour(dossier.date)}</strong></p>}
              </>
            ) : dossier.nature === 'REPAS' ? (
              <dl className="mt-5 divide-y divide-slate-200 border-y border-slate-200">
                <Ligne nom="Numéro"><span className="chiffres text-2xl">{dossier.numero}</span></Ligne>
                <Ligne nom="Plats">{dossier.lignes.map((l: any, i: number) => <span key={i} className="block">{l.quantite} × {l.nom}</span>)}</Ligne>
                <Ligne nom="Service">{dossier.mode === 'SUR_PLACE' ? 'Sur place' : 'À emporter'}{dossier.heure && `, pour ${dossier.heure}`}</Ligne>
                <Ligne nom="Total">{prixAr(dossier.prix)}{dossier.paye && ', payé'}</Ligne>
                <Ligne nom="Restaurant">{dossier.restaurant.nom}{dossier.restaurant.telephone && <><br /><a className="lien-site" href={`tel:${dossier.restaurant.telephone.replace(/[^+\d]/g, '')}`}>{dossier.restaurant.telephone}</a></>}</Ligne>
              </dl>
            ) : dossier.nature === 'TABLE' ? (
              <dl className="mt-5 divide-y divide-slate-200 border-y border-slate-200">
                <Ligne nom="Date">{jour(dossier.date)} à {heure(dossier.date)}</Ligne>
                <Ligne nom="Personnes">{dossier.personnes}</Ligne>
                <Ligne nom="Restaurant">{dossier.restaurant.nom}{dossier.restaurant.telephone && <><br /><a className="lien-site" href={`tel:${dossier.restaurant.telephone.replace(/[^+\d]/g, '')}`}>{dossier.restaurant.telephone}</a></>}</Ligne>
              </dl>
            ) : (
              <dl className="mt-5 divide-y divide-slate-200 border-y border-slate-200">
                <Ligne nom="Trajet">{dossier.depart}{dossier.arrivee && ` vers ${dossier.arrivee}`}</Ligne>
                {dossier.date && <Ligne nom="Date">{jour(dossier.date)} à {heure(dossier.date)}</Ligne>}
                {dossier.places && <Ligne nom="Places">{dossier.places.join(', ')}</Ligne>}
                {dossier.prix > 0 && <Ligne nom="Prix">{prixAr(dossier.prix)}</Ligne>}
                {dossier.transporteur && <Ligne nom="Transporteur">{dossier.transporteur.nom}{dossier.transporteur.telephone && <><br /><a className="lien-site" href={`tel:${dossier.transporteur.telephone.replace(/[^+\d]/g, '')}`}>{dossier.transporteur.telephone}</a></>}</Ligne>}
                {dossier.reponse && <Ligne nom="Message">{dossier.reponse}</Ligne>}
              </dl>
            )}
            {dossier.annulable && !annule && <button type="button" onClick={() => setAnnule(true)} className="btn-discret mt-6">Annuler</button>}
            {dossier.annulable && annule && (
              <form onSubmit={annuler} className="mt-6 space-y-4 rounded-2xl bg-sable p-5">
                <Champ label="Pour confirmer, indiquez le téléphone donné à la réservation"><input name="telephone" type="tel" required autoComplete="tel" className="champ-site" /></Champ>
                <div className="flex flex-wrap gap-3">
                  <button disabled={charge} className="btn-site bg-red-700 text-white hover:bg-red-800">Confirmer l'annulation</button>
                  <button type="button" onClick={() => setAnnule(false)} className="btn-discret">Garder</button>
                </div>
              </form>
            )}
          </section>
        )}
      </div>
    </>
  );
}
