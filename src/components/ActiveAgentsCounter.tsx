import {countRunningAgents} from '../lib/active-agents.mjs';
import type {Tab} from '../types';

export default function ActiveAgentsCounter({tabs}: {tabs: Tab[]}) {
  const count = countRunningAgents(tabs);
  if (!count) return null;
  return <span className="active-agents" role="status" aria-live="polite" aria-atomic="true" title="Running agents across all sessions and split panes">
    <i className="live-dot" aria-hidden="true"/>{count} {count === 1 ? 'agent' : 'agents'} running
  </span>;
}
