export type ThemeModeId = 'light' | 'dark' | 'high_contrast_light' | 'high_contrast_dark';

export interface ThemePaletteMeta {
  id: ThemeModeId;
  label: string;
  shortLabel: string;
  description: string;
  isDark: boolean;
  isHighContrast: boolean;
  colors: {
    canvasBg: string;
    surfaceBg: string;
    surfaceAltBg: string;
    text: string;
    textMuted: string;
    border: string;
    primaryBg: string;
    onPrimary: string;
    link: string;
    accentViolet: string;
    heroBg: string;
    heroText: string;
    successText: string;
    successBg: string;
    warningText: string;
    warningBg: string;
    dangerText: string;
    dangerBg: string;
    onDanger: string;
    infoText: string;
    infoBg: string;
    focusRing: string;
  };
}

export const THEME_MODES: readonly ThemePaletteMeta[] = [
  {
    id: 'light',
    label: 'Tema claro',
    shortLabel: 'Claro',
    description: 'Identidade AURA em superfícies claras com índigo e violeta suaves.',
    isDark: false,
    isHighContrast: false,
    colors: {
      canvasBg: '#f7f6fc',
      surfaceBg: '#ffffff',
      surfaceAltBg: '#f0eefb',
      text: '#181633',
      textMuted: '#4a476b',
      border: '#dcd8f2',
      primaryBg: '#6555d9',
      onPrimary: '#ffffff',
      link: '#4e3ec4',
      accentViolet: '#a18bff',
      heroBg: '#12112a',
      heroText: '#ffffff',
      successText: '#116948',
      successBg: '#e7f6ef',
      warningText: '#7d4900',
      warningBg: '#fff5e2',
      dangerText: '#a61d34',
      dangerBg: '#fdecef',
      onDanger: '#ffffff',
      infoText: '#2342b3',
      infoBg: '#eaf0ff',
      focusRing: '#6555d9',
    },
  },
  {
    id: 'dark',
    label: 'Tema escuro',
    shortLabel: 'Escuro',
    description: 'Fundo noturno índigo profundo confortável para leitura prolongada.',
    isDark: true,
    isHighContrast: false,
    colors: {
      canvasBg: '#0f0e1f',
      surfaceBg: '#18162e',
      surfaceAltBg: '#221f3f',
      text: '#f3f1ff',
      textMuted: '#c3bde8',
      border: '#3d386b',
      primaryBg: '#6555d9',
      onPrimary: '#ffffff',
      link: '#a18bff',
      accentViolet: '#a18bff',
      heroBg: '#151332',
      heroText: '#f7f5ff',
      successText: '#6ee7b7',
      successBg: '#103427',
      warningText: '#fcd34d',
      warningBg: '#36260b',
      dangerText: '#ff8fa3',
      dangerBg: '#3b1320',
      onDanger: '#ffffff',
      infoText: '#93c5fd',
      infoBg: '#162749',
      focusRing: '#a18bff',
    },
  },
  {
    id: 'high_contrast_light',
    label: 'Alto contraste claro',
    shortLabel: 'Contraste claro',
    description: 'Fundo branco nítido, texto escuro máximo e bordas de 2px bem definidas.',
    isDark: false,
    isHighContrast: true,
    colors: {
      canvasBg: '#ffffff',
      surfaceBg: '#ffffff',
      surfaceAltBg: '#f1effc',
      text: '#09071a',
      textMuted: '#26214a',
      border: '#1f1854',
      primaryBg: '#2b1c9c',
      onPrimary: '#ffffff',
      link: '#2b1c9c',
      accentViolet: '#5944db',
      heroBg: '#12112a',
      heroText: '#ffffff',
      successText: '#064e32',
      successBg: '#e6f9f0',
      warningText: '#5e3400',
      warningBg: '#fff4d6',
      dangerText: '#7f0b22',
      dangerBg: '#ffe8ec',
      onDanger: '#ffffff',
      infoText: '#0d2f8a',
      infoBg: '#e8efff',
      focusRing: '#0044cc',
    },
  },
  {
    id: 'high_contrast_dark',
    label: 'Alto contraste escuro',
    shortLabel: 'Contraste escuro',
    description: 'Fundo escuro profundo, texto branco puro e contornos luminosos evidentes.',
    isDark: true,
    isHighContrast: true,
    colors: {
      canvasBg: '#090814',
      surfaceBg: '#110f24',
      surfaceAltBg: '#1b1838',
      text: '#ffffff',
      textMuted: '#ece8ff',
      border: '#b8a6ff',
      primaryBg: '#c8baff',
      onPrimary: '#090814',
      link: '#d3c7ff',
      accentViolet: '#dfd6ff',
      heroBg: '#0d0b20',
      heroText: '#ffffff',
      successText: '#7ef2c0',
      successBg: '#0b2e21',
      warningText: '#ffe082',
      warningBg: '#332304',
      dangerText: '#ff99ac',
      dangerBg: '#380d18',
      onDanger: '#090814',
      infoText: '#a6c8ff',
      infoBg: '#102247',
      focusRing: '#ffd166',
    },
  },
] as const;

export function getThemeMeta(themeMode: ThemeModeId): ThemePaletteMeta {
  return THEME_MODES.find((t) => t.id === themeMode) ?? THEME_MODES[0];
}
