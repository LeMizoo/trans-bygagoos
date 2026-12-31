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

api.interceptors.request.use((config) => {
  if (!enCours.size) echec = false;
  enCours.set(config, setTimeout(() => signaler('reveil'), 5000));
  return config;
});

// Session expirée ou compte désactivé : retour à l'écran de connexion.
api.interceptors.response.use(
  (response) => {
    terminer(response.config);
    return response;
  },
  (error) => {
    const indisponible = !error.response || error.response.status >= 500;
    terminer(error.config, indisponible && error.config?.method === 'get');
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
