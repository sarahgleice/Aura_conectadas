export type FontSizePreference = 'small' | 'medium' | 'large' | 'extra_large';
export type ContrastModePreference = 'normal' | 'high';
export type ThemeModePreference =
  | 'light'
  | 'dark'
  | 'high_contrast_light'
  | 'high_contrast_dark';
export type LineSpacingPreference = 'normal' | 'relaxed' | 'expanded';
export type LetterSpacingPreference = 'normal' | 'increased';
export type ParagraphSpacingPreference = 'normal' | 'relaxed' | 'expanded';

export interface UserPreferencesData {
  fontSize: FontSizePreference;
  contrastMode: ContrastModePreference;
  themeMode: ThemeModePreference;
  reducedMotion: boolean;
  lineSpacing: LineSpacingPreference;
  letterSpacing: LetterSpacingPreference;
  paragraphSpacing: ParagraphSpacingPreference;
  simplifiedLanguage: boolean;
  captionsEnabled: boolean;
  screenReaderOptimized: boolean;
  keyboardNavigation: boolean;
  enhancedFocus: boolean;
  hideFromRanking?: boolean;
  updatedAt: Date;
}

export type UpdateUserPreferencesInput = Partial<Omit<UserPreferencesData, 'updatedAt'>>;

export const DEFAULT_USER_PREFERENCES: Omit<UserPreferencesData, 'updatedAt'> = {
  fontSize: 'medium',
  contrastMode: 'normal',
  themeMode: 'light',
  reducedMotion: false,
  lineSpacing: 'normal',
  letterSpacing: 'normal',
  paragraphSpacing: 'normal',
  simplifiedLanguage: false,
  captionsEnabled: false,
  screenReaderOptimized: false,
  keyboardNavigation: false,
  enhancedFocus: false,
};
