import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { nombre } from '../../utils/libelles';
import { Alerte, Chargement, Fenetre, Page, Saisie, Vide } from '../gestion/commun';

export function RestaurantsPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [ouvert, setOuvert] = useState(false);
  const { data = [], isLoading, error } = useQuery<any[]>({ queryKey: ['restaurants'], queryFn: () => api.get('/restaurants').then((r) => r.data) });
  const creer = useMutation({ mutationFn: (corps: any) => api.post('/restaurants', corps), onSuccess: () => { setOuvert(false); qc.invalidateQueries({ queryKey: ['restaurants'] }); } });
  return (
    <Page titre="Restaurants" sous={`${nombre(data.length, 'restaurant')} dans la gare`}
      action={user?.role !== 'SUPPORT' && <button className="btn-gestion" onClick={() => { creer.reset(); setOuvert(true); }}><Plus size={18} /> Nouveau restaurant</button>}>
      <Alerte erreur={error} />
      {isLoading ? <Chargement /> : data.length === 0 ? <Vide>Aucun restaurant. Créez-le ici, puis ajoutez le compte de son gérant dans « Utilisateurs ».</Vide> : (
        <ul className="grid gap-4 md:grid-cols-2">
          {data.map((r) => (
            <li key={r.id} className="carte">
              <p className="text-lg font-bold">{r.nom}</p>
              <p className="text-sm text-gray-500">{r.code} · {nombre(r._count.plats, 'plat')} · {nombre(r._count.users, 'compte')} · {r.statut !== 'ACTIF' ? 'suspendu' : r.visible ? 'affiché sur le site' : 'non affiché sur le site'}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {[['commandes', 'Commandes'], ['carte', 'Carte'], ['salle', 'Salle'], ['stock', 'Stock'], ['fiche', 'Page publique']].map(([page, label]) => <Link key={page} to={`/gestion-restaurant/${page}?r=${r.id}`} className="btn-leger">{label}</Link>)}
              </div>
            </li>
          ))}
        </ul>
      )}
      {ouvert && (
        <Fenetre titre="Nouveau restaurant" onFermer={() => setOuvert(false)}>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e: FormEvent<HTMLFormElement>) => {
            e.preventDefault();
            const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
            creer.mutate({ ...f, code: f.code.trim().toUpperCase() });
          }}>
            <Saisie label="Nom"><input name="nom" required maxLength={100} className="champ-gestion" /></Saisie>
            <Saisie label="Code court (ex. CDA)"><input name="code" required minLength={2} maxLength={20} pattern="[A-Za-z0-9][A-Za-z0-9\-]+" title="Lettres, chiffres ou tirets" className="champ-gestion uppercase" /></Saisie>
            <Saisie label="Emplacement dans la gare" large><input name="emplacement" maxLength={150} className="champ-gestion" /></Saisie>
            <div className="sm:col-span-2"><Alerte erreur={creer.error} /></div>
            <button disabled={creer.isPending} className="btn-gestion sm:col-span-2">{creer.isPending ? 'Création...' : 'Créer le restaurant'}</button>
          </form>
        </Fenetre>
      )}
    </Page>
  );
}
