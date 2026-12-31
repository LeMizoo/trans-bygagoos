import { Home, ClipboardList, Package, Wallet, BarChart3, User } from 'lucide-react';
import { useAuth, type Page } from '../stores/authStore';

export default function BottomNav({ current, onChange }: { current: Page; onChange: (p: Page) => void }) {
  const { estLivreur } = useAuth();
  const onglets: { key: Page; label: string; icon: typeof Home }[] = [
    { key: 'accueil', label: 'Accueil', icon: Home },
    { key: 'courses', label: estLivreur ? 'Livraisons' : 'Courses', icon: estLivreur ? Package : ClipboardList },
    { key: 'versements', label: 'Finances', icon: Wallet },
    { key: 'stats', label: 'Bilan', icon: BarChart3 },
    { key: 'profil', label: 'Profil', icon: User },
  ];
  return (
    <nav className="bottom-nav" aria-label="Navigation principale">
      <div className="nav-items">
        {onglets.map((o) => (
          <button key={o.key} onClick={() => onChange(o.key)} className={`nav-item ${current === o.key ? 'active' : ''}`}
            aria-current={current === o.key ? 'page' : undefined}>
            <o.icon size={20} />
            <span>{o.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
