/* Orb Sirens v3.0 - procedural Web Audio: SFX, three adaptive scores (menu, battle, boss), hall reverb and a master limiter. No audio files. */
window.OSAudio = (function () {
  'use strict';
  var KEY = 'orbSirens.audio.v1';
  var O = { sfx: true, bgm: true, vol: 0.7, bgmVol: 0.45 };
  try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) for (var k in O) if (s[k] !== undefined) O[k] = s[k]; } catch (e) { }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(O)); } catch (e) { } }
  var ctx = null, master = null, sfxG = null, bgmG = null, revS = null, revM = null, dlyS = null, duckG = null, unlocked = false, noiseBuf = null;
  function init() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    try { ctx = new AC(); } catch (e) { return null; }
    var lim = ctx.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 8; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.16; lim.connect(ctx.destination);
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(lim);
    sfxG = ctx.createGain(); sfxG.connect(master);
    duckG = ctx.createGain(); duckG.connect(master);
    bgmG = ctx.createGain(); bgmG.connect(duckG);
    // small hall: decaying stereo noise, shared by effects and music
    var rl = Math.floor(ctx.sampleRate * 1.7), ir = ctx.createBuffer(2, rl, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) { var id = ir.getChannelData(ch), lp = 0; for (var q = 0; q < rl; q++) { var env = Math.pow(1 - q / rl, 3.2); lp += ((Math.random() * 2 - 1) - lp) * (0.55 - 0.4 * q / rl); id[q] = lp * env; } }
    var cv = ctx.createConvolver(); cv.buffer = ir; var wet = ctx.createGain(); wet.gain.value = 0.9; cv.connect(wet); wet.connect(master);
    revS = ctx.createGain(); revS.gain.value = 0.16; sfxG.connect(revS); revS.connect(cv);
    revM = ctx.createGain(); revM.gain.value = 0.3; bgmG.connect(revM); revM.connect(cv);
    dlyS = ctx.createDelay(1); dlyS.delayTime.value = 0.32; var fb = ctx.createGain(); fb.gain.value = 0.34; var dl = ctx.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 2600; dlyS.connect(dl); dl.connect(fb); fb.connect(dlyS); dl.connect(bgmG);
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
  var DUCK = { victory: 1.3, defeat: 1.4, bossWarn: 1.1, cutin: 0.7, reveal: 1.1, fanfare: 1.2, enrage: 0.9 };
  function duck(sec) { var g = duckG.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0.28, t, 0.04); g.setTargetAtTime(1, t + sec, 0.35); }
  function play(name, arg) {
    if (!ok() || !SFX[name]) return;
    try { SFX[name](ctx.currentTime + 0.005, arg); if (DUCK[name]) duck(DUCK[name]); } catch (e) { }
  }

  // ---- BGM: lookahead 16th-note sequencer. Three scores share one key centre (A minor / C) so scene changes land cleanly on a bar.
  // chords are semitones from A; melodies are [16th step, semitones from A4, length in 16ths]
  var SCORES = {
    menu: { bpm: 88, bars: 8, chords: [[-4, 0, 3, 7], [-2, 2, 5, 10], [-5, -2, 2, 7], [0, 3, 7, 10], [-4, 0, 3, 7], [-2, 2, 5, 10], [3, 7, 10, 14], [3, 7, 10, 14]],
      bass: [-4, -2, -5, 0, -4, -2, 3, 3], lead: [[0, 7, 6], [6, 10, 2], [8, 12, 8], [16, 14, 6], [22, 12, 2], [24, 10, 8], [32, 7, 6], [38, 5, 2], [40, 7, 8], [48, 3, 14], [64, 7, 6], [70, 10, 2], [72, 15, 8], [80, 14, 6], [86, 12, 2], [88, 10, 6], [94, 12, 2], [96, 15, 12], [108, 14, 4], [112, 10, 14]],
      arp: 2, kick: '', snare: '', hat: '', pad: 0.030, drive: 0 },
    battle: { bpm: 142, bars: 8, chords: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -2, 2], [0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -1, 2]],
      bass: [0, -4, -2, -5, 0, -4, -2, -5], lead: [[0, 12, 3], [3, 10, 3], [6, 7, 2], [8, 10, 4], [12, 12, 4], [16, 15, 6], [22, 14, 2], [24, 12, 6], [30, 10, 2], [32, 14, 3], [35, 12, 3], [38, 10, 2], [40, 14, 4], [44, 17, 4], [48, 14, 12], [64, 12, 3], [67, 10, 3], [70, 7, 2], [72, 10, 4], [76, 12, 4], [80, 19, 6], [86, 17, 2], [88, 15, 6], [94, 14, 2], [96, 17, 3], [99, 15, 3], [102, 14, 2], [104, 12, 4], [108, 10, 4], [112, 11, 6], [118, 14, 2], [120, 11, 8]],
      arp: 1, kick: 'x...x...x...x.x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.xx', pad: 0.016, drive: 1 },
    boss: { bpm: 156, bars: 8, chords: [[0, 3, 7], [0, 3, 7], [1, 5, 8], [1, 5, 8], [-4, 0, 3], [-2, 2, 5], [-5, -1, 2], [-5, -1, 2]],
      bass: [0, 0, 1, 1, -4, -2, -5, -5], lead: [[0, 7, 6], [6, 8, 2], [8, 7, 4], [12, 3, 4], [16, 0, 12], [32, 8, 6], [38, 10, 2], [40, 8, 4], [44, 5, 4], [48, 1, 12], [64, 12, 4], [68, 10, 4], [72, 8, 4], [76, 7, 4], [80, 10, 6], [86, 12, 2], [88, 14, 8], [96, 11, 6], [102, 14, 2], [104, 17, 8], [112, 20, 4], [116, 19, 4], [120, 17, 4], [124, 14, 4]],
      arp: 1, kick: 'x..x..x.x..x..x.', snare: '....x.......x..x', hat: 'xxxxxxxxxxxxxxxx', pad: 0.022, drive: 2 }
  };
  var mg = 1, bgmTimer = null, step = 0, nextT = 0, scene = 'menu', want = 'menu';
  function hz(n) { return 440 * Math.pow(2, n / 12); }
  function voice(type, f, t, dur, vol, cut, det, send, att) {
    vol *= mg; var o = ctx.createOscillator(), g = ctx.createGain(), fl = ctx.createBiquadFilter(); o.type = type; o.frequency.value = f; o.detune.value = det || 0;
    fl.type = 'lowpass'; fl.frequency.setValueAtTime(cut, t); fl.Q.value = 0.8;
    att = att || 0.006; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.setValueAtTime(vol, t + Math.max(att, dur * 0.55)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(fl); fl.connect(g); g.connect(bgmG); if (send) { var sg = ctx.createGain(); sg.gain.value = send; g.connect(sg); sg.connect(dlyS); }
    o.start(t); o.stop(t + dur + 0.03); return o;
  }
  function hit(t, dur, vol, f, type, q) { vol *= mg; var s = ctx.createBufferSource(); s.buffer = noiseBuf; var fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || 0.7; var g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(fl); fl.connect(g); g.connect(bgmG); s.start(t, Math.random() * 0.2); s.stop(t + dur + 0.02); }
  function kick(t, v) { v *= mg; var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.11); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); o.connect(g); g.connect(bgmG); o.start(t); o.stop(t + 0.22); }
  function playStep(M, n, t, d) {
    mg = M.drive ? 1.6 : 1;
    var s = n % 16, bar = Math.floor(n / 16) % M.bars, ch = M.chords[bar], loop = n % (M.bars * 16), i;
    if (s === 0) ch.forEach(function (k) { [-7, 7].forEach(function (det) { voice('sawtooth', hz(k - 12), t, d * 16.6, M.pad, M.drive ? 900 : 700, det, 0, M.drive ? 0.12 : 0.7); }); });
    if (!M.drive) { if (s === 0 || s === 10) voice('triangle', hz(M.bass[bar] - 24), t, d * (s ? 5 : 9), 0.15, 600, 0); }
    else if (s % 2 === 0 || M.drive === 2 && s % 4 === 3) voice('sawtooth', hz(M.bass[bar] - 36 + (s % 8 === 6 ? 12 : 0)), t, d * 1.7, 0.13, M.drive === 2 ? 620 : 480, 0);
    if (s % M.arp === 0) { i = (n / M.arp) % 8; var seq = [0, 1, 2, 1, 0, 2, 1, 2][i]; voice(M.drive ? 'square' : 'sine', hz(ch[seq % ch.length] + (i > 3 ? 12 : 0) + (M.drive ? 0 : 12)), t, d * (M.drive ? 0.9 : 3.2), M.drive ? 0.016 : 0.045, M.drive ? 1900 : 3200, 0, M.drive ? 0.25 : 0.4); }
    for (i = 0; i < M.lead.length; i++) if (M.lead[i][0] === loop) {
      var L = M.lead[i], len = d * L[2] * 0.96, f = hz(L[1] + (M.drive === 2 ? 0 : 0));
      if (M.drive) { [-6, 6].forEach(function (det) { var o = voice('sawtooth', f, t, len, 0.042, 2700, det, 0.3, 0.012); vib(o, t, len); }); voice('square', f / 2, t, len, 0.018, 1500, 0); }
      else { var o2 = voice('triangle', f, t, len * 1.15, 0.085, 2600, 0, 0.45, 0.03); vib(o2, t, len); voice('sine', f * 2, t, len * 0.7, 0.018, 5000, 0, 0.4); }
    }
    if (M.kick[s] === 'x') kick(t, 0.34);
    if (M.snare[s] === 'x') { hit(t, 0.16, 0.17, 1900, 'bandpass', 0.6); hit(t, 0.07, 0.1, 5200, 'highpass'); }
    if (M.hat[s] === 'x') hit(t, s % 4 === 2 ? 0.08 : 0.03, s % 4 === 2 ? 0.05 : 0.03, 8200, 'highpass');
    if (M.drive && loop === 0) hit(t, 1.1, 0.09, 5200, 'highpass');
  }
  function vib(o, t, len) { if (len < 0.35) return; var l = ctx.createOscillator(), g = ctx.createGain(); l.frequency.value = 5.4; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(9, t + 0.4); l.connect(g); g.connect(o.detune); l.start(t + 0.12); l.stop(t + len); }
  function sched() {
    if (!ctx) return;
    if (nextT < ctx.currentTime - 0.5) nextT = ctx.currentTime + 0.05; // the tab slept: resume instead of replaying the gap
    while (nextT < ctx.currentTime + (document.hidden ? 1.3 : 0.25)) {
      if (want !== scene && step % 8 === 0) { scene = want; step = 0; dlyS.delayTime.setValueAtTime(60 / SCORES[scene].bpm * 0.75, nextT); }
      var M = SCORES[scene], d = 60 / M.bpm / 4;
      playStep(M, step, nextT, d); nextT += d; step++;
    }
  }
  function setScene(s) { if (SCORES[s]) want = s; }
  function startBgm() {
    if (!ctx || !unlocked || bgmTimer) return;
    nextT = ctx.currentTime + 0.1; scene = want; step = 0; bgmTimer = setInterval(sched, 80);
  }
  function stopBgm() { if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; } }
  function set(k, v) {
    O[k] = v; persist(); applyVol();
    if (k === 'bgm') { if (v) { init(); startBgm(); } else stopBgm(); }
  }
  return { play: play, set: set, scene: setScene, get sceneNow() { return want; }, _render: function (c, name, secs) { ctx = null; window.AudioContext = function () { return c; }; init(); var M = SCORES[name], d = 60 / M.bpm / 4; bgmG.gain.value = O.vol * O.bgmVol; for (var i = 0; i * d < secs; i++) playStep(M, i, i * d + 0.02, d); }, get opts() { return O; }, unlock: unlock, get running() { return !!(ctx && ctx.state === 'running'); }, get bgmOn() { return !!bgmTimer; } };
})();
