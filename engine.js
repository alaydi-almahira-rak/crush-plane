/* Crush — the rocket game. Space-console look, hand-built.
 * Plain JavaScript, no framework, no external assets, no build step.
 * The server owns the round clock and the crash point; this file only draws and asks.
 */
(function (global) {
  'use strict';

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

  var CSS = [
    '.rk-root{--ink:#e8f1f6;--dim:#8fa6b5;--line:#263a49;--panel:#182633;--panel-2:#111d27;',
    '  --orange:#ff9a2e;--orange-2:#ffbe5c;--teal:#2fb3c4;--green:#43c46a;--gold:#e0a12b;',
    '  --blue:#2f7fd8;--yellow:#e6c235;--lime:#3fbf5f;--purple:#b44bd6;',
    '  font-family:"Noto Sans Arabic","Tajawal","Cairo","Segoe UI",system-ui,-apple-system,sans-serif;',
    '  color:var(--ink);max-width:430px;margin:0 auto;box-sizing:border-box;-webkit-font-smoothing:antialiased;',
    '  display:flex;flex-direction:column;min-height:100%;}',
    '.rk-root *{box-sizing:border-box;}',

    '.rk-head{display:flex;align-items:center;gap:7px;padding:2px 2px 9px;}',
    '.rk-back{width:24px;height:24px;border:0;background:none;padding:0;cursor:pointer;color:#cfe2ee;display:grid;place-items:center;}',
    '.rk-title{display:flex;flex-direction:column;gap:1px;line-height:1.12;}',
    '.rk-title b{font-size:14.5px;font-weight:900;color:#eaf4fa;}',
    '.rk-ping{display:flex;align-items:center;gap:3px;font-size:8.5px;font-weight:800;color:#4fd07a;}',
    '.rk-ping i{width:5px;height:5px;border-radius:50%;background:#4fd07a;box-shadow:0 0 6px #4fd07a;}',
    '.rk-headright{margin-inline-start:auto;display:flex;align-items:center;gap:5px;}',
    '.rk-bal{display:flex;align-items:center;gap:5px;height:30px;padding:0 9px;border-radius:8px;background:#101d27;',
    '  box-shadow:0 0 0 1px #243744 inset;}',
    '.rk-bal b{font-size:13px;font-weight:900;color:#eaf4fa;font-variant-numeric:tabular-nums;}',
    '.rk-bal span{font-size:8px;font-weight:700;color:#7f95a3;}',
    '.rk-coin{width:12px;height:12px;border-radius:50%;flex:0 0 auto;',
    '  background:radial-gradient(circle at 35% 30%,#ffeeb4,#e6b437 62%,#a9751a);',
    '  box-shadow:inset 0 0 0 1px rgba(255,235,170,.55);}',
    '.rk-plus{width:28px;height:28px;border-radius:50%;border:0;cursor:pointer;padding:0;font-size:17px;',
    '  font-weight:900;line-height:1;color:#03232a;background:linear-gradient(180deg,#8ff0e2,#37c1ae);',
    '  box-shadow:0 2px 6px rgba(0,0,0,.3);}',
    '.rk-hbtn{width:28px;height:28px;border-radius:50%;border:0;cursor:pointer;padding:0;font-size:12.5px;',
    '  font-weight:900;color:#cfe2ee;background:#1b2c39;box-shadow:0 0 0 1px #2a3d4b inset;}',
    '.rk-plus:active,.rk-hbtn:active,.rk-back:active{transform:translateY(1px);}',

    '.rk-stage{position:relative;flex:1 1 auto;min-height:280px;border-radius:12px;overflow:hidden;background:#0b1620;',
    '  box-shadow:0 10px 26px rgba(0,0,0,.45),0 0 0 1px rgba(47,179,196,.16);}',
    '.rk-stage canvas{position:absolute;inset:0;display:block;width:100%;height:100%;touch-action:none;}',
    '.rk-mult{position:absolute;left:0;right:0;top:30%;display:flex;flex-direction:column;align-items:center;',
    '  pointer-events:none;gap:1px;}',
    '.rk-mult b{font-size:44px;font-weight:900;line-height:1;letter-spacing:-.01em;',
    '  font-variant-numeric:tabular-nums;color:#ff9a2e;',
    '  -webkit-text-stroke:2px rgba(255,248,232,.92);paint-order:stroke fill;',
    '  text-shadow:0 4px 0 rgba(120,50,0,.45),0 8px 18px rgba(0,0,0,.5);}',
    '.rk-mult em{font-style:normal;font-size:11px;font-weight:900;color:#e2681a;',
    '  text-shadow:0 2px 6px rgba(0,0,0,.75);letter-spacing:.02em;}',
    '.rk-mult.rk-hot b{color:#ffd34d;-webkit-text-stroke-color:#fff8e8;}',
    '.rk-mult.rk-dead b{color:#ff7a45;}',
    '.rk-mult.rk-dead em{color:#e2681a;}',

    '.rk-count{position:absolute;left:0;right:0;bottom:3.5%;display:flex;flex-direction:column;align-items:center;',
    '  pointer-events:none;}',
    '.rk-count b{font-size:38px;font-weight:900;line-height:1;color:#ff9a2e;',
    '  -webkit-text-stroke:2px rgba(70,34,0,.55);paint-order:stroke fill;',
    '  text-shadow:0 3px 0 rgba(120,50,0,.35),0 6px 14px rgba(0,0,0,.45);font-variant-numeric:tabular-nums;}',
    '.rk-count em{font-style:normal;font-size:12.5px;font-weight:900;color:#e2681a;margin-top:1px;',
    '  text-shadow:0 1px 0 rgba(255,240,200,.55),0 2px 5px rgba(90,40,0,.35);}',
    '.rk-sound{position:absolute;right:9px;top:9px;width:34px;height:34px;border-radius:9px;cursor:pointer;z-index:4;',
    '  display:grid;place-items:center;padding:0;color:#dff6fa;',
    '  background:linear-gradient(180deg,#2b9aa8,#1a6d79);',
    '  box-shadow:0 1px 0 rgba(255,255,255,.35) inset,0 4px 10px rgba(0,0,0,.45);}',
    '.rk-sound:active{transform:translateY(1px);}',
    '.rk-sound.rk-off{background:linear-gradient(180deg,#3a4b58,#25323c);color:#93a9b6;}',

    '.rk-strip{display:flex;align-items:center;gap:5px;padding:8px 2px 0;}',
    '.rk-strip>b{font-size:9px;font-weight:800;color:#9db3c1;letter-spacing:.02em;flex:0 0 auto;}',
    '.rk-pills{display:flex;gap:4px;overflow:hidden;flex:1 1 auto;',
    '  -webkit-mask-image:linear-gradient(90deg,rgba(0,0,0,0),#000 10%);mask-image:linear-gradient(90deg,rgba(0,0,0,0),#000 10%);}',
    '[dir="ltr"] .rk-pills{-webkit-mask-image:linear-gradient(270deg,rgba(0,0,0,0),#000 10%);',
    '  mask-image:linear-gradient(270deg,rgba(0,0,0,0),#000 10%);}',
    '.rk-pill{flex:0 0 auto;padding:1px 7px;border-radius:6px;font-size:10px;font-weight:800;',
    '  font-variant-numeric:tabular-nums;border:1px solid transparent;}',
    '.rk-pill.p1{color:#8fd7ff;border-color:#2f7fd8;background:rgba(47,127,216,.14);}',
    '.rk-pill.p2{color:#ffe07a;border-color:#c9a72c;background:rgba(201,167,44,.16);}',
    '.rk-pill.p3{color:#8ef2a8;border-color:#2f9d55;background:rgba(63,191,95,.16);}',
    '.rk-pill.p4{color:#e9a6ff;border-color:#8d3aa8;background:rgba(180,75,214,.18);}',
    '.rk-all{flex:0 0 auto;padding:1px 8px;border-radius:6px;font-size:9px;font-weight:800;color:#9fd8e2;',
    '  border:1px solid #2c6b76;background:rgba(47,179,196,.12);}',

    '.rk-panel{position:relative;margin-top:9px;border-radius:12px;background:var(--panel);',
    '  box-shadow:0 0 0 1px #24333f,0 8px 20px rgba(0,0,0,.35);overflow:hidden;}',
    '.rk-panel:before{content:"";display:block;height:14px;',
    '  background:repeating-linear-gradient(135deg,#d9b93c 0 9px,#141414 9px 18px);opacity:.92;}',
    '.rk-body{padding:9px 10px 10px;}',

    '.rk-betrow{display:flex;align-items:center;gap:8px;}',
    '.rk-field{flex:1 1 auto;display:flex;align-items:center;gap:7px;height:38px;padding:0 10px;border-radius:8px;',
    '  background:#0e1a24;box-shadow:0 0 0 1px #2b3f4d inset;}',
    '.rk-field i{width:16px;height:16px;border-radius:50%;flex:0 0 auto;',
    '  background:radial-gradient(circle at 34% 28%,#fff8dc,#f0c66a 52%,#a97c1e);',
    '  box-shadow:0 0 0 1px rgba(90,60,10,.6);}',
    '.rk-field b{font-size:17px;font-weight:900;font-variant-numeric:tabular-nums;color:#eaf4fa;}',
    '.rk-field span{font-size:9px;color:#7f95a3;font-weight:700;margin-inline-start:auto;}',
    '.rk-help{width:30px;height:30px;flex:0 0 auto;border-radius:50%;cursor:pointer;font-size:13px;font-weight:900;',
    '  color:#0d1a22;background:linear-gradient(180deg,#9fd8e2,#5aa9b8);box-shadow:0 2px 6px rgba(0,0,0,.4);',
    '  border:0;padding:0;line-height:1;}',

    '.rk-chips{display:flex;align-items:flex-end;gap:6px;margin-top:9px;}',
    '.rk-chip{flex:1 1 0;min-width:0;height:42px;border:0;border-radius:8px;cursor:pointer;padding:0;',
    '  font-size:13px;font-weight:900;color:#08202c;letter-spacing:.01em;display:grid;place-items:center;position:relative;',
    '  box-shadow:0 1px 0 rgba(255,255,255,.45) inset,0 -3px 8px rgba(0,0,0,.22) inset,0 4px 10px rgba(0,0,0,.35);}',
    '.rk-chip:before{content:"";position:absolute;left:6px;right:6px;top:3px;height:8px;border-radius:5px;',
    '  background:linear-gradient(180deg,rgba(255,255,255,.45),rgba(255,255,255,0));}',
    '.rk-chip.c1{background:linear-gradient(180deg,#5aa8f0,#2f7fd8 55%,#1d5fa8);color:#04121f;}',
    '.rk-chip.c2{background:linear-gradient(180deg,#f6df7a,#e6c235 55%,#b8992a);color:#2a2103;}',
    '.rk-chip.c3{background:linear-gradient(180deg,#79e79a,#3fbf5f 55%,#248a3f);color:#03220e;}',
    '.rk-chip.c4{background:linear-gradient(180deg,#d78ff0,#b44bd6 55%,#7d2b9a);color:#22052c;}',
    '.rk-chip.c5{background:linear-gradient(180deg,#ffd98a,#e0a12b 55%,#a9751a);color:#2c1c02;flex:0 0 62px;',
    '  font-size:10px;line-height:1.15;padding:0 4px;}',
    '.rk-chip.rk-sel{box-shadow:0 0 0 2px #fff6e0,0 0 14px rgba(255,214,120,.6),0 4px 10px rgba(0,0,0,.35);}',
    '.rk-chip:disabled{filter:saturate(.35) brightness(.6);cursor:default;}',

    '.rk-autorow{display:flex;align-items:center;gap:8px;margin-top:10px;}',
    '.rk-autorow>span{font-size:10.5px;font-weight:800;color:#a8bcc8;}',
    '.rk-switch{width:42px;height:22px;border-radius:11px;border:0;cursor:pointer;padding:2px;',
    '  background:#25343f;box-shadow:0 0 0 1px #33454f inset;transition:background .18s ease;flex:0 0 auto;}',
    '.rk-switch i{display:block;width:18px;height:18px;border-radius:50%;background:#8ea2ae;',
    '  transition:transform .18s ease,background .18s ease;}',
    '.rk-switch.rk-on{background:#2f9d55;box-shadow:0 0 10px rgba(63,191,95,.5);}',
    '.rk-switch.rk-on i{transform:translateX(20px);background:#eafff0;}',
    '[dir="rtl"] .rk-switch.rk-on i{transform:translateX(-20px);}',
    '.rk-auto-val{margin-inline-start:auto;display:flex;align-items:center;gap:4px;}',
    '.rk-auto-val b{font-size:14px;font-weight:900;color:#eaf4fa;font-variant-numeric:tabular-nums;min-width:44px;text-align:center;}',
    '.rk-mini{width:24px;height:24px;border-radius:7px;border:0;cursor:pointer;padding:0;line-height:1;',
    '  font-size:13px;font-weight:900;color:#cfe4ee;background:#22323d;box-shadow:0 0 0 1px #33454f inset;}',
    '.rk-mini:disabled{opacity:.35;}',

    '.rk-play{position:relative;display:block;width:100%;height:60px;margin-top:9px;border:0;border-radius:12px;',
    '  cursor:pointer;padding:0 12px;font-family:inherit;font-size:18px;font-weight:900;letter-spacing:.06em;',
    '  color:#062012;background:linear-gradient(180deg,#63e08a,#33b95c 48%,#1d8a41);',
    '  box-shadow:0 1px 0 rgba(255,255,255,.4) inset,0 -3px 9px rgba(0,0,0,.25) inset,0 8px 18px rgba(0,0,0,.4);',
    '  transition:transform .08s ease,filter .15s ease;}',
    '.rk-play small{display:block;font-size:10px;font-weight:800;opacity:.75;margin-top:1px;font-variant-numeric:tabular-nums;}',
    '.rk-play:active{transform:translateY(1px);}',
    '.rk-play.rk-cash{color:#2a1602;background:linear-gradient(180deg,#ffd98a,#ffab35 50%,#d97c12);',
    '  box-shadow:0 1px 0 rgba(255,255,255,.5) inset,0 8px 20px rgba(180,90,0,.35);}',
    '.rk-play.rk-wait{color:#9db3c1;background:#1b2833;box-shadow:0 0 0 1px #2b3c47 inset;}',
    '.rk-play:disabled{cursor:default;filter:saturate(.5) brightness(.8);}',

    '.rk-msg{padding:16px 10px 18px;text-align:center;background:#141f28;}',
    '.rk-msg i{display:block;width:34px;height:34px;margin:0 auto 8px;border-radius:50%;position:relative;',
    '  background:radial-gradient(circle at 50% 40%,#e04a3a,#a01f18);box-shadow:0 0 0 3px rgba(224,74,58,.25);}',
    '.rk-msg i:before{content:"";position:absolute;left:15px;top:9px;width:4px;height:12px;border-radius:2px;background:#fff;}',
    '.rk-msg i:after{content:"";position:absolute;left:15px;top:23px;width:4px;height:4px;border-radius:50%;background:#fff;}',
    '.rk-msg b{display:block;font-size:13px;font-weight:900;color:#ffb457;}',

    '.rk-podium{position:absolute;left:0;right:0;bottom:0;z-index:3;display:flex;flex-direction:column;',
    '  align-items:center;gap:2px;padding:38px 10px 7px;pointer-events:none;opacity:0;transform:translateY(12px);',
    '  background:linear-gradient(180deg,rgba(7,16,25,0),rgba(7,16,25,.86) 26%,rgba(7,16,25,.97));',
    '  transition:opacity .32s ease,transform .38s cubic-bezier(.16,1.1,.3,1);}',
    '.rk-podium.rk-show{opacity:1;transform:translateY(0);}',
    '.rk-podium h4{margin:0 0 1px;font-size:9.5px;font-weight:900;color:#ffe07a;letter-spacing:.06em;',
    '  text-shadow:0 2px 6px rgba(0,0,0,.9);}',
    '.rk-pod-row{display:flex;align-items:flex-end;justify-content:center;gap:7px;width:100%;}',
    '.rk-pod{flex:0 0 28%;display:flex;flex-direction:column;align-items:center;gap:2px;}',
    '.rk-pod svg{display:block;filter:drop-shadow(0 3px 9px rgba(0,0,0,.55));}',
    '.rk-pod em{font-style:normal;font-size:10.5px;font-weight:900;color:#eaf4fa;',
    '  font-variant-numeric:tabular-nums;text-shadow:0 2px 6px rgba(0,0,0,.9);}',
    '.rk-pod em.rk-empty{font-size:8.5px;font-weight:700;color:#9db3c1;}',
    '.rk-pod .rk-seat{width:100%;height:19px;border-radius:4px 4px 0 0;display:grid;place-items:center;',
    '  font-size:12px;font-weight:900;color:rgba(255,255,255,.8);}',
    '.rk-pod.p1 .rk-seat{height:27px;background:linear-gradient(180deg,#f3c64d,#a9781c);color:#3a2603;',
    '  box-shadow:0 -2px 10px rgba(255,214,90,.35);}',
    '.rk-pod.p2 .rk-seat{background:linear-gradient(180deg,#7b5bd6,#4b328f);}',
    '.rk-pod.p3 .rk-seat{background:linear-gradient(180deg,#e08a3c,#9a4f1c);}',


    '.rk-rules{margin-top:9px;}',
    '.rk-rules summary{cursor:pointer;font-size:9.5px;font-weight:800;color:#7f95a3;list-style:none;}',
    '.rk-rules summary::-webkit-details-marker{display:none;}',
    '.rk-rules p{margin:7px 0 0;font-size:10.5px;line-height:1.65;color:#9db3c1;}',
    '.rk-rules p.rk-note{color:#6f8593;font-size:9.5px;}',
    '.rk-toast{position:absolute;z-index:6;left:50%;bottom:74px;transform:translate(-50%,8px);padding:6px 14px;',
    '  border-radius:8px;font-size:10.5px;font-weight:800;color:#0d1a22;opacity:0;pointer-events:none;white-space:nowrap;',
    '  background:linear-gradient(180deg,#ffe9b0,#d9a63c);box-shadow:0 8px 18px rgba(0,0,0,.5);',
    '  transition:opacity .16s ease,transform .16s ease;}',
    '.rk-toast.rk-show{opacity:1;transform:translate(-50%,0);}',
    '.rk-offline{position:absolute;z-index:7;left:0;right:0;top:0;padding:4px 0;text-align:center;font-size:9px;',
    '  font-weight:800;color:#ffd9a0;background:rgba(140,40,20,.92);display:none;}',
    '.rk-offline.rk-show{display:block;}',
    '@media (max-width:380px){.rk-mult b{font-size:38px}.rk-play{height:54px;font-size:16px}.rk-chip{height:38px;font-size:12px}}',
    '@media (prefers-reduced-motion:reduce){.rk-podium{transition:none}}'
  ].join('\n');

  function ensureStyles(doc) {
    if (doc.getElementById('rk-style')) return;
    var style = doc.createElement('style');
    style.id = 'rk-style';
    style.textContent = CSS;
    doc.head.appendChild(style);
  }

  /* ------------------------------------------------------------------ sound */

  function Sound(on) {
    this.on = on !== false;
    this.ctx = null; this.master = null; this.hum = null;
  }
  Sound.prototype.context = function () {
    if (!this.on) return null;
    if (!this.ctx) {
      var Ctx = global.AudioContext || global.webkitAudioContext;
      if (!Ctx) return null;
      try { this.ctx = new Ctx(); } catch (e) { return null; }
      var comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.knee.value = 18; comp.ratio.value = 5;
      comp.attack.value = 0.004; comp.release.value = 0.18;
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.85;
      this.master.connect(comp).connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended' && this.ctx.resume) this.ctx.resume();
    return this.ctx;
  };
  Sound.prototype.out = function () { return this.master || (this.ctx ? this.ctx.destination : null); };
  Sound.prototype.tone = function (freq, dur, type, gain, delay, slideTo, attack) {
    var ctx = this.context(); if (!ctx) return;
    var t0 = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    var a = attack || 0.012;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.16, t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.out());
    osc.start(t0); osc.stop(t0 + dur + 0.03);
  };
  Sound.prototype.noise = function (dur, gain, delay, filterHz, type) {
    var ctx = this.context(); if (!ctx) return;
    var t0 = ctx.currentTime + (delay || 0);
    var frames = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / frames, 1.6);
    var src = ctx.createBufferSource(); src.buffer = buffer;
    var bp = ctx.createBiquadFilter();
    bp.type = type || 'bandpass'; bp.frequency.value = filterHz || 1200; bp.Q.value = 0.8;
    var g = ctx.createGain(); g.gain.value = gain || 0.12;
    src.connect(bp).connect(g).connect(this.out());
    src.start(t0);
  };
  Sound.prototype.click = function () {
    this.noise(0.045, 0.09, 0, 1900, 'bandpass');
    this.tone(420, 0.05, 'triangle', 0.05, 0, 300);
  };
  Sound.prototype.tick = function (high) {
    this.tone(high ? 1180 : 820, 0.03, 'sine', 0.045, 0, high ? 1180 : 820, 0.004);
    this.noise(0.02, 0.03, 0, 3200);
  };
  Sound.prototype.takeoff = function () {
    this.tone(70, 0.7, 'sine', 0.16, 0, 150, 0.05);
    this.tone(140, 0.5, 'triangle', 0.05, 0.02, 320, 0.03);
    this.noise(0.65, 0.10, 0, 700, 'lowpass');
    this.noise(0.4, 0.05, 0.05, 2600);
  };
  Sound.prototype.humStart = function () {
    var ctx = this.context(); if (!ctx || this.hum) return;
    var out = this.out();
    var g = ctx.createGain(); g.gain.value = 0.0001;
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 460; lp.Q.value = 1.2;
    var o1 = ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 62;
    var o2 = ctx.createOscillator(); o2.type = 'sawtooth'; o2.frequency.value = 62.7;
    o1.connect(lp); o2.connect(lp); lp.connect(g).connect(out);
    o1.start(); o2.start();
    g.gain.setTargetAtTime(0.05, ctx.currentTime, 0.12);
    var wf = Math.floor(ctx.sampleRate * 2);
    var wb = ctx.createBuffer(1, wf, ctx.sampleRate);
    var wd = wb.getChannelData(0);
    for (var i = 0; i < wf; i++) wd[i] = (Math.random() * 2 - 1) * 0.5;
    var ws = ctx.createBufferSource(); ws.buffer = wb; ws.loop = true;
    var wbp = ctx.createBiquadFilter(); wbp.type = 'bandpass'; wbp.frequency.value = 900; wbp.Q.value = 0.5;
    var wg = ctx.createGain(); wg.gain.value = 0.0001;
    ws.connect(wbp).connect(wg).connect(out); ws.start();
    wg.gain.setTargetAtTime(0.018, ctx.currentTime, 0.3);
    this.hum = { o1: o1, o2: o2, g: g, lp: lp, ws: ws, wg: wg };
  };
  Sound.prototype.humSet = function (m) {
    var ctx = this.ctx; if (!this.hum || !ctx) return;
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
    var h = this.hum, t = this.ctx.currentTime;
    try {
      h.g.gain.setTargetAtTime(0.0001, t, 0.05);
      h.wg.gain.setTargetAtTime(0.0001, t, 0.05);
      h.o1.stop(t + 0.4); h.o2.stop(t + 0.4); h.ws.stop(t + 0.4);
    } catch (e) {}
    this.hum = null;
  };
  Sound.prototype.cash = function () {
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

  function fmt(n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function fmtX(m) { return (Math.floor(m * 100) / 100).toFixed(2) + 'x'; }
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
    var stars = [], sparks = [], debris = [], rings = [];
    var shake = 0;
    var reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function resize() {
      var rect = canvas.getBoundingClientRect();
      var w = Math.max(200, Math.round(rect.width || 340));
      var h = Math.max(220, Math.round(rect.height || w * 1.04));
      dpr = Math.min(global.devicePixelRatio || 1, 2.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      W = w; H = h;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = [];
      var n = reduce ? 22 : 54;
      for (var i = 0; i < n; i++) {
        stars.push({ x: Math.random() * W, y: Math.random() * H * 0.78, r: Math.random() * 1.1 + 0.25,
          p: Math.random() * 6.28, s: 0.4 + Math.random() });
      }
    }

    function dome() {
      var ry = Math.min(W * 0.30, H * 0.24);
      return { cx: W * 0.5, cy: H * 0.80 + ry, rx: W * 0.62, ry: ry };
    }
    function apexY() { return H * 0.80; }
    function pad() { var d = dome(); return { x: d.cx, y: d.cy - d.ry * 0.98 }; }
    function axisTop() { return H * 0.17; }
    function axisBase() { return H * 0.80; }
    function axisMax(m) {
      var need = Math.max(2, m * 1.18);
      var step = need > 6 ? 2 : (need > 3 ? 1 : 0.4);
      return Math.ceil(need / step) * step;
    }
    function yFor(m, top) {
      var t = Math.log(Math.max(1, m)) / Math.log(top);
      return axisBase() - clamp(t, 0, 1) * (axisBase() - axisTop());
    }

    function rocket(x, y, angle, size, flame, t) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      var s = size / 46;
      ctx.scale(s, s);

      if (flame) {
        var fl = 16 + Math.random() * 12;
        var fg = ctx.createLinearGradient(0, 20, 0, 20 + fl);
        fg.addColorStop(0, 'rgba(255,255,230,.98)');
        fg.addColorStop(0.35, 'rgba(255,190,60,.95)');
        fg.addColorStop(0.7, 'rgba(255,110,30,.7)');
        fg.addColorStop(1, 'rgba(255,70,20,0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.moveTo(-7, 19);
        ctx.quadraticCurveTo(-4, 20 + fl, 0, 20 + fl * 0.9);
        ctx.quadraticCurveTo(4, 20 + fl, 7, 19);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = '#2f7fd8';
      ctx.beginPath(); ctx.moveTo(-8, 6); ctx.lineTo(-17, 20); ctx.lineTo(-8, 18); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(8, 6); ctx.lineTo(17, 20); ctx.lineTo(8, 18); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1d5fa8';
      ctx.beginPath(); ctx.moveTo(-5, 12); ctx.lineTo(-11, 22); ctx.lineTo(-5, 20); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(5, 12); ctx.lineTo(11, 22); ctx.lineTo(5, 20); ctx.closePath(); ctx.fill();

      var body = ctx.createLinearGradient(-9, 0, 9, 0);
      body.addColorStop(0, '#cfd9e2');
      body.addColorStop(0.28, '#ffffff');
      body.addColorStop(0.72, '#f2f7fb');
      body.addColorStop(1, '#b9c7d2');
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.quadraticCurveTo(9, -10, 9, 4);
      ctx.quadraticCurveTo(9, 16, 7, 20);
      ctx.lineTo(-7, 20);
      ctx.quadraticCurveTo(-9, 16, -9, 4);
      ctx.quadraticCurveTo(-9, -10, 0, -22);
      ctx.closePath();
      ctx.fill();

      var nose = ctx.createLinearGradient(0, -22, 0, -8);
      nose.addColorStop(0, '#5aa8f0');
      nose.addColorStop(1, '#2f7fd8');
      ctx.fillStyle = nose;
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.quadraticCurveTo(7, -14, 7, -8);
      ctx.lineTo(-7, -8);
      ctx.quadraticCurveTo(-7, -14, 0, -22);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#123047';
      ctx.beginPath(); ctx.arc(0, 2, 5.4, 0, 6.283); ctx.fill();
      ctx.fillStyle = 'rgba(150,220,255,.5)';
      ctx.beginPath(); ctx.arc(-1.6, 0.4, 2.2, 0, 6.283); ctx.fill();

      ctx.fillStyle = '#2f7fd8';
      ctx.fillRect(-9, 11, 18, 3.4);

      ctx.restore();
    }

    function spawnSpark(x, y) {
      if (reduce) return;
      if (sparks.length > 90) sparks.shift();
      sparks.push({ x: x, y: y, vx: (Math.random() - 0.5) * 26, vy: 40 + Math.random() * 60,
        life: 1, size: 0.9 + Math.random() * 1.8 });
    }
    function burst(x, y) {
      debris = []; rings = [{ x: x, y: y, r: 3, life: 1 }];
      var n = reduce ? 10 : 42;
      for (var i = 0; i < n; i++) {
        var a = Math.random() * Math.PI * 2, sp = 50 + Math.random() * 220;
        debris.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1,
          size: 1.2 + Math.random() * 3, hot: Math.random() > 0.35 });
      }
      shake = reduce ? 0 : 8;
    }

    function draw(view) {
      var t = view.t || 0;
      var top = axisMax(view.mult || 1);
      var sh = shake;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (sh) {
        ctx.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
        shake *= 0.87; if (shake < 0.4) shake = 0;
      }

      var bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#1a2c3d');
      bg.addColorStop(0.45, '#12222f');
      bg.addColorStop(1, '#08121a');
      ctx.fillStyle = bg;
      ctx.fillRect(-14, -14, W + 28, H + 28);

      var halo = ctx.createRadialGradient(W * 0.5, H * 0.34, 8, W * 0.5, H * 0.34, W * 0.62);
      halo.addColorStop(0, 'rgba(255,240,190,.13)');
      halo.addColorStop(0.55, 'rgba(120,180,220,.05)');
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, W, H);

      for (var i = 0; i < stars.length; i++) {
        var st = stars[i];
        var tw = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 0.0011 * st.s + st.p));
        ctx.fillStyle = 'rgba(226,240,255,' + (0.12 + tw * 0.5) + ')';
        ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, 6.283); ctx.fill();
      }

      var mx = W * 0.5, my = H * 0.335, mr = W * 0.205;
      if (view.phase !== 'waiting') {
      var moonGlow = ctx.createRadialGradient(mx, my, mr * 0.7, mx, my, mr * 1.9);
      moonGlow.addColorStop(0, 'rgba(255,238,180,.35)');
      moonGlow.addColorStop(1, 'rgba(255,238,180,0)');
      ctx.fillStyle = moonGlow;
      ctx.beginPath(); ctx.arc(mx, my, mr * 1.9, 0, 6.283); ctx.fill();
      var moon = ctx.createRadialGradient(mx - mr * 0.3, my - mr * 0.35, mr * 0.1, mx, my, mr);
      moon.addColorStop(0, '#fffaea');
      moon.addColorStop(0.55, '#f4e6b8');
      moon.addColorStop(1, '#d8c58c');
      ctx.fillStyle = moon;
      ctx.beginPath(); ctx.arc(mx, my, mr, 0, 6.283); ctx.fill();
      }

      var step = top > 6 ? 2 : (top > 3 ? 1 : 0.4);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (var v = step; v <= top + 0.001; v += step) {
        var y = yFor(v, top);
        ctx.fillStyle = 'rgba(168,198,218,.62)';
        ctx.font = '600 10px system-ui,sans-serif';
        ctx.fillText(v.toFixed(1) + 'x', W - 9, y);
      }

      var d = dome();
      var padP = pad();

      var dg = ctx.createLinearGradient(0, d.cy - d.ry, 0, d.cy);
      dg.addColorStop(0, '#fdf4d2');
      dg.addColorStop(0.5, '#efdfae');
      dg.addColorStop(1, '#cbb682');
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.ellipse(d.cx, d.cy, d.rx, d.ry, 0, 0, 6.283);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(d.cx, d.cy - 2, d.rx * 0.995, d.ry * 0.99, 0, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();

      var m = view.mult || 1;
      var p = clamp(Math.log(Math.max(1, m)) / Math.log(top), 0, 1);

      if (view.phase === 'flying' || view.phase === 'crashed') {
        ctx.save();
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(255,214,90,.85)';
        ctx.beginPath();
        var steps = 26;
        for (var k = 0; k <= steps; k++) {
          var q = (k / steps) * p;
          var px = padP.x + q * (W * 0.32);
          var py = padP.y - q * (axisBase() - axisTop()) * 0.98;
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      if (view.phase === 'waiting') {
        rocket(padP.x, padP.y - 20, 0, Math.max(38, W * 0.132), false, t);
      } else if (view.phase === 'flying') {
        var rx = padP.x + p * (W * 0.32);
        var ry = padP.y - p * (axisBase() - axisTop()) * 0.98;
        spawnSpark(rx - 4, ry + 16);
        rocket(rx, ry, -0.35 * p, Math.max(38, W * 0.132), true, t);
      }

      ctx.globalCompositeOperation = 'lighter';
      for (var si = sparks.length - 1; si >= 0; si--) {
        var sk = sparks[si];
        sk.x += sk.vx * 0.016; sk.y += sk.vy * 0.016; sk.life -= 0.026;
        if (sk.life <= 0) { sparks.splice(si, 1); continue; }
        ctx.fillStyle = 'rgba(255,190,80,' + (sk.life * 0.75) + ')';
        ctx.beginPath(); ctx.arc(sk.x, sk.y, sk.size * sk.life, 0, 6.283); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';

      for (var di = debris.length - 1; di >= 0; di--) {
        var dd = debris[di];
        dd.x += dd.vx * 0.016; dd.y += dd.vy * 0.016; dd.vy += 150 * 0.016; dd.life -= 0.013;
        if (dd.life <= 0) { debris.splice(di, 1); continue; }
        ctx.fillStyle = dd.hot
          ? 'rgba(255,' + Math.round(150 + 100 * dd.life) + ',' + Math.round(70 + 70 * dd.life) + ',' + dd.life + ')'
          : 'rgba(220,' + Math.round(80 + 40 * dd.life) + ',60,' + (dd.life * 0.9) + ')';
        ctx.beginPath(); ctx.arc(dd.x, dd.y, Math.max(0.4, dd.size * dd.life), 0, 6.283); ctx.fill();
      }
      for (var ri = rings.length - 1; ri >= 0; ri--) {
        var rg = rings[ri];
        rg.r += 7.5; rg.life -= 0.045;
        if (rg.life <= 0) { rings.splice(ri, 1); continue; }
        ctx.strokeStyle = 'rgba(255,190,130,' + (rg.life * 0.55) + ')';
        ctx.lineWidth = 2.2 * rg.life;
        ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r, 0, 6.283); ctx.stroke();
      }
    }

    resize();
    return {
      resize: resize,
      draw: draw,
      burst: burst,
      apexY: apexY,
      size: function () { return { W: W, H: H }; },
      rocketAt: function (m) {
        var top = axisMax(m);
        var p = clamp(Math.log(Math.max(1, m)) / Math.log(top), 0, 1);
        var padP = pad();
        return { x: padP.x + p * (W * 0.32), y: padP.y - p * (axisBase() - axisTop()) * 0.98 };
      }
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

    var root = el('div', 'rk-root');

    var head = el('div', 'rk-head');
    var backBtn = el('button', 'rk-back');
    backBtn.type = 'button';
    backBtn.innerHTML = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
    head.appendChild(backBtn);
    var titleBox = el('div', 'rk-title');
    titleBox.appendChild(el('b', '', STR.title));
    var ping = el('span', 'rk-ping');
    ping.appendChild(el('i'));
    ping.appendChild(doc.createTextNode(STR.ping));
    titleBox.appendChild(ping);
    head.appendChild(titleBox);

    var headRight = el('div', 'rk-headright');
    var balBox = el('div', 'rk-bal');
    balBox.appendChild(el('i', 'rk-coin'));
    var fieldValue = el('b', '', '0');
    balBox.appendChild(fieldValue);
    balBox.appendChild(el('span', '', STR.coins));
    headRight.appendChild(balBox);
    var plusBtn = el('button', 'rk-plus', '+');
    plusBtn.type = 'button';
    headRight.appendChild(plusBtn);
    var helpBtn = el('button', 'rk-hbtn', '?');
    helpBtn.type = 'button';
    headRight.appendChild(helpBtn);
    head.appendChild(headRight);
    root.appendChild(head);

    var stage = el('div', 'rk-stage');
    var canvas = doc.createElement('canvas');
    stage.appendChild(canvas);

    var multBox = el('div', 'rk-mult');
    var multValue = el('b', '', '1.00x');
    var multLabel = el('em', '', STR.roundHeight);
    multBox.appendChild(multValue);
    multBox.appendChild(multLabel);
    stage.appendChild(multBox);

    var countBox = el('div', 'rk-count');
    var countValue = el('b', '', '');
    var countLabel = el('em', '', STR.waitTime);
    countBox.appendChild(countValue);
    countBox.appendChild(countLabel);
    stage.appendChild(countBox);

    var podium = el('div', 'rk-podium');
    var podiumTitle = el('h4', '', STR.biggestWin);
    podium.appendChild(podiumTitle);
    var podiumRow = el('div', 'rk-pod-row');
    podium.appendChild(podiumRow);
    stage.appendChild(podium);

    var soundBtn = el('button', 'rk-sound');
    soundBtn.type = 'button';
    var ICON_ON = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3l4.5 3.6V5.9L7 9.5H4z"/><path d="M16 9.2a4.6 4.6 0 0 1 0 5.6"/><path d="M18.6 6.9a8 8 0 0 1 0 10.2"/></svg>';
    var ICON_OFF = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3l4.5 3.6V5.9L7 9.5H4z"/><path d="M17 9.8l4 4.4M21 9.8l-4 4.4"/></svg>';
    soundBtn.innerHTML = ICON_ON;
    stage.appendChild(soundBtn);

    var strip = el('div', 'rk-strip');
    strip.appendChild(el('b', '', STR.badges));
    var pills = el('div', 'rk-pills');
    strip.appendChild(pills);
    strip.appendChild(el('span', 'rk-all', STR.all));
    root.appendChild(stage);
    root.appendChild(strip);

    var panel = el('div', 'rk-panel');
    var body = el('div', 'rk-body');

    var chipsRow = el('div', 'rk-chips');
    body.appendChild(chipsRow);

    var autoRow = el('div', 'rk-autorow');
    autoRow.appendChild(el('span', '', STR.autoEscape));
    var switchBtn = el('button', 'rk-switch');
    switchBtn.type = 'button';
    switchBtn.appendChild(el('i'));
    autoRow.appendChild(switchBtn);
    var autoVal = el('div', 'rk-auto-val');
    var autoDown = el('button', 'rk-mini', '−');
    autoDown.type = 'button';
    var autoValue = el('b', '', '2.10x');
    var autoUp = el('button', 'rk-mini', '+');
    autoUp.type = 'button';
    autoVal.appendChild(autoDown);
    autoVal.appendChild(autoValue);
    autoVal.appendChild(autoUp);
    autoRow.appendChild(autoVal);
    body.appendChild(autoRow);
    panel.appendChild(body);

    var msg = el('div', 'rk-msg');
    msg.appendChild(el('i'));
    msg.appendChild(el('b', '', STR.waitNext));
    msg.style.display = 'none';
    panel.appendChild(msg);
    root.appendChild(panel);

    var playBtn = el('button', 'rk-play', STR.start);
    playBtn.type = 'button';
    root.appendChild(playBtn);

    var rules = el('details', 'rk-rules');
    rules.appendChild(el('summary', '', STR.howTo));
    rules.appendChild(el('p', '', STR.rules));
    rules.appendChild(el('p', 'rk-note', STR.rulesNote));
    root.appendChild(rules);

    var toast = el('div', 'rk-toast', '');
    root.appendChild(toast);
    var offline = el('div', 'rk-offline', STR.connecting);
    root.appendChild(offline);

    if (opts.mount) opts.mount.appendChild(root);
    var stageView = createStage(canvas);

    var state = {
      balance: 0,
      gems: opts.gems == null ? 0 : opts.gems,
      betLevels: [100, 1000, 10000, 100000],
      betIndex: 0,
      autoMin: 1.25, autoMax: 100, autoStep: 0.1,
      autoTarget: 2.1,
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
      if (typeof opts.onEvent === 'function') { try { opts.onEvent(event); } catch (e) {} }
      if (global.ReactNativeWebView) global.ReactNativeWebView.postMessage(JSON.stringify(event));
      else if (global.CrushAndroid && global.CrushAndroid.postMessage) global.CrushAndroid.postMessage(JSON.stringify(event));
    }
    function buzz(ms) { try { if (global.navigator && navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

    var toastTimer = null;
    function showToast(text) {
      if (!text) return;
      toast.textContent = text;
      toast.classList.add('rk-show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toast.classList.remove('rk-show'); }, 2000);
    }
    function setOnline(ok) {
      state.online = ok;
      offline.textContent = STR.connecting;
      offline.classList.toggle('rk-show', !ok);
    }

    function shortNum(v) {
      if (v >= 1000000) return (v / 1000000) + 'm';
      if (v >= 1000) return (v / 1000) + 'k';
      return String(v);
    }

    function syncChips() {
      fieldValue.textContent = fmt(state.balance);
      autoValue.textContent = fmtX(state.autoTarget);
      switchBtn.classList.toggle('rk-on', state.autoOn);
      autoDown.disabled = state.autoTarget <= state.autoMin;
      autoUp.disabled = state.autoTarget >= state.autoMax;
      soundBtn.innerHTML = state.soundOn ? ICON_ON : ICON_OFF;
      soundBtn.classList.toggle('rk-off', !state.soundOn);
      soundBtn.title = state.soundOn ? STR.soundOn : STR.soundOff;
      renderChips();
      renderHistory();
    }

    function renderChips() {
      while (chipsRow.firstChild) chipsRow.removeChild(chipsRow.firstChild);
      state.betLevels.slice(0, 4).forEach(function (v, i) {
        var b = el('button', 'rk-chip c' + (i + 1), shortNum(v));
        b.type = 'button';
        b.disabled = v > state.balance;
        if (i === state.betIndex) b.classList.add('rk-sel');
        b.addEventListener('click', function () {
          state.betIndex = i;
          sound.click();
          syncChips();
        });
        chipsRow.appendChild(b);
      });
      var gold = el('button', 'rk-chip c5', STR.raiseBet);
      gold.type = 'button';
      gold.addEventListener('click', function () {
        var i = Math.min(state.betLevels.length - 1, state.betIndex + 1);
        if (i === state.betIndex) {
          state.betLevels = state.betLevels.slice();
          state.betLevels[i] = state.betLevels[i] * 2;
        } else {
          state.betIndex = i;
        }
        sound.click();
        syncChips();
      });
      chipsRow.appendChild(gold);
    }

    function renderHistory() {
      var list = state.history.slice(0, 6);
      var key = list.join('|');
      if (pills.dataset.key === key) return;
      pills.dataset.key = key;
      while (pills.firstChild) pills.removeChild(pills.firstChild);
      list.forEach(function (v) {
        var cls = 'rk-pill p1';
        if (v >= 10) cls = 'rk-pill p4';
        else if (v >= 4) cls = 'rk-pill p3';
        else if (v >= 2) cls = 'rk-pill p2';
        pills.appendChild(el('span', cls, fmtX(v)));
      });
    }

    var AVA = { p1: '#ffd34d', p2: '#6ab0ff', p3: '#ff9a4d' };
    function astro(rank, dim) {
      var c = AVA[rank] || '#9db3c1';
      var w = rank === 'p1' ? 54 : 44;
      var h = Math.round(w * 1.24);
      var g = rank === 'p1' ? 'rgba(255,214,90,.28)' : (rank === 'p2' ? 'rgba(90,168,240,.24)' : 'rgba(255,150,80,.22)');
      return '<svg viewBox="0 0 60 76" width="' + w + '" height="' + h + '" style="opacity:' + (dim ? '.34' : '1') + '">' +
        '<circle cx="30" cy="33" r="27" fill="' + g + '"/>' +
        '<circle cx="30" cy="33" r="19" fill="' + g + '"/>' +
        (rank === 'p1' && !dim ? '<path d="M16 30q14-5 28 0l3 27q-17 6-34 0z" fill="#d93b2f"/>' : '') +
        '<rect x="12" y="26" width="8" height="20" rx="3.5" fill="#dbe6ee"/>' +
        '<rect x="40" y="26" width="8" height="20" rx="3.5" fill="#dbe6ee"/>' +
        '<rect x="21" y="48" width="8" height="16" rx="3.6" fill="#f4f9fc"/>' +
        '<rect x="31" y="48" width="8" height="16" rx="3.6" fill="#e4edf4"/>' +
        '<rect x="20" y="61" width="10" height="6" rx="2.8" fill="#c3d0da"/>' +
        '<rect x="30" y="61" width="10" height="6" rx="2.8" fill="#b6c4cf"/>' +
        '<rect x="13" y="33" width="8" height="16" rx="4" fill="#f4f9fc"/>' +
        '<rect x="39" y="33" width="8" height="16" rx="4" fill="#e4edf4"/>' +
        '<rect x="20" y="27" width="20" height="24" rx="7.5" fill="#fbfdff"/>' +
        '<rect x="25.5" y="34" width="9" height="7" rx="2" fill="' + c + '"/>' +
        '<circle cx="30" cy="37.5" r="1.7" fill="#0b1620"/>' +
        '<circle cx="30" cy="19" r="12.5" fill="#fbfdff"/>' +
        '<ellipse cx="30" cy="20" rx="9.2" ry="8.2" fill="#16222e"/>' +
        '<ellipse cx="26.6" cy="17" rx="3.1" ry="2.3" fill="rgba(255,255,255,.42)"/>' +
        '<path d="M22 12.5a10 10 0 0 1 16 0" fill="none" stroke="rgba(0,0,0,.10)" stroke-width="2.4"/>' +
        '</svg>';
    }

    function renderPodium(list) {
      while (podiumRow.firstChild) podiumRow.removeChild(podiumRow.firstChild);
      list = list || [];
      var order = [list[1], list[0], list[2]];
      var seats = ['p2', 'p1', 'p3'];
      var nums = ['2', '1', '3'];
      for (var i = 0; i < 3; i++) {
        var w = order[i];
        var pod = el('div', 'rk-pod ' + seats[i]);
        pod.innerHTML = astro(seats[i], !w);
        pod.appendChild(el('em', w ? '' : 'rk-empty', w ? fmtX(w.multiplier || 1) : STR.vacant));
        pod.appendChild(el('div', 'rk-seat', nums[i]));
        podiumRow.appendChild(pod);
      }
    }

    function renderButton(multiplier) {
      var ph = state.phase;
      var bet = state.bet;
      var live = bet && !bet.cashed && !bet.lost;
      var canCash = ph === 'flying' && live;
      playBtn.classList.toggle('rk-cash', !!canCash);
      playBtn.classList.toggle('rk-wait', !canCash && !(ph === 'waiting' || ph === 'crashed'));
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
      }
    }

    /* ---- round sync ---- */
    var pollTimer = null, polling = false, stopped = false, winTimer = null;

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
          state.bet = { id: r.bet.id, stake: r.bet.stake, roundId: r.roundId,
            cashed: !!r.bet.cashed, auto: r.bet.autoCashout || null };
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
        var was = state.phase;
        state.phase = r.phase;
        transition(r.phase, newRound, was);
      }
      syncChips();
      renderButton(currentMult());
    }

    function transition(phase, newRound, wasPhase) {
      if (phase === 'waiting') {
        state.crashPoint = null;
        multBox.classList.remove('rk-crashed', 'rk-hot');
        multBox.style.display = 'none';
        countBox.style.display = '';
        clearTimeout(winTimer);
        podium.classList.remove('rk-show');
        body.style.display = '';
        msg.style.display = 'none';
        if (newRound) sound.tick();
      } else if (phase === 'flying') {
        sound.takeoff();
        if (state.soundOn) sound.humStart();
        multBox.classList.remove('rk-dead');
        multBox.style.display = '';
        countBox.style.display = 'none';
        body.style.display = '';
        msg.style.display = 'none';
        podium.classList.remove('rk-show');
      } else if (phase === 'crashed') {
        var cp = (state.round && state.round.crashPoint) || state.crashPoint || 1;
        state.crashPoint = cp;
        multBox.classList.add('rk-dead');
        multBox.style.display = '';
        countBox.style.display = 'none';
        multValue.textContent = fmtX(cp);
        multLabel.textContent = STR.roundHeight;
        sound.humStop();
        sound.crash();
        buzz(38);
        var pt = stageView.rocketAt(cp);
        stageView.burst(pt.x, pt.y);
        if (state.bet && !state.bet.cashed) {
          state.bet.lost = true;
          showToast(STR.youLost);
          emit({ type: 'lost', stake: state.bet.stake, crashPoint: cp });
        }
        body.style.display = 'none';
        msg.style.display = '';
        renderPodium(state.topWinners);
        clearTimeout(winTimer);
        winTimer = setTimeout(function () { podium.classList.add('rk-show'); }, 650);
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
      if (state.balance < stake()) { showToast(STR.noCredits); sound.error(); return; }
      var amount = stake();
      var idem = 'bet-' + Date.now() + '-' + Math.floor(Math.random() * 1e4);
      var autoTarget = state.autoOn ? state.autoTarget : null;
      api.bet({ stake: amount, autoCashout: autoTarget, idempotencyKey: idem }).then(function (res) {
        state.balance = res.balance != null ? res.balance : state.balance - amount;
        state.bet = { id: res.betId, stake: amount, roundId: res.roundId, cashed: false,
          queued: !!res.queued, auto: autoTarget };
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
        showToast(STR.cashedAt + ' ' + fmtX(res.multiplier) + ' · +' + fmt(res.payout));
        emit({ type: 'win', stake: bet.stake, multiplier: res.multiplier, payout: res.payout });
        emit({ type: 'balance', balance: state.balance });
        syncChips();
        renderButton(currentMult());
      }).catch(function (err) {
        bet.pending = false;
        var code = err && err.code;
        if (code === 'ROUND_ENDED' || code === 'ALREADY_CASHED') {
          bet.cashed = true; bet.lost = true;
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
    plusBtn.addEventListener('click', function () { showToast(STR.noTopUp); sound.click(); });
    backBtn.addEventListener('click', function () { emit({ type: 'back' }); });
    helpBtn.addEventListener('click', function () {
      rules.open = !rules.open;
      if (rules.open) rules.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
    switchBtn.addEventListener('click', function () {
      state.autoOn = !state.autoOn;
      if (state.autoOn && state.bet) state.bet.auto = state.autoTarget;
      sound.click();
      syncChips();
    });
    autoDown.addEventListener('click', function () {
      state.autoTarget = Math.max(state.autoMin, Math.round((state.autoTarget - state.autoStep) * 100) / 100);
      sound.click(); syncChips();
    });
    autoUp.addEventListener('click', function () {
      state.autoTarget = Math.min(state.autoMax, Math.round((state.autoTarget + state.autoStep) * 100) / 100);
      sound.click(); syncChips();
    });
    soundBtn.addEventListener('click', function () {
      state.soundOn = !state.soundOn;
      sound.on = state.soundOn;
      if (!state.soundOn) sound.humStop();
      syncChips();
    });

    /* ---- frame loop ---- */
    var raf = null, lastHum = 0, lastMultText = '', lastCount = '';

    function frame(ts) {
      if (stopped) return;
      raf = requestAnimationFrame(frame);
      var now = nowFn() + state.clockOffset;
      var r = state.round;
      var phase = state.phase;
      var m = 1, s = 0;

      if (r && phase === 'flying') {
        m = multAt(now - r.startsAt);
        if (state.bet && !state.bet.cashed && state.autoOn && m >= state.autoTarget) cashOut();
        if (state.soundOn && ts - lastHum > 220) { sound.humSet(m); lastHum = ts; }
        multBox.classList.toggle('rk-hot', m >= 3);
      } else if (r && phase === 'crashed') {
        m = state.crashPoint || 1;
      } else if (r && phase === 'waiting') {
        var left = Math.max(0, r.startsAt - now);
        var sec = Math.max(0, Math.ceil(left / 1000));
        var txt = String(sec);
        if (txt !== lastCount) { countValue.textContent = txt; lastCount = txt; }
        if (sec !== state.lastTickSecond) {
          state.lastTickSecond = sec;
          if (sec <= 3 && sec > 0) sound.tick(sec === 1);
        }
      }

      var text = fmtX(m);
      if (text !== lastMultText) { multValue.textContent = text; lastMultText = text; }
      stageView.draw({ phase: phase, s: s, t: ts, mult: m });
      renderButton(m);
    }

    function layoutOverlays() {
      var sz = stageView.size();
      countBox.style.bottom = Math.round(Math.max(10, sz.H - stageView.apexY() - 102)) + 'px';
    }

    var resizeTimer = null;
    function onResize() {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { stageView.resize(); layoutOverlays(); }, 120);
    }
    global.addEventListener('resize', onResize);
    global.addEventListener('orientationchange', onResize);

    function boot() {
      setOnline(true);
      multBox.style.display = 'none';
      syncChips();
      api.session().then(function (s) {
        s = s || {};
        if (s.balance != null) state.balance = s.balance;
        if (s.betLevels && s.betLevels.length) {
          state.betLevels = s.betLevels.slice(0, 4);
          state.betIndex = 0;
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
      requestAnimationFrame(function () { stageView.resize(); layoutOverlays(); });
      setTimeout(function () { stageView.resize(); layoutOverlays(); }, 120);
      if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { stageView.resize(); layoutOverlays(); });
    }
    boot();

    return {
      destroy: function () {
        stopped = true;
        if (raf) cancelAnimationFrame(raf);
        clearTimeout(pollTimer);
        clearTimeout(toastTimer);
        clearTimeout(winTimer);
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
    version: '3.0.0'
  };
})(typeof window !== 'undefined' ? window : this);
