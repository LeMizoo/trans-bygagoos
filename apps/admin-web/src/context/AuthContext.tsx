import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, messageErreur, removeAuthToken, setAuthToken } from '../api/client';

/** Comptes qui ont un espace sur ce site. L'API vérifie aussi les droits à chaque requête. */
const EQUIPE = ['SUPER_ADMIN', 'ADMIN', 'SUPPORT'];
const ROLES_ADMIS = [...EQUIPE, 'GERANT_FLOTTE', 'GERANT_COOP', 'GERANT_ATELIER', 'GERANT_RESTAURANT'];
/** Page d'arrivée de chaque compte de cet espace. */
export const accueilDe = (role: string) => (role === 'GERANT_ATELIER' ? '/gestion-atelier' : role === 'GERANT_RESTAURANT' ? '/gestion-restaurant/commandes' : '/dashboard');
export const estEquipe = (role: string) => EQUIPE.includes(role);

interface User {
  id: string;
  email: string;
  nom: string;
  prenom?: string | null;
  role: string;
  flotteId?: string | null;
  cooperativeId?: string | null;
  restaurantId?: string | null;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const ouvrirSession = useCallback((profil: User) => {
    if (!ROLES_ADMIS.includes(profil.role)) {
      removeAuthToken();
      throw new Error("Ce compte s'utilise dans l'application mobile des chauffeurs et livreurs.");
    }
    localStorage.setItem('user', JSON.stringify(profil));
    setUser(profil);
  }, []);

  const logout = useCallback(() => {
    removeAuthToken();
    setUser(null);
  }, []);

  useEffect(() => {
    const fermer = () => setUser(null);
    window.addEventListener('auth:logout', logout);
    window.addEventListener('session:fermee', fermer);
    return () => {
      window.removeEventListener('auth:logout', logout);
      window.removeEventListener('session:fermee', fermer);
    };
  }, [logout]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setLoading(false);
      return;
    }
    setAuthToken(token);
    api.get('/auth/me')
      .then((res) => ouvrirSession(res.data))
      .catch(logout)
      .finally(() => setLoading(false));
  }, [logout, ouvrirSession]);

  const login = async (email: string, password: string) => {
    setError(null);
    try {
      const { data } = await api.post('/auth/login', { email: email.trim(), password });
      setAuthToken(data.token);
      ouvrirSession(data.user);
    } catch (err: any) {
      const message = err.isAxiosError ? messageErreur(err, 'Connexion impossible') : err.message;
      setError(message);
      throw new Error(message);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, error, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth doit être utilisé dans un AuthProvider');
  return context;
}
