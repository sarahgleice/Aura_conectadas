import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { AccessibilityPanel, AccessibilityTrigger } from './components/AccessibilityPanel';
import { AppShell } from './components/AppShell';
import { AuraIntro } from './components/AuraIntro';
import { AuraLoginTransition } from './components/AuraLoginTransition';
import { AuraLogo } from './components/AuraLogo';
import { LoadingState } from './components/StateFeedback';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { PreferencesProvider } from './contexts/PreferencesContext';
import { AgentPage } from './pages/AgentPage';
import { BadgesPage } from './pages/BadgesPage';
import { BehavioralIntelligencePage } from './pages/BehavioralIntelligencePage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { DashboardPage } from './pages/DashboardPage';
import { EducationAdminPage } from './pages/EducationAdminPage';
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
import { TrackDetailPage } from './pages/TrackDetailPage';
import { TracksHubPage } from './pages/TracksHubPage';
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
    <div className="public-page">
      <a className="skip-link" href="#main-content">
        Pular para o conteúdo principal
      </a>
      <header className="public-header">
        <div className="public-header-inner">
          <div className="row" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
            <AuraLogo variant="full" size={28} alt="AURA" />
            <span className="public-header-subtitle">
              Central de Proteção (Acesso público sem cadastro)
            </span>
          </div>
          <div className="row">
            <AccessibilityTrigger variant="header" />
            <Link to="/" className="btn btn-secondary">
              Início
            </Link>
            <Link to="/login" className="btn btn-primary">
              Entrar / Criar avatar
            </Link>
          </div>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="public-main">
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

function AppContentWithIntro() {
  const {
    loginTransitionPhase,
    registerLoginTransitionHost,
    markLoginTransitionCovered,
    markLoginTransitionRevealing,
    finishLoginTransition,
  } = useAuth();

  const [introPhase, setIntroPhase] = useState<'playing' | 'revealing' | 'done'>(() =>
    window.location.pathname === '/' ? 'playing' : 'done'
  );

  useEffect(() => registerLoginTransitionHost(), [registerLoginTransitionHost]);

  const handleRevealStart = useCallback(() => {
    setIntroPhase('revealing');
  }, []);

  const handleIntroComplete = useCallback(() => {
    setIntroPhase('done');
  }, []);

  const stageClassName = [
    'aura-app-stage',
    introPhase === 'playing' ? 'aura-app-stage--pre-reveal' : '',
    introPhase === 'revealing' ? 'aura-app-stage--revealing' : '',
    loginTransitionPhase === 'covered' ? 'aura-app-stage--login-hidden' : '',
    loginTransitionPhase === 'revealing' ? 'aura-app-stage--login-revealing' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <div
        className={stageClassName}
        aria-hidden={introPhase === 'playing' || loginTransitionPhase === 'covered' ? true : undefined}
      >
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
            path="/trilhas"
            element={
              <ProtectedRoute>
                <TracksHubPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/trilhas/cursos/:courseId"
            element={
              <ProtectedRoute>
                <CourseDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/trilhas/:trackIdOrSlug"
            element={
              <ProtectedRoute>
                <TrackDetailPage />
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
          <Route
            path="/admin/curadoria"
            element={
              <ProtectedRoute>
                <EducationAdminPage />
              </ProtectedRoute>
            }
          />
          <Route path="/lume" element={<Navigate to="/trilhas" replace />} />
          <Route path="/lume/tracks" element={<Navigate to="/trilhas" replace />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>

      {introPhase !== 'done' && (
        <AuraIntro onRevealStart={handleRevealStart} onComplete={handleIntroComplete} />
      )}
      {loginTransitionPhase !== 'idle' && (
        <AuraLoginTransition
          onBackdropCovered={markLoginTransitionCovered}
          onRevealStart={markLoginTransitionRevealing}
          onComplete={finishLoginTransition}
        />
      )}
      <AccessibilityPanel />
    </>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <PreferencesProvider>
          <AppContentWithIntro />
        </PreferencesProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
export default App;
