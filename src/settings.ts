import type { Settings } from './types';
export const fonts = [
  {name: 'JetBrains Mono', value: '"JetBrains Mono Variable", monospace', detail: 'Precise. Made for code.'},
  {name: 'IBM Plex Mono', value: '"IBM Plex Mono", monospace', detail: 'Industrial character.'},
  {name: 'Menlo', value: 'Menlo, Consolas, monospace', detail: 'The macOS classic.'},
  {name: 'SF Mono', value: '"SF Mono", Menlo, monospace', detail: 'Simple and familiar.'},
];
export const defaultSettings: Settings = {
  font: fonts[0].value, fontSize: 13, lineHeight: 1.65, cursor: 'block',
  theme: 'light', visualTheme: 'original', background: 'blueprint', showHidden: false, scrollback: 10000, motion: true,
  discordPresence: false,
};
export function loadSettings(): Settings {
  try {
    const saved = JSON.parse(localStorage.getItem('xterm.settings') || '{}');
    return {
      font: fonts.some(f => f.value === saved.font) ? saved.font : defaultSettings.font,
      fontSize: typeof saved.fontSize === 'number' ? Math.max(10, Math.min(24, saved.fontSize)) : defaultSettings.fontSize,
      lineHeight: [1.25, 1.45, 1.65, 1.85].includes(saved.lineHeight) ? saved.lineHeight : defaultSettings.lineHeight,
      cursor: ['block','bar','underline'].includes(saved.cursor) ? saved.cursor : defaultSettings.cursor,
      // Legacy themes only styled the terminal; start the unified appearance in light mode.
      theme: ['light','dark'].includes(saved.theme) ? saved.theme : defaultSettings.theme,
      visualTheme: ['original','monolith','b42'].includes(saved.visualTheme) ? saved.visualTheme : defaultSettings.visualTheme,
      background: ['blueprint','clean','contours'].includes(saved.background) ? saved.background : defaultSettings.background,
      showHidden: typeof saved.showHidden === 'boolean' ? saved.showHidden : false,
      scrollback: [1000,10000,50000].includes(saved.scrollback) ? saved.scrollback : 10000,
      motion: typeof saved.motion === 'boolean' ? saved.motion : true,
      discordPresence: saved.discordPresence === true,
    };
  } catch { return defaultSettings; }
}
export const themeColors = {
  dark: { background: '#20221f', foreground: '#d8dcd1', cursor: '#ff6537', selectionBackground: '#57634d88', black: '#42473e', red: '#ff836b', green: '#b5cd98', yellow: '#e3c983', blue: '#a3bcd0', magenta: '#c6a3c8', cyan: '#8ccbc1', white: '#d8dcd1', brightBlack: '#818977', brightRed: '#ffa58e', brightGreen: '#d3e7b9', brightYellow: '#f8df9c', brightBlue: '#c7dfec', brightMagenta: '#e4c3e5', brightCyan: '#aceade', brightWhite: '#f1f3eb' },
  light: { background: '#f3f2ed', foreground: '#353c32', cursor: '#ef572c', selectionBackground: '#c3c8b7', black: '#353c32', red: '#b83d2f', green: '#4f713c', yellow: '#8e6825', blue: '#35658a', magenta: '#83508b', cyan: '#28796e', white: '#6b7167', brightBlack: '#777e70', brightRed: '#cd503b', brightGreen: '#5e8348', brightYellow: '#a0792a', brightBlue: '#427ba7', brightMagenta: '#9c64a3', brightCyan: '#36998e', brightWhite: '#353c32' },
};
export const monolithColors = {
  light: {...themeColors.light, background: '#f4f4f3', foreground: '#1b1d20', cursor: '#17191c', selectionBackground: '#c9ccd1', black: '#232529', white: '#666a71', brightBlack: '#757980', brightWhite: '#15171a'},
  dark: {...themeColors.dark, background: '#131518', foreground: '#e2e4e8', cursor: '#f5f5f3', selectionBackground: '#51565e99', black: '#41454c', white: '#dce0e5', brightBlack: '#90969e', brightWhite: '#ffffff'},
};
export const b42Colors = {
  light: {...themeColors.light, background: '#fff8f2', foreground: '#3c263b', cursor: '#823e61', selectionBackground: '#e9c9dc', black: '#3c263b', green: '#346451', magenta: '#823e61', white: '#75546c', brightWhite: '#3c263b'},
  dark: {...themeColors.dark, background: '#221827', foreground: '#f7e8f0', cursor: '#ecadc9', selectionBackground: '#885d8277', black: '#4f3c50', green: '#a2d0b2', magenta: '#ecadc9', white: '#e4bed7', brightWhite: '#fff5fb'},
};
const visualPalettes = {original: themeColors, monolith: monolithColors, b42: b42Colors};
export const terminalTheme = (settings: Pick<Settings, 'theme' | 'visualTheme'>) =>
  visualPalettes[settings.visualTheme][settings.theme];
export const basename = (path: string) => path.split(/[\\/]/).filter(Boolean).pop() || '/';
export const shortPath = (path: string, home: string) => path === home ? '~' : path.startsWith(home + '/') ? '~' + path.slice(home.length) : path;
export const quoteShell = (value: string) => "'" + value.replace(/'/g, "'\\''") + "'";
export const formatSize = (size: number) => size < 1024 ? `${size} B` : size < 1024 ** 2 ? `${(size / 1024).toFixed(1)} KB` : `${(size / 1024 ** 2).toFixed(1)} MB`;
