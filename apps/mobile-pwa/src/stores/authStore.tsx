import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';

const PAGES = ['accueil', 'courses', 'versements', 'stats', 'profil', 'notifications'] as const;
export type Page = (typeof PAGES)[number];

/** Chaque écran a son adresse : le bouton Retour du téléphone revient à l'écran précédent. */
const pageDeLAdresse = (): Page => PAGES.find((p) => window.location.pathname === `/${p}`) ?? 'accueil';
const adresse = (p: Page) => (p === 'accueil' ? '/' : `/${p}`);

interface Structure { id: string; nom: string }

export interface Chauffeur {
  id: string;
  nom: string;
  prenom?: string | null;
  codeAcces: string;
  role: string;
  flotte?: Structure | null;
  cooperative?: Structure | null;
}

interface AuthContextType {
  isLoggedIn: boolean;
  page: Page;
  showNotif: boolean;
  chauffeur: Chauffeur | null;
  estLivreur: boolean;
  enPause: boolean;
  setEnPause: (v: boolean) => void;
  setPage: (p: Page) => void;
  setShowNotif: (v: boolean) => void;
  login: (token: string, chauffeur: Chauffeur) => void;
  logout: () => void;
}

const CLES = ['chauffeur-token', 'chauffeur', 'moto', 'kmDebut', 'enPause'];
const AuthContext = createContext<AuthContextType>(null!);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState(() => localStorage.getItem('chauffeur-token') || '');
  const [chauffeur, setChauffeur] = useState<Chauffeur | null>(() => {
    try { return JSON.parse(localStorage.getItem('chauffeur') || 'null'); } catch { return null; }
  });
  const [page, setPageAffichee] = useState<Page>(pageDeLAdresse);
  const [showNotif, setShowNotif] = useState(false);
  const [enPause, setPause] = useState(() => localStorage.getItem('enPause') === '1');

  const setPage = useCallback((p: Page) => {
    if (pageDeLAdresse() !== p) window.history.pushState(null, '', adresse(p));
    setPageAffichee(p);
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    const retour = () => {
      setPageAffichee(pageDeLAdresse());
      setShowNotif(false);
    };
    window.addEventListener('popstate', retour);
    return () => window.removeEventListener('popstate', retour);
  }, []);

  const setEnPause = useCallback((v: boolean) => {
    if (v) localStorage.setItem('enPause', '1');
    else localStorage.removeItem('enPause');
    setPause(v);
  }, []);

  const login = useCallback((nouveauToken: string, profil: Chauffeur) => {
    localStorage.setItem('chauffeur-token', nouveauToken);
    localStorage.setItem('chauffeur', JSON.stringify(profil));
    setToken(nouveauToken);
    setChauffeur(profil);
    window.history.replaceState(null, '', '/');
    setPageAffichee('accueil');
  }, []);

  const logout = useCallback(() => {
    CLES.forEach((cle) => localStorage.removeItem(cle));
    queryClient.clear();
    setToken('');
    setChauffeur(null);
    setPause(false);
    setShowNotif(false);
    window.history.replaceState(null, '', '/');
    setPageAffichee('accueil');
  }, [queryClient]);

  useEffect(() => {
    window.addEventListener('auth:logout', logout);
    return () => window.removeEventListener('auth:logout', logout);
  }, [logout]);

  return (
    <AuthContext.Provider value={{
      isLoggedIn: !!token && !!chauffeur, page, showNotif, chauffeur, estLivreur: chauffeur?.role === 'LIVREUR',
      enPause, setEnPause, setPage, setShowNotif, login, logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
