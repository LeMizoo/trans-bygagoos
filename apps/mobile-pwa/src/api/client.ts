import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'https://trans-bygagoos-api.onrender.com/api';

const apiClient = axios.create({
  baseURL: API_BASE,
  // L'hébergement peut mettre plusieurs dizaines de secondes à se réveiller.
  timeout: 60000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('chauffeur-token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem('chauffeur-token')) {
      window.dispatchEvent(new CustomEvent('auth:logout'));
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

export default apiClient;
export { API_BASE };
