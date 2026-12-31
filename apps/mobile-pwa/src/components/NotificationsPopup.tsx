import { X } from 'lucide-react';
import ListeNotifications from './ListeNotifications';

export default function NotificationsPopup({ onClose, onViewAll }: { onClose: () => void; onViewAll: () => void }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" role="dialog" aria-modal="true" aria-label="Notifications" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 style={{ color: '#DAA520', fontSize: 16 }}>Notifications</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Fermer"><X size={18} /></button>
        </div>
        <ListeNotifications max={5} />
        <button onClick={onViewAll} className="btn-primary">Tout afficher</button>
      </div>
    </div>
  );
}
