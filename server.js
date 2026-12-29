'use strict';

const http = require('node:http');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const PORT = Number(process.env.PORT || 4321);
const events = [];
const sseClients = [];

function signPayload(secret, rawBody) {
  return 'sha256=' + crypto.createHmac('sha256', String(secret || '')).update(String(rawBody || ''), 'utf8').digest('hex');
}

function verifySignature(secret, rawBody, headerSig) {
  if (!secret || !headerSig) return false;
  const expected = Buffer.from(signPayload(secret, rawBody), 'utf8');
  const provided = Buffer.from(String(headerSig), 'utf8');
  if (expected.length !== provided.length) return false;
  return crypto.timingSafeEqual(expected, provided);
}

function broadcast(evt) {
  const frame = 'event: webhook\ndata: ' + JSON.stringify(evt) + '\n\n';
  for (let i = sseClients.length - 1; i >= 0; i--) {
    try {
      sseClients[i].write(frame);
    } catch {
      sseClients.splice(i, 1);
    }
  }
}

function handleRequest(req, res) {
  const urlPath = (req.url || '/').split('?')[0];

  if (req.method === 'GET' && urlPath === '/') {
    const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(html);
  }

  if (req.method === 'GET' && urlPath === '/api/events') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(JSON.stringify({ ok: true, events }));
  }

  if (req.method === 'GET' && urlPath === '/api/stream') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive'
    });
    res.write('event: init\ndata: ' + JSON.stringify({ events }) + '\n\n');
    sseClients.push(res);
    req.on('close', () => {
      const idx = sseClients.indexOf(res);
      if (idx !== -1) sseClients.splice(idx, 1);
    });
    return;
  }

  if (req.method === 'POST' && urlPath === '/ingest') {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const rawBody = Buffer.concat(chunks).toString('utf8');
      const secret = req.headers['x-pulse-secret'] || 'whsec_demo';
      const sig = req.headers['x-pulse-signature'] || '';
      const entry = {
        id: 'evt_' + Math.random().toString(36).slice(2, 10),
        receivedAt: new Date().toISOString(),
        method: req.method,
        signatureProvided: Boolean(sig),
        signatureValid: sig ? verifySignature(secret, rawBody, sig) : null,
        headers: req.headers,
        body: rawBody
      };
      events.unshift(entry);
      if (events.length > 50) events.pop();
      broadcast(entry);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true, event: entry }));
    });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify({ ok: false, error: 'Not found' }));
}

if (require.main === module) {
  http.createServer(handleRequest).listen(PORT, () => {
    console.log('Webhook Pulse Inspector listening on http://localhost:' + PORT);
  });
}

module.exports = { signPayload, verifySignature, handleRequest };
