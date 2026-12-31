import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Shield, UserPlus, Trash2, KeyRound, Check, X, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api, messageErreur } from '../api/client';
import { useAuth } from '../context/AuthContext';

const ROLES: Record<string, string> = {
  SUPER_ADMIN: 'Super administrateur',
  ADMIN: 'Administrateur',
  SUPPORT: 'Support',
  GERANT_FLOTTE: 'Gérant de flotte',
  GERANT_COOP: 'Gérant de coopérative',
  GERANT_ATELIER: "Responsable de l'atelier",
  GERANT_RESTAURANT: 'Gérant de restaurant',
  CHAUFFEUR: 'Chauffeur',
  LIVREUR: 'Livreur',
};
const STATUTS: Record<string, { label: string; style: string }> = {
  ACTIF: { label: 'Actif', style: 'bg-green-100 text-green-700' },
  INACTIF: { label: 'Désactivé', style: 'bg-gray-200 text-gray-700' },
  EN_ATTENTE: { label: 'En attente de validation', style: 'bg-amber-100 text-amber-800' },
};
const VIDE = { prenom: '', nom: '', email: '', password: '', role: 'GERANT_FLOTTE', structureId: '' };
const estMobile = (role: string) => role === 'CHAUFFEUR' || role === 'LIVREUR';
const typeStructure = (role: string) =>
  role === 'GERANT_FLOTTE' || role === 'CHAUFFEUR' ? 'flotte' : role === 'GERANT_COOP' || role === 'LIVREUR' ? 'coop' : role === 'GERANT_RESTAURANT' ? 'restaurant' : null;
const TYPES: Record<string, [string, string]> = { flotte: ['Flotte', 'Choisir une flotte'], coop: ['Coopérative', 'Choisir une coopérative'], restaurant: ['Restaurant', 'Choisir un restaurant'] };
const champStructure = (role: string, id: string) =>
  typeStructure(role) === 'flotte' ? { flotteId: id } : typeStructure(role) === 'coop' ? { cooperativeId: id } : typeStructure(role) === 'restaurant' ? { restaurantId: id } : {};
const champ = 'w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600';

