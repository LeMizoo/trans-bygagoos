import { useState } from 'react';

interface FinJourModalProps {
  kmDebut: string;
  onAnnuler: () => void;
  onConfirmer: (distance: number) => void;
}

export default function FinJourModal({ kmDebut, onAnnuler, onConfirmer }: FinJourModalProps) {
  const [kmFin, setKmFin] = useState('');
  const distance = kmDebut && kmFin ? Math.max(0, parseFloat(kmFin) - parseFloat(kmDebut)) : 0;
  const bouton = { flex: 1, padding: 12, border: 'none', borderRadius: 10, color: '#fff', fontWeight: 600, cursor: 'pointer' };

  return (
    <div className="modal-overlay" onClick={onAnnuler}>
      <div className="modal-content" role="dialog" aria-modal="true" aria-label="Terminer la journée" onClick={(e) => e.stopPropagation()}>
        <h3 style={{ color: '#BA4A0C', marginBottom: 12 }}>Terminer la journée ?</h3>
        {kmDebut && (
          <div className="form-group">
            <label htmlFor="km-fin">Compteur à l'arrivée (départ : {kmDebut} km)</label>
            <input id="km-fin" type="number" inputMode="decimal" min={kmDebut} value={kmFin} onChange={(e) => setKmFin(e.target.value)} placeholder="Facultatif" />
          </div>
        )}
        {distance > 0 && <p style={{ textAlign: 'center', marginBottom: 12 }}>Distance du jour : <strong>{distance.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} km</strong></p>}
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={onAnnuler} style={{ ...bouton, background: '#50605A' }}>Annuler</button>
          <button onClick={() => onConfirmer(distance)} style={{ ...bouton, background: '#c0392b' }}>Terminer</button>
        </div>
      </div>
    </div>
  );
}
