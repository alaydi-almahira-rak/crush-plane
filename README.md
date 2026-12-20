# Crush — the plane game, HTML5 for a WebView

A crash game: the plane takes off, the multiplier climbs, you cash out before it
flies away. Velvet and gold, the same kit as Lucky 777. Arabic by default (RTL),
English one flag away. Plain JavaScript, no framework, no build step, no external
assets, no CDN.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The page you host: velvet background, spotlight, mount point. |
| `engine.js` | The game: canvas flight stage, plane, sound, HUD, the round loop. |
| `strings.js` | Every label in one dictionary, `ar` and `en`. |
| `api-client.js` | Three adapters: HTTP, native bridge, local demo. |
| `app.js` | Boots the game, picks the language and the API adapter. |
| `mock-server.js` | A Node server that answers all four API calls and serves these files. |
| `INTEGRATION.md` | The API contract, provable fairness, and the WebView wiring. |

## Run it locally

```bash
node mock-server.js          # http://localhost:8080
```

Open `http://localhost:8080/` for the demo (coins in the page, bots at the table), or
`http://localhost:8080/?api=http` to play against the mock server: the server owns
the round clock, the crash point and the balance.

## Language

Arabic is the default. `?lang=en` switches the whole UI to English, or change the
default in `app.js` (`params.get('lang') || 'ar'`). Labels live in `strings.js`.

## How a round works

1. **Waiting.** A countdown runs and bets are open. Press the green button to bet.
2. **Flying.** The plane climbs, the multiplier rises, the button turns gold and
   shows the live cash-out value. Press it to lock the win.
3. **Crashed.** The plane explodes at the crash point. Un-cashed bets are gone and
   the round goes into the history strip.

Auto cashout cashes out by itself at your target, and the repeat chip places the same
bet again every round. When the plane flies away the top three cash-outs of that round
slide in over the stage, then clear for the next round.

## Put it on your server

1. Copy `index.html`, `engine.js`, `strings.js`, `api-client.js` and `app.js` into
   one folder served over HTTPS.
2. In `app.js`, use `createHttpApi` (or `?api=http`) with your API base URL.
3. Point the app WebView at that URL.

Nothing else is needed: no npm install, no bundler, no CDN.

## Notes

- Credits in the demo are play money and the rounds are drawn in the browser (reload the page for a fresh 10,000). Real
  payouts belong on your server: see `INTEGRATION.md`.
- The diamonds counter is a placeholder your API can feed.
- Coins only. No cash out, no real money. If real money ever enters, that is
  gambling and needs a licence.
