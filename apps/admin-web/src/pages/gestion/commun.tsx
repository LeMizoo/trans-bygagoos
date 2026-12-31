import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { messageErreur } from '../../api/client';

const TONS = {
  neutre: 'bg-gray-200 text-gray-800', attente: 'bg-amber-100 text-amber-900', bon: 'bg-green-100 text-green-800',
  actif: 'bg-indigo-100 text-indigo-800', mauvais: 'bg-red-100 text-red-800',
};
const ETATS: Record<string, [string, keyof typeof TONS]> = {
  NOUVELLE: ['Nouvelle', 'attente'], ACCEPTEE: ['Acceptée', 'actif'], EN_COURS: ['En cours', 'actif'], TERMINEE: ['Terminée', 'bon'],
  REFUSEE: ['Refusée', 'mauvais'], ANNULEE: ['Annulée', 'neutre'], EN_ATTENTE: ['À confirmer', 'attente'], CONFIRMEE: ['Confirmée', 'bon'],
  BROUILLON: ['Brouillon', 'neutre'], PUBLIE: ['Publié', 'bon'], PARTI: ['Parti', 'neutre'], ANNULE: ['Annulé', 'mauvais'],
  NOUVEAU: ['À traiter', 'attente'], TRAITE: ['Traité', 'bon'],
  DEVIS: ['Devis', 'attente'], VALIDEE: ['Validée', 'actif'], CREATION: ['Création', 'actif'], PRODUCTION: ['Impression', 'actif'],
  PRETE: ['Prête', 'bon'], LIVREE: ['Livrée', 'neutre'], EN_PREPARATION: ['En cuisine', 'actif'], SERVIE: ['Remise', 'neutre'],
  LIBRE: ['Libre', 'bon'], OCCUPEE: ['Occupée', 'attente'], HORS_SERVICE: ['Hors service', 'neutre'],
};
export const nomEtat = (code: string) => ETATS[code]?.[0] ?? code;

export const Etat = ({ code }: { code: string }) => (
  <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${TONS[ETATS[code]?.[1] ?? 'neutre']}`}>{nomEtat(code)}</span>
);

export function Page({ titre, sous, action, children }: { titre: string; sous?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-3xl font-bold">{titre}</h2>
          {sous && <p className="mt-1 text-gray-500">{sous}</p>}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

export const Alerte = ({ erreur }: { erreur: unknown }) =>
  erreur ? <p role="alert" className="rounded-xl bg-red-100 p-3 text-sm text-red-800">{typeof erreur === 'string' ? erreur : messageErreur(erreur)}</p> : null;

export const Vide = ({ children }: { children: ReactNode }) => <p className="carte py-12 text-center text-gray-500">{children}</p>;
export const Chargement = () => <p role="status" className="py-12 text-center text-gray-500">Chargement...</p>;

export const Saisie = ({ label, children, large }: { label: string; children: ReactNode; large?: boolean }) => (
  <label className={`block text-sm font-medium ${large ? 'sm:col-span-full' : ''}`}>{label}{children}</label>
);

export function Fenetre({ titre, onFermer, children }: { titre: string; onFermer: () => void; children: ReactNode }) {
  return (
    <div role="dialog" aria-modal="true" aria-label={titre} onKeyDown={(e) => e.key === 'Escape' && onFermer()} className="!mt-0 fixed inset-0 z-50 overflow-y-auto bg-black/50 p-4">
      <div className="mx-auto my-4 w-full max-w-2xl rounded-2xl bg-white p-5 dark:bg-gray-800 sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h3 className="text-xl font-bold">{titre}</h3>
          <button type="button" autoFocus aria-label="Fermer" onClick={onFermer} className="rounded-lg p-1 hover:bg-gray-100 dark:hover:bg-gray-700"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const telephone = (n?: string | null) =>
  n ? <a href={`tel:${n.replace(/[^+\d]/g, '')}`} className="font-medium text-indigo-700 underline underline-offset-2 dark:text-indigo-300">{n}</a> : null;

const ZONE = 'Indian/Antananarivo';
export const quand = (d: string) => new Date(d).toLocaleString('fr-FR', { timeZone: ZONE, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const leJour = (d: string) => new Date(d).toLocaleDateString('fr-FR', { timeZone: ZONE, day: 'numeric', month: 'short', year: 'numeric' });
/** Une heure saisie est toujours celle de Madagascar. */
export const versIso = (local: string) => `${local}:00+03:00`;
export const versSaisie = (iso: string) => new Date(new Date(iso).getTime() + 3 * 3600_000).toISOString().slice(0, 16);
