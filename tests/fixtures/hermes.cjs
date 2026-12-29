// Local Hermes status-bar fixture; never contacts an LLM or reads credentials.
process.stdin.setRawMode?.(true);
process.stdin.resume();
let model = 'claude-opus-4-6';
const draw = () => process.stdout.write(`\x1b[2J\x1b[HLocal Hermes fixture\r\nWaiting for input\r\n☤ ${model} │ 0% context │ 0:03\r\n`);
draw();
process.stdin.on('data', data => {
  if (data.includes(3)) process.exit(0);
  if (data.includes(109)) { model = 'Qwen3:32b'; draw(); }
  if (data.includes(119)) process.stdout.write('Thinking (esc to interrupt)\r\n');
  if (data.includes(100)) process.stdout.write('Task completed\r\n');
});
