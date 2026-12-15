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
  #connection;
  #retry;
  #update;
  #startedAt = null;
  #workingAgents = 0;
  #lastPublish = -Infinity;

  constructor({paths = discordPaths(), retryDelay = 15000, minUpdateInterval = 5000} = {}) {
    this.paths = paths;
    this.retryDelay = retryDelay;
    this.minUpdateInterval = minUpdateInterval;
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
    clearTimeout(this.#update);
    const connection = this.#connection;
    this.#connection = undefined;
    const socket = connection?.socket;
    if (connection?.sentCount !== undefined && socket.writable) {
      socket.setTimeout(1000);
      socket.end(activityFrame(null));
    } else {
      socket?.destroy();
    }
  }

  setWorkingAgents(count) {
    if (count === this.#workingAgents) return;
    this.#workingAgents = count;
    this.#flush();
  }

  #flush() {
    clearTimeout(this.#update);
    const connection = this.#connection;
    if (!connection?.ready || connection.pending || connection.sentCount === this.#workingAgents) return;
    const wait = this.#lastPublish + this.minUpdateInterval - performance.now();
    if (wait > 0) {
      this.#update = setTimeout(() => this.#flush(), Math.ceil(wait)).unref();
      return;
    }
    const count = this.#workingAgents;
    this.#lastPublish = performance.now();
    connection.sentCount = count;
    connection.pending = randomUUID();
    connection.socket.setTimeout(5000);
    connection.socket.write(activityFrame({
      type: 0,
      timestamps: {start: this.#startedAt},
      assets: {large_image: 'xterm_logo', large_text: 'xTerm'},
      ...(count > 0 ? {details: `${count} ${count === 1 ? 'Agent' : 'Agents'}`} : {}),
    }, connection.pending));
  }

  #connect(index) {
    if (index >= this.paths.length) {
      this.#retry = setTimeout(() => this.#connect(0), this.retryDelay).unref();
      return;
    }
    const socket = createConnection(this.paths[index]);
    const connection = {socket, ready: false, sentCount: undefined, pending: null};
    this.#connection = connection;
    let buffer = Buffer.alloc(0);
    let published = false;
    socket.setTimeout(5000, () => socket.destroy());
    socket.on('error', () => socket.destroy());
    socket.once('connect', () => {
      socket.write(frame(HANDSHAKE, {v: 1, client_id: APPLICATION_ID}));
    });
    socket.once('close', () => {
      if (this.#connection !== connection) return;
      this.#connection = undefined;
      clearTimeout(this.#update);
      this.#connect(published ? this.paths.length : index + 1);
    });
    socket.on('data', chunk => {
      if (this.#connection !== connection) return;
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
        if (message?.cmd === 'DISPATCH' && message.evt === 'READY' && !connection.ready) {
          connection.ready = true;
          socket.setTimeout(0);
          this.#flush();
        } else if (connection.pending && message?.nonce === connection.pending) {
          if (message.evt === 'ERROR') { socket.destroy(); return; }
          if (message.cmd === 'SET_ACTIVITY') {
            published = true;
            connection.pending = null;
            socket.setTimeout(0);
            this.#flush();
          }
        }
      }
    });
  }
}

module.exports = {DiscordPresence};
