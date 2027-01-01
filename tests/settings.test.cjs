const {test} = require('node:test');
const assert = require('node:assert/strict');

test('visual themes migrate independently from color mode and terminal preferences', async () => {
  const {createServer} = await import('vite');
  const server = await createServer({server: {middlewareMode: true, hmr: false}, appType: 'custom', optimizeDeps: {noDiscovery: true, include: []}});
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  let saved = '{}';
  Object.defineProperty(globalThis, 'localStorage', {configurable: true, value: {getItem: () => saved}});
  try {
    const {loadSettings, terminalTheme, themeColors, monolithColors, b42Colors} = await server.ssrLoadModule('/src/settings.ts');
    saved = JSON.stringify({theme: 'dark', fontSize: 17, lineHeight: 1.25, background: 'clean', motion: false});
    const {theme, visualTheme, fontSize, lineHeight, background, motion} = loadSettings();
    assert.deepEqual({theme, visualTheme, fontSize, lineHeight, background, motion}, {theme: 'dark', visualTheme: 'original', fontSize: 17, lineHeight: 1.25, background: 'clean', motion: false});
    for (const [visualTheme, palette] of [['monolith', monolithColors], ['b42', b42Colors]]) {
      for (const theme of ['light', 'dark']) {
        saved = JSON.stringify({theme, visualTheme, fontSize: 17});
        const settings = loadSettings();
        assert.equal(settings.visualTheme, visualTheme);
        assert.equal(settings.theme, theme);
        assert.equal(terminalTheme(settings).background, palette[theme].background);
        assert.notEqual(terminalTheme(settings).background, themeColors[theme].background);
        assert.equal(settings.fontSize, 17);
      }
    }
    saved = JSON.stringify({theme: 'invalid', visualTheme: '<invalid>'});
    assert.equal(loadSettings().visualTheme, 'original');
    assert.equal(loadSettings().theme, 'light');
    saved = 'invalid json';
    assert.equal(loadSettings().visualTheme, 'original');
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
    await server.close();
  }
});
