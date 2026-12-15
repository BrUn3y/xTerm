import {useEffect, useState} from 'react';
import {sharedProjectPanes} from './lib/shared-agents.mjs';
import type {Pane} from './types';

export function useSharedAgents(panes: Pane[], activeId: string) {
  const paths = JSON.stringify([...new Set(panes.filter(pane => pane.status === 'running' && pane.agent && !pane.ssh).map(pane => pane.cwd))].sort());
  const [resolved, setResolved] = useState<{paths: string; roots: Record<string, string>}>({paths: '', roots: {}});
  useEffect(() => {
    let alive = true;
    const directories: string[] = JSON.parse(paths);
    if (directories.length < 2 || !window.desktop) return;
    void Promise.all(directories.map(async directory => {
      const git = await window.desktop!.gitInfo(directory).catch(() => null);
      return [directory, git?.root || ''] as const;
    })).then(entries => { if (alive) setResolved({paths, roots: Object.fromEntries(entries)}); });
    return () => {alive = false;};
  }, [paths]);
  const roots = resolved.paths === paths ? resolved.roots : {};
  const peers = sharedProjectPanes(panes, activeId, roots);
  return {project: peers.length > 1 && peers.length === panes.length ? roots[peers[0].cwd] || peers[0].cwd : ''};
}
