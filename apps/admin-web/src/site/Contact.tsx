import { useState, type FormEvent } from 'react';
import { api, messageErreur } from '../api/client';
import { Champ, EntetePage, Erreur, useTitre } from './outils';

const TEXTES = {
  CONTACT: { label: 'Votre message', aide: undefined, bouton: 'Envoyer le message', merci: 'Votre message est bien arrivé. Nous vous rappelons au numéro indiqué.' },
  DEVIS: { label: 'Votre projet', aide: 'Support, quantité, couleurs, date souhaitée, idée de visuel.', bouton: 'Demander un devis', merci: "Votre demande est arrivée à l'atelier. Nous vous rappelons pour préparer le devis." },
};

export function FormulaireMessage({ type }: { type: keyof typeof TEXTES }) {
  const t = TEXTES[type];
  const [erreur, setErreur] = useState('');
  const [etat, setEtat] = useState<'saisie' | 'envoi' | 'envoye'>('saisie');

  const envoyer = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setErreur('');
    setEtat('envoi');
    try {
      await api.post('/public/messages', { type, ...f });
      setEtat('envoye');
    } catch (err) {
      setErreur(messageErreur(err));
      setEtat('saisie');
    }
  };

  if (etat === 'envoye') return <p role="status" className="rounded-xl bg-terre-pale p-6 text-lg">{t.merci}</p>;
  return (
    <form onSubmit={envoyer} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Champ label="Votre nom"><input name="nom" required maxLength={100} autoComplete="name" className="champ-site" /></Champ>
        <Champ label="Votre téléphone"><input name="telephone" type="tel" required autoComplete="tel" placeholder="034 00 000 00" className="champ-site" /></Champ>
      </div>
      <Champ label="Votre email (facultatif)"><input name="email" type="email" maxLength={150} autoComplete="email" className="champ-site" /></Champ>
      <Champ label={t.label} aide={t.aide}><textarea name="message" required rows={5} maxLength={2000} className="champ-site" /></Champ>
      <Erreur>{erreur}</Erreur>
      <button disabled={etat === 'envoi'} className="btn-principal">{etat === 'envoi' ? 'Envoi…' : t.bouton}</button>
    </form>
  );
}

export function Contact() {
  useTitre('Nous écrire');
  return (
    <>
      <EntetePage surtitre="À votre écoute" titre={<>Nous <em>écrire</em></>}>Une question, une remarque, un partenariat : laissez votre numéro, nous vous rappelons.</EntetePage>
      <div className="largeur max-w-3xl py-12 sm:py-16"><div className="bloc"><FormulaireMessage type="CONTACT" /></div></div>
    </>
  );
}

export function Confidentialite() {
  useTitre('Vos données');
  return (
    <>
      <EntetePage surtitre="Confidentialité" titre={<>Vos <em>données</em></>} />
      <div className="largeur max-w-3xl space-y-6 py-12 text-lg font-light leading-relaxed text-slate-700 sm:py-16 [&_strong]:font-medium [&_strong]:text-encre">
        <p><strong>Ce que nous demandons.</strong> Votre nom, votre téléphone et le détail de votre demande, et votre email si vous l'indiquez.</p>
        <p><strong>Qui les voit.</strong> L'équipe ByGagoos et le transporteur, le restaurant ou l'atelier chargé de votre demande. Personne d'autre : ni les autres clients, ni les autres transporteurs.</p>
        <p><strong>Ce que montre le code de suivi.</strong> L'avancement, le trajet et le prix. Jamais votre nom ni votre téléphone. Gardez-le tout de même pour vous.</p>
        <p><strong>Sur votre appareil.</strong> Le site n'utilise pas de cookie publicitaire ni de mesure d'audience. Il garde seulement votre connexion et votre réglage d'affichage si vous avez un compte.</p>
        <p><strong>Corriger ou effacer.</strong> <a href="/contact" className="lien-site">Écrivez-nous</a> avec le numéro utilisé pour la demande.</p>
      </div>
    </>
  );
}