export function UtilisateursPage() {
  const qc = useQueryClient();
  const { user: moi } = useAuth();
  const [recherche, setRecherche] = useState('');
  const [filtreRole, setFiltreRole] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(VIDE);
  const [choix, setChoix] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ ok: boolean; texte: string } | null>(null);
  const [codes, setCodes] = useState<{ nom: string; codeAcces: string; pin: string } | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['utilisateurs'],
    queryFn: () => api.get('/utilisateurs').then((r) => r.data),
  });
  const { data: flottes = [] } = useQuery<any[]>({ queryKey: ['flottes'], queryFn: () => api.get('/flottes').then((r) => r.data) });
  const { data: coops = [] } = useQuery<any[]>({ queryKey: ['coops'], queryFn: () => api.get('/coops').then((r) => r.data) });
  const { data: restaurants = [] } = useQuery<any[]>({ queryKey: ['restaurants'], queryFn: () => api.get('/restaurants').then((r) => r.data) });

  const lectureSeule = moi?.role === 'SUPPORT';
  const peutGerer = (role: string) => !lectureSeule && (moi?.role === 'SUPER_ADMIN' || !['ADMIN', 'SUPER_ADMIN'].includes(role));
  const succes = (texte: string) => {
    setMsg({ ok: true, texte });
    qc.invalidateQueries({ queryKey: ['utilisateurs'] });
  };
  const echec = (err: unknown) => setMsg({ ok: false, texte: messageErreur(err) });

  const creer = useMutation({
    mutationFn: () => {
      const { structureId, password, email, prenom, ...reste } = form;
      return api.post('/utilisateurs', {
        ...reste,
        ...(prenom ? { prenom } : {}),
        ...(email ? { email } : {}),
        ...(estMobile(form.role) ? {} : { password }),
        ...champStructure(form.role, structureId),
      });
    },
    onSuccess: ({ data: cree }) => {
      if (cree.pin) setCodes({ nom: `${form.prenom} ${form.nom}`.trim(), codeAcces: cree.codeAcces, pin: cree.pin });
      setShowForm(false);
      setForm(VIDE);
      succes('Compte créé.');
    },
    onError: echec,
  });
  const modifier = useMutation({
    mutationFn: ({ id, ...corps }: any) => api.put(`/utilisateurs/${id}`, corps),
    onSuccess: () => succes('Compte mis à jour.'),
    onError: echec,
  });
  const supprimer = useMutation({
    mutationFn: (id: string) => api.delete(`/utilisateurs/${id}`),
    onSuccess: () => succes('Compte supprimé.'),
    onError: echec,
  });
  const nouveauPin = useMutation({
    mutationFn: (u: any) => api.post(`/auth/generate-codes/${u.id}`).then((r) => ({ nom: [u.prenom, u.nom].filter(Boolean).join(' '), ...r.data })),
    onSuccess: setCodes,
    onError: echec,
  });

  const ordre = (u: any) => (u.statut === 'EN_ATTENTE' ? 0 : 1);
  const users = (Array.isArray(data) ? [...data] : []).sort((a, b) => ordre(a) - ordre(b));
  const enAttente = users.filter((u) => u.statut === 'EN_ATTENTE').length;

  const visibles = users.filter((u) =>
    (!filtreRole || u.role === filtreRole) &&
    [u.prenom, u.nom, u.email, u.codeAcces, u.flotte?.nom, u.cooperative?.nom, u.restaurant?.nom].filter(Boolean).join(' ').toLowerCase().includes(recherche.trim().toLowerCase()));

  const selectStructure = (role: string, valeur: string, onChange: (v: string) => void) => {
    const type = typeStructure(role);
    if (!type) return null;
    return (
      <select aria-label={TYPES[type][0]} required value={valeur} onChange={(e) => onChange(e.target.value)} className={champ}>
        <option value="">{TYPES[type][1]}</option>
        {(type === 'flotte' ? flottes : type === 'coop' ? coops : restaurants).map((s: any) => <option key={s.id} value={s.id}>{s.nom}</option>)}
      </select>
    );
  };

  if (isLoading) return <div className="flex items-center justify-center h-64 text-gray-400">Chargement...</div>;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <div>
          <h2 className="text-3xl font-bold flex items-center gap-2"><Shield size={26} /> Utilisateurs</h2>
          <p className="text-gray-500 mt-1">{users.length} {users.length > 1 ? 'comptes' : 'compte'}{enAttente > 0 && ` · ${enAttente} en attente de validation`}</p>
        </div>
        {!lectureSeule && (
          <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
            <UserPlus size={18} /> Nouvel utilisateur
          </button>
        )}
      </div>

      {error && <div role="alert" className="mb-4 p-3 rounded-xl text-sm bg-red-100 text-red-700">{messageErreur(error)}</div>}
      {msg && <div role="status" className={`mb-4 p-3 rounded-xl text-sm ${msg.ok ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{msg.texte}</div>}

      {codes && (
        <div role="alert" className="mb-6 p-4 rounded-xl border-2 border-indigo-300 bg-indigo-50 dark:bg-indigo-900/20">
          <div className="flex justify-between gap-4">
            <p className="font-bold">Accès mobile de {codes.nom}</p>
            <button aria-label="Fermer" onClick={() => setCodes(null)}><X size={18} /></button>
          </div>
          <p className="font-mono text-lg my-2">Code : {codes.codeAcces} &nbsp; PIN : {codes.pin}</p>
          <p className="text-sm text-gray-500">Transmettez ces informations maintenant : le PIN ne sera plus affiché.</p>
        </div>
      )}

      {showForm && (
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); creer.mutate(); }} className="mb-6 p-4 bg-white dark:bg-gray-800 rounded-xl border grid sm:grid-cols-2 gap-3">
          <input aria-label="Prénom" value={form.prenom} onChange={(e) => setForm({ ...form, prenom: e.target.value })} placeholder="Prénom" className={champ} />
          <input aria-label="Nom" required value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} placeholder="Nom" className={champ} />
          <select aria-label="Rôle" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value, structureId: '' })} className={champ}>
            {Object.entries(ROLES).filter(([r]) => peutGerer(r)).map(([r, label]) => <option key={r} value={r}>{label}</option>)}
          </select>
          {selectStructure(form.role, form.structureId, (v) => setForm({ ...form, structureId: v }))}
          <input aria-label="Email" type="email" required={!estMobile(form.role)} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder={estMobile(form.role) ? 'Email (facultatif)' : 'Email'} className={champ} />
          {estMobile(form.role)
            ? <p className="text-sm text-gray-500 self-center">Un code d'accès et un PIN seront créés automatiquement.</p>
            : <input aria-label="Mot de passe" type="password" autoComplete="new-password" required minLength={8} value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Mot de passe (8 caractères minimum)" className={champ} />}
          <button disabled={creer.isPending} className="sm:col-span-2 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50">
            {creer.isPending ? 'Création...' : 'Créer le compte'}
          </button>
        </form>
      )}

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input aria-label="Rechercher un compte" value={recherche} onChange={(e) => setRecherche(e.target.value)}
            placeholder="Nom, email, code ou structure" className={`${champ} pl-10`} />
        </div>
        <select aria-label="Filtrer par rôle" value={filtreRole} onChange={(e) => setFiltreRole(e.target.value)} className={`${champ} sm:w-60`}>
          <option value="">Tous les rôles</option>
          {Object.entries(ROLES).map(([r, label]) => <option key={r} value={r}>{label}</option>)}
        </select>
      </div>

      <div className="space-y-2">
        {visibles.length === 0 && <p className="text-center text-gray-400 py-8">Aucun compte ne correspond.</p>}
        {visibles.map((u: any) => {
          const statut = STATUTS[u.statut] || STATUTS.INACTIF;
          const gerable = peutGerer(u.role) && u.id !== moi?.id;
          return (
            <div key={u.id} className="bg-white dark:bg-gray-800 rounded-xl p-4 border">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-bold">{u.prenom} {u.nom}</div>
                  <div className="text-sm text-gray-500 truncate">{u.email || u.codeAcces}</div>
                  <div className="text-xs text-gray-400">{ROLES[u.role] || u.role}{(u.flotte ?? u.cooperative ?? u.restaurant) && ` · ${(u.flotte ?? u.cooperative ?? u.restaurant).nom}`}</div>
                </div>
                <div className="flex items-center gap-1 flex-wrap justify-end">
                  <span className={`px-2 py-1 rounded-full text-xs font-bold ${statut.style}`}>{statut.label}</span>
                  {gerable && u.statut !== 'EN_ATTENTE' && (
                    <button onClick={() => modifier.mutate({ id: u.id, statut: u.statut === 'ACTIF' ? 'INACTIF' : 'ACTIF' })}
                      className="px-2 py-1 text-xs border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">
                      {u.statut === 'ACTIF' ? 'Désactiver' : 'Réactiver'}
                    </button>
                  )}
                  {gerable && estMobile(u.role) && (
                    <button aria-label="Créer un nouveau PIN" title="Créer un nouveau PIN"
                      onClick={() => { if (confirm(`Créer un nouveau PIN pour ${u.prenom || ''} ${u.nom} ? L'ancien ne fonctionnera plus.`)) nouveauPin.mutate(u); }}
                      className="p-2 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-gray-700 rounded-lg"><KeyRound size={18} /></button>
                  )}
                  {gerable && (
                    <button aria-label="Supprimer le compte" title="Supprimer"
                      onClick={() => { if (confirm(`Supprimer définitivement le compte de ${u.prenom || ''} ${u.nom} ?`)) supprimer.mutate(u.id); }}
                      className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-gray-700 rounded-lg"><Trash2 size={18} /></button>
                  )}
                </div>
              </div>
              {gerable && u.statut === 'EN_ATTENTE' && (
                <form className="mt-3 flex flex-col sm:flex-row gap-2"
                  onSubmit={(e) => { e.preventDefault(); modifier.mutate({ id: u.id, statut: 'ACTIF', ...champStructure(u.role, choix[u.id]) }); }}>
                  {selectStructure(u.role, choix[u.id] || '', (v) => setChoix({ ...choix, [u.id]: v }))}
                  <button className="flex items-center justify-center gap-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 whitespace-nowrap">
                    <Check size={16} /> Valider le compte
                  </button>
                </form>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
