// Call with the visible tab only. Never infer a project from a shared prefix.
export function sharedProjectPanes(panes, activeId, roots = {}) {
  const live = panes.filter(pane => pane.status === 'running' && pane.agent && !pane.ssh);
  const active = live.find(pane => pane.id === activeId);
  if (!active?.cwd) return [];
  const peers = live.filter(pane => pane.cwd === active.cwd ||
    Boolean(roots[active.cwd] && roots[active.cwd] === roots[pane.cwd]));
  return peers.length > 1 ? peers : [];
}
