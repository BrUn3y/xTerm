const {test} = require('node:test');
const assert = require('node:assert/strict');

test('dual AI is scoped to live visible panes sharing an exact folder or Git root', async () => {
  const {sharedProjectPanes} = await import('../src/lib/shared-agents.mjs');
  const first = {id: 'one', cwd: '/project', status: 'running', agent: {provider: 'codex'}};
  const second = {...first, id: 'two', agent: {provider: 'antigravity'}};
  assert.deepEqual(sharedProjectPanes([first, second], 'one'), [first, second]);
  assert.deepEqual(sharedProjectPanes([first, second], 'two'), [first, second], 'Focus does not reorder identities');
  const nested = {...second, cwd: '/project/src'};
  assert.deepEqual(sharedProjectPanes([first, nested], 'one'), [], 'Do not infer a Git project from directory ancestry');
  const roots = {'/project': '/project', '/project/src': '/project'};
  assert.deepEqual(sharedProjectPanes([first, nested], 'one', roots), [first, nested]);
  for (const changed of [
    {...second, cwd: '/project-other'}, {...second, cwd: '/other-worktree'},
    {...second, status: 'exited'}, {...second, status: 'error'},
    {...second, agent: null}, {...second, ssh: {target: 'remote'}},
  ]) assert.deepEqual(sharedProjectPanes([first, changed], 'one', roots), []);
  assert.deepEqual(sharedProjectPanes([first], 'one', roots), [], 'A hidden tab cannot contribute a peer');
  assert.deepEqual(sharedProjectPanes([first, second], 'hidden', roots), []);
  assert.equal(sharedProjectPanes([first, {...second, agent: first.agent}], 'one').length, 2,
    'Two sessions of the same provider remain separate agents');
});
