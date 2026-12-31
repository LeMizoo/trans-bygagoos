import { useQuery } from '@tanstack/react-query';
import apiClient from '../api/client';
import { useAuth } from '../stores/authStore';

export interface Resume { count: number; prix: number; commission: number; gainNet: number }
export interface TableauDeBord { enService: boolean; totalVerse: number; aujourdhui: Resume; semaine: Resume; mois: Resume }

export const RESUME_VIDE: Resume = { count: 0, prix: 0, commission: 0, gainNet: 0 };

/** Activité de la personne connectée ; l'état de service vient du serveur. */
export function useTableauDeBord() {
  const { chauffeur } = useAuth();
  return useQuery<TableauDeBord>({
    queryKey: ['dashboard', chauffeur?.id],
    queryFn: () => apiClient.get(`/chauffeurs/${chauffeur?.id}/dashboard`).then((r) => r.data),
    enabled: !!chauffeur?.id,
    refetchInterval: 30000,
  });
}
