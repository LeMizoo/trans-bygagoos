import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'https://trans-bygagoos-api.onrender.com/api';

const apiClient = axios.create({
  baseURL: API_BASE,
  // L'hébergement peut mettre plusieurs dizaines de secondes à se réveiller.
  timeout: 60000,
  headers: { 'Content-Type': 'application/json' },
});

/** Prévient l'écran quand le serveur tarde à répondre ou n'a pas pu fournir des données. */
const signaler = (etat: 'ok' | 'reveil' | 'panne') => window.dispatchEvent(new CustomEvent('api:etat', { detail: etat }));
const enCours = new Map<object, ReturnType<typeof setTimeout>>();

let echec = false;

/** Fin d'une requête. L'état n'est annoncé qu'une fois toutes les requêtes du même chargement terminées. */
function terminer(config: object | undefined, aEchoue = false) {
  if (config) {
    clearTimeout(enCours.get(config));
    enCours.delete(config);
  }
  echec = echec || aEchoue;
  if (!enCours.size) signaler(echec ? 'panne' : 'ok');
}

apiClient.interceptors.request.use((config) => {
  if (!enCours.size) echec = false;
  enCours.set(config, setTimeout(() => signaler('reveil'), 5000));
  const token = localStorage.getItem('chauffeur-token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    terminer(response.config);
    return response;
  },
  (error) => {
    const indisponible = !error.response || error.response.status >= 500;
    terminer(error.config, indisponible && error.config?.method === 'get');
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
