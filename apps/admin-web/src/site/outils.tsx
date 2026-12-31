import { useEffect, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import { Bandeau } from './Bandeau';

const ZONE = 'Indian/Antananarivo';

export interface Transporteur {
  code: string; nom: string; type: 'FLOTTE' | 'COOPERATIVE'; ville: string | null; adresse: string | null;
  telephone: string | null; description: string | null; vehicules: number; departs: number;
}
export interface Depart {
  id: string; villeDepart: string; villeArrivee: string; date: string; prix: number; places: number; prises: number[];
  note: string | null; quai: string | null; cooperative: { nom: string; code: string }; vehicule: { marque: string | null; modele: string | null } | null;
}
export interface Plat { id: string; nom: string; categorie: string | null; description: string | null; prix: number }
export interface Restaurant {
  code: string; nom: string; emplacement: string | null; horaires: string | null; telephone: string | null;
  description: string | null; ouvert: boolean; reservations: boolean; image: string | null; plats: Plat[];
}
export interface Realisation {
  id: string; titre: string; categorie: string | null; description: string | null; image: string | null; publiee: boolean; updatedAt: string;
}

const lire = <T,>(chemin: string) => () => api.get<T>(chemin).then((r) => r.data);
export const useTransporteurs = () => useQuery({ queryKey: ['public', 'transporteurs'], queryFn: lire<Transporteur[]>('/public/transporteurs'), staleTime: 60_000 });
export const useDeparts = () => useQuery({ queryKey: ['public', 'departs'], queryFn: lire<Depart[]>('/public/departs'), staleTime: 30_000 });
export const useRealisations = () => useQuery({ queryKey: ['public', 'realisations'], queryFn: lire<Realisation[]>('/public/realisations'), staleTime: 300_000 });

export const useRestaurants = () => useQuery({ queryKey: ['public', 'restaurants'], queryFn: lire<Restaurant[]>('/public/restaurants'), staleTime: 60_000 });

const REPAS = ['petit', 'entr', 'plat', 'dessert', 'boisson'];
/** Regroupe la carte par rubrique, dans l'ordre d'un repas ; les autres rubriques, puis les plats sans rubrique, viennent à la fin. */
export function parCategorie<T extends { categorie: string | null }>(plats: T[]): [string, T[]][] {
  const groupes = new Map<string, T[]>();
  for (const p of [...plats.filter((x) => x.categorie), ...plats.filter((x) => !x.categorie)]) {
    const cle = p.categorie || 'À la carte';
    groupes.set(cle, [...(groupes.get(cle) ?? []), p]);
  }
  const rang = (c: string) => { const i = REPAS.findIndex((x) => c.toLowerCase().startsWith(x)); return i < 0 ? REPAS.length : i; };
  return [...groupes].sort(([a], [b]) => rang(a) - rang(b));
}

export const urlRealisation = (r: Realisation) =>
  r.image || `${api.defaults.baseURL}/public/realisations/${r.id}/photo?v=${encodeURIComponent(r.updatedAt)}`;

export const heure = (d: string) => new Date(d).toLocaleTimeString('fr-FR', { timeZone: ZONE, hour: '2-digit', minute: '2-digit' });
export const jour = (d: string) => new Date(d).toLocaleDateString('fr-FR', { timeZone: ZONE, weekday: 'short', day: 'numeric', month: 'short' });
// Espace insécable normale : l'espace fine rendrait les milliers illisibles.
const milliers = (n: number) => n.toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0');
export const prixAr = (n: number) => `${milliers(n)}\u00a0Ar`;
export const libres = (d: Depart) => d.places - d.prises.length;
export const placesLibres = (d: Depart) => {
  const n = libres(d);
  return n === 0 ? 'Complet' : n === 1 ? '1 place libre' : `${n} places libres`;
};

/** Titre de l'onglet et retour en haut à l'ouverture d'une page. */
export function useTitre(titre: string) {
  useEffect(() => {
    document.title = `${titre} · Trans ByGagoos`;
    window.scrollTo(0, 0);
  }, [titre]);
}

export function Champ({ label, aide, children }: { label: string; aide?: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-medium text-encre">
      {label}
      {children}
      {aide && <span className="mt-1 block text-sm font-normal text-slate-600">{aide}</span>}
    </label>
  );
}

export const Erreur = ({ children }: { children?: ReactNode }) =>
  children ? <p role="alert" className="rounded-xl bg-red-100 px-5 py-3.5 text-red-900">{children}</p> : null;

export const Attente = ({ texte = 'Chargement…' }: { texte?: string }) => <p role="status" className="py-10 text-slate-600">{texte}</p>;

export function EntetePage({ surtitre = 'Trans ByGagoos', titre, photo, children }: { surtitre?: string; titre: ReactNode; photo?: { src: string; alt: string; position?: string }; children?: ReactNode }) {
  return <Bandeau surtitre={surtitre} titre={titre} photo={photo}>{children && <p>{children}</p>}</Bandeau>;
}

/** Code à conserver après un envoi réussi. */
export function CodeRecu({ code, titre, children }: { code: string; titre: string; children: ReactNode }) {
  return (
    <div role="status" className="bloc">
      <h2 className="titre text-2xl">{titre}</h2>
      <p className="surtitre mt-6">Votre code de suivi</p>
      <p className="chiffres mt-2 inline-block select-all rounded-xl bg-sable px-5 py-3 text-4xl !tracking-wide text-encre">{code}</p>
      <div className="mt-4 space-y-2 text-slate-700">{children}</div>
      <a href={`/suivi?code=${code}`} className="btn-principal mt-6">Suivre mon dossier</a>
    </div>
  );
}
