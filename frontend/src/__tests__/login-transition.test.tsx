import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { DEFAULT_PREFERENCES } from '../contexts/PreferencesContext';

function mockJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function makeDashboardPayload() {
  return {
    greeting: 'Olá, @clara.aura',
    profile: { id: 'u1', avatarName: 'clara.aura', createdAt: '2026-12-06T00:00:00.000Z' },
    preferences: { ...DEFAULT_PREFERENCES, updatedAt: '2026-12-06T12:00:00.000Z' },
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
      progressPercentToNext: 30,
      metrics: { pillsRead: 1, quizzesPassed: 0, categoriesExplored: 1, totalPoints: 10 },
      nextCriteriaBreakdown: [],
      competencyFeedback: 'Progresso contínuo.',
      levels: [],
      history: [],
    },
    progress: {
      points: 10,
      pillsRead: 1,
      totalPills: 10,
      quizzesPassed: 0,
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
  };
}

async function flushMicrotasks(rounds = 6) {
  for (let i = 0; i < rounds; i += 1) {
    await Promise.resolve();
  }
}

describe('AURA — Transição Pós-Login com Símbolo Oficial', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-aura-reduced-motion');
    document.body.style.overflow = '';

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
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('exibe exclusivamente o símbolo oficial após login bem-sucedido e revela o dashboard sem textos extras', async () => {
    window.history.pushState({}, '', '/login');

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/auth/me')) {
        return mockJsonResponse({ error: 'Unauthorized' }, 401);
      }
      if (url.includes('/auth/login')) {
        return mockJsonResponse({
          user: { id: 'u1', avatarName: 'clara.aura', createdAt: '2026-12-06T00:00:00.000Z' },
        });
      }
      if (url.includes('/users/me/preferences')) {
        return mockJsonResponse({
          preferences: { ...DEFAULT_PREFERENCES, updatedAt: '2026-12-06T12:00:00.000Z' },
        });
      }
      if (url.includes('/dashboard')) {
        return mockJsonResponse(makeDashboardPayload());
      }
      return mockJsonResponse({});
    });

    render(<App />);
    await act(async () => {
      await flushMicrotasks();
    });

    const avatarInput = screen.getByLabelText(/Nome de avatar/i);
    const passwordInput = screen.getByLabelText(/Senha/i);
    fireEvent.change(avatarInput, { target: { value: 'clara.aura' } });
    fireEvent.change(passwordInput, { target: { value: 'SenhaForte123' } });

    const submitBtn = screen.getByRole('button', { name: /^Entrar$/i });
    fireEvent.submit(submitBtn.closest('form')!);

    await act(async () => {
      await flushMicrotasks();
    });

    const overlay = screen.getByRole('status', { name: /Entrando na AURA/i });
    expect(overlay).toBeTruthy();
    expect(overlay.textContent?.trim()).toBe('');

    const images = overlay.querySelectorAll('image');
    expect(images.length).toBe(2);
    expect(images[0].getAttribute('href')).toContain('aura-symbol');
    expect(overlay.querySelector('.aura-login-transition__star-wink')).toBeTruthy();

    // Flush image decode fallback (80ms) so the timeline effect schedules its timers
    await act(async () => {
      vi.advanceTimersByTime(100);
      await flushMicrotasks();
    });

    // Advance past backdrop cover (380ms)
    await act(async () => {
      vi.advanceTimersByTime(420);
      await flushMicrotasks();
    });
    expect(window.location.pathname).toBe('/dashboard');

    // Advance through luminous wink & reveal (~2620ms total after ready)
    await act(async () => {
      vi.advanceTimersByTime(2300);
      await flushMicrotasks();
    });

    expect(screen.queryByRole('status', { name: /Entrando na AURA/i })).toBeNull();
    expect(document.body.style.overflow).toBe('');
  });

  it('não exibe a animação de entrada quando o login falha', async () => {
    window.history.pushState({}, '', '/login');

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/auth/me')) {
        return mockJsonResponse({ error: 'Unauthorized' }, 401);
      }
      if (url.includes('/auth/login')) {
        return mockJsonResponse({ message: 'Credenciais inválidas.' }, 401);
      }
      return mockJsonResponse({});
    });

    render(<App />);
    await act(async () => {
      await flushMicrotasks();
    });

    fireEvent.change(screen.getByLabelText(/Nome de avatar/i), {
      target: { value: 'clara.aura' },
    });
    fireEvent.change(screen.getByLabelText(/Senha/i), {
      target: { value: 'Errada123' },
    });

    const submitBtn = screen.getByRole('button', { name: /^Entrar$/i });
    fireEvent.submit(submitBtn.closest('form')!);

    await act(async () => {
      await flushMicrotasks();
    });

    expect(screen.queryByRole('status', { name: /Entrando na AURA/i })).toBeNull();
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Credenciais inválidas');
  });

  it('não executa a animação ao carregar ou atualizar diretamente páginas internas autenticadas', async () => {
    window.history.pushState({}, '', '/dashboard');

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/auth/me')) {
        return mockJsonResponse({
          user: { id: 'u1', avatarName: 'clara.aura', createdAt: '2026-12-06T00:00:00.000Z' },
        });
      }
      if (url.includes('/users/me/preferences')) {
        return mockJsonResponse({
          preferences: { ...DEFAULT_PREFERENCES, updatedAt: '2026-12-06T12:00:00.000Z' },
        });
      }
      if (url.includes('/dashboard')) {
        return mockJsonResponse(makeDashboardPayload());
      }
      return mockJsonResponse({});
    });

    render(<App />);
    await act(async () => {
      await flushMicrotasks();
    });

    expect(screen.queryByRole('status', { name: /Entrando na AURA/i })).toBeNull();
  });

  it('respeita prefers-reduced-motion concluindo a transição rapidamente sem movimento excessivo', async () => {
    window.history.pushState({}, '', '/login');

    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/auth/me')) {
        return mockJsonResponse({ error: 'Unauthorized' }, 401);
      }
      if (url.includes('/auth/login')) {
        return mockJsonResponse({
          user: { id: 'u1', avatarName: 'clara.aura', createdAt: '2026-12-06T00:00:00.000Z' },
        });
      }
      if (url.includes('/users/me/preferences')) {
        return mockJsonResponse({
          preferences: { ...DEFAULT_PREFERENCES, updatedAt: '2026-12-06T12:00:00.000Z' },
        });
      }
      if (url.includes('/dashboard')) {
        return mockJsonResponse(makeDashboardPayload());
      }
      return mockJsonResponse({});
    });

    render(<App />);
    await act(async () => {
      await flushMicrotasks();
    });

    fireEvent.change(screen.getByLabelText(/Nome de avatar/i), {
      target: { value: 'clara.aura' },
    });
    fireEvent.change(screen.getByLabelText(/Senha/i), {
      target: { value: 'SenhaForte123' },
    });

    const submitBtn = screen.getByRole('button', { name: /^Entrar$/i });
    fireEvent.submit(submitBtn.closest('form')!);

    await act(async () => {
      await flushMicrotasks();
    });

    const overlay = screen.getByRole('status', { name: /Entrando na AURA/i });
    expect(overlay.className).toContain('aura-login-transition--reduced');

    // Reduced motion completes within ~620ms (80ms fallback + 540ms timeline)
    await act(async () => {
      vi.advanceTimersByTime(100);
      await flushMicrotasks();
    });
    await act(async () => {
      vi.advanceTimersByTime(560);
      await flushMicrotasks();
    });

    expect(window.location.pathname).toBe('/dashboard');
    expect(screen.queryByRole('status', { name: /Entrando na AURA/i })).toBeNull();
  });
});
