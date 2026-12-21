#!/usr/bin/env node
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import mimeTypesRaw from './mime-types.json' with { type: 'json' };

const mimeTypes = /** @type {Record<string, string>} */ (mimeTypesRaw);

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    host: { type: 'string', default: '127.0.0.1' },
    port: { type: 'string', default: '8080' },
    allow: { type: 'string', multiple: true },
    deny: { type: 'string', multiple: true },
  },
  strict: true,
});

const config = {
  root: positionals[0] ?? '.',
  host: values.host,
  port: Number(values.port),
  allow: values.allow ?? ['**'],
  deny: values.deny ?? [],
};

if (positionals.length > 1) {
  throw new Error('Only one positional argument is allowed');
}

if (!Number.isInteger(config.port) || config.port < 1 || config.port > 65535) {
  throw new Error('Invalid port');
}

const root = await fs.realpath(config.root);
let port = config.port;

/**
 * @param {string[]} patterns
 * @param {string} pathname
 */
const matches = (patterns, pathname) => patterns.some((pattern) => path.matchesGlob(pathname, pattern));

/**
 * @param {import('node:http').ServerResponse} res
 * @param {number} status
 * @param {string} [body]
 */
function send(res, status, body = '') {
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

/**
 * @param {string} value
 * @returns {string}
 */
function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

/**
 * @param {string} pathname
 * @param {{ name: string, isDirectory: boolean }[]} entries
 * @returns {string}
 */
function renderListing(pathname, entries) {
  const items = entries.map((entry) => {
    const suffix = entry.isDirectory ? '/' : '';
    const href = `${encodeURIComponent(entry.name)}${suffix}`;
    return `<li><a href="${href}">${escapeHtml(entry.name)}${suffix}</a></li>`;
  });
  const title = `Index of ${pathname}`;
  return [
    '<!doctype html>',
    '<meta charset="utf-8">',
    `<title>${escapeHtml(title)}</title>`,
    `<h1>${escapeHtml(title)}</h1>`,
    '<ul>',
    ...items,
    '</ul>',
    '',
  ].join('\n');
}

/**
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 * @param {string} body
 */
function sendHtml(req, res, body) {
  const content = Buffer.from(body);
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': content.length,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  });
  res.end(req.method === 'HEAD' ? undefined : content);
}

/**
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 * @param {string} dir
 * @param {string} relativeDir
 * @param {string} pathname
 */
async function listDirectory(req, res, dir, relativeDir, pathname) {
  /** @type {import('node:fs').Dirent[]} */
  let dirents;
  try {
    dirents = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return send(res, 404, 'Not Found');
  }

  const entries = dirents
    .map((dirent) => {
      const isDirectory = dirent.isDirectory();
      return {
        name: dirent.name,
        isDirectory,
        relative: `${relativeDir}${dirent.name}${isDirectory ? '/' : ''}`,
      };
    })
    .filter((entry) => matches(config.allow, entry.relative) && !matches(config.deny, entry.relative))
    .sort((a, b) => a.name.localeCompare(b.name));

  sendHtml(req, res, renderListing(pathname, entries));
}

/**
 * @param {string} filename
 */
function isInsideRoot(filename) {
  const relative = path.relative(root, filename);
  return relative === '' || (!path.isAbsolute(relative) && relative !== '..' && !relative.startsWith(`..${path.sep}`));
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.setHeader('Allow', 'GET, HEAD');
      return send(res, 405, 'Method Not Allowed');
    }

    let pathname;
    try {
      const rawPath = (req.url ?? '').split(/[?#]/, 1)[0];
      pathname = decodeURIComponent(rawPath);
    } catch {
      return send(res, 400, 'Bad Request');
    }

    if (!pathname.startsWith('/') || pathname.startsWith('//')) {
      return send(res, 400, 'Bad Request');
    }

    const relative = pathname.slice(1);
    const isDirectoryUrl = relative === '' || pathname.endsWith('/');
    const target = isDirectoryUrl ? path.posix.join(relative, 'index.html') : relative;
    const filename = path.resolve(root, target);

    if (!isInsideRoot(filename) || !matches(config.allow, target) || matches(config.deny, target)) {
      return send(res, 404, 'Not Found');
    }

    let content;
    try {
      content = await fs.readFile(filename);
    } catch {
      if (isDirectoryUrl) {
        await listDirectory(req, res, path.resolve(root, relative), relative, pathname);
        return;
      }
      return send(res, 404, 'Not Found');
    }

    res.writeHead(200, {
      'Content-Type': mimeTypes[path.extname(filename).toLowerCase()] ?? 'application/octet-stream',
      'Content-Length': content.length,
      'X-Content-Type-Options': 'nosniff',
    });

    res.end(req.method === 'HEAD' ? undefined : content);
  } catch {
    if (!res.headersSent) {
      send(res, 500, 'Internal Server Error');
    } else {
      res.destroy();
    }
  }
});

server.on('error', (/** @type {NodeJS.ErrnoException} */ error) => {
  if (error.code === 'EADDRINUSE' && port < 65535) {
    server.listen(++port, config.host);
    return;
  }
  throw error;
});

server.once('listening', () => {
  const address = server.address();
  const boundPort = typeof address === 'object' && address ? address.port : port;
  console.log(`Serving on http://${config.host}:${boundPort}`);
});

server.listen(port, config.host);
