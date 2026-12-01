const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const pty = require('node-pty');
const {createShellIntegration, CwdTracker, quote} = require('../electron/shell.cjs');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(check, message) {
  const deadline = Date.now() + 5000;
  while (!check()) {if (Date.now() > deadline) throw new Error(message); await delay(20);}
}

for (const shell of ['/bin/zsh','/bin/bash'].filter(fs.existsSync)) {
  const zsh = shell.endsWith('zsh');
  test(`${path.basename(shell)}: Up/Down recall, immediate persistence and sharing survive shell termination`, {timeout: 20000}, async () => {
    const home = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'xterm-history-')));
    const sessions = [];
    const env = {...process.env, HOME: home, ZDOTDIR: home, TERM: 'xterm-256color', TERM_PROGRAM: 'xTerm'};
    for (const key of ['HISTFILE','HISTSIZE','SAVEHIST','HISTFILESIZE','HISTCONTROL','HISTIGNORE']) delete env[key];
    fs.writeFileSync(path.join(home, zsh ? '.zshrc' : '.bash_profile'), zsh ? "PROMPT='HISTORY_TEST> '\n" : "PS1='HISTORY_TEST> '\n");
    const start = async () => {
      const integration = createShellIntegration(shell, env);
      const state = {output: '', prompts: 0, exited: false, integration};
      const tracker = new CwdTracker(() => {}, ready => {if (ready) state.prompts++;});
      state.terminal = pty.spawn(shell, integration.args, {cwd: home, cols: 120, rows: 24, env: {...env, ...integration.env}});
      state.terminal.onData(data => {state.output += data; tracker.push(data);});
      state.terminal.onExit(() => {state.exited = true;});
      sessions.push(state);
      await until(() => state.prompts > 0, 'Shell did not reach its first prompt');
      return state;
    };
    const enter = async (state, input) => {
      const prompts = state.prompts;
      state.output = '';
      state.terminal.write(input + '\r');
      await until(() => state.prompts > prompts, 'Shell did not return to its prompt');
    };
    try {
      const first = await start();
      await enter(first, "printf 'RECALL_%s\\n' FIRST");
      await enter(first, "printf 'RECALL_%s\\n' SECOND");
      const file = path.join(home, zsh ? '.zsh_history' : '.bash_history');
      assert.ok(fs.existsSync(file), 'Commands must be saved before the shell exits');
      assert.match(fs.readFileSync(file, 'utf8'), /FIRST/);
      assert.match(fs.readFileSync(file, 'utf8'), /SECOND/);
      await enter(first, '\x1b[A\x1b[B');
      assert.doesNotMatch(first.output, /RECALL_SECOND\r?\n/, 'Down returns to the empty draft; arrows never execute commands');
      await enter(first, '\x1b[A\x1b[A');
      assert.match(first.output, /RECALL_FIRST\r?\n/, 'Up traverses older commands');
      first.terminal.kill();
      await until(() => first.exited, 'First shell did not stop');
      const second = await start();
      await enter(second, '\x1b[A');
      assert.match(second.output, /RECALL_FIRST\r?\n/, 'A reopened shell recalls the saved command');
      const third = await start();
      await enter(second, "printf 'SHARED_%s\\n' LIVE");
      await enter(third, '');
      await enter(third, '\x1b[A');
      assert.match(third.output, /SHARED_LIVE\r?\n/, 'Another open terminal can import the saved history');
    } finally {
      for (const session of sessions) {
        if (!session.exited) session.terminal.kill();
      }
      await delay(80);
      for (const session of sessions) session.integration.cleanup();
      fs.rmSync(home, {recursive: true, force: true, maxRetries: 4, retryDelay: 25});
    }
  });
  test(`${path.basename(shell)}: explicit custom history and disabled history stay respected`, {timeout: 10000}, async () => {
    const home = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'xterm-history-options-')));
    const custom = path.join(home, 'custom history');
    const config = path.join(home, zsh ? '.zshrc' : '.bash_profile');
    try {
      for (const disabled of [false,true]) {
        fs.writeFileSync(config, disabled ? 'unset HISTFILE\n' : `HISTFILE=${quote(custom)}\n`);
        const env = {...process.env, HOME: home, ZDOTDIR: home, TERM: 'xterm-256color', TERM_PROGRAM: 'xTerm'};
        delete env.HISTFILE;
        const integration = createShellIntegration(shell, env);
        let prompts = 0, exited = false;
        const tracker = new CwdTracker(() => {}, ready => {if (ready) prompts++;});
        const terminal = pty.spawn(shell, integration.args, {cwd: home, cols: 120, rows: 24, env: {...env, ...integration.env}});
        terminal.onData(data => tracker.push(data)); terminal.onExit(() => {exited = true;});
        try {
          await until(() => prompts > 0, 'Options shell did not start');
          const before = prompts;
          terminal.write(disabled ? "printf 'DISABLED_HISTORY\\n'\r" : "printf 'CUSTOM_HISTORY\\n'\r");
          await until(() => prompts > before, 'Options shell did not return');
          if (!disabled) assert.match(fs.readFileSync(custom, 'utf8'), /CUSTOM_HISTORY/);
          else assert.doesNotMatch(fs.readFileSync(custom, 'utf8'), /DISABLED_HISTORY/);
        } finally {
          terminal.kill(); await until(() => exited, 'Options shell did not stop'); integration.cleanup();
        }
      }
      assert.equal(fs.existsSync(path.join(home, zsh ? '.zsh_history' : '.bash_history')), false);
    } finally {fs.rmSync(home, {recursive: true, force: true, maxRetries: 4, retryDelay: 25});}
  });
}
