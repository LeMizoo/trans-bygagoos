import ListeNotifications from '../components/ListeNotifications';

export default function NotificationsPage({ onBack }: { onBack: () => void }) {
  return (
    <div>
      <button className="back-btn" onClick={onBack}>Retour</button>
      <ListeNotifications />
    </div>
  );
}
