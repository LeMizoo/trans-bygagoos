import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/common/Layout';
import { DashboardPage } from './pages/private/DashboardPage';
import { FlottesAdminPage } from './pages/private/FlottesAdminPage';
import { CoopsAdminPage } from './pages/private/CoopsAdminPage';
import { AbonnementsPage } from './pages/private/AbonnementsPage';
import { ParametresPage } from './pages/private/ParametresPage';
import { BilanPage } from './pages/private/BilanPage';
import { ChauffeursPage } from './pages/ChauffeursPage';
import { LivreursPage } from './pages/private/LivreursPage';
import { VehiculesPage } from './pages/private/VehiculesPage';
import { CommandesPage } from './pages/private/CommandesPage';
import { CoursesPage } from './pages/CoursesPage';
import { DepensesPage } from './pages/DepensesPage';
import { VersementsPage } from './pages/VersementsPage';
import { RapportsPage } from './pages/RapportsPage';
import { AssistancePage } from './pages/AssistancePage';
import { NotificationsAdminPage } from './pages/NotificationsAdminPage';
import { LogsPage } from './pages/private/LogsPage';
import { UtilisateursPage } from './pages/UtilisateursPage';
import { DemandesPage } from './pages/gestion/DemandesPage';
import { DepartsPage } from './pages/gestion/DepartsPage';
import { EntretiensPage } from './pages/gestion/EntretiensPage';
import { MessagesPage } from './pages/gestion/MessagesPage';
import { StructurePage } from './pages/gestion/StructurePage';
import { AtelierResumePage } from './pages/atelier/AtelierResumePage';
import { ClientsAtelierPage } from './pages/atelier/ClientsAtelierPage';
import { CommandesAtelierPage } from './pages/atelier/CommandesAtelierPage';
import { RealisationsPage } from './pages/atelier/RealisationsPage';

/** Espaces de l'équipe ByGagoos et de l'atelier. */
export default function Gestion({ equipe }: { equipe: boolean }) {
  return (
    <Layout>
      <Routes>
        <Route path="/gestion-atelier" element={<AtelierResumePage />} />
        <Route path="/gestion-atelier/commandes" element={<CommandesAtelierPage />} />
        <Route path="/gestion-atelier/clients" element={<ClientsAtelierPage />} />
        <Route path="/gestion-atelier/devis" element={<MessagesPage devis />} />
        <Route path="/gestion-atelier/creations" element={<RealisationsPage />} />
        {equipe && (
          <>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/demandes" element={<DemandesPage />} />
            <Route path="/departs" element={<DepartsPage />} />
            <Route path="/messages" element={<MessagesPage />} />
            <Route path="/flottes" element={<FlottesAdminPage />} />
            <Route path="/flottes/:id" element={<StructurePage ressource="flottes" />} />
            <Route path="/coops" element={<CoopsAdminPage />} />
            <Route path="/coops/:id" element={<StructurePage ressource="coops" />} />
            <Route path="/chauffeurs" element={<ChauffeursPage />} />
            <Route path="/livreurs" element={<LivreursPage />} />
            <Route path="/vehicules" element={<VehiculesPage />} />
            <Route path="/entretiens" element={<EntretiensPage />} />
            <Route path="/commandes" element={<CommandesPage />} />
            <Route path="/courses" element={<CoursesPage />} />
            <Route path="/depenses" element={<DepensesPage />} />
            <Route path="/versements" element={<VersementsPage />} />
            <Route path="/abonnements" element={<AbonnementsPage />} />
            <Route path="/assistance" element={<AssistancePage />} />
            <Route path="/notifications" element={<NotificationsAdminPage />} />
            <Route path="/logs" element={<LogsPage />} />
            <Route path="/rapports" element={<RapportsPage />} />
            <Route path="/bilan" element={<BilanPage />} />
            <Route path="/parametres" element={<ParametresPage />} />
            <Route path="/utilisateurs" element={<UtilisateursPage />} />
          </>
        )}
        <Route path="*" element={<Navigate to={equipe ? '/dashboard' : '/gestion-atelier'} replace />} />
      </Routes>
    </Layout>
  );
}
