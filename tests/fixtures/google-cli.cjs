// Local Google CLI-shaped TUIs. No credentials, provider calls or network.
module.exports = provider => {
  let switched = false, working = false;
  process.stdin.setRawMode(true);
  process.stdin.resume();
  const draw = () => {
    const model = provider === 'antigravity' ? switched ? 'Gemini 4 Neon' : 'Gemini 4 Hydrogen'
      : switched ? 'gemini-2.5-flash' : 'gemini-2.5-pro';
    const row = Math.max(10, Math.floor(process.stdout.rows / 2));
    process.stdout.write('\x1b[2J\x1b[H');
    process.stdout.write(provider === 'antigravity' ? 'Antigravity CLI 1.5.21\r\nGemini 4 Hydrogen (High)' : 'Gemini CLI');
    process.stdout.write(`\x1b[${row};1H${working ? 'Thinking (esc to cancel)' : 'Waiting for input'}`);
    process.stdout.write(`\x1b[${row + 2};1H${provider === 'antigravity' ? `auto · ${model} · high` : `~/project · no sandbox · ${model} · 98% context left`}`);
  };
  process.stdout.write('\x1b[?1049h');
  draw();
  process.stdout.on('resize', draw);
  process.stdin.on('data', data => {
    if (data.includes(3)) {process.stdout.write('\x1b[?1049l'); process.exit(0);}
    if (data.includes(109)) switched = true;
    if (data.includes(119)) working = true;
    if (data.includes(114)) working = false;
    draw();
  });
};
