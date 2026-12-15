const {randomUUID} = require('node:crypto');
const {createConnection} = require('node:net');
const path = require('node:path');

const APPLICATION_ID = '1582207836858097878';
const HEADER_SIZE = 8;
const MAX_PAYLOAD = 64 * 1024;
const HANDSHAKE = 0;
const FRAME = 1;
const CLOSE = 2;
const PING = 3;
const PONG = 4;

function discordPaths() {
  const names = Array.from({length: 10}, (_, index) => `discord-ipc-${index}`);
  if (process.platform === 'win32') return names.map(name => `\\\\?\\pipe\\${name}`);
  const {XDG_RUNTIME_DIR, TMPDIR, TMP, TEMP} = process.env;
  const directories = new Set([XDG_RUNTIME_DIR, TMPDIR, TMP, TEMP, '/tmp'].filter(value => value && path.isAbsolute(value)).map(value => path.resolve(value)));
  return [...directories].flatMap(directory => names.map(name => path.join(directory, name)));
}

function frame(opcode, payload) {
  const body = Buffer.isBuffer(payload) ? payload : Buffer.from(JSON.stringify(payload));
  const header = Buffer.alloc(HEADER_SIZE);
  header.writeUInt32LE(opcode, 0);
  header.writeUInt32LE(body.length, 4);
  return Buffer.concat([header, body]);
}

function activityFrame(activity, nonce = randomUUID()) {
  return frame(FRAME, {cmd: 'SET_ACTIVITY', args: {pid: process.pid, activity}, nonce});
}

class DiscordPresence {
  #socket;
  #retry;
  #startedAt = null;
  #activitySent = false;

  constructor({paths = discordPaths(), retryDelay = 15000} = {}) {
    this.paths = paths;
    this.retryDelay = retryDelay;
  }

  setEnabled(enabled) {
    if (enabled === (this.#startedAt !== null)) return;
    if (enabled) {
      this.#startedAt = Math.floor(Date.now() / 1000);
      this.#connect(0);
      return;
    }
    this.#startedAt = null;
    clearTimeout(this.#retry);
    const socket = this.#socket;
    this.#socket = undefined;
    if (socket && this.#activitySent && socket.writable) {
      socket.setTimeout(1000);
      socket.end(activityFrame(null));
    } else {
      socket?.destroy();
    }
    this.#activitySent = false;
  }

  #connect(index) {
    if (index >= this.paths.length) {
      this.#retry = setTimeout(() => this.#connect(0), this.retryDelay).unref();
      return;
    }
    const socket = createConnection(this.paths[index]);
    this.#socket = socket;
    let buffer = Buffer.alloc(0);
    let published = false;
    const nonce = randomUUID();
    socket.setTimeout(5000, () => socket.destroy());
    socket.on('error', () => socket.destroy());
    socket.once('connect', () => {
      socket.write(frame(HANDSHAKE, {v: 1, client_id: APPLICATION_ID}));
    });
    socket.once('close', () => {
      if (this.#socket !== socket) return;
      this.#socket = undefined;
      this.#activitySent = false;
      this.#connect(published ? this.paths.length : index + 1);
    });
    socket.on('data', chunk => {
      if (this.#socket !== socket) return;
      buffer = Buffer.concat([buffer, chunk]);
      while (buffer.length >= HEADER_SIZE) {
        const opcode = buffer.readUInt32LE(0);
        const length = buffer.readUInt32LE(4);
        if (opcode === CLOSE || length > MAX_PAYLOAD) { socket.destroy(); return; }
        if (buffer.length < HEADER_SIZE + length) return;
        const body = buffer.subarray(HEADER_SIZE, HEADER_SIZE + length);
        buffer = buffer.subarray(HEADER_SIZE + length);
        if (opcode === PING) socket.write(frame(PONG, body));
        if (opcode !== FRAME) continue;
        let message;
        try { message = JSON.parse(body.toString()); } catch { socket.destroy(); return; }
        if (message?.cmd === 'DISPATCH' && message.evt === 'READY' && !this.#activitySent) {
          this.#activitySent = true;
          socket.write(activityFrame({
            type: 0,
            timestamps: {start: this.#startedAt},
            assets: {large_image: 'xterm_logo', large_text: 'xTerm'},
          }, nonce));
        } else if (message?.nonce === nonce && message.evt === 'ERROR') {
          socket.destroy();
          return;
        } else if (message?.nonce === nonce && message.cmd === 'SET_ACTIVITY') {
          published = true;
          socket.setTimeout(0);
        }
      }
    });
  }
}

module.exports = {DiscordPresence};
