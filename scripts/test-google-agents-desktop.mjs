import {_electron as electron} from 'playwright';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp, mkdir, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const home = await mkdtemp(path.join(os.tmpdir(), 'xterm-google-'));
const project = path.join(home, 'shared-project');
const output = process.env.XTERM_UI_TEST_OUTPUT || 'artifacts/google-agents-desktop';
const executablePath = process.env.XTERM_DESKTOP_TEST_EXECUTABLE;
const quote = value => `'${value.replaceAll("'", "'\\''")}'`;
let application;
try {
  await mkdir(output, {recursive: true});
  await mkdir(path.join(project, 'src'), {recursive: true});
  await mkdir(path.join(home, 'unrelated'));
  execFileSync('git', ['init', '--initial-branch=main', project], {stdio: 'ignore'});
  await writeFile(path.join(home, '.bash_profile'), "PS1='GOOGLE_TEST> '\n");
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
  const run = async (pane, command) => {
    await pane.locator('.xterm-helper-textarea').pressSequentially(command);
    await pane.locator('.xterm-helper-textarea').press('Enter');
  };
  const launch = provider => `${quote(process.execPath)} ${quote(path.join(root, `tests/fixtures/${provider}.cjs`))}`;
  const ready = pane => pane.locator('.xterm-rows').filter({hasText: 'GOOGLE_TEST>'}).waitFor();
  const stop = async pane => {
    await pane.locator('.terminal-mount').click();
    await pane.locator('textarea').press('Control+c');
    await ready(pane);
  };
  await ready(panes.first());
  await run(panes.first(), `cd ${quote(project)}`);
  await run(panes.first(), launch('agy'));
  const single = page.getByRole('region', {name: 'Antigravity harness activity', exact: true});
  await single.getByText('Gemini 4 Hydrogen', {exact: true}).waitFor();
  await single.getByRole('img', {name: 'Google Antigravity', exact: true}).evaluate(image => image.decode());
  await panes.first().locator('textarea').press('w');
  await single.getByText('Working', {exact: true}).waitFor();
  assert.equal(await single.locator('.agent-work-scan').evaluate(element => getComputedStyle(element).animationName), 'agent-work-sweep');
  await page.getByRole('button', {name: 'Split pane (⌘ D). Click again to change orientation.', exact: true}).click();
  await ready(panes.nth(1));
  const split = page.getByRole('region', {name: 'Split pane activity', exact: true});
  const terminal = index => split.getByRole('article', {name: `Terminal pane ${index}`, exact: true});
  const antigravity = split.getByRole('article', {name: 'Antigravity pane 1', exact: true});
  await antigravity.getByText('Gemini 4 Hydrogen', {exact: true}).waitFor();
  await terminal(2).getByText('bash', {exact: true}).waitFor();
  await terminal(2).getByTitle(/\/shared-project$/).getByText('shared-project', {exact: true}).waitFor();
  assert.equal(await terminal(2).getAttribute('aria-current'), 'true');
  await panes.first().locator('.terminal-mount').click();
  await split.locator('.agent-peer[aria-current="true"][aria-label="Antigravity pane 1"]').waitFor();
  await terminal(2).getByText('Running', {exact: true}).waitFor();
  await run(panes.nth(1), launch('gemini'));
  const dual = page.getByRole('region', {name: 'Dual AI harness activity', exact: true});
  await dual.getByText('Gemini 4 Hydrogen', {exact: true}).waitFor();
  await dual.getByText('gemini-2.5-pro', {exact: true}).waitFor();
  assert.equal(await dual.locator('.agent-peer').count(), 2);
  for (const size of [{width: 1480, height: 940}, {width: 1100, height: 720}, {width: 1100, height: 620}]) {
    await application.evaluate(({BrowserWindow}, size) => BrowserWindow.getAllWindows()[0].setSize(size.width, size.height), size);
    for (const theme of ['light', 'dark']) {
      if (await page.locator('html').getAttribute('data-theme') !== theme) await page.getByRole('button', {name: `Switch to ${theme} mode`, exact: true}).click();
      await dual.getByText('gemini-2.5-pro', {exact: true}).waitFor();
      for (const name of ['Google Antigravity', 'Gemini CLI']) {
        const logo = dual.getByRole('img', {name, exact: true});
        await logo.evaluate(image => image.decode());
        assert.equal(await logo.evaluate(image => getComputedStyle(image).filter), 'none');
      }
      assert.equal(await dual.evaluate(element => {
        const box = element.getBoundingClientRect();
        const sidebar = document.querySelector('.sidebar').getBoundingClientRect();
        if (box.top < sidebar.top || box.bottom > sidebar.bottom) return false;
        return [...element.querySelectorAll('.agent-peer, .agent-project, footer')].filter(child => child.getClientRects().length).every(child => {
          const rect = child.getBoundingClientRect();
          return rect.left >= box.left && rect.right <= box.right + 1 && rect.top >= box.top && rect.bottom <= box.bottom + 1;
        });
      }), true, 'Both peer cards fit the available sidebar');
      await page.screenshot({path: path.join(output, `dual-${size.width}-${size.height}-${theme}.png`)});
    }
  }
  await panes.nth(1).locator('textarea').press('m');
  await dual.getByText('gemini-2.5-flash', {exact: true}).waitFor();
  await panes.first().locator('textarea').press('m');
  await dual.getByText('Gemini 4 Neon', {exact: true}).waitFor();
  await page.emulateMedia({reducedMotion: 'reduce'});
  assert.equal(await dual.locator('.agent-circuit path').evaluate(element => getComputedStyle(element).animationName), 'none');
  await page.emulateMedia({reducedMotion: 'no-preference'});
  await page.getByRole('button', {name: 'Preferences', exact: false}).click();
  await page.getByRole('checkbox', {name: 'Animate background', exact: false}).uncheck();
  await page.getByRole('button', {name: 'Close preferences', exact: true}).click();
  assert.equal(await dual.locator('.agent-circuit path').evaluate(element => getComputedStyle(element).animationName), 'none');
  assert.notEqual(await page.locator('.agent-frame').evaluate(element => getComputedStyle(element).filter), 'none', 'Dual identity keeps a steady glow with motion disabled');
  await stop(panes.nth(1));
  await dual.waitFor({state: 'detached'});
  await run(panes.nth(1), `cd ${quote(path.join(project, 'src'))}`);
  await run(panes.nth(1), launch('gemini'));
  await dual.waitFor();
  await page.getByRole('button', {name: 'New tab (⌘ T)', exact: true}).click();
  await dual.waitFor({state: 'detached'});
  await page.getByRole('tab').first().click();
  await dual.waitFor();
  await stop(panes.nth(1));
  await run(panes.nth(1), `cd ${quote(path.join(home, 'unrelated'))}`);
  await run(panes.nth(1), launch('gemini'));
  const gemini = split.getByRole('article', {name: 'Gemini CLI pane 2', exact: true});
  await gemini.getByText('gemini-2.5-pro', {exact: true}).waitFor();
  await antigravity.waitFor();
  assert.equal(await page.locator('.agent-frame.is-dual').count(), 0, 'Unrelated projects have no dual glow');
  await stop(panes.first());
  await terminal(1).getByText('shared-project', {exact: true}).waitFor();
  await gemini.waitFor();
  await stop(panes.nth(1));
  await terminal(2).getByText('unrelated', {exact: true}).waitFor();
  await terminal(1).waitFor();
  await panes.nth(1).getByRole('button', {name: 'Close pane', exact: true}).click();
  await page.locator('.harness-slot > .poster').waitFor();
  assert.deepEqual(errors, []);
  console.log('PASS Google CLIs and split cards: native discovery, local icons, live models, working sweep, shared folder/Git root, light/dark layouts, motion preferences, hidden tabs, unrelated projects, both mixed pane orders, and two shells. Uses local TUI fixtures.');
} catch (error) {
  console.error('Card geometry:', await application?.firstWindow().then(page => page.evaluate(() =>
    [...document.querySelectorAll('.sidebar > *, .agent-card, .agent-peer, .agent-team')].map(element => ({
      name: element.className, top: element.getBoundingClientRect().top, bottom: element.getBoundingClientRect().bottom,
      height: element.getBoundingClientRect().height,
    })))).catch(() => null));
  await application?.firstWindow().then(page => page.screenshot({path: path.join(output, 'failure.png')})).catch(() => {});
  throw error;
} finally {
  await application?.close();
  await rm(home, {recursive: true, force: true});
}
