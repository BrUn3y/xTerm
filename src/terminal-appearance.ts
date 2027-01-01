import {ansiColor, lightPanelColors} from './lib/terminal-colors.mjs';
import {terminalTheme} from './settings';
import type {Settings} from './types';
import type {Terminal} from '@xterm/xterm';

// Preserve foreground boundaries: OpenCode draws the model and provider in
// adjacent runs with different colors, including model names containing spaces.
export function terminalViewLines(terminal: Terminal): string[] {
  const buffer = terminal.buffer.active;
  const lines: string[] = [];
  let continuation = '';
  for (let row = terminal.rows - 1; row >= 0 && lines.length < 8; row--) {
    const line = buffer.getLine(buffer.baseY + row);
    if (!line || !line.translateToString(true).trim() && !continuation) continue;
    let text = '', previous = '';
    for (let col = 0; col < Math.min(line.length, terminal.cols); col++) {
      const cell = line.getCell(col);
      if (!cell || !cell.getWidth()) continue;
      const color = `${cell.getFgColorMode()}:${cell.getFgColor()}`;
      if (previous && color !== previous) text += '\t';
      text += cell.getChars() || ' ';
      previous = color;
    }
    // Split panes can wrap a model identifier across physical rows. Report
    // logical lines so the monitor does not mistake a prefix for the full model.
    text = (text + continuation).slice(0, 1000);
    continuation = '';
    if (line.isWrapped && row > 0) {continuation = text; continue;}
    if (text.trim()) lines.push(text.trimEnd());
  }
  // A centered OpenCode composer can sit above the last eight screen rows.
  return lines.reverse();
}

const names = ['black','red','green','yellow','blue','magenta','cyan','white','brightBlack','brightRed','brightGreen','brightYellow','brightBlue','brightMagenta','brightCyan','brightWhite'] as const;
const lightPanels = {original: '#e9eddf', monolith: '#e3e4e5', b42: '#f0e4ef'};

// Font block glyphs need not reach the cell edges in the DOM renderer. Paint
// their exact cell rectangles while retaining the original selectable text.
export function blockGlyphBackground(text: string) {
  if (!/^[ ▀▄█]+$/.test(text) || !/[▀▄█]/.test(text)) return null;
  const runs = [...text.matchAll(/█+|▀+|▄+/g)];
  return {
    image: runs.map(() => 'linear-gradient(currentColor, currentColor)').join(', '),
    size: runs.map(([run]) => `${100 * run.length / text.length}% ${run[0] === '█' ? 100 : 50}%`).join(', '),
    position: runs.map(match => `${text.length === match[0].length ? 0 : 100 * match.index / (text.length - match[0].length)}% ${match[0][0] === '▄' ? 'bottom' : 'top'}`).join(', '),
  };
}

// xterm's render event keeps buffer colors intact, including scrollback and dark-mode restoration.
export function adaptTerminalRows(root: HTMLElement, mode: Settings['theme'], start: number, end: number, visualTheme: Settings['visualTheme'] = 'original') {
  const rows = root.querySelector('.xterm-rows')?.children;
  if (!rows) return;
  const theme = terminalTheme({theme: mode, visualTheme});
  const palette = names.map(name => theme[name]);
  for (let row = start; row <= Math.min(end, rows.length - 1); row++) {
    for (const span of rows[row].querySelectorAll<HTMLElement>('span')) {
      span.classList.remove('xterm-adapted-bg', 'xterm-adapted-fg');
      span.style.removeProperty('--xterm-adapted-fg');
      const blocks = blockGlyphBackground(span.textContent || '');
      span.classList.toggle('xterm-block-glyphs', !!blocks);
      span.style.backgroundImage = blocks?.image || '';
      span.style.backgroundSize = blocks?.size || '';
      span.style.backgroundPosition = blocks?.position || '';
      if (mode !== 'light' || span.classList.contains('xterm-cursor') || span.classList.contains('xterm-decoration-top')) continue;
      const bgClass = Array.from(span.classList).find(value => /^xterm-bg-\d+$/.test(value));
      const fgClass = Array.from(span.classList).find(value => /^xterm-fg-\d+$/.test(value));
      const background = span.style.backgroundColor || (bgClass ? +bgClass.slice(9) === 257 ? theme.foreground : ansiColor(+bgClass.slice(9), palette, theme.background, theme.foreground) : null);
      if (!background) continue;
      const foreground = span.style.color || (fgClass ? ansiColor(+fgClass.slice(9), palette, theme.background, theme.foreground) : theme.foreground);
      const colors = lightPanelColors(background, foreground, lightPanels[visualTheme], theme.foreground);
      if (!colors) continue;
      span.classList.add('xterm-adapted-bg', 'xterm-adapted-fg');
      span.style.setProperty('--xterm-adapted-fg', colors.foreground);
    }
  }
}
