/* Crush — the plane game. Velvet and brass, hand-built.
 * Plain JavaScript, no framework, no external assets, no build step.
 * The server owns the round clock and the crash point; this file only draws and asks.
 */
(function (global) {
  'use strict';

  /* ------------------------------------------------------------------ maths */

  /* The published flight curve. Display only: a payout is always whatever the
   * server answers. m = 1 + GROWTH * (t/1000) ^ EXP */
  var GROWTH = 0.10;
  var EXP = 1.45;

  function multAt(ms) {
    if (!(ms > 0)) return 1;
    return 1 + GROWTH * Math.pow(ms / 1000, EXP);
  }

  function msAt(m) {
    if (!(m > 1)) return 0;
    return 1000 * Math.pow((m - 1) / GROWTH, 1 / EXP);
  }

  /* ---------------------------------------------------------------- styles */

  var CSS = [
    '.cr-root{--ink:#f8eeda;--cream:#fff7e6;--gold:#f0c96a;--gold-2:#b3841f;--brass:#d9a63c;',
    '  --ox:#5a0d18;--ox-2:#360710;--stage:#070a12;',
    '  font-family:"Noto Sans Arabic","Tajawal","Cairo","Segoe UI",system-ui,-apple-system,sans-serif;',
    '  color:var(--ink);max-width:430px;margin:0 auto;box-sizing:border-box;',
    '  -webkit-font-smoothing:antialiased;}',
    '.cr-root *{box-sizing:border-box;}',

    /* ---- the table ---- */
    '.cr-machine{position:relative;border-radius:24px;padding:13px 12px 14px;isolation:isolate;',
    '  background:',
    '    radial-gradient(130% 70% at 50% -14%,rgba(255,214,140,.20),rgba(255,214,140,0) 58%),',
    '    radial-gradient(90% 50% at 50% 112%,rgba(0,0,0,.62),rgba(0,0,0,0) 66%),',
    '    linear-gradient(168deg,#6d1222 0%,#520c17 34%,#3a0811 68%,#2a050c 100%);',
    '  box-shadow:0 26px 54px rgba(10,1,4,.58),0 2px 0 rgba(255,240,200,.10) inset,',
    '    0 -18px 40px rgba(0,0,0,.35) inset;}',
    '.cr-sheen{position:absolute;inset:0;border-radius:24px;pointer-events:none;z-index:1;',
    '  background:linear-gradient(118deg,rgba(255,255,255,.055) 0%,rgba(255,255,255,0) 26%,',
    '    rgba(0,0,0,.10) 62%,rgba(255,255,255,.03) 100%);}',
    '.cr-machine:before{content:"";position:absolute;inset:0;border-radius:24px;pointer-events:none;z-index:0;',
    '  padding:1px;background:linear-gradient(180deg,rgba(255,226,160,.75),rgba(214,164,60,.35) 42%,rgba(90,60,10,.45));',
    '  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);',
    '  -webkit-mask-composite:xor;mask-composite:exclude;}',
    '.cr-machine:after{content:"";position:absolute;inset:0;border-radius:24px;pointer-events:none;z-index:0;opacity:.5;',
    '  background-image:radial-gradient(circle at 50% 50%,rgba(255,255,255,.055) 0 .6px,rgba(0,0,0,0) 1.2px);',
    '  background-size:3px 3px;}',

    /* ---- top ---- */
    '.cr-top{position:relative;z-index:2;display:flex;align-items:center;gap:7px;margin:1px 1px 9px;}',
    '.cr-chip{display:flex;align-items:center;gap:7px;padding:6px 11px 6px 9px;border-radius:12px;',
    '  background:linear-gradient(180deg,rgba(10,2,5,.55),rgba(10,2,5,.28));',
    '  box-shadow:0 1px 0 rgba(255,226,160,.14) inset,0 1px 2px rgba(0,0,0,.35);}',
    '.cr-chip span{font-size:8px;letter-spacing:.16em;color:rgba(255,238,205,.58);font-weight:800;}',
    '.cr-chip strong{font-size:13.5px;font-weight:800;color:var(--cream);font-variant-numeric:tabular-nums;letter-spacing:.01em;}',
    '.cr-coin{width:16px;height:16px;border-radius:50%;flex:0 0 auto;display:block;',
    '  background:radial-gradient(circle at 32% 26%,#fff8dc,#f3cd72 46%,#b9862a 82%,#7d5713);',
    '  box-shadow:0 0 0 .5px rgba(80,52,8,.7),0 1px 3px rgba(0,0,0,.5);}',
    '.cr-gem{width:11px;height:11px;flex:0 0 auto;display:block;transform:rotate(45deg);border-radius:2px;',
    '  background:linear-gradient(135deg,#d8f6ff,#57c3e8 48%,#1f6f9e);',
    '  box-shadow:0 0 0 .5px rgba(10,50,70,.6),0 0 8px rgba(90,210,255,.35);}',
    '.cr-spacer{flex:1 1 auto;}',
    '.cr-sound{appearance:none;width:34px;height:34px;border-radius:50%;cursor:pointer;padding:0;',
    '  display:grid;place-items:center;color:rgba(255,236,196,.85);',
    '  background:linear-gradient(180deg,rgba(255,236,196,.10),rgba(0,0,0,.25));',
    '  box-shadow:0 1px 0 rgba(255,236,196,.18) inset,0 1px 3px rgba(0,0,0,.4);',
    '  transition:transform .12s ease,background .2s ease;}',
    '.cr-sound:active{transform:scale(.94);}',

    /* ---- plaque ---- */
    '.cr-plaque{position:relative;z-index:2;width:fit-content;margin:0 auto 11px;padding:4px 22px 5px;border-radius:7px;',
    '  font-size:15px;font-weight:900;letter-spacing:.22em;color:#3d2007;',
    '  background:linear-gradient(180deg,#ffe9b5 0%,#e7bb5c 38%,#c2912f 62%,#a97a1f 100%);',
    '  text-shadow:0 1px 0 rgba(255,255,255,.45);',
    '  box-shadow:0 1px 0 rgba(255,255,255,.5) inset,0 -2px 4px rgba(90,55,8,.35) inset,',
    '    0 6px 14px rgba(0,0,0,.38),0 0 0 1px rgba(255,226,160,.5);}',
    '.cr-plaque:after{content:"";position:absolute;left:8px;right:8px;top:2px;height:1px;',
    '  background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.75),rgba(255,255,255,0));}',

    /* ---- stage ---- */
    '.cr-stage{position:relative;z-index:2;border-radius:14px;overflow:hidden;background:var(--stage);',
    '  box-shadow:0 0 0 1px rgba(214,164,60,.45),0 0 0 4px rgba(0,0,0,.32),0 14px 30px rgba(0,0,0,.45),',
    '    0 0 40px rgba(255,180,80,.10);}',
    '.cr-stage canvas{display:block;width:100%;height:auto;touch-action:none;}',
    '.cr-mult{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;',
    '  pointer-events:none;gap:3px;padding-bottom:11%;}',
    '.cr-mult em{text-shadow:0 2px 10px rgba(0,0,0,.85);}',
    '.cr-mult:before{content:"";position:absolute;width:62%;height:38%;border-radius:50%;pointer-events:none;',
    '  background:radial-gradient(circle,rgba(255,180,90,.13),rgba(255,180,90,0) 70%);}',
    '.cr-mult b{font-size:54px;font-weight:900;line-height:.95;letter-spacing:-.02em;font-variant-numeric:tabular-nums;',
    '  background:linear-gradient(180deg,#fffaf0 0%,#ffe3a4 42%,#e8b355 74%,#c88b25 100%);',
    '  -webkit-background-clip:text;background-clip:text;color:transparent;',
    '  filter:drop-shadow(0 1px 0 rgba(90,50,8,.55)) drop-shadow(0 10px 22px rgba(255,170,60,.28));}',
    '.cr-mult em{font-style:normal;font-size:10px;font-weight:800;letter-spacing:.2em;color:rgba(255,238,205,.62);}',
    '.cr-mult.cr-hot b{background:linear-gradient(180deg,#fff6df,#ffd27a 40%,#ff9f43 72%,#e0632a 100%);',
    '  -webkit-background-clip:text;background-clip:text;}',
    '.cr-mult.cr-crashed b{background:linear-gradient(180deg,#ffe1d6,#ff8f6d 45%,#c9342c 100%);',
    '  -webkit-background-clip:text;background-clip:text;',
    '  filter:drop-shadow(0 1px 0 rgba(70,10,6,.6)) drop-shadow(0 10px 24px rgba(255,70,50,.3));}',
    '.cr-mult.cr-crashed{justify-content:center;padding-bottom:16%;}',
    '.cr-mult.cr-crashed em{color:rgba(255,196,180,.85);text-shadow:0 2px 10px rgba(0,0,0,.8);}',
    '.cr-stage-tags{position:absolute;top:8px;left:8px;right:8px;display:flex;justify-content:space-between;',
    '  gap:6px;pointer-events:none;}',
    '.cr-tag{display:flex;align-items:center;gap:5px;padding:3px 9px;border-radius:8px;',
    '  font-size:9px;font-weight:800;letter-spacing:.06em;color:rgba(255,238,205,.9);',
    '  background:rgba(6,3,6,.55);box-shadow:0 1px 0 rgba(255,226,160,.14) inset;',
    '  font-variant-numeric:tabular-nums;}',
    '.cr-tag b{color:var(--cream);font-size:10px;}',
    '.cr-tag.cr-off{opacity:.42;}',
    '.cr-progress{position:absolute;left:0;right:0;bottom:0;height:3px;background:rgba(0,0,0,.5);}',
    '.cr-progress i{display:block;height:100%;width:0;',
    '  background:linear-gradient(90deg,#c8971f,#ffd977 60%,#fff3c8);box-shadow:0 0 8px rgba(255,206,110,.7);}',
    '.cr-flash{position:absolute;inset:0;pointer-events:none;opacity:0;',
    '  background:radial-gradient(circle at 50% 46%,rgba(255,120,80,.5),rgba(255,50,40,0) 60%);}',
    '.cr-flash.cr-on{animation:cr-flash .5s ease-out;}',
    '@keyframes cr-flash{0%{opacity:0}10%{opacity:1}100%{opacity:0}}',
    '.cr-pop{position:absolute;left:0;right:0;bottom:14px;text-align:center;pointer-events:none;opacity:0;',
    '  transition:opacity .16s ease,transform .28s cubic-bezier(.18,1.4,.4,1);transform:translateY(8px);}',
    '.cr-pop.cr-show{opacity:1;transform:translateY(0);}',
    '.cr-pop span{display:inline-flex;align-items:center;gap:9px;padding:6px 16px;border-radius:8px;',
    '  font-size:11px;font-weight:800;letter-spacing:.04em;color:#3b1d05;',
    '  background:linear-gradient(180deg,#fff4d2,#f3cd72 52%,#d9a63c);',
    '  box-shadow:0 1px 0 rgba(255,255,255,.7) inset,0 8px 18px rgba(0,0,0,.42),0 0 0 1px rgba(255,238,190,.6);}',
    '.cr-pop b{font-size:12.5px;font-variant-numeric:tabular-nums;}',

    /* ---- winners (round end only) ---- */
    '.cr-winners{position:absolute;z-index:3;left:8px;right:8px;bottom:8px;border-radius:11px;overflow:hidden;',
    '  transform:translateY(118%);opacity:0;pointer-events:none;',
    '  transition:transform .42s cubic-bezier(.16,1.1,.3,1),opacity .3s ease;',
    '  background:linear-gradient(180deg,rgba(18,6,10,.94),rgba(9,3,6,.96));',
    '  box-shadow:0 1px 0 rgba(255,226,160,.2) inset,0 14px 30px rgba(0,0,0,.55),0 0 0 1px rgba(214,164,60,.4);}',
    '.cr-winners.cr-show{transform:translateY(0);opacity:1;}',
    '.cr-winners header{display:flex;align-items:center;justify-content:space-between;padding:5px 10px 4px;',
    '  font-size:8.5px;font-weight:800;letter-spacing:.18em;color:rgba(255,226,160,.72);',
    '  border-bottom:1px solid rgba(214,164,60,.18);}',
    '.cr-winners header i{font-style:normal;color:rgba(255,226,160,.45);letter-spacing:.1em;}',
    '.cr-win{display:flex;align-items:center;gap:8px;padding:5px 10px;font-size:11.5px;font-weight:700;',
    '  color:rgba(255,246,230,.92);}',
    '.cr-win+.cr-win{border-top:1px solid rgba(214,164,60,.10);}',
    '.cr-win .cr-rank{width:16px;height:16px;flex:0 0 auto;display:grid;place-items:center;border-radius:50%;',
    '  font-size:8.5px;font-weight:900;color:#3b1d05;',
    '  background:linear-gradient(180deg,#ffe9b5,#d9a63c);box-shadow:0 1px 0 rgba(255,255,255,.6) inset;}',
    '.cr-win span{flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
    '.cr-win em{font-style:normal;font-variant-numeric:tabular-nums;font-size:11px;color:#ffd98a;letter-spacing:.02em;}',
    '.cr-win b{font-variant-numeric:tabular-nums;font-size:11.5px;color:#b6f0c4;font-weight:800;}',
    '.cr-win.cr-me span{color:#ffe3a4;}',
    '.cr-win-none{padding:9px 10px;font-size:10.5px;color:rgba(255,238,205,.5);}',

    /* ---- history ---- */
    '.cr-history{position:relative;z-index:2;display:flex;align-items:center;gap:6px;margin:10px 1px 0;height:24px;overflow:hidden;}',
    '.cr-history>b{font-size:8px;letter-spacing:.14em;color:rgba(255,238,205,.45);font-weight:800;flex:0 0 auto;}',
    '.cr-pills{display:flex;gap:5px;overflow:hidden;flex:1 1 auto;',
    '  -webkit-mask-image:linear-gradient(90deg,rgba(0,0,0,0),#000 14%);mask-image:linear-gradient(90deg,rgba(0,0,0,0),#000 14%);}',
    '[dir="ltr"] .cr-pills{-webkit-mask-image:linear-gradient(270deg,rgba(0,0,0,0),#000 14%);',
    '  mask-image:linear-gradient(270deg,rgba(0,0,0,0),#000 14%);}',
    '.cr-pill{flex:0 0 auto;padding:2px 8px;border-radius:7px;font-size:10px;font-weight:800;letter-spacing:.02em;',
    '  font-variant-numeric:tabular-nums;color:rgba(255,238,205,.72);background:rgba(0,0,0,.32);',
    '  box-shadow:0 0 0 1px rgba(214,164,60,.18) inset;}',
    '.cr-pill.cr-warm{color:#ffe0a0;box-shadow:0 0 0 1px rgba(214,164,60,.38) inset;}',
    '.cr-pill.cr-hot{color:#3b1d05;background:linear-gradient(180deg,#ffe9b5,#d9a63c);',
    '  box-shadow:0 1px 0 rgba(255,255,255,.5) inset;}',

    /* ---- bets ---- */
    '.cr-tray{position:relative;z-index:2;margin:9px 0 9px;padding:7px;border-radius:15px;',
    '  background:linear-gradient(180deg,rgba(8,2,5,.42),rgba(8,2,5,.22));',
    '  box-shadow:0 1px 0 rgba(255,226,160,.12) inset,0 6px 16px rgba(0,0,0,.28);}',
    '.cr-betrow{display:flex;align-items:center;gap:8px;}',
    '.cr-step{width:44px;height:44px;flex:0 0 auto;border-radius:12px;cursor:pointer;padding:0;line-height:1;',
    '  font-size:21px;font-weight:800;color:#ffeecd;',
    '  background:linear-gradient(180deg,rgba(255,236,196,.18),rgba(0,0,0,.26));',
    '  box-shadow:0 1px 0 rgba(255,236,196,.30) inset,0 0 0 1px rgba(214,164,60,.22),0 2px 6px rgba(0,0,0,.4);',
    '  transition:transform .1s ease,filter .15s ease;}',
    '.cr-step:active{transform:translateY(1px);filter:brightness(1.12);}',
    '.cr-step:disabled{opacity:.32;cursor:default;}',
    '.cr-bet{flex:1 1 auto;text-align:center;line-height:1.05;}',
    '.cr-bet span{display:block;font-size:8px;letter-spacing:.2em;color:rgba(255,238,205,.45);font-weight:800;}',
    '.cr-bet em{font-style:normal;font-size:23px;font-weight:900;color:var(--cream);',
    '  font-variant-numeric:tabular-nums;letter-spacing:.01em;}',
    '.cr-autorow{display:flex;align-items:center;gap:6px;margin-top:7px;}',
    '.cr-autogroup{flex:1 1 auto;display:flex;align-items:center;gap:4px;padding:3px;border-radius:10px;',
    '  background:rgba(0,0,0,.30);box-shadow:0 0 0 1px rgba(214,164,60,.28) inset;}',
    '.cr-auto{flex:1 1 auto;display:flex;align-items:center;gap:7px;height:26px;border-radius:8px;padding:0 8px;',
    '  cursor:pointer;font-size:9.5px;font-weight:800;letter-spacing:.06em;color:rgba(255,238,205,.6);',
    '  background:rgba(0,0,0,.24);box-shadow:0 0 0 1px rgba(214,164,60,.18) inset;transition:all .18s ease;}',
    '.cr-auto b{margin-left:auto;font-size:11px;color:rgba(255,238,205,.85);font-variant-numeric:tabular-nums;}',
    '.cr-auto .cr-dot{width:7px;height:7px;border-radius:50%;background:rgba(255,238,205,.25);flex:0 0 auto;',
    '  box-shadow:0 0 0 1px rgba(0,0,0,.3) inset;transition:background .18s ease,box-shadow .18s ease;}',
    '.cr-auto.cr-on{color:#ffe3a4;background:rgba(214,164,60,.16);box-shadow:0 0 0 1px rgba(214,164,60,.5) inset;}',
    '.cr-auto.cr-on b{color:#ffe9b5;}',
    '.cr-auto.cr-on .cr-dot{background:#ffd977;box-shadow:0 0 8px rgba(255,214,120,.9);}',
    '.cr-mini{width:26px;height:26px;flex:0 0 auto;border-radius:8px;cursor:pointer;padding:0;line-height:1;',
    '  font-size:14px;font-weight:800;color:rgba(255,236,196,.85);background:rgba(255,236,196,.08);',
    '  box-shadow:0 0 0 1px rgba(214,164,60,.22) inset;}',
    '.cr-repeat{flex:0 0 auto;height:32px;padding:0 12px;background:rgba(0,0,0,.30);',
    '  box-shadow:0 0 0 1px rgba(214,164,60,.24) inset;}',
    '.cr-mini:active{filter:brightness(1.2);}',
    '.cr-mini:disabled{opacity:.3;}',

    /* ---- main button ---- */
    '.cr-play{position:relative;z-index:2;display:block;width:100%;height:72px;border:0;border-radius:16px;',
    '  cursor:pointer;overflow:hidden;padding:0 14px;',
    '  font-family:inherit;font-size:19px;font-weight:900;letter-spacing:.14em;color:#f4fff7;',
    '  background:linear-gradient(180deg,#33c273 0%,#1e9c56 38%,#0f7a3e 72%,#0a5f31 100%);',
    '  text-shadow:0 1px 2px rgba(0,40,18,.5);',
    '  box-shadow:0 1px 0 rgba(255,255,255,.35) inset,0 -3px 10px rgba(0,0,0,.28) inset,',
    '    0 12px 26px rgba(6,50,26,.42),0 0 0 1px rgba(120,240,170,.35);',
    '  transition:transform .1s ease,filter .18s ease;}',
    '.cr-play:before{content:"";position:absolute;left:10%;right:10%;top:0;height:1px;',
    '  background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.55),rgba(255,255,255,0));}',
    '.cr-play small{display:block;font-size:10.5px;font-weight:800;letter-spacing:.1em;opacity:.72;margin-top:2px;',
    '  font-variant-numeric:tabular-nums;}',
    '.cr-play:active{transform:translateY(1px);filter:brightness(1.06);}',
    '.cr-play.cr-cash{color:#3a1c04;text-shadow:0 1px 0 rgba(255,255,255,.4);',
    '  background:linear-gradient(180deg,#ffeab8 0%,#f6cd6d 38%,#dfa733 72%,#c08a1d 100%);',
    '  box-shadow:0 1px 0 rgba(255,255,255,.7) inset,0 -3px 10px rgba(120,70,0,.25) inset,',
    '    0 12px 26px rgba(120,70,0,.35),0 0 0 1px rgba(255,226,160,.7);}',
    '.cr-play.cr-cash:after{content:"";position:absolute;inset:0;border-radius:16px;pointer-events:none;',
    '  animation:cr-ring 1.6s ease-out infinite;}',
    '@keyframes cr-ring{0%{box-shadow:0 0 0 0 rgba(255,214,120,.45)}70%{box-shadow:0 0 0 12px rgba(255,214,120,0)}100%{box-shadow:0 0 0 0 rgba(255,214,120,0)}}',
    '.cr-play.cr-idle{color:rgba(255,238,205,.85);text-shadow:none;',
    '  background:linear-gradient(180deg,rgba(255,236,196,.10),rgba(0,0,0,.28));',
    '  box-shadow:0 0 0 1px rgba(214,164,60,.3) inset,0 6px 14px rgba(0,0,0,.3);}',
    '.cr-play:disabled{cursor:default;filter:saturate(.5) brightness(.75);}',

    /* ---- rules ---- */
    '.cr-rules{position:relative;z-index:2;margin-top:11px;}',
    '.cr-rules summary{cursor:pointer;font-size:9px;font-weight:800;letter-spacing:.16em;',
    '  color:rgba(255,238,205,.45);list-style:none;}',
    '.cr-rules summary::-webkit-details-marker{display:none;}',
    '.cr-rules p{margin:8px 0 0;font-size:10.5px;line-height:1.7;color:rgba(255,244,226,.62);}',
    '.cr-rules p.cr-note{color:rgba(255,238,205,.36);font-size:9.5px;}',
    '.cr-toast{position:absolute;z-index:6;left:50%;bottom:88px;transform:translate(-50%,8px);',
    '  padding:7px 15px;border-radius:9px;font-size:10.5px;font-weight:800;color:#3b1d05;opacity:0;pointer-events:none;',
    '  background:linear-gradient(180deg,#fff4d2,#e7bb5c);box-shadow:0 10px 22px rgba(0,0,0,.5);',
    '  transition:opacity .16s ease,transform .16s ease;white-space:nowrap;}',
    '.cr-toast.cr-show{opacity:1;transform:translate(-50%,0);}',
    '.cr-offline{position:absolute;z-index:7;left:0;right:0;bottom:0;padding:5px 0;text-align:center;',
    '  font-size:9.5px;font-weight:800;letter-spacing:.1em;color:#ffd9a0;background:rgba(110,10,24,.92);display:none;}',
    '.cr-offline.cr-show{display:block;}',
    '@media (max-width:380px){.cr-machine{padding:11px 10px 12px}.cr-mult b{font-size:46px}',
    '  .cr-play{height:66px;font-size:17px}.cr-bet em{font-size:21px}}',
    '@media (prefers-reduced-motion:reduce){.cr-play.cr-cash:after{animation:none}}'
  ].join('\n');

  function ensureStyles(doc) {
    if (doc.getElementById('cr-style')) return;
    var style = doc.createElement('style');
    style.id = 'cr-style';
    style.textContent = CSS;
    doc.head.appendChild(style);
  }

  /* ------------------------------------------------------------------ sound */

  function Sound(on) {
    this.on = on !== false;
    this.ctx = null;
    this.master = null;
    this.hum = null;
    this.wind = null;
  }

  Sound.prototype.context = function () {
    if (!this.on) return null;
    if (!this.ctx) {
      var Ctx = global.AudioContext || global.webkitAudioContext;
      if (!Ctx) return null;
      try { this.ctx = new Ctx(); } catch (e) { return null; }
      var comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 5;
      comp.attack.value = 0.004;
      comp.release.value = 0.18;
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.85;
      this.master.connect(comp).connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended' && this.ctx.resume) this.ctx.resume();
    return this.ctx;
  };

  Sound.prototype.out = function () {
    return this.master || (this.ctx ? this.ctx.destination : null);
  };

  Sound.prototype.tone = function (freq, dur, type, gain, delay, slideTo, attack) {
    var ctx = this.context();
    if (!ctx) return;
    var t0 = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    var a = attack || 0.012;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.16, t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.out());
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  };

  Sound.prototype.noise = function (dur, gain, delay, filterHz, type) {
    var ctx = this.context();
    if (!ctx) return;
    var t0 = ctx.currentTime + (delay || 0);
    var frames = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / frames, 1.6);
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    var bp = ctx.createBiquadFilter();
    bp.type = type || 'bandpass';
    bp.frequency.value = filterHz || 1200;
    bp.Q.value = 0.8;
    var g = ctx.createGain();
    g.gain.value = gain || 0.12;
    src.connect(bp).connect(g).connect(this.out());
    src.start(t0);
  };

  /* a soft wooden click, the kind a physical button makes */
  Sound.prototype.click = function () {
    this.noise(0.045, 0.09, 0, 1900, 'bandpass');
    this.tone(420, 0.05, 'triangle', 0.05, 0, 300);
  };

  Sound.prototype.tick = function (high) {
    this.tone(high ? 1180 : 820, 0.03, 'sine', 0.045, 0, high ? 1180 : 820, 0.004);
    this.noise(0.02, 0.03, 0, 3200);
  };

  Sound.prototype.takeoff = function () {
    var ctx = this.context();
    if (!ctx) return;
    this.tone(70, 0.7, 'sine', 0.16, 0, 150, 0.05);
    this.tone(140, 0.5, 'triangle', 0.05, 0.02, 320, 0.03);
    this.noise(0.65, 0.10, 0, 700, 'lowpass');
    this.noise(0.4, 0.05, 0.05, 2600);
  };

  Sound.prototype.humStart = function () {
    var ctx = this.context();
    if (!ctx || this.hum) return;
    var out = this.out();
    var g = ctx.createGain();
    g.gain.value = 0.0001;
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 460;
    lp.Q.value = 1.2;
    var o1 = ctx.createOscillator();
    o1.type = 'sawtooth';
    o1.frequency.value = 62;
    var o2 = ctx.createOscillator();
    o2.type = 'sawtooth';
    o2.frequency.value = 62.7;
    o1.connect(lp); o2.connect(lp);
    lp.connect(g).connect(out);
    o1.start(); o2.start();
    g.gain.setTargetAtTime(0.05, ctx.currentTime, 0.12);

    /* wind bed */
    var wf = Math.floor(ctx.sampleRate * 2);
    var wb = ctx.createBuffer(1, wf, ctx.sampleRate);
    var wd = wb.getChannelData(0);
    for (var i = 0; i < wf; i++) wd[i] = (Math.random() * 2 - 1) * 0.5;
    var ws = ctx.createBufferSource();
    ws.buffer = wb;
    ws.loop = true;
    var wbp = ctx.createBiquadFilter();
    wbp.type = 'bandpass';
    wbp.frequency.value = 900;
    wbp.Q.value = 0.5;
    var wg = ctx.createGain();
    wg.gain.value = 0.0001;
    ws.connect(wbp).connect(wg).connect(out);
    ws.start();
    wg.gain.setTargetAtTime(0.018, ctx.currentTime, 0.3);

    this.hum = { o1: o1, o2: o2, g: g, lp: lp, ws: ws, wg: wg };
  };

  Sound.prototype.humSet = function (m) {
    var ctx = this.ctx;
    if (!this.hum || !ctx) return;
    var l = Math.log(Math.max(1, m));
    var f = 62 + Math.min(78, l * 34);
    this.hum.o1.frequency.setTargetAtTime(f, ctx.currentTime, 0.12);
    this.hum.o2.frequency.setTargetAtTime(f * 1.012, ctx.currentTime, 0.12);
    this.hum.lp.frequency.setTargetAtTime(420 + Math.min(1700, l * 620), ctx.currentTime, 0.18);
    this.hum.g.gain.setTargetAtTime(0.045 + Math.min(0.035, l * 0.012), ctx.currentTime, 0.2);
    this.hum.wg.gain.setTargetAtTime(0.014 + Math.min(0.03, l * 0.012), ctx.currentTime, 0.2);
  };

  Sound.prototype.humStop = function () {
    if (!this.hum || !this.ctx) return;
    var h = this.hum;
    var t = this.ctx.currentTime;
    try {
      h.g.gain.setTargetAtTime(0.0001, t, 0.05);
      h.wg.gain.setTargetAtTime(0.0001, t, 0.05);
      h.o1.stop(t + 0.4); h.o2.stop(t + 0.4); h.ws.stop(t + 0.4);
    } catch (e) {}
    this.hum = null;
  };

  Sound.prototype.cash = function () {
    /* a struck bell, then a short shimmer */
    this.tone(1046, 0.5, 'sine', 0.10, 0, 1046, 0.006);
    this.tone(1568, 0.42, 'sine', 0.06, 0.005, 1568, 0.006);
    this.tone(2093, 0.3, 'sine', 0.03, 0.01, 2093, 0.006);
    var seq = [1319, 1568, 2093];
    for (var i = 0; i < seq.length; i++) this.tone(seq[i], 0.11, 'triangle', 0.06, 0.06 + i * 0.055);
    this.noise(0.16, 0.035, 0.02, 5200);
  };

  Sound.prototype.crash = function () {
    this.tone(120, 0.5, 'sine', 0.22, 0, 42, 0.004);
    this.tone(240, 0.24, 'sawtooth', 0.08, 0, 70);
    this.noise(0.5, 0.16, 0, 420, 'lowpass');
    this.noise(0.22, 0.07, 0.05, 2600);
    this.noise(0.3, 0.04, 0.12, 5200);
  };

  Sound.prototype.win = function (big) {
    var notes = big ? [523, 659, 784, 1047, 1319, 1568] : [523, 659, 784, 1047];
    for (var i = 0; i < notes.length; i++) this.tone(notes[i], 0.2, 'triangle', 0.09, i * 0.08, null, 0.01);
    this.noise(0.3, 0.03, 0.05, 6000);
  };

  Sound.prototype.error = function () {
    this.tone(190, 0.14, 'triangle', 0.09, 0, 130);
    this.tone(150, 0.18, 'sine', 0.07, 0.06, 110);
  };

  /* ---------------------------------------------------------------- helpers */

  function fmt(n) {
    return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function fmtX(m) {
    return (Math.floor(m * 100) / 100).toFixed(2) + '×';
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  /* ------------------------------------------------------------------ stage */

  function createStage(canvas) {
    var ctx = canvas.getContext('2d');
    var W = 360, H = 380, dpr = 1;
    var stars = [];
    var sparks = [];
    var debris = [];
    var rings = [];
    var shake = 0;
    var reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function resize() {
      var rect = canvas.getBoundingClientRect();
      var w = Math.max(200, rect.width || 340);
      var h = Math.round(w * 1.06);
      dpr = Math.min(global.devicePixelRatio || 1, 2.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.height = h + 'px';
      W = w; H = h;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = [];
      var n = reduce ? 20 : 46;
      for (var i = 0; i < n; i++) {
        stars.push({
          x: Math.random() * W,
          y: Math.random() * H * 0.82,
          r: Math.random() * 1.2 + 0.25,
          p: Math.random() * 6.28,
          s: 0.4 + Math.random()
        });
      }
    }

    function geo() {
      var padL = W * 0.085;
      var padR = W * 0.13;
      var padT = H * 0.15;
      var padB = H * 0.15;
      return { padL: padL, padR: padR, padT: padT, padB: padB, w: W - padL - padR, h: H - padB - padT };
    }

    function pointAt(u, g) {
      return {
        x: g.padL + u * g.w,
        y: (H - g.padB) - Math.pow(u, 1.34) * g.h
      };
    }

    function drawPlane(x, y, angle, size, alive, t) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      var s = size / 40;
      ctx.scale(s, s);

      if (alive) {
        var flame = 11 + Math.random() * 9;
        var fg = ctx.createLinearGradient(-16, 0, -16 - flame, 0);
        fg.addColorStop(0, 'rgba(255,246,214,.95)');
        fg.addColorStop(0.35, 'rgba(255,196,96,.75)');
        fg.addColorStop(0.7, 'rgba(255,120,50,.35)');
        fg.addColorStop(1, 'rgba(255,80,40,0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.moveTo(-15, -3);
        ctx.quadraticCurveTo(-16 - flame * 0.6, 0, -15, 3);
        ctx.closePath();
        ctx.fill();
      }

      /* shadow side of the body */
      var body = ctx.createLinearGradient(0, -9, 0, 9);
      body.addColorStop(0, '#fffdf4');
      body.addColorStop(0.38, '#ffedc4');
      body.addColorStop(0.62, '#e9c37a');
      body.addColorStop(1, '#b98a2f');
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(21, 0);
      ctx.quadraticCurveTo(14, -5.4, 3, -5.6);
      ctx.lineTo(-12, -4);
      ctx.quadraticCurveTo(-17, -1.4, -17, 0);
      ctx.quadraticCurveTo(-17, 1.4, -12, 4);
      ctx.lineTo(3, 5.6);
      ctx.quadraticCurveTo(14, 5.4, 21, 0);
      ctx.closePath();
      ctx.fill();

      /* wing */
      var wing = ctx.createLinearGradient(0, -16, 0, 2);
      wing.addColorStop(0, '#ffe7b0');
      wing.addColorStop(1, '#c8963a');
      ctx.fillStyle = wing;
      ctx.beginPath();
      ctx.moveTo(4, -2);
      ctx.lineTo(-10, -16);
      ctx.lineTo(-15, -14.5);
      ctx.lineTo(-7, -1.6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(150,105,30,.55)';
      ctx.beginPath();
      ctx.moveTo(4, 2);
      ctx.lineTo(-10, 15);
      ctx.lineTo(-15, 13.5);
      ctx.lineTo(-7, 1.6);
      ctx.closePath();
      ctx.fill();

      /* tail */
      ctx.fillStyle = '#ffeec8';
      ctx.beginPath();
      ctx.moveTo(-11, -2.6);
      ctx.lineTo(-17.5, -11);
      ctx.lineTo(-14, -11.6);
      ctx.lineTo(-8, -2.4);
      ctx.closePath();
      ctx.fill();

      /* cockpit */
      var ck = ctx.createLinearGradient(8, -4, 12, 0);
      ck.addColorStop(0, '#9fd8ee');
      ck.addColorStop(1, '#2b5f80');
      ctx.fillStyle = ck;
      ctx.beginPath();
      ctx.ellipse(11, -1.3, 3.4, 2, -0.14, 0, 6.283);
      ctx.fill();

      ctx.strokeStyle = 'rgba(120,72,12,.35)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(-10, 0.5);
      ctx.lineTo(14, 0.5);
      ctx.stroke();

      /* nav light */
      if (alive) {
        var blink = 0.5 + 0.5 * Math.sin((t || 0) * 0.012);
        ctx.fillStyle = 'rgba(255,90,80,' + (0.25 + blink * 0.6) + ')';
        ctx.beginPath();
        ctx.arc(-2, -6.4, 1.5, 0, 6.283);
        ctx.fill();
      }

      ctx.restore();
    }

    function spawnSpark(x, y) {
      if (reduce) return;
      if (sparks.length > 110) sparks.shift();
      sparks.push({
        x: x, y: y,
        vx: -30 - Math.random() * 55,
        vy: (Math.random() - 0.5) * 34,
        life: 1, size: 0.9 + Math.random() * 1.9
      });
    }

    function burst(x, y) {
      debris = [];
      rings = [{ x: x, y: y, r: 2, life: 1 }];
      var n = reduce ? 10 : 40;
      for (var i = 0; i < n; i++) {
        var a = Math.random() * Math.PI * 2;
        var sp = 50 + Math.random() * 210;
        debris.push({
          x: x, y: y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 1,
          size: 1.2 + Math.random() * 3,
          hot: Math.random() > 0.4
        });
      }
      shake = reduce ? 0 : 9;
    }

    function draw(view) {
      var g = geo();
      var t = view.t || 0;
      var sh = shake > 0 ? shake : 0;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (sh) {
        ctx.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
        shake *= 0.86;
        if (shake < 0.4) shake = 0;
      }

      var bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#080b14');
      bg.addColorStop(0.55, '#0a0e1a');
      bg.addColorStop(1, '#05070d');
      ctx.fillStyle = bg;
      ctx.fillRect(-12, -12, W + 24, H + 24);

      var horizon = ctx.createRadialGradient(W * 0.5, H * 1.02, 10, W * 0.5, H * 1.02, W * 0.85);
      horizon.addColorStop(0, 'rgba(255,150,60,.16)');
      horizon.addColorStop(0.5, 'rgba(200,70,40,.06)');
      horizon.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = horizon;
      ctx.fillRect(0, 0, W, H);

      for (var i = 0; i < stars.length; i++) {
        var st = stars[i];
        var tw = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 0.0011 * st.s + st.p));
        ctx.fillStyle = 'rgba(255,242,214,' + (0.08 + tw * 0.42) + ')';
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, 6.283);
        ctx.fill();
      }

      ctx.strokeStyle = 'rgba(214,164,60,.055)';
      ctx.lineWidth = 1;
      for (var c = 1; c < 6; c++) {
        var gx = (W / 6) * c;
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
        ctx.stroke();
      }
      for (var r = 1; r < 5; r++) {
        var gy = (H / 5) * r;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(W, gy);
        ctx.stroke();
      }

      var baseY = H - g.padB;
      var s = clamp(view.s || 0, 0, 1);
      var plane = pointAt(s, g);

      /* baseline */
      var line = ctx.createLinearGradient(0, 0, W, 0);
      line.addColorStop(0, 'rgba(214,164,60,.10)');
      line.addColorStop(0.5, 'rgba(214,164,60,.22)');
      line.addColorStop(1, 'rgba(214,164,60,.10)');
      ctx.strokeStyle = line;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, baseY);
      ctx.lineTo(W, baseY);
      ctx.stroke();

      if (view.phase === 'waiting') {
        ctx.setLineDash([4, 7]);
        ctx.strokeStyle = 'rgba(214,164,60,.3)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(g.padL + 2, baseY - 8);
        ctx.lineTo(W - g.padR + 8, baseY - 8);
        ctx.stroke();
        ctx.setLineDash([]);
        var bob = Math.sin(t * 0.0035) * 1.8;
        drawPlane(g.padL + 18, baseY - 22 + bob, -0.04, Math.max(24, W * 0.10), true, t);
      } else if (s > 0) {
        /* tapered trail: draw segment by segment, wider near the plane */
        var steps = 34;
        var prev = pointAt(0, g);
        for (var k = 1; k <= steps; k++) {
          var u0 = s * ((k - 1) / steps);
          var u1 = s * (k / steps);
          var p0 = pointAt(u0, g);
          var p1 = pointAt(u1, g);
          var q = k / steps;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineWidth = 1.1 + 8.2 * Math.pow(q, 1.5);
          ctx.strokeStyle = view.phase === 'crashed'
            ? 'rgba(255,130,95,' + (0.12 + 0.80 * q) + ')'
            : 'rgba(255,201,120,' + (0.10 + 0.80 * q) + ')';
          ctx.lineCap = 'round';
          ctx.stroke();
          prev = p1;
        }
        ctx.beginPath();
        ctx.moveTo(pointAt(0, g).x, pointAt(0, g).y);
        for (var k2 = 1; k2 <= steps; k2++) {
          var pp = pointAt(s * (k2 / steps), g);
          ctx.lineTo(pp.x, pp.y);
        }
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = view.phase === 'crashed' ? 'rgba(255,190,160,.9)' : 'rgba(255,246,214,.9)';
        ctx.stroke();

        if (view.phase === 'flying') {
          for (var sp = 0; sp < 2; sp++) spawnSpark(plane.x - 8, plane.y + (Math.random() - 0.5) * 4);
          var p1b = pointAt(Math.max(0, s - 0.014), g);
          var ang = Math.atan2(plane.y - p1b.y, plane.x - p1b.x);
          drawPlane(plane.x, plane.y, ang, Math.max(26, W * 0.105), true, t);
        }
      }

      ctx.globalCompositeOperation = 'lighter';
      for (var si = sparks.length - 1; si >= 0; si--) {
        var sk = sparks[si];
        sk.x += sk.vx * 0.016;
        sk.y += sk.vy * 0.016;
        sk.life -= 0.028;
        if (sk.life <= 0) { sparks.splice(si, 1); continue; }
        ctx.fillStyle = 'rgba(255,196,110,' + (sk.life * 0.7) + ')';
        ctx.beginPath();
        ctx.arc(sk.x, sk.y, sk.size * sk.life, 0, 6.283);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';

      for (var di = debris.length - 1; di >= 0; di--) {
        var d = debris[di];
        d.x += d.vx * 0.016;
        d.y += d.vy * 0.016;
        d.vy += 150 * 0.016;
        d.life -= 0.012;
        if (d.life <= 0) { debris.splice(di, 1); continue; }
        ctx.fillStyle = d.hot
          ? 'rgba(255,' + Math.round(150 + 100 * d.life) + ',' + Math.round(70 + 80 * d.life) + ',' + d.life + ')'
          : 'rgba(230,' + Math.round(70 + 50 * d.life) + ',50,' + (d.life * 0.9) + ')';
        ctx.beginPath();
        ctx.arc(d.x, d.y, Math.max(0.4, d.size * d.life), 0, 6.283);
        ctx.fill();
      }

      for (var ri = rings.length - 1; ri >= 0; ri--) {
        var rg = rings[ri];
        rg.r += 7;
        rg.life -= 0.045;
        if (rg.life <= 0) { rings.splice(ri, 1); continue; }
        ctx.strokeStyle = 'rgba(255,170,120,' + (rg.life * 0.5) + ')';
        ctx.lineWidth = 2 * rg.life;
        ctx.beginPath();
        ctx.arc(rg.x, rg.y, rg.r, 0, 6.283);
        ctx.stroke();
      }
    }

    resize();
    return {
      resize: resize,
      draw: draw,
      burst: burst,
      pointAt: function (s) { return pointAt(s, geo()); }
    };
  }

  /* ------------------------------------------------------------------- game */

  function mergeStrings(over) {
    var base = (global.CRUSH_STRINGS && global.CRUSH_STRINGS.ar) || {};
    var out = {};
    for (var k in base) if (Object.prototype.hasOwnProperty.call(base, k)) out[k] = base[k];
    if (over) for (var j in over) if (Object.prototype.hasOwnProperty.call(over, j)) out[j] = over[j];
    return out;
  }

  function createCrushGame(options) {
    var opts = options || {};
    var doc = document;
    var STR = mergeStrings(opts.strings);
    var api = opts.api;
    var nowFn = opts.now || function () { return Date.now(); };
    ensureStyles(doc);

    var sound = new Sound(opts.sound !== false);

    /* ---- markup ---- */
    var root = el('div', 'cr-root');
    var machine = el('div', 'cr-machine');
    root.appendChild(machine);
    machine.appendChild(el('div', 'cr-sheen'));

    var top = el('div', 'cr-top');
    var balChip = el('div', 'cr-chip');
    balChip.appendChild(el('i', 'cr-coin'));
    balChip.appendChild(el('span', '', STR.balance));
    var balValue = el('strong', '', '0');
    balChip.appendChild(balValue);
    var gemChip = el('div', 'cr-chip');
    gemChip.appendChild(el('i', 'cr-gem'));
    var gemValue = el('strong', '', '0');
    gemChip.appendChild(gemValue);
    var soundBtn = el('button', 'cr-sound');
    soundBtn.type = 'button';
    var ICON_ON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3l4.5 3.6V5.9L7 9.5H4z"/><path d="M16 9.2a4.6 4.6 0 0 1 0 5.6"/><path d="M18.6 6.9a8 8 0 0 1 0 10.2"/></svg>';
    var ICON_OFF = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3l4.5 3.6V5.9L7 9.5H4z"/><path d="M17 9.8l4 4.4M21 9.8l-4 4.4"/></svg>';
    soundBtn.innerHTML = ICON_ON;
    top.appendChild(balChip);
    top.appendChild(gemChip);
    top.appendChild(el('div', 'cr-spacer'));
    top.appendChild(soundBtn);
    machine.appendChild(top);

    var plaque = el('div', 'cr-plaque', STR.title);
    machine.appendChild(plaque);

    var stage = el('div', 'cr-stage');
    var canvas = doc.createElement('canvas');
    stage.appendChild(canvas);

    var multBox = el('div', 'cr-mult');
    var multValue = el('b', '', '1.00×');
    var multLabel = el('em', '', STR.waiting);
    multBox.appendChild(multValue);
    multBox.appendChild(multLabel);
    stage.appendChild(multBox);

    var tags = el('div', 'cr-stage-tags');
    var tagBet = el('div', 'cr-tag cr-off');
    tagBet.appendChild(el('span', '', STR.bet));
    var tagBetValue = el('b', '', '—');
    tagBet.appendChild(tagBetValue);
    var tagAuto = el('div', 'cr-tag cr-off');
    tagAuto.appendChild(el('span', '', STR.autoCashout));
    var tagAutoValue = el('b', '', '—');
    tagAuto.appendChild(tagAutoValue);
    tags.appendChild(tagBet);
    tags.appendChild(tagAuto);
    stage.appendChild(tags);

    var progress = el('div', 'cr-progress');
    var progressBar = el('i');
    progress.appendChild(progressBar);
    stage.appendChild(progress);

    var flash = el('div', 'cr-flash');
    stage.appendChild(flash);

    var pop = el('div', 'cr-pop');
    var popText = el('span', '', '');
    pop.appendChild(popText);
    stage.appendChild(pop);

    var winners = el('div', 'cr-winners');
    stage.appendChild(winners);
    machine.appendChild(stage);

    var historyWrap = el('div', 'cr-history');
    historyWrap.appendChild(el('b', '', STR.lastRounds));
    var pills = el('div', 'cr-pills');
    historyWrap.appendChild(pills);
    machine.appendChild(historyWrap);

    var tray = el('div', 'cr-tray');
    var betRow = el('div', 'cr-betrow');
    var stakeDown = el('button', 'cr-step', '−');
    stakeDown.type = 'button';
    var stakeBox = el('div', 'cr-bet');
    stakeBox.appendChild(el('span', '', STR.bet));
    var stakeValue = el('em', '', '50');
    stakeBox.appendChild(stakeValue);
    var stakeUp = el('button', 'cr-step', '+');
    stakeUp.type = 'button';
    betRow.appendChild(stakeUp);
    betRow.appendChild(stakeBox);
    betRow.appendChild(stakeDown);
    tray.appendChild(betRow);

    var autoRow = el('div', 'cr-autorow');
    var autoGroup = el('div', 'cr-autogroup');
    var autoBtn = el('button', 'cr-auto');
    autoBtn.type = 'button';
    autoBtn.appendChild(el('i', 'cr-dot'));
    autoBtn.appendChild(el('span', '', STR.autoCashout));
    var autoValue = el('b', '', '2.00×');
    autoBtn.appendChild(autoValue);
    var autoDown = el('button', 'cr-mini', '−');
    autoDown.type = 'button';
    var autoUp = el('button', 'cr-mini', '+');
    autoUp.type = 'button';
    autoGroup.appendChild(autoBtn);
    autoGroup.appendChild(autoUp);
    autoGroup.appendChild(autoDown);
    var repeatBtn = el('button', 'cr-auto cr-repeat');
    repeatBtn.type = 'button';
    repeatBtn.appendChild(el('i', 'cr-dot'));
    repeatBtn.appendChild(el('span', '', STR.repeat));
    autoRow.appendChild(autoGroup);
    autoRow.appendChild(repeatBtn);
    tray.appendChild(autoRow);
    machine.appendChild(tray);

    var playBtn = el('button', 'cr-play', STR.start);
    playBtn.type = 'button';
    machine.appendChild(playBtn);

    var rules = el('details', 'cr-rules');
    rules.appendChild(el('summary', '', STR.howTo));
    rules.appendChild(el('p', '', STR.rules));
    rules.appendChild(el('p', 'cr-note', STR.rulesNote));
    machine.appendChild(rules);

    var toast = el('div', 'cr-toast', '');
    machine.appendChild(toast);
    var offline = el('div', 'cr-offline', STR.connecting);
    machine.appendChild(offline);

    if (opts.mount) opts.mount.appendChild(root);

    var stageView = createStage(canvas);

    /* ---- state ---- */
    var state = {
      balance: 0,
      gems: opts.gems == null ? 0 : opts.gems,
      betLevels: [10, 25, 50, 100, 250, 500],
      betIndex: 2,
      autoMin: 1.25,
      autoMax: 100,
      autoStep: 0.25,
      autoTarget: 2,
      autoOn: false,
      autoRebet: false,
      round: null,
      clockOffset: 0,
      bet: null,
      phase: 'boot',
      history: [],
      topWinners: [],
      online: true,
      crashPoint: null,
      lastTickSecond: -1,
      countdownMax: 0,
      soundOn: opts.sound !== false
    };

    function stake() { return state.betLevels[state.betIndex]; }

    function emit(event) {
      if (typeof opts.onEvent === 'function') {
        try { opts.onEvent(event); } catch (e) {}
      }
      if (global.ReactNativeWebView) global.ReactNativeWebView.postMessage(JSON.stringify(event));
      else if (global.CrushAndroid && global.CrushAndroid.postMessage) global.CrushAndroid.postMessage(JSON.stringify(event));
    }

    function buzz(ms) {
      try { if (global.navigator && navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
    }

    var toastTimer = null;
    function showToast(text) {
      if (!text) return;
      toast.textContent = text;
      toast.classList.add('cr-show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toast.classList.remove('cr-show'); }, 1900);
    }

    function showPop(html) {
      popText.innerHTML = html;
      pop.classList.add('cr-show');
      if (!opts.keepPop) setTimeout(function () { pop.classList.remove('cr-show'); }, 2200);
    }

    function setOnline(ok) {
      state.online = ok;
      offline.textContent = STR.connecting;
      offline.classList.toggle('cr-show', !ok);
    }

    function pathS(m) {
      return clamp(0.05 + 0.34 * Math.log(Math.max(1, m)), 0, 1);
    }

    /* ---- render ---- */
    function syncChips() {
      var bet = state.bet;
      tagBetValue.textContent = bet ? fmt(bet.stake) : '—';
      tagBet.classList.toggle('cr-off', !bet || bet.cashed || bet.lost);
      tagAutoValue.textContent = state.autoOn ? fmtX(state.autoTarget) : '—';
      tagAuto.classList.toggle('cr-off', !state.autoOn);
      stakeValue.textContent = fmt(stake());
      autoValue.textContent = fmtX(state.autoTarget);
      autoBtn.classList.toggle('cr-on', state.autoOn);
      repeatBtn.classList.toggle('cr-on', state.autoRebet);
      stakeDown.disabled = state.betIndex === 0;
      stakeUp.disabled = state.betIndex === state.betLevels.length - 1;
      autoDown.disabled = state.autoTarget <= state.autoMin;
      autoUp.disabled = state.autoTarget >= state.autoMax;
      soundBtn.innerHTML = state.soundOn ? ICON_ON : ICON_OFF;
      soundBtn.title = state.soundOn ? STR.soundOn : STR.soundOff;
      balValue.textContent = fmt(state.balance);
      gemValue.textContent = fmt(state.gems);
      renderHistory();
    }

    function renderHistory() {
      var list = state.history.slice(0, 8);
      var key = list.join('|');
      if (pills.dataset.key === key) return;
      pills.dataset.key = key;
      while (pills.firstChild) pills.removeChild(pills.firstChild);
      list.forEach(function (v) {
        var cls = 'cr-pill';
        if (v >= 10) cls += ' cr-hot';
        else if (v >= 2) cls += ' cr-warm';
        pills.appendChild(el('span', cls, fmtX(v)));
      });
    }

    function renderWinners(list, crash) {
      while (winners.firstChild) winners.removeChild(winners.firstChild);
      var head = el('header');
      head.appendChild(el('span', '', STR.winners));
      head.appendChild(el('i', '', crash ? fmtX(crash) : ''));
      winners.appendChild(head);
      if (!list || !list.length) {
        winners.appendChild(el('div', 'cr-win-none', STR.noWinners));
        return;
      }
      list.slice(0, 3).forEach(function (w, i) {
        var row = el('div', 'cr-win');
        if (w.me) row.classList.add('cr-me');
        row.appendChild(el('i', 'cr-rank', String(i + 1)));
        row.appendChild(el('span', '', w.me ? STR.you : (w.name || '')));
        var mult = el('em', '', fmtX(w.multiplier || 1));
        mult.setAttribute('dir', 'ltr');
        row.appendChild(mult);
        var pay = el('b', '', '+' + fmt(w.payout || 0));
        pay.setAttribute('dir', 'ltr');
        row.appendChild(pay);
        winners.appendChild(row);
      });
    }

    function renderButton(multiplier) {
      var ph = state.phase;
      var bet = state.bet;
      var live = bet && !bet.cashed && !bet.lost;
      var canCash = ph === 'flying' && live;
      playBtn.classList.toggle('cr-cash', !!canCash);
      if (canCash) {
        var html = '<span>' + STR.cashOut + '</span><small>' + fmtX(multiplier) + ' · ' + fmt(bet.stake * multiplier) + '</small>';
        if (playBtn.dataset.key !== html) { playBtn.innerHTML = html; playBtn.dataset.key = html; }
        playBtn.disabled = !!bet.pending;
      } else if (live) {
        if (playBtn.dataset.key !== 'q') {
          playBtn.innerHTML = '<span>' + STR.placed + '</span><small>' + fmt(bet.stake) + '</small>';
          playBtn.dataset.key = 'q';
        }
        playBtn.disabled = false;
      } else {
        var label = state.balance < stake() ? STR.noCredits : STR.start;
        var key = label + stake();
        if (playBtn.dataset.key !== key) {
          playBtn.innerHTML = '<span>' + label + '</span><small>' + fmt(stake()) + '</small>';
          playBtn.dataset.key = key;
        }
        playBtn.disabled = state.balance < stake();
        playBtn.classList.toggle('cr-idle', playBtn.disabled);
      }
    }

    /* ---- round sync ---- */
    var pollTimer = null;
    var polling = false;
    var stopped = false;
    var winTimer = null;

    function currentMult() {
      var r = state.round;
      if (!r) return 1;
      if (state.phase === 'crashed') return state.crashPoint || 1;
      if (state.phase === 'flying') return multAt(nowFn() + state.clockOffset - r.startsAt);
      return 1;
    }

    function applyRound(r) {
      if (!r || !r.roundId) return;
      var prev = state.round;
      var newRound = !prev || prev.roundId !== r.roundId;

      if (r.now) state.clockOffset = r.now - Date.now();
      if (r.balance != null) state.balance = r.balance;
      if (r.history) state.history = r.history.slice(0);
      if (r.crashPoint) state.crashPoint = r.crashPoint;
      if (r.topWinners) state.topWinners = r.topWinners.slice(0);

      state.round = r;

      if (r.bet) {
        if (!state.bet || state.bet.id !== r.bet.id) {
          state.bet = {
            id: r.bet.id,
            stake: r.bet.stake,
            roundId: r.roundId,
            cashed: !!r.bet.cashed,
            auto: r.bet.autoCashout || null
          };
        } else if (r.bet.cashed) {
          state.bet.cashed = true;
        }
      } else if (state.bet && !state.bet.queued && state.bet.roundId && state.bet.roundId !== r.roundId) {
        state.bet = null;
      }

      if (newRound) {
        state.countdownMax = 0;
        if (r.phase === 'waiting') state.lastTickSecond = -1;
      }

      if (r.phase !== state.phase) {
        var wasPhase = state.phase;
        state.phase = r.phase;
        transition(r.phase, newRound, wasPhase);
      }
      syncChips();
      renderButton(currentMult());
    }

    function transition(phase, newRound, wasPhase) {
      if (phase === 'waiting') {
        state.crashPoint = null;
        multBox.classList.remove('cr-crashed', 'cr-hot');
        pop.classList.remove('cr-show');
        clearTimeout(winTimer);
        winners.classList.remove('cr-show');
        multLabel.textContent = STR.waiting;
        if (newRound) sound.tick();
      } else if (phase === 'flying') {
        sound.takeoff();
        if (state.soundOn) sound.humStart();
        multBox.classList.remove('cr-crashed');
        multLabel.textContent = '';
      } else if (phase === 'crashed') {
        var cp = (state.round && state.round.crashPoint) || state.crashPoint || 1;
        state.crashPoint = cp;
        multBox.classList.add('cr-crashed');
        multBox.classList.remove('cr-hot');
        multValue.textContent = fmtX(cp);
        multLabel.textContent = STR.flew;
        sound.humStop();
        sound.crash();
        buzz(38);
        flash.classList.remove('cr-on');
        void flash.offsetWidth;
        flash.classList.add('cr-on');
        var pt = stageView.pointAt(pathS(cp));
        stageView.burst(pt.x, pt.y);
        if (state.bet && !state.bet.cashed) {
          state.bet.lost = true;
          showToast(STR.youLost);
          emit({ type: 'lost', stake: state.bet.stake, crashPoint: cp });
        }
        renderWinners(state.topWinners, cp);
        clearTimeout(winTimer);
        winTimer = setTimeout(function () { winners.classList.add('cr-show'); }, 780);
        emit({ type: 'crash', crashPoint: cp, winners: state.topWinners });
        if (state.autoRebet) {
          setTimeout(function () {
            if (state.autoRebet && (!state.bet || state.bet.cashed || state.bet.lost)) placeBet();
          }, 900);
        }
      }
    }

    function poll(delay) {
      if (stopped) return;
      clearTimeout(pollTimer);
      pollTimer = setTimeout(doPoll, delay == null ? 260 : delay);
    }

    function doPoll() {
      if (stopped || polling) return;
      polling = true;
      api.round().then(function (r) {
        polling = false;
        setOnline(true);
        applyRound(r);
        var next = r && r.phase === 'flying' ? 180 : (r && r.phase === 'waiting' ? 260 : 380);
        poll(next);
      }).catch(function () {
        polling = false;
        setOnline(false);
        poll(1400);
      });
    }

    /* ---- actions ---- */
    function placeBet() {
      if (state.balance < stake()) {
        showToast(STR.noCredits);
        sound.error();
        return;
      }
      var amount = stake();
      var idem = 'bet-' + Date.now() + '-' + Math.floor(Math.random() * 1e4);
      var autoTarget = state.autoOn ? state.autoTarget : null;
      api.bet({ stake: amount, autoCashout: autoTarget, idempotencyKey: idem }).then(function (res) {
        state.balance = res.balance != null ? res.balance : state.balance - amount;
        state.bet = {
          id: res.betId,
          stake: amount,
          roundId: res.roundId,
          cashed: false,
          queued: !!res.queued,
          auto: autoTarget
        };
        sound.click();
        emit({ type: 'balance', balance: state.balance });
        syncChips();
        renderButton(currentMult());
      }).catch(function (err) {
        showToast(err && err.code === 'INSUFFICIENT_FUNDS' ? STR.noCredits : ((err && err.message) || STR.error));
        sound.error();
      });
    }

    function cashOut() {
      var bet = state.bet;
      if (!bet || bet.cashed || bet.pending) return;
      bet.pending = true;
      var idem = 'co-' + bet.id + '-' + Date.now();
      api.cashout({ betId: bet.id, idempotencyKey: idem }).then(function (res) {
        bet.pending = false;
        bet.cashed = true;
        bet.multiplier = res.multiplier;
        bet.payout = res.payout;
        if (res.balance != null) state.balance = res.balance;
        sound.cash();
        buzz(18);
        if (res.payout >= bet.stake * 3) sound.win(true);
        showPop('<span>' + STR.cashedAt + '</span><b dir="ltr">' + fmtX(res.multiplier) + ' · +' + fmt(res.payout) + '</b>');
        emit({ type: 'win', stake: bet.stake, multiplier: res.multiplier, payout: res.payout });
        emit({ type: 'balance', balance: state.balance });
        syncChips();
        renderButton(currentMult());
      }).catch(function (err) {
        bet.pending = false;
        var code = err && err.code;
        if (code === 'ROUND_ENDED' || code === 'ALREADY_CASHED') {
          bet.cashed = true;
          bet.lost = true;
          showToast(STR.cashoutTooLate);
        } else {
          showToast((err && err.message) || STR.error);
          sound.error();
        }
        syncChips();
        renderButton(currentMult());
      });
    }

    function onPlay() {
      if (state.phase === 'flying' && state.bet && !state.bet.cashed && !state.bet.lost) cashOut();
      else placeBet();
    }

    playBtn.addEventListener('click', onPlay);
    stakeDown.addEventListener('click', function () {
      if (state.betIndex > 0) { state.betIndex--; sound.click(); syncChips(); renderButton(currentMult()); }
    });
    stakeUp.addEventListener('click', function () {
      if (state.betIndex < state.betLevels.length - 1) { state.betIndex++; sound.click(); syncChips(); renderButton(currentMult()); }
    });
    autoBtn.addEventListener('click', function () {
      state.autoOn = !state.autoOn;
      if (state.autoOn && state.bet) state.bet.auto = state.autoTarget;
      sound.click();
      syncChips();
    });
    autoDown.addEventListener('click', function () {
      state.autoTarget = Math.max(state.autoMin, Math.round((state.autoTarget - state.autoStep) * 100) / 100);
      sound.click();
      syncChips();
    });
    autoUp.addEventListener('click', function () {
      state.autoTarget = Math.min(state.autoMax, Math.round((state.autoTarget + state.autoStep) * 100) / 100);
      sound.click();
      syncChips();
    });
    repeatBtn.addEventListener('click', function () {
      state.autoRebet = !state.autoRebet;
      sound.click();
      syncChips();
      if (state.autoRebet && !state.bet) placeBet();
    });
    soundBtn.addEventListener('click', function () {
      state.soundOn = !state.soundOn;
      sound.on = state.soundOn;
      if (!state.soundOn) sound.humStop();
      syncChips();
    });

    /* ---- frame loop ---- */
    var raf = null;
    var lastHum = 0;
    var lastMultText = '';
    var lastLabelText = '';

    function frame(ts) {
      if (stopped) return;
      raf = requestAnimationFrame(frame);
      var now = nowFn() + state.clockOffset;
      var r = state.round;
      var phase = state.phase;
      var m = 1;
      var s = 0;

      if (r && phase === 'flying') {
        m = multAt(now - r.startsAt);
        s = pathS(m);
        if (state.bet && !state.bet.cashed && state.autoOn && m >= state.autoTarget) cashOut();
        if (state.soundOn && ts - lastHum > 220) { sound.humSet(m); lastHum = ts; }
        var label = state.bet && !state.bet.cashed && !state.bet.lost
          ? STR.potential + ' ' + fmt(state.bet.stake * m)
          : '';
        if (label !== lastLabelText) { multLabel.textContent = label; lastLabelText = label; }
        multBox.classList.toggle('cr-hot', m >= 3);
      } else if (r && phase === 'crashed') {
        m = state.crashPoint || 1;
        s = pathS(m);
        if (multLabel.textContent !== STR.flew) multLabel.textContent = STR.flew;
      } else if (r && phase === 'waiting') {
        var left = Math.max(0, r.startsAt - now);
        if (!state.countdownMax) state.countdownMax = Math.max(left, 1);
        var sec = Math.max(0, Math.ceil(left / 1000));
        var w = clamp(1 - left / state.countdownMax, 0, 1) * 100;
        progressBar.style.width = w.toFixed(1) + '%';
        var ready = STR.ready + ' ' + sec;
        if (multLabel.textContent !== ready) multLabel.textContent = ready;
        if (sec !== state.lastTickSecond) {
          state.lastTickSecond = sec;
          if (sec <= 3 && sec > 0) sound.tick(sec === 1);
        }
      }

      if (phase !== 'waiting') progressBar.style.width = '0%';

      var text = fmtX(m);
      if (text !== lastMultText) {
        multValue.textContent = text;
        lastMultText = text;
      }

      stageView.draw({ phase: phase, s: s, t: ts, mult: m });
      renderButton(m);
    }

    var resizeTimer = null;
    function onResize() {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { stageView.resize(); }, 120);
    }
    global.addEventListener('resize', onResize);
    global.addEventListener('orientationchange', onResize);

    /* ---- boot ---- */
    function boot() {
      setOnline(true);
      syncChips();
      api.session().then(function (s) {
        s = s || {};
        if (s.balance != null) state.balance = s.balance;
        if (s.gems != null) state.gems = s.gems;
        if (s.betLevels && s.betLevels.length) {
          state.betLevels = s.betLevels.slice(0);
          state.betIndex = Math.min(2, s.betLevels.length - 1);
        }
        if (s.autoCashout) {
          if (s.autoCashout.min) state.autoMin = s.autoCashout.min;
          if (s.autoCashout.max) state.autoMax = s.autoCashout.max;
          if (s.autoCashout.step) state.autoStep = s.autoCashout.step;
          state.autoTarget = clamp(state.autoTarget, state.autoMin, state.autoMax);
        }
        if (s.history) state.history = s.history.slice(0);
        syncChips();
        poll(0);
      }).catch(function () {
        setOnline(false);
        poll(1200);
      });
      raf = requestAnimationFrame(frame);
    }

    boot();

    return {
      destroy: function () {
        stopped = true;
        if (raf) cancelAnimationFrame(raf);
        clearTimeout(pollTimer);
        clearTimeout(toastTimer);
        global.removeEventListener('resize', onResize);
        global.removeEventListener('orientationchange', onResize);
        sound.humStop();
        if (root.parentNode) root.parentNode.removeChild(root);
      },
      state: state,
      cashOut: cashOut,
      bet: placeBet,
      root: root
    };
  }

  global.Crush = {
    createCrushGame: createCrushGame,
    math: { multAt: multAt, msAt: msAt, growth: GROWTH, exp: EXP },
    version: '2.0.0'
  };
})(typeof window !== 'undefined' ? window : this);
