import {useId} from 'react';

export function MonolithPulse() {
  return <svg className="monolith-poster-motion" viewBox="0 0 200 150" fill="none" aria-hidden="true">
    <path className="monolith-grid" d="M0 30H200M0 60H200M0 90H200M0 120H200M25 0V150M55 0V150M85 0V150M115 0V150M145 0V150M175 0V150"/>
    <path className="monolith-wave" d="M0 95H28L33 85L39 110L47 64L54 116L62 82L68 95H101L113 70L125 95H200" pathLength="200"/>
    <g className="monolith-dial"><circle cx="143" cy="49" r="27"/><path d="M143 18V25M143 73V80M112 49H119M167 49H174M124 30L129 35M157 63L162 68"/></g>
    <g className="monolith-target"><path d="M93 10V24M86 17H100M79 3H86M79 3V10M107 3H100M107 3V10M79 31H86M79 31V24M107 31H100M107 31V24"/></g>
    <path className="monolith-signal-path" d="M3 134H67L82 119H184" pathLength="200"/>
  </svg>;
}

// Native vector artwork: precision plates, registration marks and circuit traces.
export default function MonolithArtwork() {
  const grid = useId();
  return <svg className="monolith-artwork" viewBox="0 0 560 460" fill="none" aria-hidden="true">
    <defs><pattern id={grid} width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0V16" fill="none" stroke="currentColor" strokeWidth=".4"/></pattern></defs>
    <rect className="monolith-grid-plane" x="190" y="20" width="300" height="376" fill={`url(#${grid})`}/>
    <path className="monolith-shadow-plate" d="M340 55H518L550 87V427H368L340 399Z"/>
    <path className="monolith-main-plate" d="M194 22H458L490 54V362L456 396H310L194 280Z"/>
    <g className="monolith-traces">
      <path d="M16 81H149L172 58H289M1 98H125L148 121H255L275 141H365M38 145H108L224 261V350L257 383H310"/>
      <path d="M366 24V66L403 103V184L425 206V325L395 355H336M382 24V61L419 98V175L441 197V334L405 370H338"/>
      <path d="M73 180L193 300V370L232 409H480M85 170L207 292V361L240 394H479"/>
      <path d="M213 41H295L310 56H351M220 57H281M458 230H479V317H458M464 240H473V304H464Z"/>
      <path d="M242 178H341V277H242ZM242 178L341 277M341 178L242 277"/>
      <circle cx="362" cy="91" r="19"/><circle cx="362" cy="91" r="5"/>
      <circle cx="462" cy="342" r="6"/><circle cx="462" cy="342" r="2"/>
      <circle cx="213" cy="42" r="4"/><circle cx="213" cy="42" r="1"/>
      <path d="M284 307a57 57 0 0 0 57 57M284 307a42 42 0 0 0 42 42"/>
    </g>
    <path className="monolith-signal-path" d="M16 81H149L172 58H289L310 79H347V192L375 220V342" pathLength="200"/>
    <g className="monolith-reticle"><path d="M248 210v-10h10M328 210v-10h-10M248 260v10h10M328 260v10h-10M280 235h16M288 227v16"/></g>
    <g className="monolith-solid">
      <path d="M162 108H315L334 127H181Z"/>
      <path d="M208 66H256V71H208ZM265 66H272V71H265ZM279 66H286V71H279Z"/>
      {Array.from({length: 16}, (_, i) => <rect key={i} x={367 + i * 4} y="139" width={i % 3 === 0 ? 2 : 1} height="30"/>)}
      {Array.from({length: 7}, (_, i) => <path key={i} d={`M${271+i*19} 286h9l-38 38h-9Z`}/>)}
      {[0,1,2].map(i => <path key={i} d={`M${95+i*35} 73v10m-5-5h10`}/>)}
      <path d="M495 383v-5h8v5ZM495 394v-5h8v5ZM495 405v-5h8v5Z"/>
      <circle cx="74" cy="146" r="2"/><circle cx="88" cy="146" r="2"/><circle cx="102" cy="146" r="2"/>
    </g>
    <text x="210" y="352" className="monolith-art-index">02</text>
    <text x="210" y="102" className="monolith-art-label">MONOLITH / SYSTEMS</text>
    <text x="352" y="422" className="monolith-art-label">FORM FOLLOWS FUNCTION</text>
    <path className="monolith-scan-line" d="M194 60H490"/>
  </svg>;
}
