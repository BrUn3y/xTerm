import {_electron as electron} from 'playwright';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, realpath, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const home = await realpath(await mkdtemp(path.join(os.tmpdir(), 'xterm-hermes-desktop-')));
const project = path.join(home, 'xTerm');
const other = path.join(home, 'a-very-long-project-folder-name-that-needs-an-ellipsis');
const output = process.env.XTERM_UI_TEST_OUTPUT || 'artifacts/hermes-desktop';
const executablePath = process.env.XTERM_DESKTOP_TEST_EXECUTABLE;
const quote = value => `'${value.replaceAll("'", "'\\''")}'`;
let application;
try {
  await mkdir(output, {recursive: true});
  await mkdir(project);
  await mkdir(other);
  await writeFile(path.join(home, '.bash_profile'), "PS1='HERMES_TEST> '\n");
  application = await electron.launch({executablePath,
    args: [`--user-data-dir=${path.join(home, 'user-data')}`,
      ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), ...(executablePath ? [] : [root])],
    cwd: home,
    env: {...process.env, HOME: home, ZDOTDIR: home, XDG_CONFIG_HOME: home, SHELL: '/bin/bash',
      XTERM_DEV_URL: '', ELECTRON_RUN_AS_NODE: '', XTERM_START_HIDDEN: '1'},
  });
  const page = await application.firstWindow();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const panes = page.locator('.tab-panes').first().locator('.terminal-pane');
  const session = page.locator('.session-item').first();
  const ready = pane => pane.locator('.xterm-rows').filter({hasText: 'HERMES_TEST>'}).waitFor();
  const run = async (pane, command) => {
    await pane.locator('textarea').pressSequentially(command);
    await pane.locator('textarea').press('Enter');
  };
  const launch = (provider, args = '') => `${quote(process.execPath)} ${quote(path.join(root, `tests/fixtures/${provider}.cjs`))} ${args}`;
  const stop = async pane => {
    await pane.locator('textarea').press('Control+c');
    await ready(pane);
  };
  await ready(panes.first());
  await run(panes.first(), `cd ${quote(project)}`);
  await session.getByText('xTerm', {exact: true}).waitFor();
  assert.equal(await session.getAttribute('title'), project);
  await run(panes.first(), launch('codex', '--paint-footer --spaced-model'));
  const codex = page.getByRole('region', {name: 'Codex harness activity', exact: true});
  await codex.getByText('GPT-6.1 Sol', {exact: true}).waitFor();
  await page.screenshot({path: path.join(output, 'codex-spaced-model.png')});
  await stop(panes.first());
  await codex.waitFor({state: 'detached'});
  await run(panes.first(), launch('hermes', '--model launch-model'));
  const hermes = page.getByRole('region', {name: 'Hermes harness activity', exact: true});
  await hermes.getByText('claude-opus-4-6', {exact: true}).waitFor();
  await panes.first().locator('textarea').press('m');
  await hermes.getByText('Qwen3:32b', {exact: true}).waitFor();
  await panes.first().locator('textarea').press('w');
  await hermes.getByText('Working', {exact: true}).waitFor();
  await panes.first().locator('textarea').press('d');
  await hermes.getByText('Ready for input', {exact: true}).waitFor();
  await page.getByRole('button', {name: 'Split pane (⌘ D)', exact: true}).click();
  await ready(panes.nth(1));
  await run(panes.nth(1), `cd ${quote(other)}`);
  await session.getByText(path.basename(other), {exact: true}).waitFor();
  await session.getByText('/ split', {exact: true}).waitFor();
  assert.equal(await session.getAttribute('title'), other);
  await page.getByRole('article', {name: 'Hermes pane 1', exact: true}).getByText('Qwen3:32b', {exact: true}).waitFor();
  for (const theme of ['light', 'dark']) {
    if (await page.locator('html').getAttribute('data-theme') !== theme) {
      await page.getByRole('button', {name: `Switch to ${theme} mode`, exact: true}).click();
    }
    for (const size of [{width: 1480, height: 940}, {width: 980, height: 620}]) {
      await application.evaluate(({BrowserWindow}, size) => BrowserWindow.getAllWindows()[0].setSize(size.width, size.height), size);
      assert.deepEqual(await session.evaluate(element => {
        const box = element.getBoundingClientRect();
        const name = element.querySelector('.session-name');
        return {
          ellipsis: name.scrollWidth > name.clientWidth && getComputedStyle(name).textOverflow === 'ellipsis',
          fits: [...element.querySelectorAll('svg, .session-name, small, i')].every(child => {
            const rect = child.getBoundingClientRect();
            return rect.left >= box.left && rect.right <= box.right + 1;
          }),
        };
      }), {ellipsis: true, fits: true});
      await page.screenshot({path: path.join(output, `hermes-folders-${size.width}-${theme}.png`)});
    }
  }
  await panes.first().locator('.terminal-mount').click();
  await session.getByText('xTerm', {exact: true}).waitFor();
  await page.getByRole('button', {name: 'New tab (⌘ T)', exact: true}).click();
  const secondTab = page.locator('.tab-panes').nth(1).locator('.terminal-pane');
  await ready(secondTab);
  await run(secondTab, `cd ${quote(other)}`);
  await page.locator('.session-item').nth(1).getByText(path.basename(other), {exact: true}).waitFor();
  await session.getByText('xTerm', {exact: true}).waitFor();
  await page.locator('.session-item').nth(1).getByText('/ 02', {exact: true}).waitFor();
  await page.getByRole('tab').first().click();
  await page.getByRole('article', {name: 'Hermes pane 1', exact: true}).getByText('Qwen3:32b', {exact: true}).waitFor();
  await stop(panes.first());
  await page.getByRole('article', {name: 'Hermes pane 1', exact: true}).waitFor({state: 'detached'});
  assert.deepEqual(errors, []);
  console.log('PASS Codex spaced display model with cursor drawing; Hermes discovery, live model/status, split cards and cleanup; session folders follow cd and pane focus, stay independent across tabs, and fit light/dark layouts. Uses local fixtures without model requests.');
} catch (error) {
  await application?.firstWindow().then(page => page.screenshot({path: path.join(output, 'failure.png')})).catch(() => {});
  throw error;
} finally {
  await application?.close();
  await rm(home, {recursive: true, force: true});
}
