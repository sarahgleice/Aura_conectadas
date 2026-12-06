import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AccessibilityPanel, AccessibilityTrigger } from '../components/AccessibilityPanel';
import { AppShell } from '../components/AppShell';
import { AuthProvider } from '../contexts/AuthContext';
import {
  DEFAULT_PREFERENCES,
  PREFERENCES_STORAGE_KEY,
  PreferencesProvider,
} from '../contexts/PreferencesContext';
import { DashboardPage } from '../pages/DashboardPage';
import { LoginPage } from '../pages/LoginPage';
import { PreferencesPage } from '../pages/PreferencesPage';
import { ProtectionCenterPage } from '../pages/ProtectionCenterPage';
import { SocialIntelligencePage } from '../pages/SocialIntelligencePage';
import { WelcomePage } from '../pages/WelcomePage';
import type { UserPreferences } from '../types/aura';

function makePreferences(overrides: Partial<UserPreferences> = {}): UserPreferences {
  return {
    ...DEFAULT_PREFERENCES,
    updatedAt: '2026-12-06T12:00:00.000Z',
    ...overrides,
  };
}

function mockJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function renderWithProviders(ui: React.ReactNode, initialEntries: string[] = ['/']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <PreferencesProvider>
          {ui}
          <AccessibilityPanel />
        </PreferencesProvider>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('AURA — Sistema Global de Temas e Acessibilidade (Frontend)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-aura-theme');
    document.documentElement.removeAttribute('data-aura-contrast');
    document.documentElement.removeAttribute('data-aura-font-size');
    document.documentElement.removeAttribute('data-aura-line-spacing');
    document.documentElement.removeAttribute('data-aura-letter-spacing');
    document.documentElement.removeAttribute('data-aura-paragraph-spacing');
    document.documentElement.removeAttribute('data-aura-reduced-motion');
    document.documentElement.removeAttribute('data-aura-keyboard-nav');
    document.documentElement.removeAttribute('data-aura-enhanced-focus');

    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('permite visitante alternar entre os 4 temas, ajustar fonte, espaçamento, foco, redução de movimento e restaurar padrões', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      if (String(input).includes('/auth/me')) {
        return mockJsonResponse({ error: 'Unauthorized', message: 'Sem sessão' }, 401);
      }
      return mockJsonResponse({});
    });

    renderWithProviders(<WelcomePage />);

    // Skip-link presente na página inicial pública
    const skipLink = screen.getByRole('link', { name: /Pular para o conteúdo principal/i });
    expect(skipLink.getAttribute('href')).toBe('#main-content');

    // Abre painel global de acessibilidade pelo botão do cabeçalho
    const trigger = screen.getByRole('button', { name: /Aparência e Acessibilidade/i });
    await user.click(trigger);

    const dialog = await screen.findByRole('dialog', { name: /Aparência e Acessibilidade/i });
    expect(dialog).toBeTruthy();

    // 1. Alternância entre os 4 temas
    await user.click(screen.getByRole('radio', { name: /Tema escuro/i }));
    expect(document.documentElement.getAttribute('data-aura-theme')).toBe('dark');
    expect(document.documentElement.getAttribute('data-aura-contrast')).toBe('normal');

    await user.click(screen.getByRole('radio', { name: /Alto contraste claro/i }));
    expect(document.documentElement.getAttribute('data-aura-theme')).toBe('high_contrast_light');
    expect(document.documentElement.getAttribute('data-aura-contrast')).toBe('high');

    await user.click(screen.getByRole('radio', { name: /Alto contraste escuro/i }));
    expect(document.documentElement.getAttribute('data-aura-theme')).toBe('high_contrast_dark');
    expect(document.documentElement.getAttribute('data-aura-contrast')).toBe('high');

    // 7. Aumento e redução de fonte
    await user.click(screen.getByRole('button', { name: /Aumentar tamanho do texto/i }));
    expect(document.documentElement.getAttribute('data-aura-font-size')).toBe('large');
    await user.click(screen.getByRole('button', { name: /Aumentar tamanho do texto/i }));
    expect(document.documentElement.getAttribute('data-aura-font-size')).toBe('extra_large');
    await user.click(screen.getByRole('button', { name: /Diminuir tamanho do texto/i }));
    expect(document.documentElement.getAttribute('data-aura-font-size')).toBe('large');

    // 8. Espaçamento (linhas, letras, parágrafos)
    await user.click(screen.getAllByRole('button', { name: 'Ampliado' })[0]!);
    expect(document.documentElement.getAttribute('data-aura-line-spacing')).toBe('expanded');
    await user.click(screen.getByRole('button', { name: 'Aumentado' }));
    expect(document.documentElement.getAttribute('data-aura-letter-spacing')).toBe('increased');
    await user.click(screen.getAllByRole('button', { name: 'Confortável' })[1]!);
    expect(document.documentElement.getAttribute('data-aura-paragraph-spacing')).toBe('relaxed');

    // 9, 10, 11. Redução de movimento, navegação por teclado e destaque de foco
    await user.click(screen.getByLabelText(/Redução de animações/i));
    expect(document.documentElement.getAttribute('data-aura-reduced-motion')).toBe('true');

    await user.click(screen.getByLabelText(/Navegação por teclado/i));
    expect(document.documentElement.getAttribute('data-aura-keyboard-nav')).toBe('true');

    await user.click(screen.getByLabelText(/Destaque reforçado de foco/i));
    expect(document.documentElement.getAttribute('data-aura-enhanced-focus')).toBe('true');

    // 5. Persistência local no navegador para visitante
    const saved = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
    expect(saved).toBeTruthy();
    expect(saved).toContain('high_contrast_dark');

    // 16. Restauração das configurações padrão
    await user.click(screen.getByRole('button', { name: /Restaurar padrões/i }));
    expect(document.documentElement.getAttribute('data-aura-theme')).toBe('light');
    expect(document.documentElement.getAttribute('data-aura-font-size')).toBe('medium');
    expect(document.documentElement.getAttribute('data-aura-enhanced-focus')).toBe('false');

    // 10. Escape fecha o painel
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });

  it('respeita preferência do sistema prefers-reduced-motion para visitantes sem escolha prévia', async () => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query.includes('prefers-reduced-motion'),
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      mockJsonResponse({ error: 'Unauthorized' }, 401)
    );

    renderWithProviders(<WelcomePage />);

    await waitFor(() => {
      expect(document.documentElement.getAttribute('data-aura-reduced-motion')).toBe('true');
    });
  });

  it('carrega preferências do backend no login, sincroniza alterações e restaura via API', async () => {
    const user = userEvent.setup();
    let serverPrefs = makePreferences({
      themeMode: 'dark',
      contrastMode: 'normal',
      fontSize: 'large',
      enhancedFocus: true,
    });

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes('/auth/me')) {
        return mockJsonResponse({
          user: { id: 'u1', avatarName: 'clara.aura', createdAt: '2026-12-06T00:00:00.000Z' },
        });
      }
      if (url.includes('/users/me/preferences/reset') && init?.method === 'POST') {
        serverPrefs = makePreferences();
        return mockJsonResponse({ preferences: serverPrefs });
      }
      if (url.includes('/users/me/preferences') && init?.method === 'PATCH') {
        const body = JSON.parse(String(init.body)) as Partial<UserPreferences>;
        serverPrefs = { ...serverPrefs, ...body, updatedAt: new Date().toISOString() };
        return mockJsonResponse({ preferences: serverPrefs });
      }
      if (url.includes('/users/me/preferences')) {
        return mockJsonResponse({ preferences: serverPrefs });
      }
      return mockJsonResponse({});
    });

    renderWithProviders(
      <AppShell>
        <PreferencesPage />
      </AppShell>
    );

    // Carregamento das preferências salvas do backend no login
    await waitFor(() => {
      expect(document.documentElement.getAttribute('data-aura-theme')).toBe('dark');
      expect(document.documentElement.getAttribute('data-aura-font-size')).toBe('large');
      expect(document.documentElement.getAttribute('data-aura-enhanced-focus')).toBe('true');
    });

    // Alteração na página de Preferências sincroniza com backend (PATCH)
    await user.click(screen.getByRole('radio', { name: /Alto contraste claro/i }));
    await waitFor(() => {
      expect(document.documentElement.getAttribute('data-aura-theme')).toBe('high_contrast_light');
      expect(
        fetchMock.mock.calls.some(
          ([u, opts]) => String(u).includes('/users/me/preferences') && opts?.method === 'PATCH'
        )
      ).toBe(true);
    });

    // Restauração no backend (POST /reset)
    await user.click(screen.getByRole('button', { name: /Restaurar padrões/i }));
    await waitFor(() => {
      expect(document.documentElement.getAttribute('data-aura-theme')).toBe('light');
      expect(
        fetchMock.mock.calls.some(
          ([u, opts]) =>
            String(u).includes('/users/me/preferences/reset') && opts?.method === 'POST'
        )
      ).toBe(true);
    });
  });

  it('sincroniza preferências locais de visitante apenas quando a nova conta ainda está no padrão', async () => {
    window.localStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({
        visitorCustomized: true,
        preferences: makePreferences({
          themeMode: 'high_contrast_dark',
          contrastMode: 'high',
          paragraphSpacing: 'expanded',
        }),
      })
    );

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes('/auth/me')) {
        return mockJsonResponse({
          user: { id: 'u2', avatarName: 'nova.conta', createdAt: '2026-12-06T00:00:00.000Z' },
        });
      }
      if (url.includes('/users/me/preferences') && init?.method === 'PATCH') {
        const patch = JSON.parse(String(init.body)) as Partial<UserPreferences>;
        return mockJsonResponse({ preferences: makePreferences(patch) });
      }
      if (url.includes('/users/me/preferences')) {
        return mockJsonResponse({ preferences: makePreferences() });
      }
      return mockJsonResponse({});
    });

    renderWithProviders(<AccessibilityTrigger />);

    await waitFor(() => {
      expect(document.documentElement.getAttribute('data-aura-theme')).toBe('high_contrast_dark');
      expect(document.documentElement.getAttribute('data-aura-paragraph-spacing')).toBe('expanded');
      expect(
        fetchMock.mock.calls.some(
          ([u, opts]) => String(u).includes('/users/me/preferences') && opts?.method === 'PATCH'
        )
      ).toBe(true);
    });
  });

  it('aplica tema globalmente em rotas públicas e privadas e mantém formulários, alertas e barras de progresso acessíveis', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({
        visitorCustomized: true,
        preferences: makePreferences({ themeMode: 'dark', contrastMode: 'normal' }),
      })
    );

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/auth/me')) {
        return mockJsonResponse({
          user: { id: 'u3', avatarName: 'ana.dash', createdAt: '2026-12-06T00:00:00.000Z' },
        });
      }
      if (url.includes('/auth/login')) {
        return mockJsonResponse({ message: 'Credenciais inválidas.' }, 401);
      }
      if (url.includes('/users/me/preferences')) {
        return mockJsonResponse({
          preferences: makePreferences({ themeMode: 'dark', contrastMode: 'normal' }),
        });
      }
      if (url.includes('/dashboard')) {
        return mockJsonResponse({
          greeting: 'Olá, @ana.dash',
          profile: { id: 'u3', avatarName: 'ana.dash', createdAt: '2026-12-06T00:00:00.000Z' },
          preferences: makePreferences({ themeMode: 'dark', contrastMode: 'normal' }),
          hierarchy: {
            currentLevel: {
              code: 'exploradora',
              order: 1,
              title: 'Exploradora',
              description: 'Início',
              criteriaSummary: '0/3',
              competencies: [],
              minPillsRead: 0,
              minQuizzesPassed: 0,
              minCategoriesExplored: 0,
            },
            nextLevel: null,
            progressPercentToNext: 45,
            metrics: { pillsRead: 1, quizzesPassed: 1, categoriesExplored: 1, totalPoints: 20 },
            nextCriteriaBreakdown: [],
            competencyFeedback: 'Progresso contínuo.',
            levels: [],
            history: [],
          },
          progress: {
            points: 20,
            pillsRead: 1,
            totalPills: 10,
            quizzesPassed: 1,
            categoriesExplored: 1,
            totalCategories: 10,
            earnedBadges: 0,
            totalBadges: 30,
          },
          recentBadges: [],
          recommendedPills: [],
          recentHistory: [],
          alerts: [],
          moduleStatusLegend: {},
          modules: [],
        });
      }
      if (url.includes('/social/overview')) {
        return mockJsonResponse({
          privacyNotice: 'Privacidade garantida.',
          sampleStatus: {
            totalParticipantsCount: 10,
            minimumCohortForBehavioralStats: 5,
            hasMinimumSample: true,
            includesDemoBaseline: false,
            sampleNotice: 'Amostra agregada.',
          },
          mostConsultedCategories: [
            {
              category: 'seguranca_digital',
              label: 'Segurança Digital',
              readsCount: 8,
              quizPassRatePercent: 80,
              isDemoBaseline: false,
            },
          ],
          recurrentThemes: [],
          threatCategoryTrends: [],
          behavioralAggregatePatterns: [
            { patternCode: 'manipulacao', label: 'Manipulação', percentage: 60, isDemo: false },
          ],
          frequentQuestions: [],
          recommendedExistingPills: [],
          suggestedNewPills: [],
        });
      }
      if (url.includes('/knowledge/protection-center')) {
        return mockJsonResponse({
          emergencyDisclaimer: 'Em emergência ligue 190.',
          officialChannels: [],
          guides: [],
        });
      }
      return mockJsonResponse({});
    });

    // 1. Login: labels associadas, erro anunciado com role="alert" e aria-invalid
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/dashboard"
          element={
            <AppShell>
              <DashboardPage />
            </AppShell>
          }
        />
        <Route
          path="/social"
          element={
            <AppShell>
              <SocialIntelligencePage />
            </AppShell>
          }
        />
        <Route path="/protecao" element={<ProtectionCenterPage />} />
      </Routes>,
      ['/login']
    );

    const avatarInput = screen.getByLabelText(/Nome de avatar/i);
    const passwordInput = screen.getByLabelText(/Senha/i);
    await user.type(avatarInput, 'teste.aura');
    await user.type(passwordInput, 'Senha1234');
    await user.click(screen.getByRole('button', { name: /^Entrar$/i }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Credenciais inválidas');
    expect(avatarInput.getAttribute('aria-invalid')).toBe('true');

    // 2. SocialIntelligencePage: barras de progresso/gráficos possuem role="progressbar" e tema escuro ativo
    cleanup();
    renderWithProviders(<SocialIntelligencePage />);
    const progressBars = await screen.findAllByRole('progressbar');
    expect(progressBars.length).toBeGreaterThanOrEqual(2);
    expect(document.documentElement.getAttribute('data-aura-theme')).toBe('dark');

    // 3. DashboardPage: role="progressbar" e aplicação global
    cleanup();
    renderWithProviders(
      <AppShell>
        <DashboardPage />
      </AppShell>
    );
    const dashBar = await screen.findByRole('progressbar', { name: /Progresso da hierarquia/i });
    expect(dashBar.getAttribute('aria-valuenow')).toBe('45');
  });

  it('mantém a interface funcional quando a API de preferências falha no carregamento ou na atualização', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({
        visitorCustomized: false,
        preferences: makePreferences({ themeMode: 'dark', contrastMode: 'normal' }),
      })
    );

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes('/auth/me')) {
        return mockJsonResponse({
          user: { id: 'u4', avatarName: 'resiliente', createdAt: '2026-12-06T00:00:00.000Z' },
        });
      }
      if (url.includes('/users/me/preferences') && init?.method === 'PATCH') {
        return mockJsonResponse({ message: 'Serviço temporariamente indisponível.' }, 503);
      }
      if (url.includes('/users/me/preferences')) {
        return mockJsonResponse({ message: 'Erro interno simulado.' }, 500);
      }
      return mockJsonResponse({});
    });

    renderWithProviders(<AccessibilityTrigger />);

    // Mesmo com 500 no GET inicial, mantém preferência local e permite abrir o painel
    await waitFor(() => {
      expect(document.documentElement.getAttribute('data-aura-theme')).toBe('dark');
    });

    await user.click(screen.getByRole('button', { name: /Aparência e Acessibilidade/i }));
    await user.click(screen.getByRole('radio', { name: /Alto contraste claro/i }));

    // Exibe alerta acessível no painel sem quebrar a tela
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Serviço temporariamente indisponível');
  });
});
