import type { ReactNode } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { AuraLogo } from './components/AuraLogo';
import { LoadingState } from './components/StateFeedback';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { PreferencesProvider } from './contexts/PreferencesContext';
import { AgentPage } from './pages/AgentPage';
import { BadgesPage } from './pages/BadgesPage';
import { BehavioralIntelligencePage } from './pages/BehavioralIntelligencePage';
import { DashboardPage } from './pages/DashboardPage';
import { HierarchyPage } from './pages/HierarchyPage';
import { LoginPage } from './pages/LoginPage';
import { PillDetailPage } from './pages/PillDetailPage';
import { PillQuizPage } from './pages/PillQuizPage';
import { PillsListPage } from './pages/PillsListPage';
import { PreferencesPage } from './pages/PreferencesPage';
import { ProfilePage } from './pages/ProfilePage';
import { ProtectionCenterPage } from './pages/ProtectionCenterPage';
import { RankingPage } from './pages/RankingPage';
import { RecoveryPage } from './pages/RecoveryPage';
import { RegisterPage } from './pages/RegisterPage';
import { RemindersPage } from './pages/RemindersPage';
import { SafetyBumpsPage } from './pages/SafetyBumpsPage';
import { SocialIntelligencePage } from './pages/SocialIntelligencePage';
import { SupportForumPage } from './pages/SupportForumPage';
import { ThreatIntelligencePage } from './pages/ThreatIntelligencePage';
import { ThreatRadarPage } from './pages/ThreatRadarPage';
import { WelcomePage } from './pages/WelcomePage';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ padding: '2rem', maxWidth: '500px', margin: '3rem auto' }}>
        <LoadingState label="Verificando sessão segura..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <AppShell>{children}</AppShell>;
}

function PublicOrProtectedProtectionRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ padding: '2rem', maxWidth: '500px', margin: '3rem auto' }}>
        <LoadingState label="Carregando orientações de proteção..." />
      </div>
    );
  }

  if (user) {
    return <AppShell>{children}</AppShell>;
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--aura-offwhite)' }}>
      <header
        style={{
          background: '#12112a',
          color: '#fff',
          padding: '0.9rem 1.25rem',
        }}
      >
        <div
          style={{
            maxWidth: '1120px',
            margin: '0 auto',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            flexWrap: 'wrap',
          }}
        >
          <div className="row" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
            <AuraLogo variant="full" size={28} alt="AURA" />
            <span style={{ fontSize: '0.92rem', color: '#ded9ff', fontWeight: 600 }}>
              Central de Proteção (Acesso público sem cadastro)
            </span>
          </div>
          <div className="row">
            <Link to="/" className="btn btn-secondary">
              Início
            </Link>
            <Link to="/login" className="btn btn-primary">
              Entrar / Criar avatar
            </Link>
          </div>
        </div>
      </header>
      <main style={{ maxWidth: '1120px', margin: '0 auto', padding: '1.75rem 1.25rem' }}>
        {children}
      </main>
    </div>
  );
}

function PublicOnlyRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ padding: '2rem', maxWidth: '500px', margin: '3rem auto' }}>
        <LoadingState label="Carregando AURA..." />
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <PreferencesProvider>
          <Routes>
            <Route
              path="/"
              element={
                <PublicOnlyRoute>
                  <WelcomePage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <LoginPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/register"
              element={
                <PublicOnlyRoute>
                  <RegisterPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/recovery"
              element={
                <PublicOnlyRoute>
                  <RecoveryPage />
                </PublicOnlyRoute>
              }
            />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/pills"
              element={
                <ProtectedRoute>
                  <PillsListPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/pills/:pillId"
              element={
                <ProtectedRoute>
                  <PillDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/pills/:pillId/quiz"
              element={
                <ProtectedRoute>
                  <PillQuizPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/hierarchy"
              element={
                <ProtectedRoute>
                  <HierarchyPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/badges"
              element={
                <ProtectedRoute>
                  <BadgesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/ranking"
              element={
                <ProtectedRoute>
                  <RankingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/agent"
              element={
                <ProtectedRoute>
                  <AgentPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/modules/behavioral-intelligence"
              element={
                <ProtectedRoute>
                  <BehavioralIntelligencePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/modules/social-intelligence"
              element={
                <ProtectedRoute>
                  <SocialIntelligencePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/modules/threat-intelligence"
              element={
                <ProtectedRoute>
                  <ThreatIntelligencePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/modules/safety-bumps"
              element={
                <ProtectedRoute>
                  <SafetyBumpsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/modules/reminders"
              element={
                <ProtectedRoute>
                  <RemindersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/modules/threat-radar"
              element={
                <ProtectedRoute>
                  <ThreatRadarPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/modules/support-forum"
              element={
                <ProtectedRoute>
                  <SupportForumPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/modules/protection-center"
              element={
                <PublicOrProtectedProtectionRoute>
                  <ProtectionCenterPage />
                </PublicOrProtectedProtectionRoute>
              }
            />
            <Route
              path="/protecao"
              element={
                <PublicOrProtectedProtectionRoute>
                  <ProtectionCenterPage />
                </PublicOrProtectedProtectionRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/preferences"
              element={
                <ProtectedRoute>
                  <PreferencesPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </PreferencesProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
export default App;
