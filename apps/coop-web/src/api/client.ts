import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'https://trans-bygagoos-api.onrender.com/api';

export const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

export function setAuthToken(token: string) {
  localStorage.setItem('token', token);
  api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
}

export function removeAuthToken() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  delete api.defaults.headers.common['Authorization'];
}

// Session expirée ou compte désactivé : retour à l'écran de connexion.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem('token')) {
      window.dispatchEvent(new Event('auth:logout'));
    }
    return Promise.reject(error);
  },
);

/** Message lisible à partir d'une erreur de l'API. */
export function messageErreur(err: any, defaut = 'Une erreur est survenue. Réessayez dans un instant.'): string {
  const message = err?.response?.data?.message;
  if (Array.isArray(message)) return message.join(' · ');
  if (message) return message;
  return err?.request && !err?.response ? 'Serveur injoignable. Vérifiez votre connexion internet.' : defaut;
}
