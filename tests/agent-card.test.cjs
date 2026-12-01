const {test} = require('node:test');
const assert = require('node:assert/strict');
const {renderToStaticMarkup} = require('react-dom/server');
const {createElement} = require('react');

test('AgentCard renders bundled Bob artwork and preserves other providers and the idle poster', async () => {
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
    for (const [provider, name] of [['codex', 'OpenAI'], ['claude', 'Claude'], ['opencode', 'OpenCode'], ['antigravity', 'Google Antigravity'], ['gemini', 'Gemini CLI']]) {
      const other = renderToStaticMarkup(createElement(AgentCard, {agent: {...base, provider, name}}));
      assert.match(other, new RegExp(`alt="${name}"`));
      assert.doesNotMatch(other, /class="bob-artwork"|class="bob-avatar"/);
    }
    assert.match(renderToStaticMarkup(createElement(AgentCard, {agent: null})), /class="poster"/);
    const second = {...base, provider: 'gemini', name: 'Gemini CLI', model: 'gemini-2.5-pro', status: 'working'};
    const dual = renderToStaticMarkup(createElement(AgentCard, {agent: base, peers: [{id: 'one', agent: base}, {id: 'two', agent: second}], project: '/tmp/project', activeId: 'two', motion: false}));
    assert.match(dual, /aria-label="Dual AI harness activity"/);
    assert.match(dual, /agent-frame is-dual motion-off/);
    assert.match(dual, /aria-label="Bob pane 1"/);
    assert.match(dual, /aria-label="Gemini CLI pane 2"/);
    assert.match(dual, /gemini-2.5-pro/);
    assert.match(dual, /SHARED PROJECT/);
    assert.match(dual, /agent-peer is-focused/);
    assert.equal((dual.match(/agent-meter is-working/g) || []).length, 1, 'Only the working peer animates');
  } finally {
    await server.close();
  }
});
