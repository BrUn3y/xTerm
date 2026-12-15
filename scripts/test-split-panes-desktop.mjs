import {_electron as electron} from 'playwright';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdir, mkdtemp, realpath, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const home = await mkdtemp(path.join(await realpath(os.tmpdir()), 'xterm-splits-'));
const output = process.env.XTERM_UI_TEST_OUTPUT || 'artifacts/split-panes-desktop';
const executablePath = process.env.XTERM_DESKTOP_TEST_EXECUTABLE;
const quote = value => `'${value.replaceAll("'", "'\\''")}'`;
let application;

try {
  const project = path.join(home, 'multi-pane-project');
  const directories = Array.from({length: 4}, (_, index) => path.join(project, `workspace-${index + 1}`));
  await Promise.all([mkdir(output, {recursive: true}), ...directories.map(directory => mkdir(directory, {recursive: true}))]);
  execFileSync('git', ['init', '--initial-branch=main', project], {stdio: 'ignore'});
  await writeFile(path.join(home, '.bash_profile'), "PS1='SPLIT_TEST> '\n");
  application = await electron.launch({executablePath,
    args: [`--user-data-dir=${path.join(home, 'user-data')}`,
      ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), ...(executablePath ? [] : [root])],
    cwd: home,
    env: {...process.env, HOME: home, XDG_CONFIG_HOME: home, SHELL: '/bin/bash', BASH_SILENCE_DEPRECATION_WARNING: '1',
      XTERM_DEV_URL: '', ELECTRON_RUN_AS_NODE: '', XTERM_START_HIDDEN: '1'},
  });
  const page = await application.firstWindow();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const panes = page.locator('.tab-panes:visible .terminal-pane');
  const card = page.getByRole('region', {name: /^(Split pane activity|Shared AI harness activity)$/});
  const split = page.getByRole('button', {name: 'Split pane (⌘ D)', exact: true});
  const orientation = page.getByRole('button', {name: 'Change split orientation', exact: true});
  const terminal = index => card.getByRole('article', {name: `Terminal pane ${index + 1}`, exact: true});
  const input = index => panes.nth(index).locator('textarea.xterm-helper-textarea');
  const run = async (index, command) => {
    await input(index).focus();
    await page.keyboard.insertText(command);
    await input(index).press('Enter');
  };
  const ready = index => panes.nth(index).locator('.xterm-rows').filter({hasText: 'SPLIT_TEST>'}).waitFor();
  const report = (index, status) => run(index, `printf '\\033]777;xterm-agent;%s\\007' ${quote(JSON.stringify({name: `Harness ${index + 1}`, model: `local/model-${index + 1}`, status}))}; read -r answer`);
  const close = index => panes.nth(index).getByRole('button', {name: 'Close pane', exact: true}).click();
  const geometry = () => panes.evaluateAll(elements => elements.map(element => {
    const {left, top, right, bottom} = element.getBoundingClientRect();
    return {left, top, right, bottom};
  }));
  const assertGrid = async count => {
    const [first, second, third, fourth] = await geometry();
    if (count === 3) {
      assert.equal(first.left, second.left);
      assert.equal(first.right, third.right);
      assert.equal(first.bottom, second.top);
      assert.equal(second.top, third.top);
      assert.equal(second.right, third.left);
    } else {
      assert.equal(first.top, second.top);
      assert.equal(third.top, fourth.top);
      assert.equal(first.left, third.left);
      assert.equal(second.left, fourth.left);
      assert.equal(first.right, second.left);
      assert.equal(first.bottom, third.top);
    }
  };
  const assertCardFits = async () => {
    const layout = await card.evaluate(element => {
      const team = element.querySelector('.agent-team');
      return {overflow: team.scrollHeight - team.clientHeight,
        cardBottom: element.getBoundingClientRect().bottom, windowHeight: window.innerHeight};
    });
    assert.ok(layout.overflow <= 1 && layout.cardBottom <= layout.windowHeight,
      `Every pane summary fits without internal scrolling (${JSON.stringify(layout)})`);
  };
  await ready(0);
  const pid = page.locator('.terminal-bottom > span').last();
  const firstPid = await pid.textContent();
  await run(0, `cd ${quote(directories[0])}`);
  for (const index of [1, 2, 3]) {
    await split.click();
    await ready(index);
    await run(index, `cd ${quote(directories[index])}`);
    await terminal(index).getByTitle(directories[index], {exact: true}).getByText(`workspace-${index + 1}`, {exact: true}).waitFor();
    if (index === 1) {
      const before = await geometry();
      assert.equal(before[0].top, before[1].top);
      await orientation.click();
      const after = await geometry();
      assert.equal(after[0].bottom, after[1].top);
    } else {
      await assertGrid(index + 1);
      await assertCardFits();
      if (index === 2) await page.screenshot({path: path.join(output, 'three-panes.png')});
    }
  }
  assert.equal(await page.getByRole('button', {name: 'Split pane limit reached (4 per tab)', exact: true}).isDisabled(), true);
  for (const index of [0, 1, 2, 3]) {
    await terminal(index).getByText('bash', {exact: true}).waitFor();
    await terminal(index).getByText('Running', {exact: true}).waitFor();
    await terminal(index).getByTitle(directories[index], {exact: true}).waitFor();
  }
  await panes.first().locator('.terminal-mount').click();
  await card.locator('[aria-label="Terminal pane 1"][aria-current="true"]').waitFor();
  assert.match(firstPid, /^PID \d+$/);
  assert.equal(await pid.textContent(), firstPid, 'Adding panes preserves the first terminal process');
  await input(3).focus();
  await card.locator('[aria-label="Terminal pane 4"][aria-current="true"]').waitFor();
  await application.evaluate(({BrowserWindow}) => BrowserWindow.getAllWindows()[0].setSize(980, 620));
  await assertGrid(4);
  await assertCardFits();

  const frame = page.locator('.agent-frame.is-multi');
  const strength = () => frame.evaluate(element => ({glow: getComputedStyle(element).filter,
    sweep: parseFloat(getComputedStyle(element.querySelector('.agent-work-scan')).animationDuration)}));
  for (const index of [0, 1, 2]) {
    await report(index, 'working');
    await card.getByRole('article', {name: `Harness ${index + 1} pane ${index + 1}`, exact: true}).getByText(`local/model-${index + 1}`, {exact: true}).waitFor();
  }
  await card.getByText('3 WORKING', {exact: true}).waitFor();
  await terminal(3).getByText('workspace-4', {exact: true}).waitFor();
  const trio = await strength();
  await report(3, 'working');
  await card.getByText('4 WORKING', {exact: true}).waitFor();
  await page.getByRole('region', {name: 'Shared AI harness activity', exact: true}).getByTitle(project, {exact: true}).waitFor();
  const quartet = await strength();
  assert.notEqual(trio.glow, 'none');
  assert.notEqual(quartet.glow, trio.glow);
  assert.ok(quartet.sweep < trio.sweep, 'The sweep gains speed as a fourth agent starts working');
  await assertCardFits();
  assert.equal(await card.locator('time:visible').count(), 4);
  await page.emulateMedia({reducedMotion: 'reduce'});
  assert.equal(await card.locator('.agent-circuit path').evaluate(element => getComputedStyle(element).animationName), 'none');
  assert.notEqual((await strength()).glow, 'none');
  await page.screenshot({path: path.join(output, 'four-agents-compact.png')});
  await page.getByRole('button', {name: 'Preferences', exact: false}).click();
  await page.getByRole('button', {name: 'Monolith theme', exact: true}).click();
  await page.getByRole('button', {name: 'Close preferences', exact: true}).click();
  await assertCardFits();
  assert.notEqual((await strength()).glow, 'none');

  await input(3).press('Control+c');
  await terminal(3).waitFor();
  await card.getByText('3 WORKING', {exact: true}).waitFor();
  await close(3);
  await assertGrid(3);
  await close(2);
  await orientation.waitFor();
  const remaining = await geometry();
  assert.equal(remaining[0].bottom, remaining[1].top, 'Returning to two panes restores their orientation');
  assert.deepEqual(errors, []);
  console.log('PASS split panes: three/four layouts, card and focus, resize, four-pane limit, adaptive working glow, reduced motion, and close/reflow.');
} catch (error) {
  await application?.firstWindow().then(page => page.screenshot({path: path.join(output, 'failure.png')})).catch(() => {});
  throw error;
} finally {
  await application?.close();
  await rm(home, {recursive: true, force: true});
}
