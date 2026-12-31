import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { nombre } from '../../utils/libelles';
import { Alerte, Chargement, Page } from './commun';
import { FichePublique } from './PagePubliquePage';

/** Fiche d'une flotte ou d'une coopérative, vue par l'équipe ByGagoos. */
export function StructurePage({ ressource }: { ressource: 'flottes' | 'coops' }) {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const cle = ['structure', ressource, id];
  const { data: s, isLoading, error } = useQuery<any>({ queryKey: cle, queryFn: () => api.get(`/${ressource}/${id}`).then((r) => r.data) });
  const statut = useMutation({
    mutationFn: (valeur: string) => api.put(`/${ressource}/${id}`, { statut: valeur }),
    onSuccess: ({ data }) => { qc.setQueryData(cle, data); qc.invalidateQueries({ queryKey: ['public'] }); },
  });
  if (isLoading) return <Chargement />;
  if (!s) return <Page titre="Structure introuvable"><Alerte erreur={error} /><Link to={`/${ressource}`} className="btn-leger">Retour à la liste</Link></Page>;
  const active = s.statut === 'ACTIF', lecture = user?.role === 'SUPPORT';
  return (
    <Page titre={s.nom} sous={`${s.code} · ${nombre(s._count.users, 'membre')} · ${nombre(s._count.motos ?? s._count.vehicules, 'véhicule')} · ${active ? 'active' : 'suspendue'}`}
      action={<div className="flex gap-2"><Link to={`/${ressource}`} className="btn-leger">Retour à la liste</Link>{!lecture && <button disabled={statut.isPending} className="btn-leger" onClick={() => { if (!active || confirm(`Suspendre ${s.nom} ? Elle disparaît du site public.`)) statut.mutate(active ? 'INACTIF' : 'ACTIF'); }}>{active ? 'Suspendre' : 'Réactiver'}</button>}</div>}>
      <Alerte erreur={statut.error} />
      {lecture ? <p className="carte">{s.visible ? 'Cette structure est affichée sur le site.' : "Cette structure n'est pas affichée sur le site."}</p> : <FichePublique ressource={ressource} id={id} />}
    </Page>
  );
}
