export type FontSizePreference = 'small' | 'medium' | 'large' | 'extra_large';
export type ContrastModePreference = 'normal' | 'high';
export type LineSpacingPreference = 'normal' | 'relaxed' | 'expanded';
export type LetterSpacingPreference = 'normal' | 'increased';

export interface UserPreferencesData {
  fontSize: FontSizePreference;
  contrastMode: ContrastModePreference;
  reducedMotion: boolean;
  lineSpacing: LineSpacingPreference;
  letterSpacing: LetterSpacingPreference;
  simplifiedLanguage: boolean;
  captionsEnabled: boolean;
  screenReaderOptimized: boolean;
  keyboardNavigation: boolean;
  hideFromRanking?: boolean;
  updatedAt: Date;
}

export type UpdateUserPreferencesInput = Partial<Omit<UserPreferencesData, 'updatedAt'>>;

export const DEFAULT_USER_PREFERENCES: Omit<UserPreferencesData, 'updatedAt'> = {
  fontSize: 'medium',
  contrastMode: 'normal',
  reducedMotion: false,
  lineSpacing: 'normal',
  letterSpacing: 'normal',
  simplifiedLanguage: false,
  captionsEnabled: false,
  screenReaderOptimized: false,
  keyboardNavigation: false,
};
