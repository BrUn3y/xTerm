import type {AgentInfo, Pane} from '../types';
export function sharedProjectPanes(panes: Pane[], activeId: string, roots?: Record<string, string>): (Pane & {agent: AgentInfo})[];
