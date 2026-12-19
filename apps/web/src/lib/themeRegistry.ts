import { corporateB2bTheme } from '@autoweb/theme-corporate-b2b';
import type { ThemePack } from '@autoweb/theme-sdk';

const THEMES: Record<string, ThemePack> = {
  [corporateB2bTheme.id]: corporateB2bTheme,
};

export function getThemePack(themeId: string): ThemePack {
  return THEMES[themeId] ?? corporateB2bTheme;
}

export function listThemePacks(): ThemePack[] {
  return Object.values(THEMES);
}
