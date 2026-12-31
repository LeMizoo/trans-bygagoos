import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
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
import { Layout } from './components/common/Layout';
import { EtatServeur } from './components/common/EtatServeur';

function AppRoutes() {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500"></div></div>;
  if (!user) return <Routes><Route path="*" element={<LoginPage />} /></Routes>;
  return (
    <Layout>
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
        <Route path="*" element={<Navigate to="/dashboard" />} />
      </Routes>
    </Layout>
  );
}

function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <AppRoutes />
        <EtatServeur />
      </AuthProvider>
    </BrowserRouter>
  );
}
export default App;
