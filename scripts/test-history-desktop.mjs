import {_electron as electron} from 'playwright';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../',import.meta.url));
const executablePath = process.env.XTERM_DESKTOP_TEST_EXECUTABLE;
for (const shell of ['/bin/zsh','/bin/bash'].filter(existsSync)) {
  const home = await mkdtemp(path.join(os.tmpdir(),'xterm-history-ui-'));
  let app;
  const options = {executablePath, cwd:home,
    args:[...(executablePath ? [] : [root]),`--user-data-dir=${path.join(home,'user-data')}`,...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])],
    env:{...process.env,HOME:home,ZDOTDIR:home,SHELL:shell,XDG_CONFIG_HOME:home,XTERM_DEV_URL:'',ELECTRON_RUN_AS_NODE:'',XTERM_START_HIDDEN:'1'},
  };
  for (const key of ['HISTFILE','HISTSIZE','HISTFILESIZE','SAVEHIST','HISTIGNORE','HISTCONTROL']) delete options.env[key];
  const last = () => [...document.querySelectorAll('.xterm-rows > div')].map(row => row.textContent.trim()).filter(Boolean).at(-1) || '';
  const draft = (page, word) => page.waitForFunction(word => {
    const line=[...document.querySelectorAll('.xterm-rows > div')].map(row=>row.textContent.trim()).filter(Boolean).at(-1)||'';
    return line.includes('HISTORY_UI>') && (word ? line.includes('printf') && line.includes(word) : !line.includes('printf'));
  },word);
  try {
    await writeFile(path.join(home,shell.endsWith('zsh') ? '.zshrc' : '.bash_profile'),"PS1='HISTORY_UI> '\n");
    app = await electron.launch(options);
    let page = await app.firstWindow();
    await page.waitForFunction(() => [...document.querySelectorAll('.xterm-rows > div')].some(row => row.textContent.includes('HISTORY_UI>')));
    let input = page.getByRole('textbox',{name:'Terminal input',exact:true});
    for (const word of ['FIRST','SECOND']) {
      await input.pressSequentially(`printf 'UI_RECALL_%s\\n' ${word}`);
      await input.press('Enter');
      await page.waitForFunction(word => document.querySelector('.xterm-rows')?.textContent.includes(`UI_RECALL_${word}`),word);
    }
    await input.press('ArrowUp');
    await draft(page,'SECOND');
    assert.match(await page.evaluate(last),/printf.*SECOND/);
    await input.press('ArrowDown');
    await draft(page,'');
    assert.doesNotMatch(await page.evaluate(last),/printf/,'Down restores the empty draft');
    await input.press('ArrowUp'); await input.press('ArrowUp');
    await draft(page,'FIRST');
    assert.match(await page.evaluate(last),/printf.*FIRST/,'The actual Up key traverses history');
    await input.press('Control+u');
    await app.close();
    app = await electron.launch(options);
    page = await app.firstWindow();
    await page.waitForFunction(() => document.querySelector('.xterm-rows')?.textContent.includes('HISTORY_UI>'));
    input = page.getByRole('textbox',{name:'Terminal input',exact:true});
    await input.press('ArrowUp');
    await draft(page,'SECOND');
    assert.match(await page.evaluate(last),/printf.*SECOND/,'Commands survive closing the entire app');
    await input.press('ArrowDown');
    await draft(page,'');
    assert.doesNotMatch(await page.evaluate(last),/printf/);
    console.log(`PASS ${shell}: native ArrowUp/ArrowDown, older commands, empty draft and persisted history after app restart.`);
  } finally {await app?.close(); await rm(home,{recursive:true,force:true});}
}
