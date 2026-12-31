import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginPage } from './pages/public/LoginPage';
import { DashboardPage } from './pages/private/DashboardPage';
import { ChauffeursPage } from './pages/private/ChauffeursPage';
import { CoursesPage } from './pages/CoursesPage';
import { DepensesPage } from './pages/DepensesPage';
import { VersementsPage } from './pages/VersementsPage';
import { BilanPage } from './pages/BilanPage';
import { RapportsPage } from './pages/RapportsPage';
import { ParametresPage } from './pages/ParametresPage';
import { MotosPage } from './pages/MotosPage';
import { AssistancePage } from './pages/AssistancePage';
import { Layout, type PageMenu } from './components/common/Layout';

export interface PageEnPlus extends PageMenu { element: React.ReactNode }

function Ecrans({ pages }: { pages: PageEnPlus[] }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div></div>;
  if (!user) return <Routes><Route path="*" element={<LoginPage />} /></Routes>;
  return (
    <Layout pages={pages}>
      <Routes>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/chauffeurs" element={<ChauffeursPage />} />
        <Route path="/courses" element={<CoursesPage />} />
        <Route path="/depenses" element={<DepensesPage />} />
        <Route path="/versements" element={<VersementsPage />} />
        <Route path="/bilan" element={<BilanPage />} />
        <Route path="/rapports" element={<RapportsPage />} />
        <Route path="/assistance" element={<AssistancePage />} />
        <Route path="/parametres" element={<ParametresPage />} />
        <Route path="/vehicules" element={<MotosPage />} />
        {pages.map((p) => <Route key={p.path} path={p.path} element={p.element} />)}
        <Route path="*" element={<Navigate to="/dashboard" />} />
      </Routes>
    </Layout>
  );
}

/** Espace du gérant. Le site principal l'affiche en y ajoutant ses propres pages. */
export function Espace({ pages = [] }: { pages?: PageEnPlus[] }) {
  return (
    <AuthProvider>
      <Ecrans pages={pages} />
    </AuthProvider>
  );
}
