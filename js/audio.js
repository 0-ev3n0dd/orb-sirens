/* Orb Sirens v1.2 - procedural Web Audio SFX + synth BGM. No audio files. */
window.OSAudio = (function () {
  'use strict';
  var KEY = 'orbSirens.audio.v1';
  var O = { sfx: true, bgm: false, vol: 0.7, bgmVol: 0.45 };
  try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) for (var k in O) if (s[k] !== undefined) O[k] = s[k]; } catch (e) { }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(O)); } catch (e) { } }
  var ctx = null, master = null, sfxG = null, bgmG = null, unlocked = false, noiseBuf = null;
  function init() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    try { ctx = new AC(); } catch (e) { return null; }
    master = ctx.createGain(); master.gain.value = 1; master.connect(ctx.destination);
    sfxG = ctx.createGain(); sfxG.connect(master);
    bgmG = ctx.createGain(); bgmG.connect(master);
    var len = ctx.sampleRate * 0.6; noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0); for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    applyVol();
    return ctx;
  }
  function applyVol() {
    if (!ctx) return;
    sfxG.gain.value = O.sfx ? O.vol : 0;
    bgmG.gain.value = O.bgm ? O.vol * O.bgmVol : 0;
  }
  function unlock() {
    if (unlocked) return;
    if (!init()) return;
    if (ctx.state === 'suspended') ctx.resume();
    unlocked = true;
    if (O.bgm) startBgm();
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, unlock, { capture: true, passive: true }); });
  function ok() { return ctx && unlocked && O.sfx && ctx.state === 'running'; }

  function tone(freq, t0, dur, type, vol, to, dest) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest || sfxG); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(t0, dur, vol, f0, f1, q, type) {
    var s = ctx.createBufferSource(); s.buffer = noiseBuf;
    var f = ctx.createBiquadFilter(); f.type = type || 'bandpass'; f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0, t0); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    var g = ctx.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(sfxG); s.start(t0); s.stop(t0 + dur + 0.02);
  }
  var PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31];
  function note(n) { return 523.25 * Math.pow(2, n / 12); }
  var lastTick = 0;
  var SFX = {
    pattern: function (t, id) { var base = { line4: 0, line5: 2, line6: 4, cross: 7, lshape: 5, tshape: 5, box3x3: 9, blob: 7 }[id] || 0; tone(note(base), t, 0.3, 'triangle', 0.14); tone(note(base + 7), t + 0.06, 0.3, 'sine', 0.1); noise(t, 0.18, 0.12, 3000, 800, 1.5); },
    chain: function (t, n) { var k = Math.min(6, (n || 2) - 1) * 2; [0, 4, 7, 12].forEach(function (iv, i) { tone(note(k + iv), t + i * 0.055, 0.45, 'sine', 0.1); tone(note(k + iv + 12), t + i * 0.055 + 0.01, 0.35, 'triangle', 0.04); }); tone(note(k + 24), t + 0.24, 0.6, 'sine', 0.06); },
    click: function (t) { tone(1200, t, 0.05, 'triangle', 0.12, 800); },
    tick: function (t, n) { var now = performance.now(); if (now - lastTick < 35) return; lastTick = now; tone(900 + ((n || 0) % 8) * 40, t, 0.035, 'square', 0.035); },
    combo: function (t, n) { var k = PENTA[Math.min(PENTA.length - 1, (n || 1) - 1)]; tone(note(k), t, 0.22, 'triangle', 0.16); tone(note(k + 12), t + 0.01, 0.18, 'sine', 0.07); },
    hit: function (t, el) {
      if (el === 'fire') { noise(t, 0.28, 0.35, 900, 200, 0.8, 'lowpass'); tone(160, t, 0.2, 'sawtooth', 0.08, 60); }
      else if (el === 'water') { tone(700, t, 0.18, 'sine', 0.18, 180); noise(t, 0.2, 0.15, 2500, 600, 2); }
      else if (el === 'wood') { noise(t, 0.12, 0.3, 1500, 800, 3); tone(300, t, 0.12, 'triangle', 0.12, 200); }
      else if (el === 'light') { tone(1760, t, 0.25, 'sine', 0.12); tone(2637, t + 0.03, 0.2, 'sine', 0.08); noise(t, 0.1, 0.12, 6000, 3000, 2); }
      else { tone(110, t, 0.3, 'sawtooth', 0.12, 55); noise(t, 0.25, 0.2, 400, 150, 1, 'lowpass'); }
    },
    crit: function (t) { tone(1400, t, 0.08, 'square', 0.08); tone(2100, t + 0.05, 0.12, 'square', 0.06); },
    heal: function (t) { [0, 4, 7, 12].forEach(function (k, i) { tone(note(k + 7), t + i * 0.06, 0.3, 'sine', 0.1); }); },
    hurt: function (t) { tone(220, t, 0.22, 'sawtooth', 0.14, 90); noise(t, 0.15, 0.25, 600, 200, 1, 'lowpass'); },
    cutin: function (t) { noise(t, 0.45, 0.35, 300, 5000, 1.5); tone(400, t + 0.1, 0.35, 'triangle', 0.08, 1200); },
    bossWarn: function (t) {
      tone(95, t, 0.55, 'sawtooth', 0.16, 42);
      noise(t, 0.35, 0.28, 1200, 220, 1.2, 'bandpass');
      for (var i = 0; i < 2; i++) {
        tone(520, t + 0.08 + i * 0.26, 0.14, 'sawtooth', 0.11, 380);
        tone(780, t + 0.08 + i * 0.26, 0.12, 'triangle', 0.07, 520);
      }
      tone(140, t + 0.52, 0.45, 'sawtooth', 0.14, 55);
      noise(t + 0.52, 0.4, 0.22, 3200, 500, 1.5);
    },
    alarm: function (t) { for (var i = 0; i < 3; i++) { tone(660, t + i * 0.36, 0.16, 'square', 0.1); tone(440, t + i * 0.36 + 0.17, 0.16, 'square', 0.1); } },
    shield: function (t) { tone(300, t, 0.3, 'triangle', 0.12, 600); tone(900, t + 0.05, 0.25, 'sine', 0.06); },
    crack: function (t) { noise(t, 0.12, 0.5, 3000, 1200, 4); noise(t + 0.09, 0.1, 0.35, 2000, 900, 4); },
    fanfare: function (t, r) {
      var seq = r >= 5 ? [0, 4, 7, 12, 16, 19, 24] : r >= 4 ? [0, 4, 7, 12] : [0, 7];
      seq.forEach(function (k, i) { tone(note(k - 5), t + i * 0.09, 0.4, 'triangle', 0.13); tone(note(k + 7), t + i * 0.09, 0.3, 'sine', 0.05); });
      if (r >= 5) noise(t + 0.5, 0.8, 0.12, 8000, 3000, 1, 'highpass');
    },
    victory: function (t) { [0, 4, 7, 12, 7, 12, 16].forEach(function (k, i) { tone(note(k), t + i * 0.1, 0.32, 'triangle', 0.12); }); },
    defeat: function (t) { [7, 4, 0, -5].forEach(function (k, i) { tone(note(k - 12), t + i * 0.18, 0.4, 'sine', 0.12); }); },
    enrage: function (t) { tone(90, t, 0.8, 'sawtooth', 0.15, 45); noise(t, 0.6, 0.2, 300, 100, 1, 'lowpass'); },
    coin: function (t) { tone(1318, t, 0.08, 'square', 0.06); tone(1760, t + 0.07, 0.15, 'square', 0.06); },
    tap: function (t) { tone(1046.5, t, 0.11, 'sine', 0.08, 1318.5); tone(1568, t + 0.03, 0.14, 'triangle', 0.05); },
    reveal: function (t, r) {
      noise(t, 0.25, 0.25, 1800, 6000, 1.2);
      var seq = r >= 5 ? [0, 4, 7, 12, 16, 19, 24] : r >= 4 ? [0, 4, 7, 12, 16] : [0, 4, 7, 12];
      seq.forEach(function (k, i) { tone(note(k - 3), t + i * 0.065, 0.45, 'triangle', 0.12); tone(note(k + 9), t + i * 0.065, 0.35, 'sine', 0.06); });
    }
  };
  function play(name, arg) {
    if (!ok() || !SFX[name]) return;
    try { SFX[name](ctx.currentTime + 0.005, arg); } catch (e) { }
  }

  // ---- BGM: lookahead step sequencer
  var bgmTimer = null, step = 0, nextT = 0;
  var CH = [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 7]]; // Imaj7 vi IV V
  var ARP = [0, 1, 2, 3, 2, 1, 2, 3];
  function sched() {
    if (!ctx) return;
    var spb = 60 / 104 / 2; // 8th notes
    while (nextT < ctx.currentTime + 0.25) {
      var bar = Math.floor(step / 8) % 4, ch = CH[bar], s = step % 8;
      var root = 261.63 * Math.pow(2, (ch[0] - 12) / 12);
      if (s === 0) { ch.forEach(function (k) { tone(261.63 * Math.pow(2, k / 12), nextT, spb * 7.5, 'triangle', 0.025, null, bgmG); }); tone(root / 2, nextT, spb * 3.5, 'sine', 0.09, null, bgmG); }
      if (s === 4) tone(root / 2, nextT, spb * 3.5, 'sine', 0.07, null, bgmG);
      tone(523.25 * Math.pow(2, ch[ARP[s]] / 12), nextT, spb * 0.9, 'sine', 0.035, null, bgmG);
      if (s % 2 === 1) { var b = ctx.createBufferSource(); b.buffer = noiseBuf; var f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000; var g = ctx.createGain(); g.gain.setValueAtTime(0.03, nextT); g.gain.exponentialRampToValueAtTime(0.0001, nextT + 0.05); b.connect(f); f.connect(g); g.connect(bgmG); b.start(nextT); b.stop(nextT + 0.06); }
      nextT += spb; step++;
    }
  }
  function startBgm() {
    if (!ctx || !unlocked || bgmTimer) return;
    nextT = ctx.currentTime + 0.1; bgmTimer = setInterval(sched, 80);
  }
  function stopBgm() { if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; } }
  function set(k, v) {
    O[k] = v; persist(); applyVol();
    if (k === 'bgm') { if (v) { init(); startBgm(); } else stopBgm(); }
  }
  return { play: play, set: set, get opts() { return O; }, unlock: unlock, get running() { return !!(ctx && ctx.state === 'running'); }, get bgmOn() { return !!bgmTimer; } };
})();
