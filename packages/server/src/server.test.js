import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const serverJs = fileURLToPath(new URL('./server.js', import.meta.url));

/**
 * @param {import('node:http').Server} server
 * @param {number} port
 */
function listen(server, port) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => {
      server.removeListener('error', reject);
      resolve(undefined);
    });
  });
}

/**
 * @param {import('node:http').Server} server
 */
function close(server) {
  return new Promise((resolve) => {
    server.close(() => resolve(undefined));
  });
}

/**
 * @param {number} count
 * @returns {Promise<{ start: number, holders: import('node:http').Server[] }>}
 */
async function occupyConsecutive(count) {
  for (let attempt = 0; attempt < 20; attempt++) {
    const probe = http.createServer();
    await listen(probe, 0);
    const address = probe.address();
    const start = typeof address === 'object' && address ? address.port : 0;
    await close(probe);

    /** @type {import('node:http').Server[]} */
    const holders = [];
    try {
      for (let offset = 0; offset < count; offset++) {
        const holder = http.createServer();
        await listen(holder, start + offset);
        holders.push(holder);
      }
      return { start, holders };
    } catch {
      await Promise.all(holders.map(close));
    }
  }
  throw new Error('could not reserve ports');
}

/**
 * @param {number} port
 * @param {{ root?: string, args?: string[] }} [options]
 */
function start(port, options = {}) {
  const root = options.root ?? os.tmpdir();
  const args = options.args ?? [];
  const child = spawn(process.execPath, [serverJs, root, '--host', '127.0.0.1', '--port', String(port), ...args], {
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout?.setEncoding('utf8');
  child.stderr?.setEncoding('utf8');

  /** @type {Promise<number>} */
  const bound = new Promise((resolve, reject) => {
    let output = '';
    let settled = false;
    const timer = setTimeout(() => {
      finish(new Error(`timed out waiting for listen\n${output}`));
    }, 5000);
    /**
     * @param {number | Error} result
     */
    function finish(result) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (result instanceof Error) reject(result);
      else resolve(result);
    }
    child.stdout?.on('data', (chunk) => {
      output += chunk;
      const match = output.match(/Serving on http:\/\/127\.0\.0\.1:(\d+)/);
      if (match?.[1]) finish(Number(match[1]));
    });
    child.on('exit', (code) => {
      finish(new Error(`server exited ${code}\n${output}`));
    });
    child.on('error', (error) => {
      finish(error);
    });
  });

  return { child, bound };
}

/**
 * @param {import('node:child_process').ChildProcess} child
 */
async function stop(child) {
  if (child.exitCode != null || child.signalCode != null) return;
  if (!child.pid) return;
  child.kill();
  await once(child, 'exit');
}

/**
 * @param {(root: string) => Promise<void>} setup
 * @param {(port: number, root: string) => Promise<void>} fn
 * @param {string[]} [args]
 * @returns {Promise<void>}
 */
async function withServer(setup, fn, args = []) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'server-test-'));
  try {
    await setup(root);
    const { start: port, holders } = await occupyConsecutive(1);
    await close(holders[0]);
    const { child, bound } = start(port, { root, args });
    try {
      await fn(await bound, root);
    } finally {
      await stop(child);
    }
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}

describe('listing', () => {
  it('lists a directory when index.html is absent', async () => {
    await withServer(
      async (root) => {
        await fs.mkdir(path.join(root, 'sub'));
        await fs.writeFile(path.join(root, 'a.png'), 'a');
        await fs.writeFile(path.join(root, 'space name.png'), 'b');
        await fs.writeFile(path.join(root, '&.png'), 'c');
        await fs.writeFile(path.join(root, 'sub', 'b.wav'), 'd');
      },
      async (port) => {
        const res = await fetch(`http://127.0.0.1:${port}/`);
        assert.equal(res.status, 200);
        assert.equal(res.headers.get('content-type'), 'text/html; charset=utf-8');
        assert.equal(res.headers.get('cache-control'), 'no-store');
        const html = await res.text();
        assert.match(html, /<a href="a\.png">a\.png<\/a>/);
        assert.match(html, /<a href="sub\/">sub\/<\/a>/);
        assert.match(html, /<a href="space%20name\.png">space name\.png<\/a>/);
        assert.match(html, /<a href="%26\.png">&amp;\.png<\/a>/);
        assert.doesNotMatch(html, /index\.html/);
      },
    );
  });

  it('serves index.html instead of listing the directory', async () => {
    await withServer(
      async (root) => {
        await fs.writeFile(path.join(root, 'index.html'), '<p>index</p>');
        await fs.writeFile(path.join(root, 'a.png'), 'a');
      },
      async (port) => {
        const res = await fetch(`http://127.0.0.1:${port}/`);
        const html = await res.text();
        assert.match(html, /<p>index<\/p>/);
        assert.doesNotMatch(html, /<a href=/);
      },
    );
  });

  it('filters entries with allow / deny', async () => {
    await withServer(
      async (root) => {
        await fs.mkdir(path.join(root, 'secret'));
        await fs.writeFile(path.join(root, 'keep.txt'), 'a');
        await fs.writeFile(path.join(root, 'drop.map'), 'b');
        await fs.writeFile(path.join(root, 'secret', 'x.txt'), 'c');
      },
      async (port) => {
        const res = await fetch(`http://127.0.0.1:${port}/`);
        const html = await res.text();
        assert.match(html, /<a href="keep\.txt">keep\.txt<\/a>/);
        assert.doesNotMatch(html, /drop\.map/);
        assert.doesNotMatch(html, /secret/);
      },
      ['--deny', '**/*.map', '--deny', '**/secret/**'],
    );
  });

  it('answers HEAD for a listing without a body', async () => {
    await withServer(
      async (root) => {
        await fs.writeFile(path.join(root, 'a.png'), 'a');
      },
      async (port) => {
        const res = await fetch(`http://127.0.0.1:${port}/`, { method: 'HEAD' });
        assert.equal(res.status, 200);
        assert.equal(res.headers.get('content-type'), 'text/html; charset=utf-8');
        assert.equal(await res.text(), '');
      },
    );
  });
});

describe('listen', () => {
  it('keeps the requested port when it is free', async () => {
    const { start: port, holders } = await occupyConsecutive(1);
    await close(holders[0]);
    const { child, bound } = start(port);
    try {
      assert.equal(await bound, port);
    } finally {
      await stop(child);
    }
  });

  it('uses the next port when the requested one is in use', async () => {
    const { start: port, holders } = await occupyConsecutive(2);
    await close(holders[1]);
    const { child, bound } = start(port);
    try {
      assert.equal(await bound, port + 1);
    } finally {
      await stop(child);
      await Promise.all(holders.map(close));
    }
  });

  it('skips a run of busy ports', async () => {
    const { start: port, holders } = await occupyConsecutive(3);
    await close(holders[2]);
    const { child, bound } = start(port);
    try {
      assert.equal(await bound, port + 2);
    } finally {
      await stop(child);
      await Promise.all(holders.map(close));
    }
  });
});
