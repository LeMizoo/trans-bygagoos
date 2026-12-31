import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './stores/authStore';
import LoginPage from './pages/LoginPage';
import Header from './components/Header';
import BottomNav from './components/BottomNav';
import DashboardPage from './pages/DashboardPage';
import CoursesPage from './pages/CoursesPage';
import StatsPage from './pages/StatsPage';
import FinancesPage from './pages/FinancesPage';
import ProfilPage from './pages/ProfilPage';
import NotificationsPage from './pages/NotificationsPage';
import NotificationsPopup from './components/NotificationsPopup';

const queryClient = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </QueryClientProvider>
  );
}

function AppContent() {
  const { isLoggedIn, page, showNotif, estLivreur, setPage, setShowNotif } = useAuth();

  if (!isLoggedIn) return <LoginPage />;

  const titres: Partial<Record<typeof page, string>> = {
    courses: estLivreur ? 'Mes livraisons' : 'Mes courses',
    stats: 'Statistiques',
    versements: 'Finances',
    profil: 'Mon profil',
    notifications: 'Notifications',
  };

  return (
    <>
      <Header onNotifications={() => setShowNotif(!showNotif)} />
      <main className="main-content">
        {titres[page] && <h2 className="page-title">{titres[page]}</h2>}
        {page === 'accueil' && <DashboardPage />}
        {page === 'courses' && <CoursesPage />}
        {page === 'versements' && <FinancesPage />}
        {page === 'stats' && <StatsPage />}
        {page === 'profil' && <ProfilPage />}
        {page === 'notifications' && <NotificationsPage onBack={() => setPage('accueil')} />}
      </main>
      {showNotif && (
        <NotificationsPopup
          onClose={() => setShowNotif(false)}
          onViewAll={() => { setShowNotif(false); setPage('notifications'); }}
        />
      )}
      <BottomNav current={page} onChange={setPage} />
    </>
  );
}
