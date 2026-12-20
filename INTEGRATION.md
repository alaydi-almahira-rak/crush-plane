# Wiring Crush into the chat app

The page never decides money. It asks for the round, draws the flight, and asks to
cash out. Four calls are enough.

The one rule that matters: **the crash point and the multiplier at cash-out are the
server's**, computed from the server's own clock. The page draws the same curve so
the number moves smoothly, but a payout is whatever `POST /cashout` answers.

## 1. Session

```
POST /api/crash/session
Authorization: Bearer <app token>
Content-Type: application/json

{ "game": "crush" }
```

```json
{
  "balance": 1000,
  "currency": "coins",
  "betLevels": [10, 25, 50, 100, 250, 500],
  "minBet": 10,
  "maxBet": 500,
  "autoCashout": { "min": 1.25, "max": 100, "step": 0.25 },
  "history": [1.24, 2.11, 1.02, 5.42]
}
```

Everything except `balance` is optional. `betLevels` and the auto-cashout limits let
the server own the stakes; send them and the page uses them.

## 2. Round

The page calls this while it is open, about every 300 ms, and faster while the plane
is in the air.

```
POST /api/crash/round
{ "game": "crush" }
```

```json
{
  "roundId": "r418",
  "phase": "flying",
  "startsAt": 1797783085451,
  "now": 1797783086845,
  "serverSeedHash": "0c1129af...",
  "history": [1.24, 2.11, 1.02],
  "balance": 950,
  "bet": { "id": "bet-f3ff1a6b", "stake": 50, "cashed": false }
}
```

- `phase` is `waiting`, `flying` or `crashed`.
- `startsAt` is when the plane takes off, in the server's epoch milliseconds. The
  page renders the multiplier from `now - startsAt` and re-syncs on every response,
  so a slow network cannot make the plane fly backwards.
- `crashPoint` and `serverSeed` appear **only** in the `crashed` response. Do not
  send them earlier, or a modified client can cash out a millisecond before the crash.
- `topWinners` appears only in the `crashed` response: the three best cash-outs of
  that round, `[{ "name": "Salem", "multiplier": 4.12, "payout": 412 }, { "me": true, ... }]`.
  The page shows them for a few seconds after the crash, then clears the panel when
  the next round opens. Mark the player's own row with `"me": true`. The panel is
  never shown while the plane is in the air.
- `bet` is this player's bet on this round, or `null`.

## 3. Bet

```
POST /api/crash/bet
Authorization: Bearer <app token>
Idempotency-Key: bet-1797783062523-921
Content-Type: application/json

{ "game": "crush", "stake": 50, "autoCashout": 2, "idempotencyKey": "bet-1797783062523-921" }
```

```json
{ "betId": "bet-f3ff1a6b", "roundId": "r418", "balance": 950, "queued": false }
```

- A bet placed during `waiting` rides that round. A bet placed while the plane is
  flying is queued for the next one: answer `"roundId": null, "queued": true`.
- Deduct the stake here, in the same transaction that writes the bet row.
- `autoCashout` is the player's target. The server must honour it too, from its own
  clock, because the page's timer stops when the phone sleeps.

## 4. Cash out

```
POST /api/crash/cashout
Idempotency-Key: co-bet-f3ff1a6b-1797783086900
{ "game": "crush", "betId": "bet-f3ff1a6b" }
```

```json
{ "betId": "bet-f3ff1a6b", "roundId": "r418", "multiplier": 1.87, "payout": 93, "balance": 1043 }
```

Compute the multiplier from the server's own elapsed time, floor it to two decimals,
and refuse if the round already crashed:

```json
{ "code": "ROUND_ENDED", "message": "the plane already flew away" }
```

Other codes: `NO_BET`, `ALREADY_CASHED`, `NOT_STARTED`, `INSUFFICIENT_FUNDS`,
`BAD_BET`. The page has a label for `ROUND_ENDED`; the rest show the message.

## 5. Provably fair

1. Before the round starts, pick a server seed and derive the crash point from it.
2. Send `serverSeedHash` = sha256(seed) in every `waiting` and `flying` response.
3. Reveal `serverSeed` in the `crashed` response.
4. Any player can check: sha256(seed) equals the hash they saw, and the crash point
   recomputes from the seed with the published formula.

The reference formula, used by `mock-server.js`:

```js
const u = sha256(seed).readUInt32BE(0) / 4294967296;   // 0..1
let crash = 0.97 / (1 - u);                            // 3% house edge
crash = Math.floor(crash * 100) / 100;                 // 1.01 ... 1000
```

Rotate the seed every N rounds or on demand, and keep old seeds for a while so
players can check past rounds.

## 6. Client side

