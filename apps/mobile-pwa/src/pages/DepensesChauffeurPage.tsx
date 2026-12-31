import { useState, type FormEvent } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient, { messageErreur } from '../api/client';
import { useAlerte } from '../components/Alerte';

const CATEGORIES: Record<string, string> = {
  CARBURANT: 'Carburant', ENTRETIEN: 'Entretien', PIECE: 'Pièces', ASSURANCE: 'Assurance', PNEU: 'Pneu', REPARATION: 'Réparation', DIVERS: 'Divers',
};
const VIDE = { type: 'CARBURANT', montant: '', description: '' };

export default function DepensesChauffeurPage() {
  const qc = useQueryClient();
  const { alerte, afficher } = useAlerte();
  const [form, setForm] = useState(VIDE);

  const { data: depenses = [], error } = useQuery<any[]>({
    queryKey: ['depenses'],
    queryFn: () => apiClient.get('/depenses').then((r) => r.data),
  });

  const declarer = useMutation({
    mutationFn: () => apiClient.post('/depenses', {
      type: form.type,
      montant: parseFloat(form.montant),
      ...(form.description.trim() ? { description: form.description.trim() } : {}),
    }),
    onSuccess: () => {
      afficher(true, 'Dépense enregistrée.');
      setForm(VIDE);
      qc.invalidateQueries({ queryKey: ['depenses'] });
    },
    onError: (err) => afficher(false, messageErreur(err)),
  });

  return (
    <div>
      {alerte}
      <form className="card" onSubmit={(e: FormEvent) => { e.preventDefault(); declarer.mutate(); }}>
        <div className="card-title">Déclarer une dépense</div>
        <div className="form-group">
          <label htmlFor="categorie">Catégorie</label>
          <select id="categorie" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            {Object.entries(CATEGORIES).map(([cle, label]) => <option key={cle} value={cle}>{label}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="depense-montant">Montant (Ar)</label>
          <input id="depense-montant" type="number" inputMode="decimal" min="1" required value={form.montant} onChange={(e) => setForm({ ...form, montant: e.target.value })} />
        </div>
        <div className="form-group">
          <label htmlFor="description">Détail (facultatif)</label>
          <input id="description" maxLength={500} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Ex. : 5 litres, station Analakely" />
        </div>
        <button type="submit" disabled={declarer.isPending} className="btn-primary">{declarer.isPending ? 'Enregistrement...' : 'Enregistrer'}</button>
      </form>

      <div className="card">
        <div className="card-title">Mes dépenses</div>
        {error && <p role="alert">{messageErreur(error)}</p>}
        {depenses.map((d) => (
          <div key={d.id} className="course-item">
            <div>
              <div style={{ fontWeight: 'bold', fontSize: 13 }}>{CATEGORIES[d.type] || 'Autre'}</div>
              {d.description && <div style={{ fontSize: 12, color: '#50605A' }}>{d.description}</div>}
              <div className="course-date">{new Date(d.date).toLocaleDateString('fr')}</div>
            </div>
            <span style={{ color: '#B3261E', fontWeight: 600, whiteSpace: 'nowrap' }}>−{d.montant.toLocaleString('fr')} Ar</span>
          </div>
        ))}
        {!error && depenses.length === 0 && <p className="loading">Aucune dépense pour l'instant.</p>}
      </div>
    </div>
  );
}
