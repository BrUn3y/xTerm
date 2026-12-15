const {test} = require('node:test');
const assert = require('node:assert/strict');
const {once} = require('node:events');
const {mkdtempSync, rmSync} = require('node:fs');
const {createServer} = require('node:net');
const {tmpdir} = require('node:os');
const path = require('node:path');
const {DiscordPresence} = require('../electron/discord-presence.cjs');

function packet(opcode, payload) {
  const body = Buffer.from(JSON.stringify(payload));
  const header = Buffer.alloc(8);
  header.writeUInt32LE(opcode);
  header.writeUInt32LE(body.length, 4);
  return Buffer.concat([header, body]);
}

async function* packets(socket) {
  let buffer = Buffer.alloc(0);
  for await (const chunk of socket) {
    buffer = Buffer.concat([buffer, chunk]);
    while (buffer.length >= 8 && buffer.length >= 8 + buffer.readUInt32LE(4)) {
      const end = 8 + buffer.readUInt32LE(4);
      yield {opcode: buffer.readUInt32LE(), payload: JSON.parse(buffer.subarray(8, end))};
      buffer = buffer.subarray(end);
    }
  }
}

test('only publishes xTerm’s name, logo, and timer, and clears the activity on opt-out', {timeout: 3000}, async context => {
  const directory = mkdtempSync(path.join(process.platform === 'darwin' ? '/tmp' : tmpdir(), 'xt-rpc-'));
  const endpoint = process.platform === 'win32' ? `\\\\?\\pipe\\${path.basename(directory)}` : path.join(directory, 'discord-ipc-0');
  const presence = new DiscordPresence({paths: [endpoint], retryDelay: 25});
  const server = createServer();
  const connections = new Set();
  server.on('connection', socket => {
    connections.add(socket);
    socket.once('close', () => connections.delete(socket));
  });
  context.after(async () => {
    presence.setEnabled(false);
    for (const socket of connections) socket.destroy();
    await new Promise(resolve => server.close(resolve));
    rmSync(directory, {recursive: true, force: true});
  });

  const started = Math.floor(Date.now() / 1000);
  presence.setEnabled(true);
  const connected = once(server, 'connection');
  await once(server.listen(endpoint), 'listening');
  const [socket] = await connected;
  const stream = packets(socket);
  assert.deepEqual((await stream.next()).value, {opcode: 0, payload: {v: 1, client_id: '1582207836858097878'}});

  const ready = packet(1, {cmd: 'DISPATCH', evt: 'READY'});
  socket.write(ready.subarray(0, 4));
  socket.write(Buffer.concat([ready.subarray(4), packet(3, {ping: true})]));
  const {opcode, payload} = (await stream.next()).value;
  assert.equal(opcode, 1);
  assert.equal(payload.cmd, 'SET_ACTIVITY');
  assert.equal(payload.args.pid, process.pid);
  const timestamp = payload.args.activity.timestamps.start;
  assert.ok(timestamp >= started && timestamp <= Math.floor(Date.now() / 1000));
  assert.deepEqual(payload.args.activity, {
    type: 0,
    timestamps: {start: timestamp},
    assets: {large_image: 'xterm_logo', large_text: 'xTerm'},
  });
  assert.deepEqual((await stream.next()).value, {opcode: 4, payload: {ping: true}});
  socket.write(packet(1, {cmd: 'SET_ACTIVITY', nonce: payload.nonce}));

  presence.setEnabled(false);
  const cleared = (await stream.next()).value;
  assert.equal(cleared.opcode, 1);
  assert.equal(cleared.payload.cmd, 'SET_ACTIVITY');
  assert.deepEqual(cleared.payload.args, {pid: process.pid, activity: null});
  assert.equal((await stream.next()).done, true);
});
