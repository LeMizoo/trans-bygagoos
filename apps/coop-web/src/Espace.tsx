import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginPage } from './pages/public/LoginPage';
import { DashboardPage } from './pages/private/DashboardPage';
import { LivreursPage } from './pages/private/LivreursPage';
import { VehiculesPage } from './pages/private/VehiculesPage';
import { CommandesPage } from './pages/CommandesPage';
import { DepensesPage } from './pages/DepensesPage';
import { VersementsPage } from './pages/VersementsPage';
import { RapportsPage } from './pages/RapportsPage';
import { ParametresPage } from './pages/ParametresPage';
import { BilanPage } from './pages/BilanPage';
import { AssistancePage } from './pages/AssistancePage';
import { Layout, type PageMenu } from './components/common/Layout';

export interface PageEnPlus extends PageMenu { element: React.ReactNode }

function Ecrans({ pages }: { pages: PageEnPlus[] }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500"></div></div>;
  if (!user) return <Routes><Route path="*" element={<LoginPage />} /></Routes>;
  return (
    <Layout pages={pages}>
      <Routes>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/livreurs" element={<LivreursPage />} />
        <Route path="/vehicules" element={<VehiculesPage />} />
        <Route path="/commandes" element={<CommandesPage />} />
        <Route path="/depenses" element={<DepensesPage />} />
        <Route path="/versements" element={<VersementsPage />} />
        <Route path="/rapports" element={<RapportsPage />} />
        <Route path="/bilan" element={<BilanPage />} />
        <Route path="/assistance" element={<AssistancePage />} />
        <Route path="/parametres" element={<ParametresPage />} />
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
