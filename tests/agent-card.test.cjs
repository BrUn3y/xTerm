const {test} = require('node:test');
const assert = require('node:assert/strict');
const {renderToStaticMarkup} = require('react-dom/server');
const {createElement} = require('react');

test('AgentCard renders local provider marks, split pane summaries, and the idle poster', async () => {
  const {createServer} = await import('vite');
  const server = await createServer({
    server: {middlewareMode: true}, appType: 'custom',
    optimizeDeps: {noDiscovery: true, include: []},
  });
  try {
    const {default: AgentCard} = await server.ssrLoadModule('/src/components/AgentCard.tsx');
    const base = {name: 'Bob', provider: 'bob', model: null, modelSource: null,
      status: 'running', activitySource: 'process', pid: 42, startedAt: Date.now()};
    const html = renderToStaticMarkup(createElement(AgentCard, {agent: base}));
    assert.match(html, /aria-label="Bob harness activity"/);
    assert.match(html, /class="bob-artwork"/);
    assert.match(html, /alt="IBM Bob"/);
    assert.match(html, /src="\/src\/assets\/bob-standing-BECrMjXJ\.webp"/);
    assert.doesNotMatch(html, /class="bob-avatar"/);
    assert.doesNotMatch(html, /https?:\/\/bob\.ibm\.com/);
    for (const [provider, name] of [['codex', 'OpenAI'], ['claude', 'Claude'], ['opencode', 'OpenCode'], ['antigravity', 'Google Antigravity'], ['gemini', 'Gemini CLI'], ['pi', 'Pi']]) {
      const other = renderToStaticMarkup(createElement(AgentCard, {agent: {...base, provider, name}}));
      assert.match(other, new RegExp(`alt="${name}"`));
      assert.doesNotMatch(other, /class="bob-artwork"|class="bob-avatar"/);
    }
    assert.match(renderToStaticMarkup(createElement(AgentCard, {agent: null})), /class="poster"/);
    const firstPane = {id: 'one', cwd: '/home/test/project', shell: '/bin/zsh', status: 'running'};
    const secondPane = {id: 'two', cwd: '/other', shell: '/usr/bin/fish', status: 'exited'};
    const renderSplit = (panes, activeId, project) => renderToStaticMarkup(createElement(AgentCard, {
      agent: panes.find(pane => pane.id === activeId)?.agent || null, panes, activeId, project, motion: false,
    }));
    const terminals = renderSplit([firstPane, secondPane], 'two');
    assert.match(terminals, /aria-label="Split pane activity"/);
    assert.match(terminals, /aria-label="Terminal pane 1".*>zsh<.*title="\/home\/test\/project".*>project<.*>Running<.*aria-current="true" aria-label="Terminal pane 2".*>fish<.*title="\/other".*>other<.*>Exited</);
    assert.doesNotMatch(terminals, /class="poster"|is-dual|status-working/);

    const pi = {...base, provider: 'pi', name: 'Pi', model: 'test-model', status: 'working'};
    for (const panes of [[{...firstPane, agent: pi}, secondPane], [firstPane, {...secondPane, status: 'running', agent: pi}]]) {
      for (const activePane of panes) {
        const mixed = renderSplit(panes, activePane.id);
        const focusedLabel = activePane.agent ? 'Pi' : 'Terminal';
        assert.match(mixed, new RegExp(`aria-current="true" aria-label="${focusedLabel} pane ${panes.indexOf(activePane) + 1}"`));
        assert.match(mixed, /aria-label="Split pane activity"/);
        assert.match(mixed, /provider-pi"><img src="data:image\/svg\+xml,[^"]+" alt="Pi"/);
        assert.match(mixed, />test-model<.*>Working</);
        assert.match(mixed, /aria-label="Terminal pane [12]"/);
        assert.doesNotMatch(mixed, /is-dual|agent-circuit/);
      }
    }

    const second = {...base, provider: 'gemini', name: 'Gemini CLI', model: 'gemini-2.5-pro', status: 'working'};
    const agents = [{...firstPane, agent: base}, {...firstPane, id: 'two', agent: second}];
    const dual = renderSplit(agents, 'two', firstPane.cwd);
    assert.match(dual, /aria-label="Dual AI harness activity"/);
    assert.match(dual, /agent-frame is-split is-dual motion-off/);
    assert.match(dual, /aria-label="Bob pane 1"/);
    assert.match(dual, /aria-label="Gemini CLI pane 2"/);
    assert.match(dual, /gemini-2.5-pro/);
    assert.match(dual, /SHARED PROJECT/);
    assert.match(dual, /agent-peer is-focused/);
    assert.equal((dual.match(/agent-meter is-working/g) || []).length, 1, 'Only the working peer animates');
    const unrelated = renderSplit([agents[0], {...agents[1], cwd: '/other'}], 'two');
    assert.match(unrelated, /aria-label="Bob pane 1".*aria-label="Gemini CLI pane 2"/);
    assert.doesNotMatch(unrelated, /is-dual|agent-circuit/);

    const group = Array.from({length: 4}, (_, index) => ({...firstPane, id: `pane-${index}`, agent: pi}));
    const trio = renderSplit(group.slice(0, 3), 'pane-2', firstPane.cwd);
    assert.match(trio, /data-working-agents="3"/);
    assert.match(trio, /aria-label="Shared AI harness activity"/);
    assert.match(trio, /aria-current="true" aria-label="Pi pane 3"/);
    assert.match(trio, />3 WORKING</);
    const quartet = renderSplit(group, 'pane-3');
    assert.match(quartet, /data-working-agents="4"/);
    assert.match(quartet, /aria-current="true" aria-label="Pi pane 4"/);
    assert.match(quartet, />4 WORKING</);
    assert.match(quartet, /agent-circuit/);
    const waiting = renderSplit(group.map(pane => ({...pane, agent: {...pi, status: 'ready'}})), 'pane-3');
    assert.match(waiting, /data-working-agents="0"/);
    assert.doesNotMatch(waiting, /status-working|agent-circuit|agent-power/);
  } finally {
    await server.close();
  }
});
