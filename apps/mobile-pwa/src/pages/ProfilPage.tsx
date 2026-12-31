import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { LifeBuoy, LogOut } from 'lucide-react';
import { useAuth } from '../stores/authStore';
import apiClient, { messageErreur } from '../api/client';
import { useAlerte } from '../components/Alerte';

const TYPES = { PANNE: 'Panne', ACCIDENT: 'Accident', QUESTION: 'Question', AUTRE: 'Autre' };

export default function ProfilPage() {
  const { chauffeur, estLivreur, logout } = useAuth();
  const { alerte, afficher } = useAlerte();
  const [ouvert, setOuvert] = useState(false);
  const [type, setType] = useState('PANNE');
  const [message, setMessage] = useState('');

  const demander = useMutation({
    mutationFn: () => apiClient.post('/assistance', { type, message: message.trim() }),
    onSuccess: () => {
      afficher(true, "Votre demande a été transmise à l'équipe ByGagoos.");
      setMessage('');
      setOuvert(false);
    },
    onError: (err) => afficher(false, messageErreur(err)),
  });

  const infos = [
    ['Profil', estLivreur ? 'Livreur' : 'Chauffeur'],
    ["Code d'accès", chauffeur?.codeAcces],
    [estLivreur ? 'Coopérative' : 'Flotte', chauffeur?.flotte?.nom || chauffeur?.cooperative?.nom || 'Non renseignée'],
  ];

  return (
    <div>
      {alerte}
      <div className="card">
        <div className="card-title" style={{ fontSize: 18 }}>{[chauffeur?.prenom, chauffeur?.nom].filter(Boolean).join(' ')}</div>
        {infos.map(([label, valeur]) => (
          <div className="profil-item" key={label}><span style={{ color: '#aaa' }}>{label}</span><span>{valeur}</span></div>
        ))}
      </div>

      {ouvert ? (
        <form className="card" onSubmit={(e: FormEvent) => { e.preventDefault(); demander.mutate(); }}>
          <div className="card-title">Demander de l'aide</div>
          <p style={{ fontSize: 13, color: '#f8a5a5', marginBottom: 12 }}>En cas de blessure ou de danger, appelez d'abord les secours.</p>
          <div className="form-group">
            <label htmlFor="aide-type">Nature du problème</label>
            <select id="aide-type" value={type} onChange={(e) => setType(e.target.value)}>
              {Object.entries(TYPES).map(([cle, label]) => <option key={cle} value={cle}>{label}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="aide-message">Que se passe-t-il ?</label>
            <textarea id="aide-message" required minLength={10} rows={4} value={message} onChange={(e) => setMessage(e.target.value)}
              placeholder="Décrivez la situation et l'endroit où vous êtes." />
          </div>
          <button className="btn-primary" disabled={demander.isPending}>{demander.isPending ? 'Envoi...' : 'Envoyer'}</button>
          <button type="button" className="back-btn" style={{ width: '100%', margin: '10px 0 0' }} onClick={() => setOuvert(false)}>Annuler</button>
        </form>
      ) : (
        <button onClick={() => setOuvert(true)} className="btn-primary" style={{ marginBottom: 12 }}><LifeBuoy size={18} /> Demander de l'aide</button>
      )}

      <button onClick={logout} className="btn-primary" style={{ background: 'rgba(239,68,68,0.15)', color: '#f8a5a5' }}><LogOut size={18} /> Se déconnecter</button>
    </div>
  );
}
