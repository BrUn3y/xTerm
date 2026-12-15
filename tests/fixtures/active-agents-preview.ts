import type {AgentInfo, Desktop, SshInfo} from '../../src/types';

const agents = new Set<(event: {id: string; agent: AgentInfo | null}) => void>();
const exits = new Set<(event: {id: string; exitCode: number}) => void>();
const ssh = new Set<(event: {id: string; ssh: SshInfo | null}) => void>();
const commands = new Set<(command: string) => void>();
const terminals = new Map<string, {id: string; pid: number}>();
let nextPid = 100;
const subscribe = <Event,>(listeners: Set<(event: Event) => void>) => (callback: (event: Event) => void) => {
  listeners.add(callback);
  return () => {listeners.delete(callback);};
};
const unsubscribe = () => () => {};
Object.assign(window, {agentsTest: {
  terminals: () => [...terminals.keys()],
  command: (command: string) => commands.forEach(callback => callback(command)),
  agent: (id: string, status: AgentInfo['status'] | null = 'running') => {
    const agent: AgentInfo | null = status === null ? null : {
      provider: 'codex', name: 'OpenAI', model: null, modelSource: null, status,
      activitySource: 'process', pid: terminals.get(id)!.pid, startedAt: Date.now(),
    };
    agents.forEach(callback => callback({id, agent}));
  },
  exit: (id: string) => exits.forEach(callback => callback({id, exitCode: 0})),
  ssh: (id: string, connected: boolean) => ssh.forEach(callback => callback({id, ssh: connected ? {
    pid: 999, target: 'remote', configuredHost: null, remoteHostname: null,
    user: null, port: 22, jumpHost: null, endpoint: null, transportEndpoint: null,
    configStatus: 'static', routing: 'direct', status: 'unknown', statusDetail: 'Test transport',
    startedAt: Date.now(), durationKind: 'observed-process',
  } : null})),
}});
window.desktop = {
  info: async () => ({home: '/home/test', cwd: '/projects/alpha', shell: '/bin/bash',
    platform: 'linux', hostname: 'preview', username: 'test', version: 'test', shells: ['/bin/bash']}),
  setAppearance: () => {}, setDiscordPresence: () => {}, onAgent: subscribe(agents), onExit: subscribe(exits),
  onSsh: subscribe(ssh), onCommand: subscribe(commands),
  onData: unsubscribe, onCwd: unsubscribe, onControl: unsubscribe,
  onEditor: unsubscribe, onFilesChanged: unsubscribe,
  createTerminal: async options => {
    const terminal = {...options, pid: nextPid++};
    terminals.set(options.id, terminal);
    return terminal;
  },
  closeTerminal: async id => {terminals.delete(id);},
  write: () => {}, respond: () => {}, resize: () => {},
  reportTerminalView: () => {}, droppedFilePaths: () => [],
  listFiles: async cwd => ({cwd, parent: '/projects', entries: [], total: 0}),
  gitInfo: async () => null, windowAction: () => {},
} as Desktop;

void import('../../src/main');
