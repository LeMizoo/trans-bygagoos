import { useState, type FormEvent } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Package, Pause, Play, Square } from 'lucide-react';
import { useAuth } from '../stores/authStore';
import { RESUME_VIDE, useTableauDeBord } from '../hooks/useTableauDeBord';
import apiClient, { messageErreur } from '../api/client';
import { useAlerte } from '../components/Alerte';
import FinJourModal from '../components/FinJourModal';
import ResumeActivite from '../components/ResumeActivite';
import Missions from '../components/Missions';
import { nombre } from '../utils/format';

type Action = 'ARRIVEE' | 'PAUSE' | 'REPRISE' | 'FIN_SERVICE';
const MESSAGES: Record<Action, string> = {
  ARRIVEE: 'Service commencé. Bonne route !',
  PAUSE: 'Vous êtes en pause.',
  REPRISE: 'Service repris.',
  FIN_SERVICE: 'Service terminé. Bon repos !',
};

const TYPES = [
  { value: 'NORMALE', label: 'Course au kilomètre' },
  { value: 'ADY_VAROTRA', label: 'Ady varotra (prix négocié)' },
  { value: 'FORFAIT', label: 'Forfait' },
  { value: 'TOUR', label: 'Tour avec passagers' },
  { value: 'LOCATION_JOURNALIERE', label: 'Location à la journée' },
];
const VIDE = { distance: '', prix: '', passagers: '', depart: '', arrivee: '' };

function NouvelleCourse({ enService, afficher }: { enService: boolean; afficher: (ok: boolean, texte: string) => void }) {
  const qc = useQueryClient();
  const [type, setType] = useState('NORMALE');
  const [form, setForm] = useState(VIDE);
  const { data: tarifs } = useQuery({
    queryKey: ['parametres'],
    queryFn: () => apiClient.get('/parametres').then((r) => r.data),
    staleTime: 300000,
  });

  const creer = useMutation({
    mutationFn: () => {
      const corps: Record<string, unknown> = { type };
      if (form.depart.trim()) corps.depart = form.depart.trim();
      if (form.arrivee.trim()) corps.arrivee = form.arrivee.trim();
      if (type === 'NORMALE') corps.distance = parseFloat(form.distance);
      else if (type === 'TOUR') corps.prix = parseInt(form.passagers) * parseFloat(form.prix);
      else if (type !== 'LOCATION_JOURNALIERE') corps.prix = parseFloat(form.prix);
      return apiClient.post('/courses', corps);
    },
    onSuccess: ({ data }) => {
      afficher(true, `Course enregistrée : ${data.prix.toLocaleString('fr')} Ar`);
      setForm(VIDE);
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['activite'] });
    },
    onError: (err) => afficher(false, messageErreur(err)),
  });

  const champ = (cle: keyof typeof VIDE, label: string, options: { requis?: boolean; nombre?: boolean; pas?: string } = {}) => (
    <div className="form-group">
      <label htmlFor={cle}>{label}</label>
      <input id={cle} required={options.requis} type={options.nombre ? 'number' : 'text'} inputMode={options.nombre ? 'decimal' : 'text'}
        min={options.nombre ? options.pas || '1' : undefined} step={options.nombre ? options.pas || '1' : undefined}
        value={form[cle]} onChange={(e) => setForm({ ...form, [cle]: e.target.value })} />
    </div>
  );

  let estimation: number | null = null;
  if (tarifs && type === 'NORMALE' && parseFloat(form.distance) > 0) estimation = Math.round(tarifs.prixBaseKm + parseFloat(form.distance) * tarifs.prixParKm);
  if (tarifs && type === 'LOCATION_JOURNALIERE') estimation = tarifs.tarifLocationJournaliere;
  if (type === 'TOUR' && form.passagers && form.prix) estimation = parseInt(form.passagers) * parseFloat(form.prix);

  return (
    <form className="card" onSubmit={(e: FormEvent) => { e.preventDefault(); creer.mutate(); }}>
      <div className="card-title">Nouvelle course</div>
      {!enService && <p style={{ fontSize: 13, color: '#f8a5a5', marginBottom: 12 }}>Commencez votre service pour enregistrer une course.</p>}
      <fieldset disabled={!enService} style={{ border: 'none', opacity: enService ? 1 : 0.5 }}>
        <div className="form-group">
          <label htmlFor="type">Type de course</label>
          <select id="type" value={type} onChange={(e) => setType(e.target.value)}>
            {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
        {type === 'NORMALE' && champ('distance', 'Distance parcourue (km)', { requis: true, nombre: true, pas: '0.1' })}
        {type === 'TOUR' && champ('passagers', 'Nombre de passagers', { requis: true, nombre: true })}
        {type === 'TOUR' && champ('prix', 'Tarif par passager (Ar)', { requis: true, nombre: true })}
        {(type === 'FORFAIT' || type === 'ADY_VAROTRA') && champ('prix', 'Montant convenu (Ar)', { requis: true, nombre: true })}
        {type !== 'LOCATION_JOURNALIERE' && champ('depart', 'Départ (facultatif)')}
        {type !== 'LOCATION_JOURNALIERE' && champ('arrivee', 'Arrivée (facultatif)')}
        {estimation !== null && <p style={{ textAlign: 'center', marginBottom: 12 }}>Prix : <strong style={{ color: '#2ecc71' }}>{estimation.toLocaleString('fr')} Ar</strong></p>}
        <button type="submit" disabled={creer.isPending} className="btn-primary">{creer.isPending ? 'Enregistrement...' : 'Enregistrer la course'}</button>
      </fieldset>
    </form>
  );
}

