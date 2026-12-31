import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { CalendarClock, Globe, Inbox, Wrench } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { EtatServeur } from './components/common/EtatServeur';
import { Accueil } from './site/Accueil';
import { Atelier } from './site/Atelier';
import { Confidentialite, Contact } from './site/Contact';
import { Demande } from './site/Demande';
import { Gare } from './site/Gare';
import { RestaurantPage } from './site/Restaurant';
import { Site } from './site/Site';
import { Suivi } from './site/Suivi';
import { Trajets } from './site/Trajets';
import { FicheTransporteur, Transporteurs } from './site/Transporteurs';
import { LoginPage } from './pages/public/LoginPage';
import { RegisterPage } from './pages/public/RegisterPage';

// Les espaces de gestion ne sont téléchargés que par les personnes connectées : le site public reste léger.
const Gestion = lazy(() => import('./Gestion'));
const EspaceFlotte = lazy(() => import('../../flotte-web/src/Espace').then((m) => ({ default: m.Espace })));
const EspaceCoop = lazy(() => import('../../coop-web/src/Espace').then((m) => ({ default: m.Espace })));
const DemandesPage = lazy(() => import('./pages/gestion/DemandesPage').then((m) => ({ default: m.DemandesPage })));
const DepartsPage = lazy(() => import('./pages/gestion/DepartsPage').then((m) => ({ default: m.DepartsPage })));
const EntretiensPage = lazy(() => import('./pages/gestion/EntretiensPage').then((m) => ({ default: m.EntretiensPage })));
const PagePubliquePage = lazy(() => import('./pages/gestion/PagePubliquePage').then((m) => ({ default: m.PagePubliquePage })));

const DEMANDES = { icon: Inbox, label: 'Demandes', path: '/demandes', element: <DemandesPage /> };
const COMMUNES = [
  { icon: Wrench, label: 'Entretien', path: '/entretiens', element: <EntretiensPage /> },
  { icon: Globe, label: 'Page publique', path: '/page-publique', element: <PagePubliquePage /> },
];
const PAGES_FLOTTE = [DEMANDES, ...COMMUNES];
const PAGES_COOP = [DEMANDES, { icon: CalendarClock, label: 'Départs', path: '/departs', element: <DepartsPage /> }, ...COMMUNES];

const Patience = () => (
  <div role="status" className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-950">
    <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-indigo-600" /><span className="sr-only">Chargement</span>
  </div>
);

/** Une seule adresse et une seule connexion : l'espace ouvert dépend du compte. */
function Espace() {
  const { user, loading } = useAuth();
  const { pathname, search } = useLocation();
  if (loading) return <Patience />;
  if (!user) return <Navigate to="/login" replace state={{ retour: pathname + search }} />;
  if (user.role === 'GERANT_FLOTTE') return <div data-espace="flotte"><EspaceFlotte pages={PAGES_FLOTTE} /></div>;
  if (user.role === 'GERANT_COOP') return <div data-espace="coop"><EspaceCoop pages={PAGES_COOP} /></div>;
  return <Gestion role={user.role} />;
}

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <Suspense fallback={<Patience />}>
          <Routes>
            <Route element={<Site />}>
              <Route path="/" element={<Accueil />} />
              <Route path="/trajets" element={<Trajets />} />
              <Route path="/reserver" element={<Demande />} />
              <Route path="/transporteurs" element={<Transporteurs />} />
              <Route path="/transporteurs/:code" element={<FicheTransporteur />} />
              <Route path="/restaurant" element={<RestaurantPage />} />
              <Route path="/restaurant/:code" element={<RestaurantPage />} />
              <Route path="/atelier" element={<Atelier />} />
              <Route path="/suivi" element={<Suivi />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/confidentialite" element={<Confidentialite />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>
            <Route path="/gare" element={<Gare />} />
            <Route path="*" element={<Espace />} />
          </Routes>
        </Suspense>
        <EtatServeur />
      </AuthProvider>
    </BrowserRouter>
  );
}
