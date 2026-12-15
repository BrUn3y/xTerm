export function countRunningAgents(tabs) {
  return tabs.reduce((total, tab) => total + tab.panes.filter(pane =>
    pane.status === 'running' && pane.agent).length, 0);
}
