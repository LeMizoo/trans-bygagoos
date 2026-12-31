import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import apiClient, { messageErreur } from '../api/client';
import { useAlerte } from '../components/Alerte';
import DepensesChauffeurPage from './DepensesChauffeurPage';

const STATUTS: Record<string, { label: string; couleur: string }> = {
  EN_ATTENTE: { label: 'En attente', couleur: '#9A5B00' },
  VALIDE: { label: 'Validé', couleur: '#15803D' },
  REFUSE: { label: 'Refusé', couleur: '#B3261E' },
};

function Versements() {
  const qc = useQueryClient();
  const { alerte, afficher } = useAlerte();
  const [montant, setMontant] = useState('');
  const [reference, setReference] = useState('');
  const { data: versements = [], error } = useQuery<any[]>({
    queryKey: ['versements'],
    queryFn: () => apiClient.get('/versements').then((r) => r.data),
  });
  const envoyer = useMutation({
    mutationFn: () => apiClient.post('/versements', { montant: parseFloat(montant), ...(reference.trim() ? { reference: reference.trim() } : {}) }),
    onSuccess: () => {
      afficher(true, 'Versement déclaré. Votre gérant va le vérifier.');
      setMontant('');
      setReference('');
      qc.invalidateQueries({ queryKey: ['versements'] });
    },
    onError: (err) => afficher(false, messageErreur(err)),
  });

  return (
    <div>
      {alerte}
      <form className="card" onSubmit={(e: FormEvent) => { e.preventDefault(); envoyer.mutate(); }}>
        <div className="card-title">Déclarer un versement</div>
        <div className="form-group">
          <label htmlFor="montant">Montant (Ar)</label>
          <input id="montant" type="number" inputMode="decimal" min="1" required value={montant} onChange={(e) => setMontant(e.target.value)} />
        </div>
        <div className="form-group">
          <label htmlFor="reference">Référence du paiement (facultatif)</label>
          <input id="reference" value={reference} onChange={(e) => setReference(e.target.value)} />
        </div>
        <button className="btn-primary" disabled={envoyer.isPending}>{envoyer.isPending ? 'Envoi...' : 'Envoyer'}</button>
      </form>
      <div className="card">
        <div className="card-title">Historique</div>
        {error && <p role="alert">{messageErreur(error)}</p>}
        {versements.map((v) => {
          const statut = STATUTS[v.statut] || STATUTS.EN_ATTENTE;
          return (
            <div key={v.id} className="course-item">
              <div>
                <div style={{ fontWeight: 'bold' }}>{v.montant.toLocaleString('fr')} Ar</div>
                <div className="course-date">{[new Date(v.date).toLocaleDateString('fr'), v.reference].filter(Boolean).join(' · ')}</div>
                {v.commentaire && <div style={{ fontSize: 13, color: '#50605A' }}>{v.statut === 'REFUSE' ? 'Motif : ' : ''}{v.commentaire}</div>}
              </div>
              <span style={{ fontSize: 12, fontWeight: 600, color: statut.couleur }}>{statut.label}</span>
            </div>
          );
        })}
        {!error && versements.length === 0 && <p className="loading">Aucun versement pour l'instant.</p>}
      </div>
    </div>
  );
}

export default function FinancesPage() {
  const [tab, setTab] = useState<'versements' | 'depenses'>('versements');
  return (
    <div>
      <div className="finances-tabs">
        <button aria-pressed={tab === 'versements'} className={`finances-tab ${tab === 'versements' ? 'active' : ''}`} onClick={() => setTab('versements')}>Versements</button>
        <button aria-pressed={tab === 'depenses'} className={`finances-tab ${tab === 'depenses' ? 'active' : ''}`} onClick={() => setTab('depenses')}>Dépenses</button>
      </div>
      {tab === 'depenses' ? <DepensesChauffeurPage /> : <Versements />}
    </div>
  );
}
