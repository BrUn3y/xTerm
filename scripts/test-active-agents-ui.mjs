import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import path from 'node:path';

const url = process.env.XTERM_UI_TEST_URL || 'http://127.0.0.1:5177/tests/fixtures/active-agents-preview.html';
const output = process.env.XTERM_UI_TEST_OUTPUT || 'artifacts/active-agents-ui';
const viewports = [{width: 1480, height: 940}, {width: 980, height: 620}, {width: 780, height: 720}];
const luminance = color => {
  const channels = color.match(/[\d.]+/g).slice(0, 3).map(value => {
    const channel = Number(value) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
};
await mkdir(output, {recursive: true});
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined});
try {
  for (const {viewport, visualTheme} of viewports.flatMap(viewport => ['original', 'monolith'].map(visualTheme => ({viewport, visualTheme})))) {
    const page = await browser.newPage({viewport});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(value => localStorage.setItem('xterm.settings', JSON.stringify({visualTheme: value})), visualTheme);
    await page.goto(url);
    await page.getByText('Session connected', {exact: true}).waitFor();
    const counter = page.locator('.active-agents');
    const expectCount = async count => {
      if (!count) return counter.waitFor({state: 'detached'});
      await page.waitForFunction(expected => document.querySelector('.active-agents')?.textContent?.trim() === expected,
        `${count} ${count === 1 ? 'agent' : 'agents'} running`);
      assert.equal(await counter.getAttribute('role'), 'status');
    };
    await expectCount(0);
    const first = await page.evaluate(() => window.agentsTest.terminals()[0]);
    await page.evaluate(id => window.agentsTest.agent(id), first);
    await expectCount(1);
    await page.evaluate(() => window.agentsTest.command('split'));
    await page.waitForFunction(() => window.agentsTest.terminals().length === 2);
    const second = await page.evaluate(() => window.agentsTest.terminals()[1]);
    await page.evaluate(id => window.agentsTest.agent(id, 'working'), second);
    await expectCount(2);
    await page.evaluate(() => window.agentsTest.command('new-tab'));
    await page.waitForFunction(() => window.agentsTest.terminals().length === 3);
    const third = await page.evaluate(() => window.agentsTest.terminals()[2]);
    await expectCount(2);
    await page.evaluate(id => window.agentsTest.agent(id), third);
    await expectCount(3);
    for (const theme of ['light', 'dark']) {
      if (theme === 'dark') await page.getByRole('button', {name: 'Switch to dark mode', exact: true}).click();
      await page.waitForFunction(expected => document.documentElement.dataset.theme === expected, theme);
      const appearance = await counter.evaluate(element => {
        const box = element.getBoundingClientRect();
        const next = document.querySelector('.app-status > div:last-child').getBoundingClientRect();
        return {fits: box.left >= 0 && box.right < next.left && box.bottom <= innerHeight,
          foreground: getComputedStyle(element).color,
          background: getComputedStyle(element.closest('.app-status')).backgroundColor,
          visualTheme: document.documentElement.dataset.visualTheme};
      });
      assert.equal(appearance.fits, true, `${visualTheme} ${theme} counter fits at ${viewport.width}px`);
      assert.equal(appearance.visualTheme, visualTheme);
      const foreground = luminance(appearance.foreground), background = luminance(appearance.background);
      const contrast = (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
      assert.ok(contrast >= 4.5, `${visualTheme} ${theme} counter contrast is ${contrast.toFixed(2)}:1`);
      await page.screenshot({path: path.join(output, `${viewport.width}-${visualTheme}-${theme}.png`)});
    }
    await page.evaluate(id => window.agentsTest.agent(id, 'ready'), first);
    await page.evaluate(id => window.agentsTest.agent(id, 'attention'), second);
    await expectCount(3);
    await page.evaluate(id => window.agentsTest.agent(id, null), first);
    await expectCount(2);
    await page.evaluate(id => window.agentsTest.exit(id), second);
    await expectCount(1);
    await page.getByRole('tab').first().click();
    await expectCount(1);
    await page.evaluate(id => window.agentsTest.ssh(id, true), first);
    await expectCount(1);
    await page.evaluate(id => window.agentsTest.agent(id), first);
    await expectCount(2);
    await page.evaluate(id => {window.agentsTest.agent(id, null); window.agentsTest.ssh(id, false);}, first);
    await page.getByRole('tab').nth(1).getByTitle('Close tab', {exact: true}).click();
    await expectCount(0);
    await page.getByRole('button', {name: 'Restart session', exact: true}).click();
    await page.waitForFunction(previous => window.agentsTest.terminals().length === 2 && !window.agentsTest.terminals().includes(previous), second);
    await expectCount(0);
    const restarted = await page.evaluate(() => window.agentsTest.terminals()[1]);
    await page.evaluate(id => window.agentsTest.agent(id), restarted);
    await expectCount(1);
    await page.getByTitle('Close pane', {exact: true}).nth(1).click();
    await expectCount(0);
    await page.evaluate(id => window.agentsTest.agent(id), first);
    await expectCount(1);
    await page.getByRole('tab').first().getByTitle('Close tab', {exact: true}).click();
    await expectCount(0);
    assert.deepEqual(errors, [], 'No page errors or unhandled rejections');
    console.log(`PASS ${visualTheme} ${viewport.width}: global count, hidden tabs, splits, zero state, stop, exit, SSH, restart, close and light/dark layout`);
    await page.close();
  }
} finally {
  await browser.close();
}
