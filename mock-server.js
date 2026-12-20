/* Crush — a mock server: it answers the four API calls and serves the game files.
 * Run: node mock-server.js   →  http://localhost:8080
 * Open http://localhost:8080/?api=http to make the page play against this server.
 *
 * This is a reference implementation for the contract in INTEGRATION.md. It keeps
 * everything in memory and one player; a real server keeps the ledger in a database.
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 8080;
const WAIT_MS = 5000;
const CRASH_MS = 4200;
const GROWTH = 0.10;
const EXP = 1.45;
const BET_LEVELS = [10, 25, 50, 100, 250, 500];

function multAt(ms) { return ms > 0 ? 1 + GROWTH * Math.pow(ms / 1000, EXP) : 1; }
function msAt(m) { return m > 1 ? 1000 * Math.pow((m - 1) / GROWTH, 1 / EXP) : 0; }

/* Provably fair: the crash point comes from the seed, the hash is published first. */
function crashFromSeed(seed) {
  const h = crypto.createHash('sha256').update(seed).digest();
  const u = h.readUInt32BE(0) / 4294967296;
  let c = 0.97 / (1 - u);
  c = Math.floor(c * 100) / 100;
  if (c < 1.01) c = 1.01;
  if (c > 1000) c = 1000;
  return c;
}

let balance = 1000;
let round = null;
let seq = 0;
let history = [];
let idempotency = new Map();

function newRound() {
  seq++;
  const seed = crypto.randomBytes(16).toString('hex');
  const crashPoint = crashFromSeed(seed);
  round = {
    id: 'r' + seq,
    phase: 'waiting',
    startsAt: Date.now() + WAIT_MS,
    crashPoint,
    seed,
    hash: crypto.createHash('sha256').update(seed).digest('hex'),
    bet: null,
    queued: null,
    revealed: false
  };
}

function tick() {
  if (!round) return;
  const now = Date.now();
  const elapsed = now - round.startsAt;
  if (round.phase === 'waiting' && elapsed >= 0) {
    round.phase = 'flying';
    if (round.queued) { round.bet = round.queued; round.queued = null; }
  } else if (round.phase === 'flying' && elapsed >= msAt(round.crashPoint)) {
    round.phase = 'crashed';
    round.revealed = true;
    history.unshift(round.crashPoint);
    if (history.length > 24) history.pop();
    setTimeout(function () { newRound(); }, CRASH_MS);
  }
}

function snapshot() {
  const now = Date.now();
  const out = {
    roundId: round.id,
    phase: round.phase,
    startsAt: round.startsAt,
    now,
    countdownMs: Math.max(0, round.startsAt - now),
    serverSeedHash: round.hash,
    history: history.slice(0, 14),
    balance,
    bet: round.bet ? { id: round.bet.id, stake: round.bet.stake, cashed: !!round.bet.cashed } : null
  };
  if (round.phase === 'crashed') {
    out.crashPoint = round.crashPoint;
    out.serverSeed = round.seed;
    out.topWinners = round.bet && round.bet.cashed
      ? [{ me: true, multiplier: round.bet.multiplier, payout: Math.round(round.bet.stake * round.bet.multiplier) }]
      : [];
  }
  return out;
}

function send(res, code, body) {
  const data = JSON.stringify(body);
  res.writeHead(code, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, Idempotency-Key',
    'Cache-Control': 'no-store'
  });
  res.end(data);
}

function readBody(req) {
  return new Promise(function (resolve) {
    let raw = '';
    req.on('data', function (c) { raw += c; if (raw.length > 1e5) req.destroy(); });
    req.on('end', function () {
      try { resolve(JSON.parse(raw || '{}')); } catch (e) { resolve({}); }
    });
  });
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json' };

const server = http.createServer(async function (req, res) {
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, Idempotency-Key',
      'Access-Control-Allow-Methods': 'POST, GET, OPTIONS'
    });
    return res.end();
  }

  if (p === '/api/crash/session' && req.method === 'POST') {
    return send(res, 200, {
      balance,
      currency: 'coins',
      betLevels: BET_LEVELS,
      minBet: 10,
      maxBet: 500,
      autoCashout: { min: 1.25, max: 100, step: 0.25 },
      history: history.slice(0, 14)
    });
  }

  if (p === '/api/crash/round' && req.method === 'POST') {
    return send(res, 200, snapshot());
  }

  if (p === '/api/crash/bet' && req.method === 'POST') {
    const body = await readBody(req);
    const stake = Math.round(Number(body.stake) || 0);
    if (stake < 10 || stake > 500) return send(res, 400, { code: 'BAD_BET', message: 'stake outside the limits' });
    if (stake > balance) return send(res, 400, { code: 'INSUFFICIENT_FUNDS', message: 'not enough coins' });
    const bet = {
      id: 'bet-' + crypto.randomBytes(6).toString('hex'),
      stake,
      roundId: round.id,
      autoCashout: body.autoCashout || null,
      cashed: false
    };
    balance -= stake;
    if (round.phase === 'waiting') round.bet = bet;
    else round.queued = bet;
    return send(res, 200, { betId: bet.id, roundId: round.phase === 'waiting' ? round.id : null, balance, queued: round.phase !== 'waiting' });
  }

  if (p === '/api/crash/cashout' && req.method === 'POST') {
    const body = await readBody(req);
    const key = req.headers['idempotency-key'];
    if (key && idempotency.has(key)) return send(res, 200, idempotency.get(key));
    if (!round.bet) return send(res, 400, { code: 'NO_BET', message: 'no bet on this round' });
    if (round.bet.cashed) return send(res, 409, { code: 'ALREADY_CASHED', message: 'already cashed out' });
    const elapsed = Date.now() - round.startsAt;
    if (elapsed < 0) return send(res, 409, { code: 'NOT_STARTED', message: 'round has not started' });
    if (elapsed >= msAt(round.crashPoint)) return send(res, 409, { code: 'ROUND_ENDED', message: 'the plane already flew away' });
    const m = Math.floor(multAt(elapsed) * 100) / 100;
    const payout = Math.round(round.bet.stake * m);
    round.bet.cashed = true;
    round.bet.multiplier = m;
    balance += payout;
    const out = { betId: round.bet.id, roundId: round.id, multiplier: m, payout, balance };
    if (key) idempotency.set(key, out);
    return send(res, 200, out);
  }

  /* static files */
  let file = p === '/' ? '/index.html' : p;
  file = path.join(__dirname, path.normalize(file).replace(/^([/\\])+/, ''));
  if (!file.startsWith(__dirname)) { res.writeHead(403); return res.end('no'); }
  fs.readFile(file, function (err, data) {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});

newRound();
setInterval(tick, 100);
server.listen(PORT, function () {
  console.log('Crush mock server on http://localhost:' + PORT);
  console.log('Demo:      http://localhost:' + PORT + '/');
  console.log('Server API: http://localhost:' + PORT + '/?api=http');
});
