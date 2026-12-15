import {Check, Moon, Sun} from 'lucide-react';
import type {Settings} from '../types';
import './ThemePicker.css';

const themes = [
  {id: 'original', name: 'Original', mark: 'xTerm_', number: '01', detail: 'Paper, carbon & orange.'},
  {id: 'monolith', name: 'Monolith', mark: 'M / 02', number: '02', detail: 'Precision in black & white.'},
  {id: 'b42', name: 'B42', mark: 'B42', number: '03', detail: 'Botanical shapes & soft color.'},
] as const;

export default function ThemePicker({value, onChange}: {value: Settings['visualTheme']; onChange(value: Settings['visualTheme']): void}) {
  return <div className="visual-theme-options" role="group" aria-label="Themes">
    {themes.map(theme => <button type="button" className={`visual-theme-option ${value === theme.id ? 'selected' : ''}`} key={theme.id} aria-label={`${theme.name} theme`} aria-pressed={value === theme.id} onClick={() => onChange(theme.id)}>
      <div className={`visual-theme-preview preview-${theme.id}`} aria-hidden="true">
        <div className="preview-toolbar"><span/><span/><span/><i/></div>
        <div className="preview-layout"><div className="preview-sidebar"><b>×_</b><i/><i/><i/><span/></div><div className="preview-terminal"><strong>{theme.mark}</strong><i/><i/><i/><span>_</span></div><div className="preview-dark"><i/><i/><i/></div></div>
        <span className="preview-index">{theme.number}</span>
      </div>
      <span className="visual-theme-name"><strong>{theme.name}</strong><span className="visual-theme-check">{value === theme.id && <Check size={12}/>}</span></span>
      <span className="visual-theme-detail">{theme.detail}</span>
      <span className="visual-theme-modes"><Sun size={9}/> LIGHT <span>/</span><Moon size={9}/> DARK</span>
    </button>)}
  </div>;
}
