const {test} = require('node:test');
const assert = require('node:assert/strict');
const {Terminal} = require('@xterm/headless');

test('screen reports retain a centered composer, color boundaries and wide characters', async () => {
  const {createServer} = await import('vite');
  const server = await createServer({server: {middlewareMode: true, hmr: false}, appType: 'custom',
    optimizeDeps: {noDiscovery: true, include: []}});
  const terminal = new Terminal({cols: 120, rows: 50, allowProposedApi: true});
  try {
    const {terminalViewLines, blockGlyphBackground} = await server.ssrLoadModule('/src/terminal-appearance.ts');
    assert.deepEqual(blockGlyphBackground('█▀▀█'), {
      image: 'linear-gradient(currentColor, currentColor), linear-gradient(currentColor, currentColor), linear-gradient(currentColor, currentColor)',
      size: '25% 100%, 50% 50%, 25% 100%', position: '0% top, 50% top, 100% top',
    });
    assert.equal(blockGlyphBackground('▄').position, '0% bottom');
    assert.equal(blockGlyphBackground('▀ text'), null, 'Ordinary text keeps font rendering');
    assert.equal(blockGlyphBackground('   '), null);
    await new Promise(resolve => terminal.write(
      '\x1b[?1049h\x1b[20;1H┃  \x1b[34mBuild\x1b[90m · \x1b[97mGPT-6.1 Sol\x1b[90m ICA Global Instance' +
      '\x1b[22;1H日本語\x1b[24;1Hshift+tab agents  ctrl+p commands', resolve));
    const lines = terminalViewLines(terminal);
    assert.equal(lines.length, 3);
    assert.match(lines[0], /Build\t · \tGPT-6\.1 Sol\t ICA Global Instance/);
    assert.equal(lines[1], '日本語');
    const {modelFromOutput} = require('../electron/agents.cjs');
    assert.equal(modelFromOutput(lines.join('\n'), 'opencode'), 'GPT-6.1 Sol');
    await new Promise(resolve => terminal.write('\x1b[2J\x1b[H' + 'row\r\n'.repeat(12), resolve));
    assert.equal(terminalViewLines(terminal).length, 8, 'IPC reports stay bounded');
    terminal.resize(36, 50);
    await new Promise(resolve => terminal.write('\x1b[2J\x1b[Hno sandbox · gemini-2.5-pro · 98% context left', resolve));
    assert.equal(modelFromOutput(terminalViewLines(terminal).join('\n'), 'gemini'), 'gemini-2.5-pro');
    terminal.resize(20, 50);
    await new Promise(resolve => terminal.write('\x1b[2J\x1b[Hauto · Gemini 4 Hydrogen · high', resolve));
    assert.equal(modelFromOutput(terminalViewLines(terminal).join('\n'), 'antigravity'), 'Gemini 4 Hydrogen');
  } finally {
    terminal.dispose();
    await server.close();
  }
});
