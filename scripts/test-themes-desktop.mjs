import {_electron as electron} from 'playwright';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp, mkdir, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const home = await mkdtemp(path.join(os.tmpdir(), 'xterm-themes-'));
const output = process.env.XTERM_UI_TEST_OUTPUT || 'artifacts/themes-desktop';
const workspace = path.join(home, 'xTerm');
const executablePath = process.env.XTERM_DESKTOP_TEST_EXECUTABLE;
const quote = value => `'${value.replaceAll("'", "'\\''")}'`;
const options = {
  executablePath,
  args: [...(executablePath ? [] : [root]), `--user-data-dir=${path.join(home, 'user-data')}`, ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])], cwd: workspace,
  env: {...process.env, HOME: home, ZDOTDIR: home, XDG_CONFIG_HOME: home, SHELL: '/bin/bash', BASH_SILENCE_DEPRECATION_WARNING: '1', XTERM_DEV_URL: '', ELECTRON_RUN_AS_NODE: '', XTERM_START_HIDDEN: '1'},
};
let app;
try {
  await mkdir(output, {recursive: true});
  await mkdir(workspace);
  for (const name of ['src','electron','docs']) await mkdir(path.join(workspace, name));
  await writeFile(path.join(workspace, 'README.md'), '# xTerm theme validation workspace\n');
  execFileSync('git', ['init', '--initial-branch=main', workspace], {stdio: 'ignore'});
  await writeFile(path.join(home, '.bash_profile'), "PS1='THEME_TEST> '\n");
  app = await electron.launch(options);
  const page = await app.firstWindow();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.locator('.xterm-rows').filter({hasText: 'THEME_TEST>'}).waitFor();
  const input = page.locator('.xterm-helper-textarea').first();
  await page.getByRole('button', {name: 'Preferences', exact: false}).click();
  await page.getByRole('button', {name: 'Monolith theme', exact: true}).click();
  await page.getByRole('button', {name: 'Close preferences', exact: true}).click();
  assert.equal(await page.evaluate(async () => {await document.fonts.load('900 28px Orbitron'); return document.fonts.check('900 28px Orbitron');}), true);
  for (const mode of ['light','dark']) {
    if (await page.locator('html').getAttribute('data-theme') !== mode) await page.getByRole('button', {name: `Switch to ${mode} mode`, exact: true}).click();
    for (const size of [{width:1480,height:940},{width:980,height:620}]) {
      await app.evaluate(({BrowserWindow}, size) => BrowserWindow.getAllWindows()[0].setSize(size.width,size.height),size);
      assert.equal(await page.locator('.poster-main > span').evaluate(element => {
        const text=element.getBoundingClientRect(), card=element.closest('.poster').getBoundingClientRect();
        return getComputedStyle(element).fontFamily.includes('Orbitron') && text.left >= card.left && text.right <= card.right && text.bottom <= card.bottom;
      }), true, 'The angular title fits expanded and compact posters');
      await page.screenshot({animations:'disabled',path:path.join(output,`monolith-poster-${mode}-${size.width}.png`)});
      if(size.width===1480) await page.locator('.poster').screenshot({animations:'disabled',path:path.join(output,`monolith-poster-${mode}-card.png`)});
    }
  }
  assert.notEqual(await page.locator('.monolith-wave').evaluate(element => getComputedStyle(element).animationName),'none');
  await page.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await page.locator('.monolith-wave').evaluate(element => getComputedStyle(element).animationName),'none');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.getByRole('button', {name:'Preferences',exact:false}).click();
  await page.getByRole('checkbox', {name:'Animate background',exact:true}).uncheck();
  await page.getByRole('button', {name:'Close preferences',exact:true}).click();
  assert.equal(await page.locator('.monolith-wave').evaluate(element => getComputedStyle(element).animationName),'none');
  await page.getByRole('button', {name:'Preferences',exact:false}).click();
  await page.getByRole('checkbox', {name:'Animate background',exact:true}).check();
  await page.getByRole('button', {name:'Close preferences',exact:true}).click();
  assert.equal(await page.locator('video').count(),0,'Technical motion uses native vector artwork, without video');
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1480,940));
  await page.getByRole('button', {name:'Switch to light mode',exact:true}).click();
  await input.pressSequentially("printf 'PRESERVED_THEME_BUFFER\\n'");
  await input.press('Enter');
  await page.locator('.xterm-rows').filter({hasText: 'PRESERVED_THEME_BUFFER'}).waitFor();
  const pid = await page.locator('.terminal-bottom > span').last().textContent();
  await input.pressSequentially(`${quote(process.execPath)} ${quote(path.join(root, 'tests/fixtures/agy.cjs'))}`);
  await input.press('Enter');
  const agent = page.getByRole('region', {name: 'Antigravity harness activity', exact: true});
  await agent.getByText('Gemini 4 Hydrogen', {exact: true}).waitFor();
  const select = async name => {
    await page.getByRole('button', {name: 'Preferences', exact: false}).click();
    const group = page.getByRole('group', {name: 'Themes', exact: true});
    await group.getByRole('button', {name: `${name} theme`, exact: true}).click();
    assert.equal(await group.getByRole('button', {name: `${name} theme`, exact: true}).getAttribute('aria-pressed'), 'true');
  };
  const paper = {Original: {light: '#f3f2ed', dark: '#20221f'}, Monolith: {light: '#f4f4f3', dark: '#131518'}, B42: {light: '#f5eaf3', dark: '#291d2e'}};
  for (const family of ['Monolith', 'B42', 'Original']) {
    await select(family);
    await page.screenshot({animations: 'disabled', path: path.join(output, `${family.toLowerCase()}-settings.png`)});
    await page.getByRole('button', {name: 'Close preferences', exact: true}).click();
    for (const mode of ['light','dark']) {
      if (await page.locator('html').getAttribute('data-theme') !== mode) await page.getByRole('button', {name: `Switch to ${mode} mode`, exact: true}).click();
      assert.equal(await page.locator('html').getAttribute('data-visual-theme'), family.toLowerCase());
      const colors = await page.locator('.app').evaluate(element => ({paper: getComputedStyle(element).getPropertyValue('--paper').trim(), ink: getComputedStyle(element).getPropertyValue('--ink').trim()}));
      assert.equal(colors.paper, paper[family][mode]);
      assert.notEqual(colors.ink, colors.paper);
      await agent.getByText('Gemini 4 Hydrogen', {exact: true}).waitFor();
      assert.equal(await page.locator('.terminal-bottom > span').last().textContent(), pid, 'Theme changes preserve the native shell process');
      for (const size of [{width: 1480, height: 940}, {width: 980, height: 620}]) {
        await app.evaluate(({BrowserWindow}, size) => BrowserWindow.getAllWindows()[0].setSize(size.width, size.height), size);
        await page.screenshot({animations: 'disabled', path: path.join(output, `${family.toLowerCase()}-${mode}-${size.width}.png`)});
        if (family === 'B42') {
          const artwork = await page.locator('.main-workspace').evaluate(element => {
            const flourish = element.querySelector('.b42-flourish');
            const sprig = element.querySelector('.b42-sprig');
            const panes = element.querySelector('.terminal-panes').getBoundingClientRect();
            return {
              decorative: flourish?.getAttribute('aria-hidden') === 'true' && sprig?.getAttribute('aria-hidden') === 'true',
              abovePanes: flourish?.getBoundingClientRect().bottom <= panes.top,
              belowPanes: sprig?.getBoundingClientRect().top >= panes.bottom,
              compact: innerWidth <= 1100,
              flourishVisible: flourish?.getBoundingClientRect().width > 0,
            };
          });
          assert.equal(artwork.decorative, true, 'The B42 illustrations are decorative');
          assert.equal(artwork.abovePanes && artwork.belowPanes, true, 'The illustrations stay outside the terminal');
          assert.equal(artwork.flourishVisible, !artwork.compact, 'The header keeps room for controls in compact windows');
        }
        if (family === 'Monolith' || family === 'B42') {
          const contrast = await page.evaluate(() => {
            const rgb = value => (value.match(/[\d.]+/g) || []).map(Number);
            const luminance = value => rgb(value).slice(0,3).map(channel => channel / 255).map(channel => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4).reduce((sum, value, index) => sum + value * [.2126,.7152,.0722][index], 0);
            return [...document.querySelectorAll('.nav-item.selected > span, .workspace-item strong, .theme-toggle, .agent-status, .agent-model strong, .quick-command-bar > button')].map(element => {
              let parent = element;
              while (parent.parentElement && getComputedStyle(parent).backgroundColor === 'rgba(0, 0, 0, 0)') parent = parent.parentElement;
              const a = luminance(getComputedStyle(element).color), b = luminance(getComputedStyle(parent).backgroundColor);
              return {label: element.textContent, ratio: (Math.max(a,b) + .05) / (Math.min(a,b) + .05)};
            });
          });
          assert.deepEqual(contrast.filter(value => value.ratio < 4.5), [], `${family} control labels and harness metadata keep readable contrast`);
        }
      }
    }
  }
  await select('Monolith');
  await page.getByRole('button', {name: 'Close preferences', exact: true}).click();
  await app.evaluate(({BrowserWindow}) => BrowserWindow.getAllWindows()[0].setSize(1480, 940));
  await page.getByRole('button', {name: 'Split pane (⌘ D)', exact: true}).click();
  const second = page.locator('.tab-panes').first().locator('.terminal-pane').nth(1);
  await second.locator('.xterm-rows').filter({hasText: 'THEME_TEST>'}).waitFor();
  await second.locator('textarea').pressSequentially(`${quote(process.execPath)} ${quote(path.join(root, 'tests/fixtures/gemini.cjs'))}`);
  await second.locator('textarea').press('Enter');
  const dual = page.getByRole('region', {name: 'Dual AI harness activity', exact: true});
  await dual.getByText('gemini-2.5-pro', {exact: true}).waitFor();
  for (const mode of ['light','dark']) {
    if (await page.locator('html').getAttribute('data-theme') !== mode) await page.getByRole('button', {name: `Switch to ${mode} mode`, exact: true}).click();
    await page.screenshot({animations: 'disabled', path: path.join(output, `monolith-dual-${mode}.png`)});
    assert.equal(await dual.getByRole('img', {name: 'Gemini CLI', exact: true}).evaluate(element => getComputedStyle(element).filter), 'none');
    assert.notEqual(await page.locator('.agent-frame.is-dual').evaluate(element => getComputedStyle(element).filter), 'none');
  }
  await page.locator('.terminal-pane').first().locator('.terminal-mount').click();
  await input.press('Control+c');
  await page.locator('.xterm-rows').filter({hasText: 'PRESERVED_THEME_BUFFER'}).waitFor();
  await select('Monolith');
  await page.getByRole('button', {name: 'Close preferences', exact: true}).click();
  await app.close();
  app = await electron.launch(options);
  const restored = await app.firstWindow();
  await restored.locator('.xterm-rows').filter({hasText: 'THEME_TEST>'}).waitFor();
  assert.equal(await restored.locator('html').getAttribute('data-visual-theme'), 'monolith');
  assert.equal(await restored.locator('html').getAttribute('data-theme'), 'dark');
  await restored.getByRole('button', {name: 'Preferences', exact: false}).click();
  await restored.getByLabel('Background texture', {exact: true}).selectOption('clean');
  await restored.getByRole('button', {name: 'Close preferences', exact: true}).click();
  assert.equal(await restored.locator('.monolith-artwork').isVisible(), false, 'Clean hides the technical artwork');
  await restored.getByRole('button', {name: 'Preferences', exact: false}).click();
  await restored.getByRole('button', {name: 'B42 theme', exact: true}).click();
  assert.equal(await restored.locator('.b42-flourish, .b42-sprig').count(), 0, 'Clean hides both B42 workspace illustrations');
  await restored.getByLabel('Background texture', {exact: true}).selectOption('blueprint');
  await restored.getByRole('button', {name: 'Close preferences', exact: true}).click();
  await restored.locator('.b42-poster').waitFor();
  for (const mode of ['dark', 'light']) {
    if (await restored.locator('html').getAttribute('data-theme') !== mode) await restored.getByRole('button', {name: `Switch to ${mode} mode`, exact: true}).click();
    await restored.screenshot({animations: 'disabled', path: path.join(output, `b42-workspace-${mode}.png`)});
  }
  await restored.getByRole('button', {name: 'Preferences', exact: false}).click();
  await restored.getByRole('button', {name: 'Reset defaults', exact: true}).click();
  await restored.getByRole('button', {name: 'Close preferences', exact: true}).click();
  assert.equal(await restored.locator('html').getAttribute('data-visual-theme'), 'original');
  assert.equal(await restored.locator('html').getAttribute('data-theme'), 'light');
  assert.deepEqual(errors, []);
  console.log('PASS Themes: Original/Monolith/B42 × Light/Dark, Settings selection, live palette, compact layouts, shell process and buffer preservation, active harness and saved appearance after restart.');
} catch (error) {
  await app?.firstWindow().then(page => page.screenshot({path: path.join(output, 'failure.png')})).catch(() => {});
  throw error;
} finally {
  await app?.close();
  await rm(home, {recursive: true, force: true});
}
