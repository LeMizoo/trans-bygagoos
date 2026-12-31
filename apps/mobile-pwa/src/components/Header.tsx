import { LogOut, Bell } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../stores/authStore';
import { useTableauDeBord } from '../hooks/useTableauDeBord';
import apiClient from '../api/client';

export default function Header({ onNotifications }: { onNotifications: () => void }) {
  const { chauffeur, enPause, logout } = useAuth();
  const { data: dash } = useTableauDeBord();
  const { data: notifs } = useQuery<any[]>({
    queryKey: ['notifications'],
    queryFn: () => apiClient.get('/notifications').then((r) => r.data),
    refetchInterval: 30000,
  });

  const nonLues = notifs?.filter((n) => !n.lu).length ?? 0;
  const statut = dash?.enService
    ? { classe: 'presence-present', label: 'En service' }
    : enPause
      ? { classe: 'presence-pause', label: 'En pause' }
      : { classe: 'presence-absent', label: 'Hors service' };
  const structure = chauffeur?.flotte?.nom || chauffeur?.cooperative?.nom;

  return (
    <header className="app-header">
      <div className="header-content">
        <div className="header-left">
          <div className="header-logo"><img src="/assets/logo/b-trans.png" alt="" /></div>
          <div className="header-info">
            <h1>{[chauffeur?.prenom, chauffeur?.nom].filter(Boolean).join(' ')}</h1>
            <p>
              <span className={`presence-badge ${statut.classe}`}>{statut.label}</span>
              {structure && <span className="moto-badge">{structure}</span>}
            </p>
          </div>
        </div>
        <div className="header-right">
          <button className="icon-btn" onClick={onNotifications} aria-label={`Notifications, ${nonLues} non lue(s)`}>
            <Bell size={18} />
            {nonLues > 0 && <span className="badge">{nonLues}</span>}
          </button>
          <button className="icon-btn logout" onClick={() => { if (confirm('Voulez-vous vous déconnecter ?')) logout(); }} aria-label="Se déconnecter">
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </header>
  );
}
