import { describe, expect, it } from 'vitest';
import { THEME_MODES } from '../styles/themePalette';
import accessibilityCss from '../styles/accessibility.css?raw';
import appCss from '../styles/app.css?raw';
import tokensCss from '../styles/tokens.css?raw';

const PAGE_SOURCES = import.meta.glob<string>('../pages/*.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
});

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = Number.parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const srgb = channel / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

describe('AURA Global Themes — Contraste WCAG e Ausência de Cores Hardcoded', () => {
  it('deve disponibilizar exatamente os quatro modos de tema distintos', () => {
    expect(THEME_MODES.map((t) => t.id)).toEqual([
      'light',
      'dark',
      'high_contrast_light',
      'high_contrast_dark',
    ]);

    const surfaceSet = new Set(THEME_MODES.map((t) => `${t.colors.canvasBg}-${t.colors.surfaceBg}`));
    expect(surfaceSet.size).toBe(4);
  });

  it('deve garantir contraste mínimo AA (>= 4.5:1) em todos os temas e reforçado (>= 7:1) em alto contraste', () => {
    for (const theme of THEME_MODES) {
      const minTextRatio = theme.isHighContrast ? 7 : 4.5;
      const c = theme.colors;

      expect(contrastRatio(c.text, c.surfaceBg), `${theme.id} text/surface`).toBeGreaterThanOrEqual(
        minTextRatio
      );
      expect(contrastRatio(c.text, c.canvasBg), `${theme.id} text/canvas`).toBeGreaterThanOrEqual(
        minTextRatio
      );
      expect(
        contrastRatio(c.text, c.surfaceAltBg),
        `${theme.id} text/surfaceAlt`
      ).toBeGreaterThanOrEqual(minTextRatio);
      expect(
        contrastRatio(c.textMuted, c.surfaceBg),
        `${theme.id} muted/surface`
      ).toBeGreaterThanOrEqual(minTextRatio);
      expect(
        contrastRatio(c.link, c.surfaceBg),
        `${theme.id} link/surface`
      ).toBeGreaterThanOrEqual(minTextRatio);
      expect(
        contrastRatio(c.onPrimary, c.primaryBg),
        `${theme.id} onPrimary/primaryBg`
      ).toBeGreaterThanOrEqual(minTextRatio);
      expect(
        contrastRatio(c.heroText, c.heroBg),
        `${theme.id} heroText/heroBg`
      ).toBeGreaterThanOrEqual(minTextRatio);

      // Estados semânticos
      expect(
        contrastRatio(c.successText, c.successBg),
        `${theme.id} success`
      ).toBeGreaterThanOrEqual(minTextRatio);
      expect(
        contrastRatio(c.warningText, c.warningBg),
        `${theme.id} warning`
      ).toBeGreaterThanOrEqual(minTextRatio);
      expect(
        contrastRatio(c.dangerText, c.dangerBg),
        `${theme.id} danger`
      ).toBeGreaterThanOrEqual(minTextRatio);
      expect(contrastRatio(c.infoText, c.infoBg), `${theme.id} info`).toBeGreaterThanOrEqual(
        minTextRatio
      );
      expect(
        contrastRatio(c.focusRing, c.surfaceBg),
        `${theme.id} focusRing`
      ).toBeGreaterThanOrEqual(3);
    }
  });

  it('não deve conter cores hexadecimais hardcoded nas páginas TSX', () => {
    const hexRegex = /#[0-9a-fA-F]{3,8}\b/;
    const entries = Object.entries(PAGE_SOURCES);
    expect(entries.length).toBeGreaterThan(15);

    for (const [filePath, content] of entries) {
      expect(hexRegex.test(content), `Hex hardcoded encontrado em ${filePath}`).toBe(false);
    }
  });

  it('deve manter grades fluidas sem overflow horizontal em zoom/ampliação e sem filtros de inversão global', () => {
    expect(appCss).toContain('overflow-x: clip');
    expect(appCss).toContain('minmax(min(100%, 280px), 1fr)');
    expect(appCss).toContain('min-height: 44px');
    expect(tokensCss + accessibilityCss + appCss).not.toMatch(/filter\s*:\s*invert\(/i);
  });
});
