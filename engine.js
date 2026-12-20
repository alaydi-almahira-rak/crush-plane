/* Crush — the plane game. Velvet and gold, same kit as Lucky 777.
 * Plain JavaScript, no framework, no external assets, no build step.
 * The server owns the round clock and the crash point; this file only draws and asks.
 */
(function (global) {
  'use strict';

  /* ------------------------------------------------------------------ maths */

  /* The published flight curve. Display only: a payout is always whatever the
   * server answers. m = 1 + GROWTH * (t/1000) ^ EXP */
  var GROWTH = 0.06;
  var EXP = 1.5;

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
    '.cr-root{--cr-gold:#f2c14e;--cr-ink:#fff3d6;--cr-red:#7d1220;--cr-deep:#3a0710;',
    '  font-family:"Noto Sans Arabic","Tajawal","Cairo","Segoe UI",system-ui,-apple-system,sans-serif;',
    '  color:var(--cr-ink);max-width:430px;margin:0 auto;box-sizing:border-box;}',
    '.cr-root *{box-sizing:border-box;}',
    '.cr-machine{position:relative;border-radius:26px;padding:12px 10px 14px;',
    '  background:radial-gradient(140% 70% at 50% -18%,rgba(255,214,120,.20),rgba(255,214,120,0) 62%),',
    '    radial-gradient(85% 45% at 50% 108%,rgba(0,0,0,.55),rgba(0,0,0,0) 70%),',
    '    linear-gradient(180deg,#8d1726 0%,#711020 30%,#560b17 62%,#3d0710 100%);',
    '  border:2px solid #d9a63c;',
    '  box-shadow:0 34px 64px rgba(30,2,6,.62),0 0 0 6px rgba(60,6,12,.55),',
    '    inset 0 2px 0 rgba(255,232,170,.42),inset 0 0 46px rgba(0,0,0,.42);}',
    '.cr-machine:before{content:"";position:absolute;inset:0;border-radius:26px;pointer-events:none;z-index:1;',
    '  background-image:radial-gradient(circle at 50% 50%,rgba(255,255,255,.07) 0 1px,rgba(0,0,0,0) 1.6px);',
    '  background-size:5px 5px;opacity:.5;mix-blend-mode:screen;}',
    '.cr-machine:after{content:"";position:absolute;inset:7px;border-radius:20px;pointer-events:none;z-index:1;',
    '  border:1px solid rgba(255,214,130,.22);}',

    /* top strip */
    '.cr-topstrip{position:relative;z-index:2;display:flex;align-items:center;gap:6px;margin:2px 2px 8px;}',
    '.cr-chip{display:flex;align-items:center;gap:6px;padding:6px 10px;border-radius:11px;',
    '  background:linear-gradient(180deg,rgba(20,6,10,.58),rgba(20,6,10,.3));',
    '  border:1px solid rgba(242,193,78,.42);box-shadow:inset 0 1px 0 rgba(255,232,170,.18);}',
    '.cr-chip span{font-size:8.5px;letter-spacing:.12em;color:rgba(255,236,196,.68);font-weight:700;}',
    '.cr-chip strong{font-size:13px;font-weight:800;color:#ffeec0;font-variant-numeric:tabular-nums;}',
    '.cr-coin{width:17px;height:17px;border-radius:50%;flex:0 0 auto;display:block;',
    '  background:radial-gradient(circle at 34% 28%,#fff6cf,#efc45f 58%,#a9791c);',
    '  box-shadow:inset 0 0 0 1px rgba(120,80,10,.55),0 0 10px rgba(255,206,110,.55);}',
    '.cr-gem{width:13px;height:13px;flex:0 0 auto;display:block;border-radius:3px;transform:rotate(45deg);',
    '  background:linear-gradient(135deg,#a9f0ff,#35b6e6 55%,#1b74b8);box-shadow:0 0 10px rgba(80,210,255,.65);}',
    '.cr-spacer{flex:1 1 auto;}',
    '.cr-sound{appearance:none;width:34px;height:34px;border-radius:50%;cursor:pointer;',
    '  background:rgba(20,6,10,.5);border:1px solid rgba(242,193,78,.5);color:#ffe6a8;font-size:14px;',
    '  display:grid;place-items:center;padding:0;line-height:1;}',

    /* title plaque */
    '.cr-title{position:relative;z-index:2;margin:0 auto 9px;text-align:center;font-size:20px;font-weight:900;letter-spacing:.14em;}',
    '.cr-title span{display:inline-block;padding:3px 20px 4px;border-radius:11px;color:#ffe6a8;',
    '  text-shadow:0 2px 0 #5c0d16,0 0 18px rgba(255,190,80,.7);',
    '  background:linear-gradient(180deg,rgba(255,214,130,.18),rgba(0,0,0,.28));',
    '  border:1px solid rgba(242,193,78,.55);box-shadow:inset 0 1px 0 rgba(255,236,180,.35),0 6px 16px rgba(0,0,0,.35);}',

    /* stage */
    '.cr-stage{position:relative;z-index:2;margin:0 2px;border-radius:16px;overflow:hidden;',
    '  border:2px solid #d9a63c;background:#060a13;',
    '  box-shadow:0 0 26px rgba(255,180,60,.24),inset 0 0 0 3px rgba(0,0,0,.35),inset 0 2px 0 rgba(255,232,170,.2);}',
    '.cr-stage canvas{display:block;width:100%;height:auto;touch-action:none;}',
    '.cr-veil{position:absolute;inset:0;pointer-events:none;',
    '  background:radial-gradient(70% 55% at 50% 46%,rgba(4,6,12,.55),rgba(4,6,12,0) 70%);}',
    '.cr-mult{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;',
    '  pointer-events:none;gap:2px;}',
    '.cr-mult b{font-size:52px;font-weight:900;line-height:1;letter-spacing:-.01em;',
    '  font-variant-numeric:tabular-nums;',
    '  background:linear-gradient(180deg,#fff8dc,#ffd772 46%,#d79a26 100%);-webkit-background-clip:text;background-clip:text;',
    '  color:transparent;filter:drop-shadow(0 3px 0 rgba(70,20,4,.55)) drop-shadow(0 0 22px rgba(255,196,90,.55));}',
    '.cr-mult.cr-crashed b{background:linear-gradient(180deg,#ffd0d0,#ff6a6a 46%,#b81f2c 100%);',
    '  -webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 3px 0 rgba(60,4,8,.6)) drop-shadow(0 0 24px rgba(255,60,60,.6));}',
    '.cr-mult em{font-style:normal;font-size:11px;font-weight:800;letter-spacing:.16em;color:rgba(255,236,196,.72);}',
    '.cr-mult.cr-crashed em{color:#ffc9c9;}',
    '.cr-mult i{font-style:normal;font-size:19px;font-weight:900;color:#ffe6a8;letter-spacing:.02em;}',
    '.cr-stage-chips{position:absolute;top:7px;left:7px;right:7px;display:flex;align-items:flex-start;',
    '  justify-content:space-between;gap:6px;pointer-events:none;}',
    '.cr-mini-chip{display:flex;align-items:center;gap:5px;padding:3px 8px;border-radius:9px;',
    '  background:rgba(8,4,8,.62);border:1px solid rgba(242,193,78,.4);',
    '  font-size:9.5px;font-weight:800;color:#ffe6a8;font-variant-numeric:tabular-nums;}',
    '.cr-mini-chip b{font-size:10.5px;color:#fff3d6;}',
    '.cr-mini-chip.cr-off{opacity:.5;}',
    '.cr-progress{position:absolute;left:0;right:0;bottom:0;height:4px;background:rgba(0,0,0,.55);}',
    '.cr-progress i{display:block;height:100%;width:0;background:linear-gradient(90deg,#e0a52c,#ffd977 60%,#fff2c2);',
    '  box-shadow:0 0 10px rgba(255,206,110,.9);transition:width .12s linear;}',
    '.cr-flash{position:absolute;inset:0;pointer-events:none;opacity:0;',
    '  background:radial-gradient(circle at 50% 45%,rgba(255,90,60,.55),rgba(255,40,40,0) 62%);}',
    '.cr-flash.cr-on{animation:cr-flash .55s ease-out;}',
    '@keyframes cr-flash{0%{opacity:0}12%{opacity:1}100%{opacity:0}}',
    '.cr-cash-pop{position:absolute;left:0;right:0;bottom:16px;text-align:center;pointer-events:none;opacity:0;',
    '  transition:opacity .14s ease,transform .26s cubic-bezier(.2,1.5,.4,1);transform:translateY(6px) scale(.9);}',
    '.cr-cash-pop.cr-show{opacity:1;transform:translateY(0) scale(1);}',
    '.cr-cash-pop span{display:inline-flex;align-items:center;gap:8px;padding:5px 16px;border-radius:999px;font-size:12px;font-weight:900;',
    '  color:#3d1405;background:linear-gradient(180deg,#fff2c6,#ffd166 50%,#e0a52c);',
    '  border:1px solid #ffeec2;box-shadow:0 8px 20px rgba(120,20,20,.5),inset 0 1px 0 #fff;}',

    /* history + feed */
    '.cr-history{position:relative;z-index:2;display:flex;align-items:center;gap:5px;margin:9px 2px 0;',
    '  overflow:hidden;height:26px;}',
    '.cr-pills{-webkit-mask-image:linear-gradient(90deg,rgba(0,0,0,0),#000 16%);mask-image:linear-gradient(90deg,rgba(0,0,0,0),#000 16%);}',
    '[dir="ltr"] .cr-pills{-webkit-mask-image:linear-gradient(270deg,rgba(0,0,0,0),#000 16%);mask-image:linear-gradient(270deg,rgba(0,0,0,0),#000 16%);}',
    '.cr-history b{font-size:8.5px;letter-spacing:.1em;color:rgba(255,236,196,.6);font-weight:800;flex:0 0 auto;}',
    '.cr-pills{display:flex;gap:5px;overflow:hidden;flex:1 1 auto;}',
    '.cr-pill{flex:0 0 auto;padding:3px 8px;border-radius:8px;font-size:10.5px;font-weight:800;',
    '  font-variant-numeric:tabular-nums;border:1px solid rgba(242,193,78,.35);color:#ffe6a8;',
    '  background:rgba(12,3,6,.55);}',
    '.cr-pill.cr-hot{color:#4a1004;background:linear-gradient(180deg,#fff2c6,#ffd166 55%,#e0a52c);border-color:#ffeec2;}',
    '.cr-pill.cr-warm{color:#ffe6a8;background:linear-gradient(180deg,rgba(255,214,130,.28),rgba(255,214,130,.08));}',
    '.cr-feed{position:relative;z-index:2;margin:8px 2px 0;border-radius:12px;overflow:hidden;',
    '  background:linear-gradient(180deg,rgba(10,3,6,.42),rgba(10,3,6,.2));border:1px solid rgba(242,193,78,.22);}',
    '.cr-feed-head{display:flex;align-items:center;justify-content:space-between;padding:4px 9px;',
    '  font-size:8.5px;letter-spacing:.1em;font-weight:800;color:rgba(255,236,196,.62);',
    '  border-bottom:1px solid rgba(242,193,78,.16);}',
    '.cr-feed-list{display:flex;flex-direction:column;}',
    '.cr-feed-row{display:flex;align-items:center;gap:7px;padding:4px 9px;font-size:11px;font-weight:700;',
    '  color:rgba(255,244,222,.9);}',
    '.cr-feed-row+.cr-feed-row{border-top:1px solid rgba(242,193,78,.09);}',
    '.cr-av{width:17px;height:17px;border-radius:50%;flex:0 0 auto;display:grid;place-items:center;',
    '  font-size:8.5px;font-weight:900;color:#3d1405;background:linear-gradient(180deg,#ffe9b0,#e8bb56 60%,#c99733);}',
    '.cr-feed-row span{flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
    '.cr-feed-row em{font-style:normal;font-size:10px;font-weight:800;padding:2px 7px;border-radius:7px;',
    '  font-variant-numeric:tabular-nums;color:#ffe6a8;background:rgba(255,214,130,.14);border:1px solid rgba(242,193,78,.3);}',
    '.cr-feed-row.cr-lost em{color:rgba(255,190,190,.75);background:rgba(140,20,30,.35);border-color:rgba(220,80,90,.35);}',
    '.cr-feed-row.cr-me{background:rgba(255,214,130,.1);}',
    '.cr-feed-empty{padding:6px 9px;font-size:10px;color:rgba(255,236,196,.45);}',

    /* bets */
    '.cr-betrow{position:relative;z-index:2;display:flex;align-items:center;gap:6px;padding:5px 6px;border-radius:13px;margin:10px 2px 8px;',
    '  background:linear-gradient(180deg,#7d1220,#4a0a13);border:1px solid rgba(242,193,78,.45);',
    '  box-shadow:inset 0 1px 0 rgba(255,232,170,.18),0 6px 14px rgba(0,0,0,.35);}',
    '.cr-step{width:40px;height:40px;border-radius:10px;font-size:19px;font-weight:800;color:#4a1004;cursor:pointer;',
    '  background:linear-gradient(180deg,#ffe9b0,#e8bb56 60%,#c99733);border:1px solid #ffe6a8;',
    '  box-shadow:inset 0 1px 0 #fff,0 3px 8px rgba(0,0,0,.35);padding:0;line-height:1;}',
    '.cr-step:disabled{opacity:.45;}',
    '.cr-bet{flex:1 1 auto;display:flex;flex-direction:row;align-items:baseline;justify-content:center;gap:7px;}',
    '.cr-bet span{font-size:9px;letter-spacing:.1em;color:rgba(255,236,196,.72);font-weight:800;}',
    '.cr-bet em{font-style:normal;font-size:19px;font-weight:900;color:#ffe6a8;font-variant-numeric:tabular-nums;}',
    '.cr-autorow{position:relative;z-index:2;display:flex;align-items:center;gap:6px;margin:0 2px 10px;}',
    '.cr-autobtn{flex:1 1 auto;display:flex;align-items:center;justify-content:center;gap:7px;height:32px;',
    '  border-radius:10px;cursor:pointer;font-size:10px;font-weight:800;letter-spacing:.04em;padding:0 8px;',
    '  color:rgba(255,236,196,.8);background:linear-gradient(180deg,rgba(20,6,10,.5),rgba(20,6,10,.28));',
    '  border:1px solid rgba(242,193,78,.35);}',
    '.cr-autobtn b{font-size:11.5px;color:#ffe6a8;font-variant-numeric:tabular-nums;}',
    '.cr-autobtn.cr-on{color:#4a1004;background:linear-gradient(180deg,#ffe9b0,#e8bb56 60%,#c99733);border-color:#ffe6a8;}',
    '.cr-autobtn.cr-on b{color:#4a1004;}',
    '.cr-mini{width:30px;height:30px;border-radius:9px;font-size:15px;font-weight:900;color:#ffe6a8;cursor:pointer;',
    '  background:rgba(20,6,10,.45);border:1px solid rgba(242,193,78,.4);padding:0;line-height:1;}',
    '.cr-mini:disabled{opacity:.4;}',

    /* actions */
    '.cr-actions{position:relative;z-index:2;display:flex;align-items:center;gap:8px;direction:ltr;}',
    '.cr-play{position:relative;overflow:hidden;flex:1 1 auto;height:74px;border-radius:37px;font-size:20px;font-weight:900;',
    '  letter-spacing:.02em;color:#fff;cursor:pointer;border:2px solid #9ff0b0;padding:0 6px;',
    '  background:radial-gradient(130% 120% at 50% 4%,#7ee38f 0%,#35b158 34%,#178f3f 62%,#0b6b2c 100%);',
    '  text-shadow:0 2px 4px rgba(0,0,0,.5);',
    '  box-shadow:0 12px 24px rgba(0,0,0,.45),0 0 26px rgba(60,220,120,.32),inset 0 4px 0 rgba(255,255,255,.42),inset 0 -8px 14px rgba(0,0,0,.35);',
    '  transition:transform .08s ease;}',
    '.cr-play:before{content:"";position:absolute;left:7%;right:7%;top:5px;height:40%;border-radius:50%;',
    '  background:linear-gradient(180deg,rgba(255,255,255,.55),rgba(255,255,255,0));pointer-events:none;}',
    '.cr-play:active{transform:translateY(1px) scale(.995);}',
    '.cr-play small{display:block;font-size:11px;font-weight:800;letter-spacing:.04em;opacity:.9;margin-top:1px;}',
    '.cr-play.cr-cash{color:#4a1004;border-color:#ffeec2;text-shadow:none;',
    '  background:radial-gradient(130% 120% at 50% 4%,#fff3cc 0%,#ffd166 34%,#e8a92c 66%,#b87a13 100%);',
    '  box-shadow:0 12px 24px rgba(0,0,0,.45),0 0 30px rgba(255,196,90,.55),inset 0 4px 0 rgba(255,255,255,.7),inset 0 -8px 14px rgba(0,0,0,.2);',
    '  animation:cr-pulse 1.1s ease-in-out infinite;}',
    '@keyframes cr-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.022)}}',
    '.cr-play.cr-queued{color:#ffe6a8;border-color:rgba(242,193,78,.6);',
    '  background:linear-gradient(180deg,#7d1220,#4a0a13);text-shadow:0 2px 0 #3d0710;box-shadow:inset 0 2px 0 rgba(255,232,170,.2),0 8px 18px rgba(0,0,0,.4);}',
    '.cr-play:disabled{filter:grayscale(.35) brightness(.8);cursor:default;animation:none;}',
    '.cr-side{flex:0 0 auto;width:66px;height:60px;border-radius:14px;display:flex;flex-direction:column;',
    '  align-items:center;justify-content:center;gap:3px;font-size:9.5px;font-weight:800;cursor:pointer;padding:0;',
    '  border:1px solid rgba(255,255,255,.45);box-shadow:0 8px 16px rgba(0,0,0,.4),inset 0 2px 0 rgba(255,255,255,.5);}',
    '.cr-fast{color:#4a1004;background:linear-gradient(180deg,#ffe9b0,#e8bb56 55%,#c99733);}',
    '.cr-auto{color:#f2fbff;background:linear-gradient(180deg,#79c9f7,#2b7fd4 55%,#1a5fa8);text-shadow:0 1px 2px rgba(0,0,0,.35);}',
    '.cr-side.cr-on{box-shadow:0 0 0 2px #ffe08a,0 0 18px rgba(255,214,120,.85),inset 0 2px 0 rgba(255,255,255,.6);}',
    '.cr-bolt{width:11px;height:15px;background:#4a1004;clip-path:polygon(58% 0,0 62%,42% 62%,30% 100%,100% 34%,52% 34%);}',
    '.cr-loop{width:14px;height:14px;border-radius:50%;border:2px solid currentColor;border-top-color:transparent;border-right-color:transparent;}',

    /* rules */
    '.cr-pay{position:relative;z-index:2;border-top:1px solid rgba(242,193,78,.28);margin-top:12px;padding-top:8px;}',
    '.cr-pay summary{cursor:pointer;font-size:10px;font-weight:800;letter-spacing:.1em;color:rgba(255,236,196,.75);list-style:none;}',
    '.cr-pay summary::-webkit-details-marker{display:none;}',
    '.cr-pay summary:after{content:" +";}',
    '.cr-pay[open] summary:after{content:" –";}',
    '.cr-pay p{margin:8px 0 0;font-size:11px;line-height:1.65;color:rgba(255,244,222,.72);}',
    '.cr-pay p.cr-note{color:rgba(255,236,196,.45);font-size:10px;}',
    '.cr-toast{position:absolute;z-index:5;left:50%;bottom:96px;transform:translateX(-50%) translateY(8px);',
    '  padding:7px 14px;border-radius:10px;font-size:11px;font-weight:800;color:#3d1405;opacity:0;pointer-events:none;',
    '  background:linear-gradient(180deg,#fff2c6,#ffd166 60%,#e0a52c);border:1px solid #ffeec2;',
    '  box-shadow:0 10px 24px rgba(0,0,0,.45);transition:opacity .18s ease,transform .18s ease;}',
    '.cr-toast.cr-show{opacity:1;transform:translateX(-50%) translateY(0);}',
    '.cr-offline{position:absolute;inset:auto 0 0 0;z-index:6;padding:5px 0;text-align:center;font-size:10px;',
    '  font-weight:800;color:#ffd9a0;background:rgba(120,10,26,.9);display:none;}',
    '.cr-offline.cr-show{display:block;}',
    '@media (max-width:380px){.cr-machine{padding:10px 8px 12px}.cr-mult b{font-size:44px}.cr-play{height:66px;font-size:18px}',
    '  .cr-side{width:58px;height:54px}.cr-title{font-size:18px}}',
    '@media (prefers-reduced-motion:reduce){.cr-play.cr-cash{animation:none}}'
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
    this.hum = null;
  }

  Sound.prototype.context = function () {
    if (!this.on) return null;
    if (!this.ctx) {
      var Ctx = global.AudioContext || global.webkitAudioContext;
      if (!Ctx) return null;
      try { this.ctx = new Ctx(); } catch (e) { return null; }
    }
    if (this.ctx.state === 'suspended' && this.ctx.resume) this.ctx.resume();
    return this.ctx;
  };

  Sound.prototype.tone = function (freq, dur, type, gain, delay, slideTo) {
    var ctx = this.context();
    if (!ctx) return;
    var t0 = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.16, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  };

  Sound.prototype.noise = function (dur, gain, delay, filterHz) {
    var ctx = this.context();
    if (!ctx) return;
    var t0 = ctx.currentTime + (delay || 0);
    var frames = Math.floor(ctx.sampleRate * dur);
    var buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    var bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = filterHz || 1200;
    bp.Q.value = 0.9;
    var g = ctx.createGain();
    g.gain.value = gain || 0.12;
    src.connect(bp).connect(g).connect(ctx.destination);
    src.start(t0);
  };

  Sound.prototype.click = function () { this.tone(320, 0.05, 'square', 0.06); };
  Sound.prototype.tick = function () { this.tone(760, 0.035, 'square', 0.045); };

  Sound.prototype.takeoff = function () {
    this.tone(120, 0.55, 'sawtooth', 0.10, 0, 420);
    this.noise(0.5, 0.07, 0, 900);
  };

  Sound.prototype.humStart = function () {
    var ctx = this.context();
    if (!ctx || this.hum) return;
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 62;
    g.gain.value = 0.028;
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 620;
    osc.connect(lp).connect(g).connect(ctx.destination);
    osc.start();
    this.hum = { osc: osc, g: g };
  };

  Sound.prototype.humSet = function (m) {
    if (!this.hum) return;
    var ctx = this.ctx;
    if (!ctx) return;
    var f = 58 + Math.min(70, Math.log(Math.max(1, m)) * 26);
    this.hum.osc.frequency.setTargetAtTime(f, ctx.currentTime, 0.15);
    this.hum.g.gain.setTargetAtTime(0.022 + Math.min(0.02, Math.log(Math.max(1, m)) * 0.008), ctx.currentTime, 0.2);
  };

  Sound.prototype.humStop = function () {
    if (!this.hum) return;
    try {
      this.hum.g.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.06);
      this.hum.osc.stop(this.ctx.currentTime + 0.3);
    } catch (e) {}
    this.hum = null;
  };

  Sound.prototype.cash = function () {
    var notes = [659, 880, 1175];
    for (var i = 0; i < notes.length; i++) this.tone(notes[i], 0.13, 'triangle', 0.13, i * 0.06);
    this.noise(0.14, 0.06, 0.02, 3600);
  };

  Sound.prototype.crash = function () {
    this.tone(210, 0.42, 'sawtooth', 0.13, 0, 60);
    this.noise(0.45, 0.14, 0, 700);
    this.noise(0.2, 0.08, 0.06, 2400);
  };

  Sound.prototype.win = function (big) {
    var notes = big ? [523, 659, 784, 1047, 1319, 1568] : [523, 659, 784, 1047];
    for (var i = 0; i < notes.length; i++) this.tone(notes[i], 0.16, 'triangle', 0.12, i * 0.085);
  };

  Sound.prototype.error = function () { this.tone(180, 0.16, 'sawtooth', 0.09, 0, 110); };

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
    var W = 360, H = 360, dpr = 1;
    var stars = [];
    var sparks = [];
    var debris = [];
    var reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function resize() {
      var rect = canvas.getBoundingClientRect();
      var w = Math.max(200, rect.width || 340);
      var h = Math.round(w * 1.0);
      dpr = Math.min(global.devicePixelRatio || 1, 2.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.height = h + 'px';
      W = w; H = h;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = [];
      var n = reduce ? 18 : 40;
      for (var i = 0; i < n; i++) {
        stars.push({
          x: Math.random() * W,
          y: Math.random() * H * 0.8,
          r: Math.random() * 1.25 + 0.3,
          p: Math.random() * 6.28,
          s: 0.5 + Math.random()
        });
      }
    }

    function geo() {
      var padL = W * 0.09;
      var padR = W * 0.12;
      var padT = H * 0.16;
      var padB = H * 0.16;
      return { padL: padL, padR: padR, padT: padT, padB: padB, w: W - padL - padR, h: H - padB - padT };
    }

    function pointAt(u, g) {
      return {
        x: g.padL + u * g.w,
        y: (H - g.padB) - Math.pow(u, 1.28) * g.h
      };
    }

    function drawPlane(x, y, angle, size, alive) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      var s = size / 34;
      ctx.scale(s, s);

      if (alive) {
        var flame = 9 + Math.random() * 7;
        var fg = ctx.createLinearGradient(-14, 0, -14 - flame, 0);
        fg.addColorStop(0, 'rgba(255,214,120,.95)');
        fg.addColorStop(0.5, 'rgba(255,140,60,.55)');
        fg.addColorStop(1, 'rgba(255,90,40,0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.moveTo(-13, -2.4);
        ctx.lineTo(-14 - flame, 0);
        ctx.lineTo(-13, 2.4);
        ctx.closePath();
        ctx.fill();
      }

      var body = ctx.createLinearGradient(0, -8, 0, 8);
      body.addColorStop(0, '#fff8e2');
      body.addColorStop(0.45, '#ffe6a8');
      body.addColorStop(1, '#d9a63c');
      ctx.fillStyle = body;

      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.quadraticCurveTo(12, -4.6, 2, -4.8);
      ctx.lineTo(-11, -3.4);
      ctx.quadraticCurveTo(-15, -1.2, -15, 0);
      ctx.quadraticCurveTo(-15, 1.2, -11, 3.4);
      ctx.lineTo(2, 4.8);
      ctx.quadraticCurveTo(12, 4.6, 18, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(214,164,52,.92)';
      ctx.beginPath();
      ctx.moveTo(3, -2);
      ctx.lineTo(-9, -14);
      ctx.lineTo(-13, -12.5);
      ctx.lineTo(-6, -1.6);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(3, 2);
      ctx.lineTo(-9, 13);
      ctx.lineTo(-13, 11.5);
      ctx.lineTo(-6, 1.6);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffeec2';
      ctx.beginPath();
      ctx.moveTo(-10, -2.4);
      ctx.lineTo(-15.5, -10);
      ctx.lineTo(-12.5, -10.6);
      ctx.lineTo(-7.4, -2.2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(40,90,140,.85)';
      ctx.beginPath();
      ctx.ellipse(9.5, -1.1, 3.1, 1.9, -0.12, 0, 6.283);
      ctx.fill();

      ctx.strokeStyle = 'rgba(120,70,10,.35)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-9, 0.4);
      ctx.lineTo(12, 0.4);
      ctx.stroke();

      ctx.restore();
    }

    function spawnSpark(x, y) {
      if (reduce) return;
      if (sparks.length > 90) sparks.shift();
      sparks.push({
        x: x, y: y,
        vx: -20 - Math.random() * 40,
        vy: (Math.random() - 0.5) * 26,
        life: 1, size: 1 + Math.random() * 1.8
      });
    }

    function burst(x, y) {
      debris = [];
      var n = reduce ? 8 : 34;
      for (var i = 0; i < n; i++) {
        var a = Math.random() * Math.PI * 2;
        var sp = 40 + Math.random() * 190;
        debris.push({
          x: x, y: y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 1,
          size: 1.5 + Math.random() * 3.2,
          hot: Math.random() > 0.45
        });
      }
    }

    function draw(view) {
      var g = geo();
      var t = view.t || 0;

      ctx.clearRect(0, 0, W, H);

      var bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0d1526');
      bg.addColorStop(0.55, '#080c17');
      bg.addColorStop(1, '#05070e');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      var glow = ctx.createRadialGradient(W * 0.5, H * 0.42, 10, W * 0.5, H * 0.42, W * 0.75);
      glow.addColorStop(0, 'rgba(255,190,90,.10)');
      glow.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      for (var i = 0; i < stars.length; i++) {
        var st = stars[i];
        var tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 0.0012 * st.s + st.p));
        ctx.fillStyle = 'rgba(255,238,200,' + (0.10 + tw * 0.45) + ')';
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, 6.283);
        ctx.fill();
      }

      ctx.strokeStyle = 'rgba(242,193,78,.07)';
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
      var floorGrad = ctx.createLinearGradient(0, baseY - 6, 0, H);
      floorGrad.addColorStop(0, 'rgba(242,193,78,.20)');
      floorGrad.addColorStop(1, 'rgba(242,193,78,0)');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, baseY, W, H - baseY);

      var s = clamp(view.s || 0, 0, 1);
      var plane = pointAt(s, g);

      if (view.phase === 'waiting') {
        ctx.setLineDash([5, 6]);
        ctx.strokeStyle = 'rgba(242,193,78,.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(g.padL - 6, baseY);
        ctx.lineTo(W - g.padR + 6, baseY);
        ctx.stroke();
        ctx.setLineDash([]);
        var bob = Math.sin(t * 0.004) * 1.6;
        drawPlane(g.padL + 6, baseY - 7 + bob, -0.05, Math.max(20, W * 0.075), true);
      } else if (s > 0) {
        var pts = [];
        var steps = 26;
        for (var k = 0; k <= steps; k++) {
          pts.push(pointAt(s * (k / steps), g));
        }
        var area = ctx.createLinearGradient(0, g.padT, 0, baseY);
        area.addColorStop(0, 'rgba(255,196,90,.20)');
        area.addColorStop(1, 'rgba(255,120,40,0)');
        ctx.beginPath();
        ctx.moveTo(g.padL, baseY);
        for (var a1 = 0; a1 < pts.length; a1++) ctx.lineTo(pts[a1].x, pts[a1].y);
        ctx.lineTo(pts[pts.length - 1].x, baseY);
        ctx.closePath();
        ctx.fillStyle = area;
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (var a2 = 1; a2 < pts.length; a2++) ctx.lineTo(pts[a2].x, pts[a2].y);
        ctx.strokeStyle = view.phase === 'crashed' ? '#ff8a6a' : '#ffd977';
        ctx.lineWidth = 3;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.shadowColor = view.phase === 'crashed' ? 'rgba(255,90,60,.9)' : 'rgba(255,200,90,.95)';
        ctx.shadowBlur = 14;
        ctx.stroke();
        ctx.shadowBlur = 0;

        if (view.phase === 'flying') {
          for (var sp = 0; sp < 2; sp++) spawnSpark(plane.x - 6, plane.y + (Math.random() - 0.5) * 3);
          var p1 = pointAt(Math.max(0, s - 0.012), g);
          var ang = Math.atan2(plane.y - p1.y, plane.x - p1.x);
          drawPlane(plane.x, plane.y, ang, Math.max(24, W * 0.095), true);
        }
      }

      for (var si = sparks.length - 1; si >= 0; si--) {
        var sk = sparks[si];
        sk.x += sk.vx * 0.016;
        sk.y += sk.vy * 0.016;
        sk.life -= 0.03;
        if (sk.life <= 0) { sparks.splice(si, 1); continue; }
        ctx.fillStyle = 'rgba(255,206,110,' + (sk.life * 0.8) + ')';
        ctx.beginPath();
        ctx.arc(sk.x, sk.y, sk.size, 0, 6.283);
        ctx.fill();
      }

      for (var di = debris.length - 1; di >= 0; di--) {
        var d = debris[di];
        d.x += d.vx * 0.016;
        d.y += d.vy * 0.016;
        d.vy += 120 * 0.016;
        d.life -= 0.014;
        if (d.life <= 0) { debris.splice(di, 1); continue; }
        ctx.fillStyle = d.hot
          ? 'rgba(255,' + Math.round(120 + 130 * d.life) + ',' + Math.round(60 + 90 * d.life) + ',' + d.life + ')'
          : 'rgba(255,' + Math.round(60 + 40 * d.life) + ',50,' + (d.life * 0.9) + ')';
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size * d.life, 0, 6.283);
        ctx.fill();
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
    var reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    ensureStyles(doc);

    var sound = new Sound(opts.sound !== false);

    /* ---- markup ---- */
    var root = el('div', 'cr-root');
    var machine = el('div', 'cr-machine');
    root.appendChild(machine);

    var topstrip = el('div', 'cr-topstrip');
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
    var ICON_ON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h3l5 4V5L7 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8 8 0 0 1 0 12"/></svg>';
    var ICON_OFF = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h3l5 4V5L7 9H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>';
    soundBtn.innerHTML = ICON_ON;
    soundBtn.type = 'button';
    soundBtn.title = STR.soundOn;
    topstrip.appendChild(balChip);
    topstrip.appendChild(gemChip);
    topstrip.appendChild(el('div', 'cr-spacer'));
    topstrip.appendChild(soundBtn);
    machine.appendChild(topstrip);

    var title = el('div', 'cr-title');
    title.appendChild(el('span', '', STR.title));
    machine.appendChild(title);

    var stage = el('div', 'cr-stage');
    var canvas = doc.createElement('canvas');
    stage.appendChild(canvas);
    stage.appendChild(el('div', 'cr-veil'));

    var multBox = el('div', 'cr-mult');
    var multValue = el('b', '', '1.00×');
    var multLabel = el('em', '', STR.waiting);
    multBox.appendChild(multValue);
    multBox.appendChild(multLabel);
    stage.appendChild(multBox);

    var stageChips = el('div', 'cr-stage-chips');
    var chipBet = el('div', 'cr-mini-chip cr-off');
    chipBet.appendChild(el('span', '', STR.bet));
    var chipBetValue = el('b', '', '—');
    chipBet.appendChild(chipBetValue);
    var chipAuto = el('div', 'cr-mini-chip cr-off');
    chipAuto.appendChild(el('span', '', STR.autoCashout));
    var chipAutoValue = el('b', '', '—');
    chipAuto.appendChild(chipAutoValue);
    stageChips.appendChild(chipBet);
    stageChips.appendChild(chipAuto);
    stage.appendChild(stageChips);

    var progress = el('div', 'cr-progress');
    var progressBar = el('i');
    progress.appendChild(progressBar);
    stage.appendChild(progress);

    var flash = el('div', 'cr-flash');
    stage.appendChild(flash);

    var cashPop = el('div', 'cr-cash-pop');
    var cashPopText = el('span', '', '');
    cashPop.appendChild(cashPopText);
    stage.appendChild(cashPop);
    machine.appendChild(stage);

    var historyWrap = el('div', 'cr-history');
    historyWrap.appendChild(el('b', '', STR.lastRounds));
    var pills = el('div', 'cr-pills');
    historyWrap.appendChild(pills);
    machine.appendChild(historyWrap);

    var feed = el('div', 'cr-feed');
    var feedHead = el('div', 'cr-feed-head');
    feedHead.appendChild(el('span', '', STR.players));
    var feedCount = el('span', '', '');
    feedHead.appendChild(feedCount);
    feed.appendChild(feedHead);
    var feedList = el('div', 'cr-feed-list');
    feed.appendChild(feedList);
    machine.appendChild(feed);

    var betRow = el('div', 'cr-betrow');
    var stakeDown = el('button', 'cr-step', '−');
    stakeDown.type = 'button';
    var stakeBox = el('div', 'cr-bet');
    stakeBox.appendChild(el('span', '', STR.bet));
    var stakeValue = el('em', '', '50');
    stakeBox.appendChild(stakeValue);
    var stakeUp = el('button', 'cr-step', '+');
    stakeUp.type = 'button';
    betRow.appendChild(stakeDown);
    betRow.appendChild(stakeBox);
    betRow.appendChild(stakeUp);
    machine.appendChild(betRow);

    var autoRow = el('div', 'cr-autorow');
    var autoBtn = el('button', 'cr-autobtn');
    autoBtn.type = 'button';
    var autoBtnLabel = el('span', '', STR.autoCashout);
    var autoBtnValue = el('b', '', '2.00×');
    autoBtn.appendChild(autoBtnLabel);
    autoBtn.appendChild(autoBtnValue);
    var autoDown = el('button', 'cr-mini', '−');
    autoDown.type = 'button';
    var autoUp = el('button', 'cr-mini', '+');
    autoUp.type = 'button';
    autoRow.appendChild(autoBtn);
    autoRow.appendChild(autoDown);
    autoRow.appendChild(autoUp);
    machine.appendChild(autoRow);

    var actions = el('div', 'cr-actions');
    var fastBtn = el('button', 'cr-side cr-fast');
    fastBtn.type = 'button';
    fastBtn.appendChild(el('i', 'cr-bolt'));
    fastBtn.appendChild(el('span', '', STR.fast));
    var playBtn = el('button', 'cr-play', STR.start);
    playBtn.type = 'button';
    var autoRebBtn = el('button', 'cr-side cr-auto');
    autoRebBtn.type = 'button';
    autoRebBtn.appendChild(el('i', 'cr-loop'));
    autoRebBtn.appendChild(el('span', '', STR.auto));
    actions.appendChild(fastBtn);
    actions.appendChild(playBtn);
    actions.appendChild(autoRebBtn);
    machine.appendChild(actions);

    var pay = el('details', 'cr-pay');
    pay.appendChild(el('summary', '', STR.howTo));
    pay.appendChild(el('p', '', STR.rules));
    pay.appendChild(el('p', 'cr-note', STR.rulesNote));
    machine.appendChild(pay);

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
      fast: false,
      autoRebet: false,
      round: null,
      clockOffset: 0,
      bet: null,
      phase: 'boot',
      history: [],
      players: [],
      online: true,
      lastCrashShown: null,
      crashPoint: null,
      lastTickSecond: -1,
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

    var toastTimer = null;
    function showToast(text) {
      if (!text) return;
      toast.textContent = text;
      toast.classList.add('cr-show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toast.classList.remove('cr-show'); }, 1900);
    }

    function showCashPop(html) {
      cashPopText.innerHTML = html;
      cashPop.classList.add('cr-show');
      if (!opts.keepPop) setTimeout(function () { cashPop.classList.remove('cr-show'); }, 2000);
    }

    function setOnline(ok) {
      state.online = ok;
      offline.textContent = STR.connecting;
      offline.classList.toggle('cr-show', !ok);
    }

    function pathS(m) {
      return clamp(0.05 + 0.30 * Math.log(Math.max(1, m)), 0, 1);
    }

    /* ---- rendering ---- */
    function syncChips() {
      var bet = state.bet;
      var active = bet && !bet.cashed && (state.phase === 'flying' || state.phase === 'waiting');
      chipBetValue.textContent = bet ? fmt(bet.stake) : '—';
      chipBet.classList.toggle('cr-off', !bet || bet.cashed || bet.lost);
      var autoOn = state.autoOn;
      chipAutoValue.textContent = autoOn ? fmtX(state.autoTarget) : '—';
      chipAuto.classList.toggle('cr-off', !autoOn);
      stakeValue.textContent = fmt(stake());
      autoBtnValue.textContent = fmtX(state.autoTarget);
      autoBtn.classList.toggle('cr-on', state.autoOn);
      stakeDown.disabled = state.betIndex === 0;
      stakeUp.disabled = state.betIndex === state.betLevels.length - 1;
      autoDown.disabled = state.autoTarget <= state.autoMin;
      autoUp.disabled = state.autoTarget >= state.autoMax;
      fastBtn.classList.toggle('cr-on', state.fast);
      autoRebBtn.classList.toggle('cr-on', state.autoRebet);
      soundBtn.innerHTML = state.soundOn ? ICON_ON : ICON_OFF;
      soundBtn.title = state.soundOn ? STR.soundOn : STR.soundOff;
      balValue.textContent = fmt(state.balance);
      gemValue.textContent = fmt(state.gems);
      renderHistory();
      renderFeed();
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

    function renderFeed() {
      var rows = state.players.slice(0, 4);
      var me = state.bet;
      var key = rows.map(function (p) { return p.name + ':' + (p.multiplier || 0) + ':' + (p.lost ? 1 : 0); }).join('|')
        + '#' + (me ? (me.cashed ? 'c' + me.multiplier : (me.lost ? 'l' : 'a')) : '') + '#' + state.players.length;
      if (feedList.dataset.key === key) return;
      feedList.dataset.key = key;
      feedCount.textContent = String(state.players.length + (me ? 1 : 0));
      while (feedList.firstChild) feedList.removeChild(feedList.firstChild);
      if (me) {
        var row = el('div', 'cr-feed-row cr-me');
        row.appendChild(el('i', 'cr-av', STR.you.charAt(0)));
        row.appendChild(el('span', '', STR.you + ' · ' + fmt(me.stake)));
        var badge = el('em', '', me.cashed ? fmtX(me.multiplier) : (me.lost ? STR.lostShort : '…'));
        if (me.lost) row.classList.add('cr-lost');
        row.appendChild(badge);
        feedList.appendChild(row);
      }
      if (!rows.length && !me) {
        feedList.appendChild(el('div', 'cr-feed-empty', STR.tapToStart));
      }
      rows.forEach(function (p) {
        var r = el('div', 'cr-feed-row');
        if (p.lost) r.classList.add('cr-lost');
        r.appendChild(el('i', 'cr-av', (p.name || '?').charAt(0)));
        r.appendChild(el('span', '', p.name || ''));
        r.appendChild(el('em', '', p.cashed ? fmtX(p.multiplier) : (p.lost ? STR.lostShort : '…')));
        feedList.appendChild(r);
      });
    }

    function renderButton(multiplier) {
      var ph = state.phase;
      var bet = state.bet;
      var live = bet && !bet.cashed && !bet.lost;
      var canCash = ph === 'flying' && live;
      playBtn.classList.toggle('cr-cash', !!canCash);
      playBtn.classList.toggle('cr-queued', !canCash && !!live);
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
        if (playBtn.dataset.key !== label) {
          playBtn.innerHTML = '<span>' + label + '</span><small>' + fmt(stake()) + '</small>';
          playBtn.dataset.key = label;
        }
        playBtn.disabled = state.balance < stake();
      }
    }

    /* ---- round sync ---- */
    var pollTimer = null;
    var polling = false;
    var stopped = false;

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
      if (r.players) state.players = r.players;
      if (r.crashPoint) state.crashPoint = r.crashPoint;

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
        multBox.classList.remove('cr-crashed');
        cashPop.classList.remove('cr-show');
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
        multValue.textContent = fmtX(cp);
        multLabel.textContent = STR.flew;
        sound.humStop();
        sound.crash();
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
        emit({ type: 'crash', crashPoint: cp });
        if (state.autoRebet) {
          setTimeout(function () {
            if (state.autoRebet && (!state.bet || state.bet.cashed || state.bet.lost)) placeBet();
          }, 700);
        }
      }
    }

    function poll(delay) {
      if (stopped) return;
      clearTimeout(pollTimer);
      pollTimer = setTimeout(doPoll, delay == null ? 300 : delay);
    }

    function doPoll() {
      if (stopped || polling) return;
      polling = true;
      api.round().then(function (r) {
        polling = false;
        setOnline(true);
        applyRound(r);
        var next = r && r.phase === 'flying' ? 200 : (r && r.phase === 'waiting' ? 300 : 400);
        poll(next);
      }).catch(function () {
        polling = false;
        setOnline(false);
        poll(1500);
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
        if (res.payout >= bet.stake * 3) sound.win(true);
        showCashPop('<span>' + STR.cashedAt + '</span><b dir="ltr">' + fmtX(res.multiplier) + ' · +' + fmt(res.payout) + '</b>');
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
      if (state.phase === 'flying' && state.bet && !state.bet.cashed) cashOut();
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
    fastBtn.addEventListener('click', function () {
      state.fast = !state.fast;
      sound.click();
      syncChips();
    });
    autoRebBtn.addEventListener('click', function () {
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
        var elapsed = now - r.startsAt;
        m = multAt(elapsed);
        s = pathS(m);
        if (state.bet && !state.bet.cashed && state.autoOn && m >= state.autoTarget) cashOut();
        if (state.soundOn && ts - lastHum > 240) { sound.humSet(m); lastHum = ts; }
        var label = state.bet && !state.bet.cashed ? STR.potential + ' ' + fmt(state.bet.stake * m) : '';
        if (label !== lastLabelText) { multLabel.textContent = label; lastLabelText = label; }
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
          if (sec <= 3 && sec > 0) sound.tick();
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
          state.betIndex = Math.min(2, state.betLevels.length - 1);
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
    version: '1.0.0'
  };
})(typeof window !== 'undefined' ? window : this);
