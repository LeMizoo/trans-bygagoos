import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, messageErreur } from '../../api/client';
import { Champ, EntetePage, Erreur, useTitre } from '../../site/outils';

const ACTIVITES = [
  { cle: 'flotte', nom: 'Une flotte', detail: 'Taxi-motos, taxis, courses en ville' },
  { cle: 'coop', nom: 'Une coopérative', detail: 'Trajets entre villes, livraisons, colis' },
];

export const RegisterPage = () => {
  useTitre('Inscrire ma structure');
  const [erreur, setErreur] = useState('');
  const [etat, setEtat] = useState<'saisie' | 'envoi' | 'envoye'>('saisie');

  const envoyer = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setErreur('');
    setEtat('envoi');
    try {
      await api.post('/auth/register', f);
      setEtat('envoye');
      window.scrollTo(0, 0);
    } catch (err) {
      setErreur(messageErreur(err, "L'inscription a échoué."));
      setEtat('saisie');
    }
  };

  return (
    <>
      <EntetePage surtitre="Flottes et coopératives" titre={<>Inscrire <em>ma structure</em></>} photo={{ src: '/assets/site/marque.webp', alt: "Casque, veste et moto aux couleurs de ByGagoos" }}>Demandez votre espace. Notre équipe vérifie votre demande, puis l'ouvre.</EntetePage>
      <div className="largeur max-w-3xl py-12 sm:py-16">
        {etat === 'envoye' ? (
          <div role="status" className="bloc text-lg">
            <h2 className="titre text-3xl">Votre demande est enregistrée</h2>
            <p className="mt-3">Un administrateur va la vérifier et rattacher votre compte à votre structure. Vous pourrez ensuite <Link to="/login" className="lien-site">vous connecter</Link> avec votre adresse email.</p>
          </div>
        ) : (
          <form onSubmit={envoyer} className="bloc space-y-5">
            <fieldset>
              <legend className="text-sm font-medium">Vous gérez</legend>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                {ACTIVITES.map((a) => (
                  <label key={a.cle} className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-300 p-5 transition has-[:checked]:border-terre has-[:checked]:bg-terre-pale">
                    <input type="radio" name="activite" value={a.cle} required className="mt-1 h-5 w-5 accent-terre" />
                    <span><strong className="block text-lg font-medium">{a.nom}</strong><span className="font-light text-slate-700">{a.detail}</span></span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid gap-5 sm:grid-cols-2">
              <Champ label="Prénom"><input name="prenom" required maxLength={100} autoComplete="given-name" className="champ-site" /></Champ>
              <Champ label="Nom"><input name="nom" required maxLength={100} autoComplete="family-name" className="champ-site" /></Champ>
            </div>
            <Champ label="Email"><input name="email" type="email" required autoComplete="email" className="champ-site" /></Champ>
            <Champ label="Mot de passe" aide="8 caractères minimum."><input name="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className="champ-site" /></Champ>
            <Erreur>{erreur}</Erreur>
            <button disabled={etat === 'envoi'} className="btn-principal w-full sm:w-auto">{etat === 'envoi' ? 'Envoi…' : 'Envoyer ma demande'}</button>
            <p>Déjà un compte ? <Link to="/login" className="lien-site">Se connecter</Link></p>
          </form>
        )}
      </div>
    </>
  );
};
