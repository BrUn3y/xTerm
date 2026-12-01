import {_electron as electron} from 'playwright';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const fixture = fileURLToPath(new URL('../tests/fixtures/opencode.cjs', import.meta.url));
const home = await mkdtemp(path.join(os.tmpdir(), 'xterm-opencode-'));
const output = process.env.XTERM_UI_TEST_OUTPUT || 'artifacts/opencode-desktop';
const executablePath = process.env.XTERM_DESKTOP_TEST_EXECUTABLE;
let application;
try {
  await mkdir(output, {recursive: true});
  await writeFile(path.join(home, '.bash_profile'), "PS1='OPENCODE_TEST> '\n");
  application = await electron.launch({executablePath,
    args: [`--user-data-dir=${path.join(home, 'user-data')}`,
      ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), ...(executablePath ? [] : [root])],
    cwd: home,
    env: {...process.env, HOME: home, ZDOTDIR: home, XDG_CONFIG_HOME: home, SHELL: '/bin/bash',
      XTERM_DEV_URL: '', ELECTRON_RUN_AS_NODE: ''},
  });
  const page = await application.firstWindow();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  assert.equal(await application.evaluate(({app}) => app.isPackaged), !!executablePath);
  await page.getByText('Session connected', {exact: true}).waitFor();
  await page.waitForFunction(() => document.querySelector('.xterm-rows')?.textContent.includes('OPENCODE_TEST>'));
  const input = page.locator('.xterm-helper-textarea').first();
  const rowHeight = () => page.locator('.xterm-rows > div').first().evaluate(row => row.getBoundingClientRect().height);
  const shellHeight = await rowHeight();
  await input.pressSequentially(`'${process.execPath.replaceAll("'", "'\\''")}' '${fixture.replaceAll("'", "'\\''")}'`);
  await input.press('Enter');
  const card = page.getByRole('region', {name: 'OpenCode harness activity', exact: true});
  await card.getByText('GPT-6.1 Sol', {exact: true}).waitFor();
  const logo = card.getByRole('img', {name: 'OpenCode', exact: true});
  await logo.evaluate(image => image.decode());
  assert.equal(await logo.evaluate(image => getComputedStyle(image).filter), 'none');
  const fullscreenHeight = await rowHeight();
  assert.ok(fullscreenHeight < shellHeight, 'Full-screen cells use compact spacing');
  assert.ok(await page.locator('.xterm-block-glyphs').count(), 'Block art is painted to the cell edges');
  for (const size of [{width: 1480, height: 940}, {width: 980, height: 620}]) {
    await application.evaluate(({BrowserWindow}, size) => BrowserWindow.getAllWindows()[0].setSize(size.width, size.height), size);
    for (const theme of ['light', 'dark']) {
      if (await page.locator('html').getAttribute('data-theme') !== theme) {
        await page.getByRole('button', {name: `Switch to ${theme} mode`, exact: true}).click();
      }
      await card.getByText('GPT-6.1 Sol', {exact: true}).waitFor();
      await card.scrollIntoViewIfNeeded();
      assert.equal(await rowHeight(), fullscreenHeight, 'Theme changes preserve full-screen spacing');
      assert.equal(await card.evaluate(element => {
        const box = element.getBoundingClientRect();
        return [...element.querySelectorAll('.agent-avatar, h3, .agent-model, .agent-status-row, footer')].every(child => {
          const rect = child.getBoundingClientRect();
          return rect.left >= box.left && rect.right <= box.right + 1 && rect.top >= box.top && rect.bottom <= box.bottom + 1;
        });
      }), true, 'The OpenCode card fits compact and expanded layouts');
      await page.screenshot({path: path.join(output, `${size.width}-${theme}.png`)});
    }
  }
  await input.press('m');
  await card.getByText('Claude Sonnet 4.6', {exact: true}).waitFor();
  await input.press('Control+c');
  await card.waitFor({state: 'detached'});
  // Resizing across displays and loading font metrics can round cell heights
  // differently. Check restored reading spacing against the full-screen cell,
  // rather than requiring the first and last pixel measurements to be equal.
  await page.waitForFunction(height => document.querySelector('.xterm-rows > div')?.getBoundingClientRect().height > height, fullscreenHeight);
  assert.ok(Math.abs(await rowHeight() - fullscreenHeight * 1.65) < 2,
    'Returning to the shell restores the configured 1.65 line spacing');
  assert.deepEqual(errors, []);
  console.log('PASS OpenCode: foreground PTY detection, local mark, centered model and live changes, compact full-screen cells, Light/Dark layouts, shell spacing restored. Uses a local TUI fixture.');
} catch (error) {
  console.error('Terminal metrics:', await application?.firstWindow().then(page => page.locator('.xterm-rows').evaluate(rows => ({
    font: getComputedStyle(rows).font, lineHeight: getComputedStyle(rows).lineHeight,
    cellHeight: rows.firstElementChild?.getBoundingClientRect().height, pixelRatio: devicePixelRatio,
  }))).catch(() => null));
  await application?.firstWindow().then(page => page.screenshot({path: path.join(output, 'failure.png')})).catch(() => {});
  throw error;
} finally {
  await application?.close();
  await rm(home, {recursive: true, force: true});
}
