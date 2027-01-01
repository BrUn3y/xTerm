import { useEffect, useState } from 'react';
import { Activity, ArrowUpRight, Bot, ChevronRight, Cpu, Folder, Link2, PanelsTopLeft, Server, SquareTerminal } from 'lucide-react';
import openaiLogo from '../assets/openai.svg';
import claudeLogo from '../assets/claude.svg';
import opencodeLogo from '../assets/opencode.svg';
import bobArtwork from '../assets/bob-standing-BECrMjXJ.webp';
import antigravityLogo from '../assets/antigravity.svg';
import geminiLogo from '../assets/gemini-cli.png';
import piLogo from '../assets/pi.svg';
import { basename } from '../settings';
import type { AgentInfo, Pane, PaneStatus, Settings } from '../types';
import {MonolithPulse} from './MonolithArtwork';
import {B42Poster} from './B42Artwork';

export const agentStatusLabels = {working: 'Working', ready: 'Ready for input', attention: 'Needs attention', running: 'Running'};
export function AgentLogo({agent}: {agent: AgentInfo}) {
  if (agent.provider === 'codex') return <img src={openaiLogo} alt="OpenAI"/>;
  if (agent.provider === 'claude') return <img src={claudeLogo} alt="Claude"/>;
  if (agent.provider === 'opencode') return <img src={opencodeLogo} alt="OpenCode"/>;
  if (agent.provider === 'bob') return <img className="bob-artwork" src={bobArtwork} alt="IBM Bob"/>;
  if (agent.provider === 'antigravity') return <img src={antigravityLogo} alt="Google Antigravity"/>;
  if (agent.provider === 'gemini') return <img src={geminiLogo} alt="Gemini CLI"/>;
  if (agent.provider === 'pi') return <img src={piLogo} alt="Pi"/>;
  return <Bot size={28}/>;
}
function elapsed(now: number, startedAt: number) {
  const seconds = Math.max(0, Math.floor((now - startedAt) / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}
function AgentStatus({agent}: {agent: AgentInfo}) {
  return <div className="agent-status-row"><span className={`agent-status is-${agent.status}`} role="status"><i/>{agentStatusLabels[agent.status]}</span><span className={`agent-meter ${agent.status === 'working' ? 'is-working' : ''}`} aria-hidden="true">{Array.from({length:9}, (_,index) => <i key={index} style={{animationDelay:`${index * 85}ms`}}/>)}</span></div>;
}
const paneStatusLabels: Record<PaneStatus, string> = {connecting: 'Connecting', running: 'Running', exited: 'Exited', error: 'Error'};

function PaneSummary({pane, agent, index, focused, now}: {pane: Pane; agent: AgentInfo | null; index: number; focused: boolean; now: number}) {
  const ssh = pane.status === 'running' ? pane.ssh : null;
  const kind = ssh ? 'SSH' : 'Terminal';
  const name = agent?.name || ssh?.target || (pane.shell ? basename(pane.shell) : kind);
  const model = agent?.model || 'Not reported';
  const status = ssh ? (ssh.status === 'connecting' ? 'Connecting' : 'Unknown') : paneStatusLabels[pane.status];
  return <article className={`agent-peer ${focused ? 'is-focused' : ''}`} aria-current={focused || undefined} aria-label={`${agent?.name || kind} pane ${index + 1}`}>
    <div className="agent-peer-heading">
      <div className={`agent-avatar${agent ? ` provider-${agent.provider}` : ''}`}>{agent ? <AgentLogo agent={agent}/> : ssh ? <Server/> : <SquareTerminal/>}</div>
      <div><span>PANE {String(index + 1).padStart(2,'0')}{!agent && ` / ${kind.toUpperCase()}`}</span><h3 title={agent || ssh ? name : pane.shell}>{name}</h3></div>
      {agent && <time>{elapsed(now, agent.startedAt)}</time>}
    </div>
    {agent ? <>
      <div className="agent-peer-detail" title={model}><Cpu size={10}/><span>{model}</span></div>
      <AgentStatus agent={agent}/>
    </> : <>
      <div className="agent-peer-detail" title={pane.cwd}><Folder size={10}/><span>{pane.cwd ? basename(pane.cwd) : 'Not reported'}</span></div>
      <div className="agent-status-row"><span className="agent-status" role="status" title={ssh?.statusDetail}><i/>{status}</span></div>
    </>}
  </article>;
}

interface Props {
  agent: AgentInfo | null;
  panes?: Pane[];
  project?: string; activeId?: string; motion?: boolean; visualTheme?: Settings['visualTheme'];
}
export default function AgentCard({agent, panes = [], project = '', activeId, motion = true, visualTheme}: Props) {
  const split = panes.length > 1;
  const summaries = split ? panes.map(pane => ({pane, agent: pane.status === 'running' && !pane.ssh ? pane.agent || null : null})) : [];
  const tracksElapsed = split ? summaries.some(summary => summary.agent) : Boolean(agent);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!tracksElapsed) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [tracksElapsed]);
  const motionClass = motion ? '' : ' motion-off';
  if (split) {
    const shared = Boolean(project) && summaries.every(summary => summary.agent);
    const multi = panes.length > 2;
    const working = summaries.filter(summary => summary.agent?.status === 'working').length;
    const highLoad = working >= 3;
    const frameMode = shared ? (multi ? ' is-shared' : ' is-dual') : '';
    const cardLabel = shared ? (multi ? 'Shared AI harness activity' : 'Dual AI harness activity') : 'Split pane activity';
    return <div className={`agent-frame is-split${multi ? ' is-multi' : ''}${frameMode}${motionClass}`} data-working-agents={working}>
      <section className={`agent-card agent-card-split${working ? ' status-working' : ''}`} aria-label={cardLabel}>
        <div className="agent-work-scan" aria-hidden="true"/>
        <header className="agent-card-top"><span><i/> {shared ? (multi ? `${panes.length} AI HARNESSES` : 'DUAL AI') : 'SPLIT VIEW'}</span>{shared ? <Link2 size={14}/> : <PanelsTopLeft size={14}/>}</header>
        {shared && <div className="agent-project" title={project}><span>SHARED PROJECT</span><strong>{basename(project)}</strong></div>}
        <div className="agent-team">{summaries.map(({pane, agent}, index) => <PaneSummary key={pane.id} pane={pane} agent={agent} index={index} focused={pane.id === activeId} now={now}/>)}</div>
        <footer>
          {shared ? <span><Link2 size={10}/>{panes.length} AGENTS / ONE PROJECT</span> : <span><PanelsTopLeft size={10}/>{panes.length} PANES</span>}
          {highLoad ? <span className="agent-power">{working} WORKING</span> : shared && <span className="agent-dual-signal" aria-hidden="true">{summaries.map(({pane}) => <i key={pane.id}/>)}</span>}
        </footer>
        {(shared || highLoad) && <svg className="agent-circuit" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M1 1H91L99 9V99H1Z" pathLength="400" vectorEffect="non-scaling-stroke"/></svg>}
      </section>
    </div>;
  }
  if (!agent && visualTheme === 'b42') return <B42Poster/>;
  if (!agent) return <div className="poster" aria-hidden="true"><div className="poster-top"><span>NO. 001 — XTERM</span><span>↗</span></div><div className="poster-main"><span>MAKE<br/>IT<br/>HAPPEN<span className="poster-period">.</span></span><div className="poster-orbit"/></div><MonolithPulse/><div className="poster-bottom"><span>LESS NOISE.<br/>MORE POSSIBILITIES.</span><div className="barcode"/></div><div className="poster-cross">+</div></div>;
  return <div className={`agent-frame${motionClass}`}>
    <section className={`agent-card status-${agent.status}`} aria-label={`${agent.name} harness activity`}>
    <div className="agent-work-scan" aria-hidden="true"/>
    <header className="agent-card-top"><span><i/> HARNESS</span><ArrowUpRight size={14}/></header>
    <div className="agent-hero"><div className="agent-hero-art" aria-hidden="true"><span>+</span><i/><i/></div><div className="agent-identity"><div className={`agent-avatar provider-${agent.provider}`}><AgentLogo agent={agent}/></div><div><span>CONNECTED HARNESS</span><h3>{agent.name}</h3></div></div></div>
    <div className="agent-model"><div><Cpu size={11}/><span>LANGUAGE MODEL</span></div><strong title={agent.model ? agent.modelSource === 'reported' ? 'Model reported in this terminal' : 'Model specified in launch arguments' : 'This harness has not reported its model'}><span>{agent.model || 'Not reported'}</span><ChevronRight size={11}/></strong></div>
    <AgentStatus agent={agent}/>
    <footer><span><Activity size={10}/>{agent.activitySource === 'reported' ? 'LIVE AGENT SIGNAL' : agent.activitySource === 'terminal' ? 'TERMINAL ACTIVITY' : 'PROCESS CONNECTED'}</span><time>{elapsed(now, agent.startedAt)}</time></footer>
  </section></div>;
}
