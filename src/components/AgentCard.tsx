import { useEffect, useState } from 'react';
import { Activity, ArrowUpRight, Bot, ChevronRight, Cpu, Link2 } from 'lucide-react';
import openaiLogo from '../assets/openai.svg';
import claudeLogo from '../assets/claude.svg';
import opencodeLogo from '../assets/opencode.svg';
import bobArtwork from '../assets/bob-standing-BECrMjXJ.webp';
import antigravityLogo from '../assets/antigravity.svg';
import geminiLogo from '../assets/gemini-cli.png';
import type { AgentInfo } from '../types';
import {MonolithPulse} from './MonolithArtwork';

export const agentStatusLabels = {working: 'Working', ready: 'Ready for input', attention: 'Needs attention', running: 'Running'};
export function AgentLogo({agent}: {agent: AgentInfo}) {
  if (agent.provider === 'codex') return <img src={openaiLogo} alt="OpenAI"/>;
  if (agent.provider === 'claude') return <img src={claudeLogo} alt="Claude"/>;
  if (agent.provider === 'opencode') return <img src={opencodeLogo} alt="OpenCode"/>;
  if (agent.provider === 'bob') return <img className="bob-artwork" src={bobArtwork} alt="IBM Bob"/>;
  if (agent.provider === 'antigravity') return <img src={antigravityLogo} alt="Google Antigravity"/>;
  if (agent.provider === 'gemini') return <img src={geminiLogo} alt="Gemini CLI"/>;
  return <Bot size={28}/>;
}
function elapsed(now: number, startedAt: number) {
  const seconds = Math.max(0, Math.floor((now - startedAt) / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}
function AgentStatus({agent}: {agent: AgentInfo}) {
  return <div className="agent-status-row"><span className={`agent-status is-${agent.status}`} role="status"><i/>{agentStatusLabels[agent.status]}</span><span className={`agent-meter ${agent.status === 'working' ? 'is-working' : ''}`} aria-hidden="true">{Array.from({length:9}, (_,index) => <i key={index} style={{animationDelay:`${index * 85}ms`}}/>)}</span></div>;
}
interface Props {
  agent: AgentInfo | null;
  peers?: {id: string; agent: AgentInfo}[];
  project?: string; activeId?: string; motion?: boolean;
}
export default function AgentCard({agent, peers = [], project = '', activeId, motion = true}: Props) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!agent) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [agent?.startedAt]);
  if (!agent) return <div className="poster" aria-hidden="true"><div className="poster-top"><span>NO. 001 — XTERM</span><span>↗</span></div><div className="poster-main"><span>MAKE<br/>IT<br/>HAPPEN<span className="poster-period">.</span></span><div className="poster-orbit"/></div><MonolithPulse/><div className="poster-bottom"><span>LESS NOISE.<br/>MORE POSSIBILITIES.</span><div className="barcode"/></div><div className="poster-cross">+</div></div>;
  const dual = peers.length > 1;
  const working = dual ? peers.some(peer => peer.agent.status === 'working') : agent.status === 'working';
  return <div className={`agent-frame ${dual ? 'is-dual' : ''} ${motion ? '' : 'motion-off'}`}>
    <section className={`agent-card status-${working ? 'working' : agent.status} ${dual ? 'agent-card-dual' : ''}`} aria-label={dual ? 'Dual AI harness activity' : `${agent.name} harness activity`}>
    <div className="agent-work-scan" aria-hidden="true"/>
    <header className="agent-card-top"><span><i/> {dual ? 'DUAL AI' : 'HARNESS'}</span>{dual ? <Link2 size={14}/> : <ArrowUpRight size={14}/>}</header>
    {dual ? <>
      <div className="agent-project" title={project}><span>SHARED PROJECT</span><strong>{project.split(/[\\/]/).filter(Boolean).at(-1) || 'Workspace'}</strong></div>
      <div className="agent-team">{peers.map((peer, index) => <article className={`agent-peer ${peer.id === activeId ? 'is-focused' : ''}`} key={peer.id} aria-label={`${peer.agent.name} pane ${index + 1}`}>
        <div className="agent-peer-heading"><div className={`agent-avatar provider-${peer.agent.provider}`}><AgentLogo agent={peer.agent}/></div><div><span>PANE {String(index + 1).padStart(2,'0')}</span><h3 title={peer.agent.name}>{peer.agent.name}</h3></div><time>{elapsed(now, peer.agent.startedAt)}</time></div>
        <div className="agent-peer-model" title={peer.agent.model || 'Not reported'}><Cpu size={10}/><span>{peer.agent.model || 'Not reported'}</span></div>
        <AgentStatus agent={peer.agent}/>
      </article>)}</div>
      <footer><span><Link2 size={10}/>2 AGENTS / ONE PROJECT</span><span className="agent-dual-signal" aria-hidden="true"><i/><i/></span></footer>
    </> : <>
    <div className="agent-hero"><div className="agent-hero-art" aria-hidden="true"><span>+</span><i/><i/></div><div className="agent-identity"><div className={`agent-avatar provider-${agent.provider}`}><AgentLogo agent={agent}/></div><div><span>CONNECTED HARNESS</span><h3>{agent.name}</h3></div></div></div>
    <div className="agent-model"><div><Cpu size={11}/><span>LANGUAGE MODEL</span></div><strong title={agent.model ? agent.modelSource === 'reported' ? 'Model reported in this terminal' : 'Model specified in launch arguments' : 'This harness has not reported its model'}><span>{agent.model || 'Not reported'}</span><ChevronRight size={11}/></strong></div>
    <AgentStatus agent={agent}/>
    <footer><span><Activity size={10}/>{agent.activitySource === 'reported' ? 'LIVE AGENT SIGNAL' : agent.activitySource === 'terminal' ? 'TERMINAL ACTIVITY' : 'PROCESS CONNECTED'}</span><time>{elapsed(now, agent.startedAt)}</time></footer>
    </>}
    {dual && <svg className="agent-circuit" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M1 1H91L99 9V99H1Z" pathLength="400" vectorEffect="non-scaling-stroke"/></svg>}
  </section></div>;
}
