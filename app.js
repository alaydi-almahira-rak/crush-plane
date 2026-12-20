/* Boot the game.
 * Language: ?lang=en for English (Arabic is the default).
 * API: default is the built-in demo; ?api=http uses the server API (see INTEGRATION.md),
 *      ?api=bridge uses the native WebView bridge.
 * Preview states for screenshots: ?state=wait, ?state=fly&m=2.37, ?state=crash&m=3.42, ?state=cash&m=2.37
 */
(function () {
  var params = new URLSearchParams(location.search);
  var lang = params.get('lang') || 'ar';
  var dict = (window.CRUSH_STRINGS && window.CRUSH_STRINGS[lang]) || window.CRUSH_STRINGS.ar;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = dict.title + ' — Crush';

  var mode = params.get('state') || '';
  var api;
  var nowFn;
  var FROZEN = Date.now();

  function previewApi(kind, mult) {
    var names = lang === 'en' ? ['Salem', 'Mona', 'Youssef', 'Laila'] : ['سالم', 'منى', 'يوسف', 'ليلى'];
    var players = [
      { name: names[0], multiplier: 1.62, cashed: true, lost: false },
      { name: names[1], multiplier: 2.4, cashed: true, lost: false },
      { name: names[2], multiplier: null, cashed: false, lost: false },
      { name: names[3], multiplier: null, cashed: false, lost: false }
    ];
    var history = [1.24, 2.11, 1.02, 5.42, 1.87, 3.05, 1.33, 12.4, 1.15, 2.66, 1.01, 4.2];
    var phase = kind === 'wait' ? 'waiting' : (kind === 'crash' ? 'crashed' : 'flying');
    var startsAt = kind === 'wait' ? FROZEN + 3400 : FROZEN - window.Crush.math.msAt(mult);

    return {
      session: function () {
        return Promise.resolve({
          balance: kind === 'crash' ? 1400 : 1684,
          gems: 30000,
          betLevels: [10, 25, 50, 100, 250, 500],
          autoCashout: { min: 1.25, max: 100, step: 0.25 },
          history: history
        });
      },
      round: function () {
        return Promise.resolve({
          roundId: 'preview',
          phase: phase,
          startsAt: startsAt,
          now: Date.now(),
          countdownMs: kind === 'wait' ? 3400 : 0,
          crashPoint: kind === 'crash' ? mult : undefined,
          history: history,
          players: players,
          balance: kind === 'crash' ? 1400 : 1684,
          bet: kind === 'wait' ? null : { id: 'b1', stake: 50, cashed: false }
        });
      },
      bet: function () { return Promise.resolve({ betId: 'b1', roundId: 'preview', balance: 1584 }); },
      cashout: function () {
        return Promise.resolve({ betId: 'b1', roundId: 'preview', multiplier: mult, payout: Math.round(50 * mult), balance: 1684 + Math.round(50 * mult) });
      }
    };
  }

  if (mode) {
    var mult = parseFloat(params.get('m') || (mode === 'crash' ? '3.42' : '2.37'));
    api = previewApi(mode, mult);
    nowFn = function () { return FROZEN; };
  } else if (params.get('api') === 'http') {
    api = window.CrushApi.createHttpApi({
      baseUrl: params.get('base') || '/api/crash',
      getToken: function () { return window.CRUSH_TOKEN || ''; }
    });
  } else if (params.get('api') === 'bridge') {
    api = window.CrushApi.createBridgeApi();
  } else {
    api = window.CrushApi.createDemoApi(10000, { lang: lang });
  }

  var game = window.Crush.createCrushGame({
    mount: document.getElementById('game'),
    api: api,
    sound: params.get('sound') !== '0' && !mode,
    strings: dict,
    gems: 30000,
    now: nowFn,
    keepPop: mode === 'cash',
    onEvent: function (event) {
      /* The shell (native or parent page) hears about every balance change here. */
      if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(event));
      else if (window.CrushAndroid && window.CrushAndroid.postMessage) window.CrushAndroid.postMessage(JSON.stringify(event));
    }
  });
  window.game = game;

  if (mode === 'cash') {
    setTimeout(function () { game.cashOut(); }, 400);
  }
})();
