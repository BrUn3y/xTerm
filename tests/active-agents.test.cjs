const {test} = require('node:test');
const assert = require('node:assert/strict');
const {renderToStaticMarkup} = require('react-dom/server');
const {createElement} = require('react');

const agent = {provider: 'codex', name: 'OpenAI', model: null, modelSource: null,
  status: 'running', activitySource: 'process', pid: 42, startedAt: 1};
const pane = (id, update = {}) => ({id, cwd: '/project', shell: '/bin/bash', status: 'running', agent, ...update});
const tab = (id, panes) => ({id, panes, activePane: panes[0]?.id || ''});

test('counts running agents across every tab, project and split, not only focused sessions', async () => {
  const {countRunningAgents} = await import('../src/lib/active-agents.mjs');
  assert.equal(countRunningAgents([]), 0);
  assert.equal(countRunningAgents([tab('empty', [])]), 0);
  const tabs = [tab('visible', [pane('one'), pane('two')]),
    tab('hidden', [pane('three', {cwd: '/other-project'}), pane('shell', {agent: null})])];
  assert.equal(countRunningAgents(tabs), 3, 'Same-provider sessions are separate agents');
  tabs[0].activePane = 'two';
  assert.equal(countRunningAgents([...tabs].reverse()), 3, 'Focus and tab order do not affect the total');
});

test('excludes plain shells and SSH transports, and stale agents in non-running sessions', async () => {
  const {countRunningAgents} = await import('../src/lib/active-agents.mjs');
  const panes = [pane('live'), pane('shell', {agent: null}), pane('unknown', {agent: undefined}),
    pane('ssh', {ssh: {target: 'remote'}, agent: null}), ...['connecting', 'exited', 'error'].map(status => pane(status, {status}))];
  assert.equal(countRunningAgents([tab('mixed', panes)]), 1);
  assert.equal(countRunningAgents([tab('stopped', panes.slice(1))]), 0);
});

test('includes explicitly reported agents in SSH sessions without treating SSH itself as an agent', async () => {
  const {countRunningAgents} = await import('../src/lib/active-agents.mjs');
  const ssh = {target: 'remote'};
  assert.equal(countRunningAgents([tab('remote', [pane('ssh-shell', {ssh, agent: null}),
    pane('ssh-agent', {ssh, agent: {...agent, provider: 'custom', activitySource: 'reported', pid: null}})])]), 1);
});

test('counts live harness processes, including ready and attention states, not only working ones', async () => {
  const {countRunningAgents} = await import('../src/lib/active-agents.mjs');
  const panes = ['running', 'working', 'ready', 'attention'].map(status => pane(status, {agent: {...agent, status}}));
  assert.equal(countRunningAgents([tab('live', panes)]), 4);
  panes[0].agent = null;
  assert.equal(countRunningAgents([tab('stopped-agent', panes)]), 3);
  assert.equal(countRunningAgents([tab('closed-pane', panes.slice(2))]), 2);
  assert.equal(countRunningAgents([]), 0);
});

test('counter hides at zero and renders an accessible singular or plural running total', async () => {
  const {createServer} = await import('vite');
  const server = await createServer({server: {middlewareMode: true, hmr: false}, appType: 'custom',
    optimizeDeps: {noDiscovery: true, include: []}});
  try {
    const {default: ActiveAgentsCounter} = await server.ssrLoadModule('/src/components/ActiveAgentsCounter.tsx');
    const render = tabs => renderToStaticMarkup(createElement(ActiveAgentsCounter, {tabs}));
    assert.equal(render([]), '');
    assert.equal(render([tab('shell', [pane('shell', {agent: null})])]), '');
    const single = render([tab('one', [pane('one')])]);
    assert.match(single, /1 agent running/);
    assert.match(single, /role="status"/);
    assert.match(single, /aria-live="polite"/);
    assert.match(single, /aria-atomic="true"/);
    assert.match(render([tab('one', [pane('one')]), tab('two', [pane('two')])]), /2 agents running/);
    assert.equal(render([tab('exited', [pane('one', {status: 'exited'})])]), '');
  } finally {
    await server.close();
  }
});
