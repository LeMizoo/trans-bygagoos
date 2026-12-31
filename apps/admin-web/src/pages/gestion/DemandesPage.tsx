import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { ariary, nomComplet, nombre } from '../../utils/libelles';
import { Alerte, Chargement, Etat, Page, quand, Saisie, telephone, Vide } from './commun';

const TYPES: Record<string, string> = { TAXI: 'Course en ville', COLIS: 'Colis', LONGUE_DISTANCE: 'Trajet entre villes', LOCATION: 'Location' };
const OUVERTES = ['NOUVELLE', 'ACCEPTEE', 'EN_COURS'];
const lire = (chemin: string) => () => api.get(chemin).then((r) => r.data);

export function DemandesPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const equipe = ['SUPER_ADMIN', 'ADMIN', 'SUPPORT'].includes(user?.role ?? '');
  const flotte = user?.role === 'GERANT_FLOTTE';
  const [closes, setCloses] = useState(false);

  const { data = [], isLoading, error } = useQuery<any[]>({ queryKey: ['demandes'], queryFn: lire('/demandes'), refetchInterval: 60_000 });
  const { data: structures = [] } = useQuery<any[]>({
    queryKey: ['structures', user?.role],
    queryFn: async () => (await Promise.all((equipe ? ['/flottes', '/coops'] : [flotte ? '/flottes' : '/coops']).map((c) => lire(c)()))).flat(),
  });
  const modifier = useMutation({
    mutationFn: ({ id, ...corps }: any) => api.put(`/demandes/${id}`, corps),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['demandes'] }),
  });

  const ouvertes = data.filter((d) => OUVERTES.includes(d.statut));
  const visibles = closes ? data.filter((d) => !OUVERTES.includes(d.statut)) : ouvertes;
  const lecture = user?.role === 'SUPPORT';

  const enregistrer = (d: any) => (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const prix = String(f.get('prix') || ''), chauffeurId = String(f.get('chauffeurId') || '');
    modifier.mutate({
      id: d.id,
      ...(prix && { prix: Number(prix) }),
      ...(chauffeurId !== (d.chauffeurId ?? '') && { chauffeurId: chauffeurId || null }),
      reponse: String(f.get('reponse') || ''),
    });
  };

  return (
    <Page titre="Demandes" sous={`${nombre(ouvertes.length, 'demande')} à suivre, reçues depuis le site`}
      action={<button className="btn-leger" aria-pressed={closes} onClick={() => setCloses(!closes)}>{closes ? 'Voir les demandes en cours' : 'Voir les demandes closes'}</button>}>
      <Alerte erreur={error || modifier.error} />
      {isLoading ? <Chargement /> : visibles.length === 0 ? <Vide>{closes ? 'Aucune demande close.' : 'Aucune demande en attente.'}</Vide> : (
        <ul className="space-y-4">
          {visibles.map((d) => {
            const structure = structures.find((s) => s.id === (d.flotteId ?? d.cooperativeId));
            const mobiles = (structure?.users ?? []).filter((u: any) => ['CHAUFFEUR', 'LIVREUR'].includes(u.role) && u.statut === 'ACTIF');
            const ouverte = OUVERTES.includes(d.statut) && !lecture;
            return (
              <li key={d.id} className="carte">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-bold">{d.depart}{d.arrivee && ` → ${d.arrivee}`}</p>
                    <p className="text-gray-500">{TYPES[d.type] ?? d.type} · reçue {quand(d.createdAt)} · {d.code}</p>
                  </div>
                  <Etat code={d.statut} />
                </div>
                <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
                  <div><dt className="text-gray-500">Client</dt><dd>{d.nom}<br />{telephone(d.telephone)}</dd></div>
                  <div><dt className="text-gray-500">Pour quand</dt><dd>{d.dateSouhaitee ? quand(d.dateSouhaitee) : 'Dès que possible'}</dd></div>
                  <div><dt className="text-gray-500">Transporteur</dt><dd>{d.flotte?.nom ?? d.cooperative?.nom ?? 'À choisir'}{d.chauffeur && <><br />{nomComplet(d.chauffeur)}</>}</dd></div>
                  <div><dt className="text-gray-500">Prix</dt><dd>{d.prix ? ariary(d.prix) : 'À fixer'}</dd></div>
                </dl>
                {d.details && <p className="mt-3 whitespace-pre-line rounded-lg bg-gray-100 p-3 text-sm dark:bg-gray-700">{d.details}</p>}

                {ouverte && equipe && !structure && (
                  <form className="mt-4 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-end"
                    onSubmit={(e) => { e.preventDefault(); modifier.mutate({ id: d.id, transporteur: new FormData(e.currentTarget).get('transporteur') }); }}>
                    <Saisie label="Confier cette demande à">
                      <select name="transporteur" required defaultValue="" className="champ-gestion sm:w-80">
                        <option value="" disabled>Choisir une flotte ou une coopérative</option>
                        {structures.filter((s) => s.statut === 'ACTIF').map((s) => <option key={s.id} value={s.code}>{s.nom}</option>)}
                      </select>
                    </Saisie>
                    <button disabled={modifier.isPending} className="btn-gestion">Transmettre</button>
                  </form>
                )}
                {ouverte && structure && (
                  <form key={d.updatedAt} onSubmit={enregistrer(d)} className="mt-4 grid items-end gap-3 border-t pt-4 sm:grid-cols-2 lg:grid-cols-[12rem_1fr_1fr_auto]">
                    <Saisie label="Prix (Ar)"><input name="prix" type="number" min={0} step={100} defaultValue={d.prix ?? ''} className="champ-gestion" /></Saisie>
                    <Saisie label={d.flotteId ? 'Chauffeur' : 'Livreur'}>
                      <select name="chauffeurId" defaultValue={d.chauffeurId ?? ''} className="champ-gestion">
                        <option value="">Personne pour l'instant</option>
                        {mobiles.map((u: any) => <option key={u.id} value={u.id}>{nomComplet(u)}</option>)}
                      </select>
                    </Saisie>
                    <Saisie label="Message au client"><input name="reponse" maxLength={300} defaultValue={d.reponse ?? ''} className="champ-gestion" /></Saisie>
                    <button disabled={modifier.isPending} className="btn-gestion">Enregistrer</button>
                  </form>
                )}
                {ouverte && structure && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {d.statut === 'NOUVELLE' && <button className="btn-leger" onClick={() => modifier.mutate({ id: d.id, statut: 'ACCEPTEE' })}>Accepter</button>}
                    {d.statut === 'ACCEPTEE' && <button className="btn-leger" onClick={() => modifier.mutate({ id: d.id, statut: 'EN_COURS' })}>Marquer en route</button>}
                    {d.statut !== 'NOUVELLE' && <button className="btn-leger" onClick={() => modifier.mutate({ id: d.id, statut: 'TERMINEE' })}>Terminer</button>}
                    {d.statut !== 'EN_COURS' && <button className="btn-leger text-red-700 dark:text-red-300" onClick={() => { if (confirm(`Refuser la demande de ${d.nom} ? Le client le verra dans son suivi.`)) modifier.mutate({ id: d.id, statut: 'REFUSEE' }); }}>Refuser</button>}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-sm text-gray-500">Une demande terminée par un chauffeur ou un livreur s'ajoute d'elle-même à ses courses ou à ses livraisons.</p>
    </Page>
  );
}
