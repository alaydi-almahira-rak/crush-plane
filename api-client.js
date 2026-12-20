/* Crush — API adapters.
 * The engine asks four questions: session, current round, place a bet, cash out.
 * The round clock and the crash point belong to the server. The page only draws.
 */
(function (global) {
  'use strict';

  /* 1) HTTP adapter — the page calls your API itself. */
  function createHttpApi(config) {
    var cfg = config || {};
    var base = (cfg.baseUrl || '').replace(/\/$/, '');
    var getToken = cfg.getToken || function () { return global.CRUSH_TOKEN || ''; };
    var doFetch = cfg.fetch || global.fetch;

    function call(path, body) {
      var headers = { 'Content-Type': 'application/json' };
      var token = getToken();
      if (token) headers.Authorization = 'Bearer ' + token;
      if (body && body.idempotencyKey) headers['Idempotency-Key'] = body.idempotencyKey;
      return doFetch(base + path, {
        method: 'POST',
        headers: headers,
        credentials: cfg.credentials || 'omit',
        body: JSON.stringify(body || {})
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok) {
            var err = new Error(data.message || ('Request failed (' + res.status + ')'));
            err.code = data.code || 'HTTP_' + res.status;
            err.status = res.status;
            throw err;
          }
          return data;
        });
      });
    }

    var gameId = cfg.gameId || 'crush';

    return {
      session: function () { return call('/session', { game: gameId }); },
      round: function () { return call('/round', { game: gameId }); },
      bet: function (req) {
        return call('/bet', {
          game: gameId,
          stake: req.stake,
          autoCashout: req.autoCashout || null,
          idempotencyKey: req.idempotencyKey
        });
      },
      cashout: function (req) {
        return call('/cashout', {
          game: gameId,
          betId: req.betId,
          idempotencyKey: req.idempotencyKey
        });
      }
    };
  }

  /* 2) Native bridge adapter — the app owns the HTTP call in Kotlin/Swift/JS native code.
   *    The page posts a request; the shell answers on the same id. */
  function createBridgeApi(config) {
    var cfg = config || {};
    var pending = {};
    var seq = 0;

    global.__crushBridgeResolve = function (id, ok, data) {
      var entry = pending[id];
      if (!entry) return;
      delete pending[id];
      if (ok) entry.resolve(data);
      else {
        var err = new Error((data && data.message) || 'Bridge error');
        err.code = (data && data.code) || 'BRIDGE_ERROR';
        entry.reject(err);
      }
    };

    function send(kind, payload) {
      return new Promise(function (resolve, reject) {
        var id = 'req-' + (++seq);
        pending[id] = { resolve: resolve, reject: reject };
        var message = { type: 'crush:' + kind, id: id, payload: payload };
        if (cfg.send) cfg.send(message);
        else if (global.ReactNativeWebView) global.ReactNativeWebView.postMessage(JSON.stringify(message));
        else if (global.CrushAndroid && global.CrushAndroid.postMessage) global.CrushAndroid.postMessage(JSON.stringify(message));
        else if (global.webkit && global.webkit.messageHandlers && global.webkit.messageHandlers.crush) {
          global.webkit.messageHandlers.crush.postMessage(message);
        } else { reject(new Error('No native bridge available')); }
      });
    }

    return {
      session: function () { return send('session', { game: cfg.gameId || 'crush' }); },
      round: function () { return send('round', { game: cfg.gameId || 'crush' }); },
      bet: function (req) { return send('bet', { stake: req.stake, autoCashout: req.autoCashout || null, idempotencyKey: req.idempotencyKey }); },
      cashout: function (req) { return send('cashout', { betId: req.betId, idempotencyKey: req.idempotencyKey }); }
    };
  }

  /* 3) Demo adapter — a tiny round engine in the page, so the game runs with no server.
   *    Same four calls, same shapes. Never ship this with real credits: see INTEGRATION.md. */
  function createDemoApi(startBalance, options) {
    var opts = options || {};
    var math = global.Crush.math;
    var WAIT_MS = opts.waitMs || 5000;
    var CRASH_MS = opts.crashMs || 4200;
    var BALANCE0 = startBalance == null ? 1000 : startBalance;

    var balance = BALANCE0;
    var round = null;
    var seq = 0;
    var pendingBet = null;
    var history = [1.01, 1.7, 4.72, 1.21, 1.96, 48.69, 2.34, 1.08, 3.11, 1.44];
    var wins = [];

    function draw() {
      var u = Math.random();
      var c = 0.97 / (1 - u);
      c = Math.floor(c * 100) / 100;
      if (c < 1.01) c = 1.01;
      if (c > 1000) c = 1000;
      return c;
    }

    var BOTS = opts.lang === 'en'
      ? ['Salem', 'Mona', 'Youssef', 'Laila', 'Karim', 'Nour', 'Hassan', 'Dina']
      : ['سالم', 'منى', 'يوسف', 'ليلى', 'كريم', 'نور', 'حسن', 'دينا'];

    function makeBots() {
      var n = 3 + Math.floor(Math.random() * 3);
      var pool = BOTS.slice().sort(function () { return Math.random() - 0.5; }).slice(0, n);
      return pool.map(function (name) {
        var cashes = Math.random() < 0.62;
        return {
          name: name,
          stake: [10, 25, 50, 100][Math.floor(Math.random() * 4)],
          target: cashes ? Math.round((1.15 + Math.random() * 2.6) * 100) / 100 : null,
          cashed: false,
          lost: false,
          multiplier: null
        };
      });
    }

    function startRound() {
      seq++;
      var crashPoint = draw();
      round = {
        id: 'r' + seq,
        phase: 'waiting',
        startsAt: Date.now() + WAIT_MS,
        crashPoint: crashPoint,
        players: makeBots(),
        recorded: false
      };
      if (pendingBet) {
        pendingBet.roundId = round.id;
        round.bet = pendingBet;
        pendingBet = null;
      }
    }

    function stepBots(now) {
      if (!round) return;
      var elapsed = now - round.startsAt;
      var m = math.multAt(elapsed);
      round.players.forEach(function (p) {
        if (p.cashed || p.lost) return;
        if (p.target && m >= p.target && m < round.crashPoint) {
          p.cashed = true;
          p.multiplier = p.target;
        }
      });
      if (m >= round.crashPoint) {
        round.players.forEach(function (p) {
          if (!p.cashed) { p.lost = true; p.multiplier = null; }
        });
      }
    }

    function topWinners() {
      var list = round.players.filter(function (p) { return p.cashed && p.multiplier; }).map(function (p) {
        return { name: p.name, multiplier: p.multiplier, payout: Math.round(p.stake * p.multiplier) };
      });
      if (round.bet && round.bet.cashed) {
        list.push({ me: true, multiplier: round.bet.multiplier, payout: round.bet.payout });
      }
      list.sort(function (x, y) { return y.payout - x.payout; });
      return list.slice(0, 3);
    }

    function snapshot() {
      var now = Date.now();
      if (!round) startRound();
      var elapsed = now - round.startsAt;

      if (elapsed < 0) {
        round.phase = 'waiting';
      } else if (elapsed < math.msAt(round.crashPoint)) {
        round.phase = 'flying';
      } else {
        round.phase = 'crashed';
        if (!round.recorded) {
          round.recorded = true;
          history.unshift(round.crashPoint);
          if (history.length > 24) history.pop();
          round.players.forEach(function (p) { if (!p.cashed) p.lost = true; });
        }
      }
      if (round.phase === 'flying') stepBots(now);

      var out = {
        roundId: round.id,
        phase: round.phase,
        startsAt: round.startsAt,
        now: now,
        countdownMs: Math.max(0, round.startsAt - now),
        history: history.slice(0, 14),
        bet: round.bet ? { id: round.bet.id, stake: round.bet.stake, cashed: !!round.bet.cashed } : null
      };

      if (round.phase === 'crashed') {
        out.crashPoint = round.crashPoint;
        out.topWinners = topWinners();
        if (elapsed > math.msAt(round.crashPoint) + CRASH_MS) startRound();
      }
      return out;
    }

    return {
      session: function () {
        return Promise.resolve({
          balance: balance,
          currency: 'coins',
          betLevels: [100, 1000, 10000, 100000],
          minBet: 100,
          maxBet: 100000,
          autoCashout: { min: 1.25, max: 100, step: 0.1 },
          history: history.slice(0, 14),
          demo: true
        });
      },
      round: function () {
        var snap = snapshot();
        snap.balance = balance;
        snap.wins = wins.slice(0, 6);
        return Promise.resolve(snap);
      },
      bet: function (req) {
        var stake = Math.round(Number(req.stake) || 0);
        var now = Date.now();
        if (!round) startRound();
        if (stake < 100) return Promise.reject(mkErr('BAD_BET', 'stake below the minimum'));
        if (stake > balance) return Promise.reject(mkErr('INSUFFICIENT_FUNDS', 'not enough coins'));
        var id = 'bet-' + Date.now() + '-' + Math.floor(Math.random() * 1e4);
        var elapsed = now - round.startsAt;
        if (elapsed < 0) {
          balance -= stake;
          round.bet = { id: id, stake: stake, roundId: round.id, cashed: false, autoCashout: req.autoCashout || null };
          return Promise.resolve({ betId: id, roundId: round.id, balance: balance, queued: false });
        }
        /* flying or crashed: the bet rides the next round */
        balance -= stake;
        pendingBet = { id: id, stake: stake, roundId: null, cashed: false, autoCashout: req.autoCashout || null };
        return Promise.resolve({ betId: id, roundId: null, balance: balance, queued: true });
      },
      cashout: function (req) {
        var now = Date.now();
        if (!round || !round.bet) return Promise.reject(mkErr('NO_BET', 'no bet on this round'));
        if (round.bet.cashed) return Promise.reject(mkErr('ALREADY_CASHED', 'already cashed out'));
        var elapsed = now - round.startsAt;
        var crashMs = math.msAt(round.crashPoint);
        if (elapsed < 0) return Promise.reject(mkErr('NOT_STARTED', 'round has not started'));
        if (elapsed >= crashMs) {
          round.bet.lost = true;
          return Promise.reject(mkErr('ROUND_ENDED', 'the plane already flew away'));
        }
        var m = Math.floor(math.multAt(elapsed) * 100) / 100;
        var payout = Math.round(round.bet.stake * m);
        round.bet.cashed = true;
        round.bet.multiplier = m;
        round.bet.payout = payout;
        balance += payout;
        wins.unshift({ stake: round.bet.stake, multiplier: m, payout: payout, at: now });
        if (wins.length > 12) wins.pop();
        return Promise.resolve({
          betId: round.bet.id,
          roundId: round.id,
          multiplier: m,
          payout: payout,
          balance: balance
        });
      }
    };

    function mkErr(code, message) {
      var e = new Error(message);
      e.code = code;
      return e;
    }
  }

  global.CrushApi = {
    createHttpApi: createHttpApi,
    createBridgeApi: createBridgeApi,
    createDemoApi: createDemoApi
  };
})(typeof window !== 'undefined' ? window : this);
