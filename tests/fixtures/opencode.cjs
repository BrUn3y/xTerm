// Local OpenCode-shaped TUI: no provider, credentials or network requests.
process.stdin.setRawMode(true);
process.stdin.resume();
let switched = false;
const draw = () => {
  const row = Math.max(8, Math.floor(process.stdout.rows / 2));
  const model = switched ? 'Claude Sonnet 4.6' : 'GPT-6.1 Sol';
  process.stdout.write('\x1b[2J\x1b[H\x1b[38;2;238;238;238m\x1b[48;2;8;8;8m');
  process.stdout.write('\x1b[2;3H█▀▀█ █▀▀█ █▀▀█ █▀▀▄ █▀▀▀ █▀▀█ █▀▀█ █▀▀█');
  process.stdout.write('\x1b[3;3H█  █ █  █ █▀▀▀ █  █ █    █  █ █  █ █▀▀▀');
  process.stdout.write('\x1b[4;3H▀▀▀▀ █▀▀▀ ▀▀▀▀ ▀▀▀▀ ▀▀▀▀ ▀▀▀▀ ▀▀▀▀ ▀▀▀▀');
  process.stdout.write(`\x1b[${row};3H┃  \x1b[34mBuild\x1b[90m · \x1b[97m${model}\x1b[90m ICA Global Instance`);
  process.stdout.write(`\x1b[${row + 2};3Hshift+tab agents  ctrl+p commands\x1b[0m`);
};
process.stdout.write('\x1b[?1049h\x1b[?25l');
draw();
process.stdout.on('resize', draw);
process.stdin.on('data', data => {
  if (data.includes(3)) {
    process.stdout.write('\x1b[?1049l\x1b[?25h');
    process.exit(0);
  }
  if (data.includes(109)) {switched = true; draw();}
});