/** Livraisons qui attendent le livreur, dès l'ouverture de l'application. */
function LivraisonsAFaire() {
  const { chauffeur, setPage } = useAuth();
  const { data: livraisons = [] } = useQuery<any[]>({
    queryKey: ['activite', chauffeur?.id],
    queryFn: () => apiClient.get('/commandes').then((r) => r.data),
    refetchInterval: 60000,
  });
  const n = livraisons.filter((l) => ['EN_ATTENTE', 'ASSIGNEE', 'EN_COURS'].includes(l.statut)).length;
  return (
    <button className="card raccourci" onClick={() => setPage('courses')}>
      <Package size={22} />
      <span>{n > 0 ? nombre(n, 'livraison à faire', 'livraisons à faire') : 'Aucune livraison à faire'}</span>
      <ArrowRight size={18} />
    </button>
  );
}

export default function DashboardPage() {
  const qc = useQueryClient();
  const { estLivreur, enPause, setEnPause } = useAuth();
  const { data: dash, error, isLoading } = useTableauDeBord();
  const { alerte, afficher } = useAlerte();
  const [showFin, setShowFin] = useState(false);
  const [kmDebut, setKmDebut] = useState(() => localStorage.getItem('kmDebut') || '');
  const enService = !!dash?.enService;

  const pointer = useMutation({
    mutationFn: (action: Action) =>
      apiClient.post(action === 'ARRIVEE' || action === 'REPRISE' ? '/pointages/entree' : '/pointages/sortie', {}),
    onSuccess: async (_, action) => {
      setEnPause(action === 'PAUSE');
      if (action === 'ARRIVEE' && kmDebut) localStorage.setItem('kmDebut', kmDebut);
      if (action === 'FIN_SERVICE') {
        localStorage.removeItem('kmDebut');
        setKmDebut('');
      }
      afficher(true, MESSAGES[action]);
      await qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => afficher(false, messageErreur(err)),
  });

  // En pause, la sortie est déjà pointée : il suffit de clore la journée.
  const terminer = (distance: number) => {
    setShowFin(false);
    if (enService) {
      pointer.mutate('FIN_SERVICE');
    } else {
      setEnPause(false);
      localStorage.removeItem('kmDebut');
      setKmDebut('');
      afficher(true, distance > 0 ? `Journée terminée : ${distance.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} km parcourus.` : MESSAGES.FIN_SERVICE);
    }
  };

  if (isLoading) return <p className="loading">Chargement...</p>;

  return (
    <div>
      {alerte}
      {error && <p role="alert" className="card" style={{ color: '#f8a5a5' }}>{messageErreur(error)}</p>}

      {!enService && !enPause && (
        <div className="form-group">
          <label htmlFor="km-debut">Compteur au départ, en km (facultatif)</label>
          <input id="km-debut" type="number" inputMode="decimal" min="0" value={kmDebut} onChange={(e) => setKmDebut(e.target.value)} />
        </div>
      )}
      <div className="status-buttons">
        {!enService && (
          <button disabled={pointer.isPending} onClick={() => pointer.mutate(enPause ? 'REPRISE' : 'ARRIVEE')} className="status-btn debut">
            <Play size={18} /> {enPause ? 'Reprendre' : 'Commencer'}
          </button>
        )}
        {enService && (
          <button disabled={pointer.isPending} onClick={() => pointer.mutate('PAUSE')} className="status-btn standby"><Pause size={18} /> Pause</button>
        )}
        {(enService || enPause) && (
          <button disabled={pointer.isPending} onClick={() => setShowFin(true)} className="status-btn fin"><Square size={18} /> Terminer</button>
        )}
      </div>

      <Missions afficher={afficher} />
      {estLivreur && <LivraisonsAFaire />}
      <ResumeActivite titre="Aujourd'hui" resume={dash?.aujourdhui ?? RESUME_VIDE} estLivreur={estLivreur} />
      {!estLivreur && <NouvelleCourse enService={enService} afficher={afficher} />}
      <ResumeActivite titre="Cette semaine" resume={dash?.semaine ?? RESUME_VIDE} estLivreur={estLivreur} />

      {showFin && <FinJourModal kmDebut={kmDebut} onAnnuler={() => setShowFin(false)} onConfirmer={terminer} />}
    </div>
  );
}
