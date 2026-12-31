import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { nombre } from '../../utils/libelles';
import { Alerte, Chargement, Fenetre, Page, Saisie, telephone, Vide } from '../gestion/commun';

export function ClientsAtelierPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const lecture = user?.role === 'SUPPORT';
  const [form, setForm] = useState<any>(null);
  const [recherche, setRecherche] = useState('');
  const { data = [], isLoading, error } = useQuery<any[]>({ queryKey: ['atelier', 'clients'], queryFn: () => api.get('/atelier/clients').then((r) => r.data) });
  const fini = () => { setForm(null); qc.invalidateQueries({ queryKey: ['atelier'] }); };
  const enregistrer = useMutation({ mutationFn: ({ id, ...corps }: any) => (id ? api.put(`/atelier/clients/${id}`, corps) : api.post('/atelier/clients', corps)), onSuccess: fini });
  const supprimer = useMutation({ mutationFn: (id: string) => api.delete(`/atelier/clients/${id}`), onSuccess: fini });
  const visibles = data.filter((c) => [c.nom, c.societe, c.telephone, c.email].filter(Boolean).join(' ').toLowerCase().includes(recherche.trim().toLowerCase()));

  return (
    <Page titre="Clients de l'atelier" sous={nombre(data.length, 'client')} action={!lecture && <button className="btn-gestion" onClick={() => { enregistrer.reset(); setForm({}); }}><Plus size={18} /> Nouveau client</button>}>
      <Alerte erreur={error || supprimer.error} />
      <input type="search" aria-label="Rechercher un client" placeholder="Nom, société, téléphone ou email" value={recherche} onChange={(e) => setRecherche(e.target.value)} className="champ-gestion" />
      {isLoading ? <Chargement /> : visibles.length === 0 ? <Vide>{data.length ? 'Aucun client ne correspond.' : 'Aucun client enregistré.'}</Vide> : (
        <ul className="grid gap-3 md:grid-cols-2">
          {visibles.map((c) => (
            <li key={c.id} className="carte">
              <div className="flex items-start justify-between gap-3">
                <div><p className="font-bold">{c.nom}</p>{c.societe && c.societe !== c.nom && <p className="text-sm">{c.societe}</p>}<p className="text-sm text-gray-500">{nombre(c._count.commandes, 'commande')}</p></div>
                {!lecture && (
                  <div className="flex gap-2">
                    <button className="btn-leger" onClick={() => { enregistrer.reset(); setForm(c); }}>Modifier</button>
                    {c._count.commandes === 0 && <button className="btn-leger text-red-700 dark:text-red-300" onClick={() => { if (confirm(`Supprimer ${c.nom} ?`)) supprimer.mutate(c.id); }}>Supprimer</button>}
                  </div>
                )}
              </div>
              <p className="mt-2 flex flex-wrap gap-x-4 text-sm">{telephone(c.telephone)}{c.email && <a className="underline underline-offset-2" href={`mailto:${c.email}`}>{c.email}</a>}{c.adresse && <span>{c.adresse}</span>}</p>
              {c.notes && <p className="mt-2 whitespace-pre-line text-sm text-gray-500">{c.notes}</p>}
            </li>
          ))}
        </ul>
      )}
      {form && (
        <Fenetre titre={form.id ? 'Modifier le client' : 'Nouveau client'} onFermer={() => setForm(null)}>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); enregistrer.mutate({ id: form.id, ...Object.fromEntries(new FormData(e.currentTarget)) }); }}>
            <Saisie label="Nom"><input name="nom" required maxLength={100} defaultValue={form.nom} className="champ-gestion" /></Saisie>
            <Saisie label="Société (facultatif)"><input name="societe" maxLength={100} defaultValue={form.societe ?? ''} className="champ-gestion" /></Saisie>
            <Saisie label="Téléphone"><input name="telephone" type="tel" defaultValue={form.telephone ?? ''} className="champ-gestion" /></Saisie>
            <Saisie label="Email"><input name="email" type="email" defaultValue={form.email ?? ''} className="champ-gestion" /></Saisie>
            <Saisie label="Adresse" large><input name="adresse" maxLength={200} defaultValue={form.adresse ?? ''} className="champ-gestion" /></Saisie>
            <Saisie label="Remarques" large><textarea name="notes" rows={3} maxLength={1000} defaultValue={form.notes ?? ''} className="champ-gestion" /></Saisie>
            <div className="sm:col-span-2"><Alerte erreur={enregistrer.error} /></div>
            <button disabled={enregistrer.isPending} className="btn-gestion sm:col-span-2">Enregistrer</button>
          </form>
        </Fenetre>
      )}
    </Page>
  );
}
