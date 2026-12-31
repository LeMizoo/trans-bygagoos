import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { APPLICATION_MOBILE } from '../../config/applications';
import { Champ, Erreur, useTitre } from '../../site/outils';

export const LoginPage = () => {
  useTitre('Se connecter');
  const { login, user, error } = useAuth();
  const { state } = useLocation();
  const [visible, setVisible] = useState(false);
  const [envoi, setEnvoi] = useState(false);

  if (user) return <Navigate to={state?.retour || '/dashboard'} replace />;

  const envoyer = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setEnvoi(true);
    // L'erreur est affichée par le contexte ; en cas de succès, la redirection suit l'arrivée du compte.
    await login(String(f.get('email')), String(f.get('password'))).catch(() => {});
    setEnvoi(false);
  };

  return (
    <>
      <div className="courbes grid lg:grid-cols-[1.1fr_1fr]">
        <div className="largeur max-w-lg py-14 sm:py-20">
          <p className="surtitre">Gérants, restaurant, atelier, équipe</p>
          <h1 className="titre mb-3 mt-4 text-4xl !font-medium sm:text-5xl">Se <em>connecter</em></h1>
          <p className="mb-8 text-lg font-light text-slate-600">Une seule connexion : votre espace s'ouvre tout seul.</p>
        <form onSubmit={envoyer} className="bloc space-y-5">
          <Champ label="Email"><input name="email" type="email" required autoComplete="username" className="champ-site" /></Champ>
          <div className="relative">
            <Champ label="Mot de passe"><input name="password" type={visible ? 'text' : 'password'} required autoComplete="current-password" className="champ-site pr-12" /></Champ>
            <button type="button" aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} onClick={() => setVisible(!visible)} className="absolute bottom-1 right-1 rounded-lg p-2.5 text-slate-600">{visible ? <EyeOff size={20} /> : <Eye size={20} />}</button>
          </div>
          <Erreur>{error}</Erreur>
          <button disabled={envoi} className="btn-principal w-full">{envoi ? 'Connexion…' : 'Se connecter'}</button>
        </form>
        <ul className="mt-8 space-y-3">
          <li>Chauffeur ou livreur ? <a href={APPLICATION_MOBILE} className="lien-site">Ouvrir l'application mobile</a></li>
          <li>Pas encore de compte ? <Link to="/register" className="lien-site">Inscrire ma structure</Link></li>
        </ul>
        </div>
        <img src="/assets/site/marque.webp" alt="" className="hidden h-full min-h-[40rem] w-full object-cover lg:block" />
      </div>
    </>
  );
};