```js
// The page calls your API itself.
const api = CrushApi.createHttpApi({
  baseUrl: 'https://api.yourchat.app/crash',
  getToken: () => window.CRUSH_TOKEN
});

// Or the app makes the call in native code and answers the page.
const api = CrushApi.createBridgeApi({ send: (message) => NativeBridge.post(message) });

const game = Crush.createCrushGame({
  mount: document.getElementById('game'),
  api,
  sound: true,
  strings: CrushStrings.ar,          // or .en
  gems: 30000,                        // top-right counter, your own economy
  onEvent: (event) => {
    // { type: 'balance' | 'win' | 'lost' | 'crash', balance, stake, multiplier, payout, crashPoint }
    if (event.type === 'balance') syncCoinsInChat(event.balance);
  }
});
```

## 7. React Native WebView

```jsx
<WebView
  source={{ uri: 'https://games.yourchat.app/crush/index.html?api=http' }}
  javaScriptEnabled
  allowFileAccess={false}
  mixedContentMode="never"
  injectedJavaScript={`window.CRUSH_TOKEN = ${JSON.stringify(token)}; true;`}
  onMessage={(event) => {
    const data = JSON.parse(event.nativeEvent.data);   // balance, win, lost, crash
    if (data.type === 'balance') updateChatCoins(data.balance);
  }}
/>
```

With the bridge adapter the native side answers each request:

```js
const message = JSON.parse(event.nativeEvent.data);    // { type: 'crush:cashout', id, payload }
const result = await api.cashout(message.payload);      // your own HTTP call, your own auth
webview.injectJavaScript(
  `window.__crushBridgeResolve(${JSON.stringify(message.id)}, true, ${JSON.stringify(result)}); true;`
);
```

Message types are `crush:session`, `crush:round`, `crush:bet`, `crush:cashout`.

## 8. Android WebView (Kotlin)

```kotlin
webView.settings.javaScriptEnabled = true
webView.settings.allowFileAccess = false
webView.settings.allowContentAccess = false
webView.settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
webView.addJavascriptInterface(bridge, "CrushAndroid")   // bridge.postMessage(json)
webView.loadUrl("https://games.yourchat.app/crush/index.html?api=http")
```

iOS: `WKUserContentController.add(self, name: "crush")` and answer with
`evaluateJavaScript("window.__crushBridgeResolve('id', true, {...})")`.

## 9. Push instead of polling

Polling is fine for a chat app and it is what this build does. For zero lag at high
multipliers, push the round over a WebSocket or SSE and keep `POST /round` as the
fallback:

- `round:start` -> `{ roundId, startsAt, serverSeedHash }`
- `round:tick` -> optional, `{ roundId, multiplier }` every 100 ms
- `round:crash` -> `{ roundId, crashPoint, serverSeed }`

The page already handles the crash arriving late (it snaps to the crash point), but
a pushed crash is exact.

## 10. Rules for the server

1. Draw the crash point on the server, from a committed seed. Never let the client
   send or infer it.
2. Recompute the cash-out multiplier from your clock. Ignore any multiplier the
   client sends; it is display only.
3. Deduct the stake and write the bet in one transaction; credit a win in another
   that also marks the bet cashed. A half-applied round is a support ticket.
4. Honour `Idempotency-Key` on bet and cashout. Mobile networks retry, and a retried
   cashout must not pay twice.
5. Enforce `minBet`/`maxBet` and the auto-cashout range yourself.
6. Honour auto-cashout server-side, at the target, from your own clock.
7. Rate-limit per user: a round endpoint is easy to hammer.
8. Log every round with the seed, the crash point, and every bet and cash-out, so a
   complaint can be answered.
9. Reveal the seed after the crash, and keep it for verification.
10. Never expose another player's balance, only the table's names and multipliers.
11. Serve the page over HTTPS with a CSP that allows no third-party scripts.
12. Do not ship the demo adapter (no `?api=`) with real credits. It is the demo.

## 11. Changing the maths

The flight curve is at the top of `engine.js` (`GROWTH = 0.10`, `EXP = 1.45`) and in
the mock server. It is display only: a server with a different curve still works, because the
page trusts the multiplier the server returns at cash-out. Keep the two close, or
the number on screen will jump when the cash-out lands.

Bet levels and auto-cashout limits come from `session`.

## 12. Files

| File | What it is |
| --- | --- |
| `index.html` | The page you host: velvet background, spotlight, mount point. |
| `engine.js` | The game: canvas flight stage, sound, HUD, the round loop, the theme. |
| `strings.js` | Every label in one dictionary, `ar` and `en`. |
| `api-client.js` | Three adapters: HTTP, native bridge, local demo. |
| `app.js` | Boots the game, picks the language and the API adapter. |
| `mock-server.js` | A Node server that answers all four calls and serves these files. |
