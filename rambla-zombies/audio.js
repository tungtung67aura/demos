// Sonidos generados con WebAudio: nada de archivos
let ctx = null, master = null, ruidoBuf = null, sfx = null, musBus = null, comp = null, desfase = 0; // desfase: solo para render offline (tráiler)

export function iniciarAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ctx.destination);
    master = ctx.createGain(); master.gain.value = 0.6; master.connect(comp);
    sfx = ctx.createGain(); sfx.gain.value = 1; sfx.connect(master);
    musBus = ctx.createGain(); musBus.gain.value = 0.5; musBus.connect(master);
    ruidoBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    const d = ruidoBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
}

function env(g, t, a, peak, dec) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
}

function ruido({ dur = 0.2, f = 2000, q = 0.7, tipo = 'lowpass', vol = 0.8, a = 0.002, f2 = null, rate = 1, dest = null, delay = 0 }) {
  if (!ctx) return;
  const t = ctx.currentTime + desfase + delay, s = ctx.createBufferSource(); s.buffer = ruidoBuf; s.playbackRate.value = rate;
  const fl = ctx.createBiquadFilter(); fl.type = tipo; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = ctx.createGain(); env(g, t, a, vol, dur);
  s.connect(fl).connect(g).connect(dest || sfx); s.start(t, Math.random() * 0.5); s.stop(t + dur + a + 0.05);
}

function tono({ f = 440, f2 = null, dur = 0.2, tipo = 'sine', vol = 0.4, a = 0.003, delay = 0, dest = null }) {
  if (!ctx) return;
  const t = ctx.currentTime + desfase + delay, o = ctx.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = ctx.createGain(); env(g, t, a, vol, dur);
  o.connect(g).connect(dest || sfx); o.start(t); o.stop(t + dur + a + 0.05);
}

export function volumen(v, musica = 0.5) { if (master) { master.gain.value = v; musBus.gain.value = musica; } }
export const audioListo = () => !!ctx;

// variación chica en cada impacto para que no suene siempre igual
const vr = (x, p = 0.12) => x * (1 + (Math.random() * 2 - 1) * p);
let ultimoCae = 0;
export const sonido = {
  pistola() { ruido({ dur: 0.18, f: 2600, f2: 400, vol: 0.9 }); tono({ f: 160, f2: 60, dur: 0.12, vol: 0.5 }); },
  escopeta() {
    ruido({ dur: 0.45, f: 1400, f2: 120, vol: 1.2, rate: 0.7 }); tono({ f: 90, f2: 30, dur: 0.35, vol: 0.8, tipo: 'triangle' });
    // chak-chak del cargador
    ruido({ dur: 0.05, f: 3000, tipo: 'bandpass', q: 3, vol: 0.5 });
    setTimeout(() => { ruido({ dur: 0.06, f: 1800, tipo: 'bandpass', q: 4, vol: 0.6 }); setTimeout(() => ruido({ dur: 0.07, f: 2500, tipo: 'bandpass', q: 4, vol: 0.6 }), 110); }, 330);
  },
  metralleta() { ruido({ dur: 0.08, f: 3200, f2: 700, vol: 0.7 }); tono({ f: 200, f2: 80, dur: 0.06, vol: 0.3, tipo: 'square' }); },
  revolver() { ruido({ dur: 0.34, f: 3000, f2: 260, vol: 1.0 }); tono({ f: 120, f2: 45, dur: 0.24, vol: 0.65 }); },
  rifle() { ruido({ dur: 0.6, f: 3500, f2: 150, vol: 1.1 }); tono({ f: 140, f2: 35, dur: 0.4, vol: 0.7, tipo: 'sawtooth' }); },
  vacio() { tono({ f: 1800, dur: 0.03, vol: 0.2, tipo: 'square' }); },
  recarga() { ruido({ dur: 0.05, f: 2200, tipo: 'bandpass', q: 5, vol: 0.5 }); setTimeout(() => ruido({ dur: 0.06, f: 1400, tipo: 'bandpass', q: 5, vol: 0.6 }), 260); },
  facon() { ruido({ dur: 0.12, f: vr(6000, 0.15), f2: 2000, tipo: 'highpass', vol: 0.45 }); ruido({ dur: 0.08, f: vr(700, 0.2), vol: 0.6 }); },
  llave() { const k = vr(1, 0.08); [520, 1310, 2280].forEach((f, i) => tono({ f: f * k, dur: 0.35 - i * 0.08, vol: 0.22 / (i + 1) + 0.05 })); ruido({ dur: 0.06, f: 900, vol: 0.7 }); tono({ f: 130, f2: 55, dur: 0.1, vol: 0.5 }); },
  hockey() { ruido({ dur: 0.08, f: vr(1500, 0.2), tipo: 'bandpass', q: 2, vol: 0.8 }); tono({ f: vr(240), f2: 90, dur: 0.09, vol: 0.45, tipo: 'triangle' }); ruido({ dur: 0.1, f: 500, vol: 0.6 }); },
  cadena() { for (let i = 0; i < 4; i++) ruido({ dur: 0.04, f: vr(4200, 0.3), tipo: 'bandpass', q: 6, vol: 0.35, delay: i * 0.025 }); ruido({ dur: 0.1, f: 600, vol: 0.7 }); },
  pala() { [180, 455, 890, 1420].forEach((f, i) => tono({ f: vr(f, 0.04), dur: 0.7 - i * 0.12, vol: 0.3 / (i + 1) + 0.08 })); ruido({ dur: 0.06, f: 2500, vol: 0.5 }); tono({ f: 90, f2: 40, dur: 0.14, vol: 0.6 }); },
  hacha() { ruido({ dur: 0.1, f: vr(3500, 0.2), f2: 800, tipo: 'highpass', vol: 0.5 }); tono({ f: vr(110), f2: 45, dur: 0.16, vol: 0.75, tipo: 'triangle' }); ruido({ dur: 0.14, f: 420, vol: 0.85 }); },
  remo() { ruido({ dur: 0.14, f: vr(380, 0.2), vol: 0.9, rate: 0.8 }); tono({ f: vr(150), f2: 60, dur: 0.13, vol: 0.6, tipo: 'triangle' }); },
  motosierra() { tono({ f: vr(92, 0.05), dur: 0.11, vol: 0.16, tipo: 'sawtooth' }); tono({ f: vr(184, 0.05), dur: 0.11, vol: 0.08, tipo: 'square' }); ruido({ dur: 0.1, f: 2200, tipo: 'bandpass', q: 1.2, vol: 0.25 }); },
  vidrio() { for (let i = 0; i < 5; i++) tono({ f: vr(2400 + i * 900, 0.2), dur: 0.12 + Math.random() * 0.1, vol: 0.12, tipo: 'triangle', delay: i * 0.012 }); ruido({ dur: 0.18, f: 5000, tipo: 'highpass', vol: 0.5 }); },
  mecha() { ruido({ dur: 0.35, f: 6500, tipo: 'highpass', vol: 0.18 }); },
  petardo() { ruido({ dur: 0.09, f: vr(2600, 0.3), f2: 300, vol: vr(1.0, 0.2) }); tono({ f: vr(220), f2: 50, dur: 0.07, vol: 0.4, tipo: 'square' }); },
  motoIdle() { tono({ f: vr(46, 0.06), dur: 0.16, vol: 0.07, tipo: 'sawtooth' }); ruido({ dur: 0.08, f: 600, vol: 0.05 }); },
  swingPesado() { ruido({ dur: 0.32, f: 250, f2: 1800, tipo: 'bandpass', q: 1.2, vol: 0.75, a: 0.03 }); tono({ f: 70, f2: 40, dur: 0.25, vol: 0.3 }); },
  cargaLista() { tono({ f: 880, dur: 0.07, vol: 0.18 }); tono({ f: 1320, dur: 0.1, vol: 0.15, delay: 0.06 }); },
  apuntar() { ruido({ dur: 0.05, f: 1800, tipo: 'bandpass', q: 3, vol: 0.22 }); },
  dialogo() { tono({ f: vr(620, 0.1), dur: 0.03, vol: 0.05, tipo: 'square' }); },
  objetivo() { tono({ f: 660, dur: 0.12, vol: 0.2 }); tono({ f: 990, dur: 0.18, vol: 0.18, delay: 0.1 }); tono({ f: 1320, dur: 0.3, vol: 0.14, delay: 0.2 }); },
  swing() { ruido({ dur: 0.22, f: 400, f2: 2200, tipo: 'bandpass', q: 1.5, vol: 0.5, a: 0.05 }); },
  golpe() { ruido({ dur: vr(0.12), f: vr(600, 0.2), vol: 0.9, rate: vr(1, 0.15) }); tono({ f: vr(120), f2: 50, dur: 0.1, vol: 0.6 }); },
  corte() { ruido({ dur: 0.15, f: vr(5000, 0.2), f2: 1500, tipo: 'highpass', vol: 0.5 }); ruido({ dur: 0.1, f: vr(500, 0.2), vol: 0.7, rate: vr(1, 0.15) }); },
  termo() { // ¡toc! hueco de termo
    const k = vr(1, 0.06); tono({ f: 820 * k, f2: 700 * k, dur: 0.18, vol: 0.5 }); tono({ f: 1960 * k, dur: 0.12, vol: 0.2 }); ruido({ dur: 0.05, f: 1200, vol: 0.4 });
  },
  sarten() { // ¡BONG!
    [310, 742, 1225, 1810].forEach((f, i) => tono({ f, dur: 1.1 - i * 0.2, vol: 0.35 / (i + 1) + 0.1, tipo: 'sine' }));
    ruido({ dur: 0.05, f: 3000, vol: 0.5 });
  },
  carne() { ruido({ dur: vr(0.1, 0.25), f: vr(700, 0.25), f2: vr(200, 0.2), vol: vr(0.6, 0.15), rate: vr(1, 0.2) }); },
  cabeza() { ruido({ dur: 0.2, f: vr(900, 0.2), f2: 150, vol: 0.9, rate: vr(0.6, 0.15) }); tono({ f: vr(70), dur: 0.15, vol: 0.5 }); },
  crujido() { ruido({ dur: 0.07, f: vr(2600, 0.2), tipo: 'bandpass', q: 3, vol: 0.55 }); ruido({ dur: 0.05, f: vr(1500, 0.2), tipo: 'bandpass', q: 4, vol: 0.4, delay: 0.03 }); },
  madera() { ruido({ dur: 0.09, f: vr(1100, 0.2), tipo: 'bandpass', q: 2.5, vol: 0.5 }); tono({ f: vr(260, 0.15), f2: 180, dur: 0.08, vol: 0.18, tipo: 'triangle' }); },
  piedra() { ruido({ dur: 0.06, f: vr(3200, 0.25), tipo: 'bandpass', q: 1.5, vol: 0.3 }); },
  // cuerpo que cae al piso (con tope: si caen muchos juntos suena uno)
  cae(pesado, fuerza = 1) {
    if (!ctx) return; const t = ctx.currentTime + desfase; if (t - ultimoCae < (pesado ? 0 : 0.07)) return; ultimoCae = t;
    const v = Math.min(1, 0.35 + fuerza * 0.08);
    if (pesado) { tono({ f: 48, f2: 20, dur: 0.9, vol: 1.2 }); ruido({ dur: 0.8, f: 260, f2: 50, vol: 1.1, rate: 0.35 }); }
    else { ruido({ dur: vr(0.16), f: vr(320, 0.2), f2: 90, vol: 0.7 * v, rate: vr(0.6, 0.2) }); tono({ f: vr(75, 0.2), f2: 40, dur: 0.12, vol: 0.4 * v }); }
  },
  chapoteo() { ruido({ dur: vr(0.14), f: vr(1100, 0.3), f2: 300, vol: 0.35, rate: vr(0.8, 0.2) }); },
  gemido(grave = 1) {
    if (!ctx) return;
    const t = ctx.currentTime + desfase, d = 0.8 + Math.random() * 0.6;
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    const f0 = (80 + Math.random() * 40) * grave;
    o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * 1.3, t + d * 0.4); o.frequency.linearRampToValueAtTime(f0 * 0.7, t + d);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 6 + Math.random() * 4;
    const lg = ctx.createGain(); lg.gain.value = 8; lfo.connect(lg).connect(o.frequency);
    const fl = ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = 500 + Math.random() * 300; fl.Q.value = 2;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.25, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(fl).connect(g).connect(sfx); o.start(t); lfo.start(t); o.stop(t + d + 0.05); lfo.stop(t + d + 0.05);
  },
  dolor() { tono({ f: 220, f2: 90, dur: 0.25, vol: 0.5, tipo: 'triangle' }); ruido({ dur: 0.15, f: 400, vol: 0.5 }); },
  agarrar() { tono({ f: 660, dur: 0.08, vol: 0.3, tipo: 'square' }); tono({ f: 990, dur: 0.12, vol: 0.3, tipo: 'square', delay: 0.08 }); },
  oleada() { [220, 277, 330, 440].forEach((f, i) => tono({ f, dur: 0.5, vol: 0.2, tipo: 'sawtooth', delay: i * 0.12 })); },
  sirena(vol = 0.08) { for (let i = 0; i < 3; i++) { tono({ f: 620, f2: 940, dur: 0.9, vol, tipo: 'triangle', delay: i * 1.8 }); tono({ f: 940, f2: 620, dur: 0.9, vol, tipo: 'triangle', delay: i * 1.8 + 0.9 }); } },
  radio() { ruido({ dur: 0.35, f: 2400, tipo: 'bandpass', q: 1.5, vol: 0.18 }); tono({ f: 1250, dur: 0.06, vol: 0.05, tipo: 'square', delay: 0.3 }); },
  estatica() { ruido({ dur: 1.4, f: 3000, tipo: 'bandpass', q: 0.8, vol: 0.22 }); },
  perro(vol = 0.06) { const k = vr(1, 0.15); for (let i = 0; i < 2 + (Math.random() * 2 | 0); i++) { tono({ f: 520 * k, f2: 300 * k, dur: 0.13, vol, tipo: 'sawtooth', delay: i * 0.32 }); ruido({ dur: 0.1, f: 900, tipo: 'bandpass', q: 2, vol: vol * 1.5, delay: i * 0.32 }); } },
  gemido(vol = 0.07) { const f = vr(150, 0.2); tono({ f, f2: f * 0.7, dur: 1.3, vol, tipo: 'sawtooth', a: 0.25 }); tono({ f: f * 1.5, f2: f, dur: 1.1, vol: vol * 0.5, tipo: 'triangle', a: 0.3 }); },
  campanita() { tono({ f: 1568, dur: 0.5, vol: 0.09 }); tono({ f: 2093, dur: 0.6, vol: 0.07, delay: 0.12 }); },
  despertar() { tono({ f: 80, f2: 50, dur: 1.2, vol: 0.25, tipo: 'sine' }); ruido({ dur: 0.8, f: 300, vol: 0.2, delay: 0.1 }); },
  viento(on) {
    if (!ctx) return;
    if (on && !this._v) { const s = ctx.createBufferSource(); s.buffer = ruidoBuf; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 380; f.Q.value = 0.6;
      const g = ctx.createGain(); g.gain.value = 0.05; const lfo = ctx.createOscillator(); lfo.frequency.value = 0.13; const lg = ctx.createGain(); lg.gain.value = 0.03; lfo.connect(lg).connect(g.gain);
      const lf2 = ctx.createOscillator(); lf2.frequency.value = 0.07; const l2 = ctx.createGain(); l2.gain.value = 160; lf2.connect(l2).connect(f.frequency);
      s.connect(f).connect(g).connect(sfx); s.start(); lfo.start(); lf2.start(); this._v = [s, lfo, lf2, g]; }
    else if (!on && this._v) { for (const n of this._v.slice(0, 3)) try { n.stop(); } catch (e) { } this._v = null; }
  },
  // v14 · la Yumbo: un motor de dos tiempos (dos osciladores + filtro) que sigue las vueltas; el choque y el arranque
  motor(on, rpm = 0, carga = 0) {
    if (!ctx) return;
    if (on && !this._m) {
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), w = ctx.createWaveShaper();
      o1.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.Q.value = 3; g.gain.value = 0.0001;
      const c = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; c[i] = Math.tanh(x * 2.2); } w.curve = c;
      const g2 = ctx.createGain(); g2.gain.value = 0.5; o1.connect(w); o2.connect(g2).connect(w); w.connect(f).connect(g).connect(sfx); o1.start(); o2.start(); this._m = { o1, o2, f, g };
    }
    if (!this._m) return;
    const t = ctx.currentTime, M = this._m;
    if (!on) { M.g.gain.setTargetAtTime(0.0001, t, 0.08); const m = M; this._m = null; setTimeout(() => { try { m.o1.stop(); m.o2.stop(); } catch (e) { } }, 400); return; }
    const fr = 34 + rpm * 120; M.o1.frequency.setTargetAtTime(fr, t, 0.05); M.o2.frequency.setTargetAtTime(fr * 0.5 + 1.3, t, 0.05);
    M.f.frequency.setTargetAtTime(380 + rpm * 1400 + carga * 600, t, 0.06); M.g.gain.setTargetAtTime(0.035 + carga * 0.05 + rpm * 0.03, t, 0.06);
  },
  arranque() { for (let i = 0; i < 3; i++) { tono({ f: 45 + i * 12, f2: 70 + i * 20, dur: 0.12, vol: 0.18, tipo: 'sawtooth', delay: i * 0.13 }); ruido({ dur: 0.1, f: 500, vol: 0.12, delay: i * 0.13 }); } },
  choqueMoto(k = 1) { ruido({ dur: 0.35, f: 2400, f2: 200, vol: 0.5 * k, q: 0.6 }); tono({ f: 90, f2: 40, dur: 0.3, vol: 0.4 * k, tipo: 'sine' }); ruido({ dur: 0.5, f: 5200, tipo: 'highpass', vol: 0.12 * k, delay: 0.05 }); },
  bocina() { tono({ f: 410, dur: 0.35, vol: 0.12, tipo: 'square' }); tono({ f: 520, dur: 0.35, vol: 0.09, tipo: 'square' }); },
  noche() { [110, 92, 73].forEach((f, i) => tono({ f, dur: 0.7, vol: 0.16, tipo: 'sine', delay: i * 0.18 })); ruido({ dur: 0.5, f: 180, vol: 0.18, delay: 0.05 }); },
  amanecer() { [330, 392, 523].forEach((f, i) => tono({ f, dur: 0.45, vol: 0.12, tipo: 'sine', delay: i * 0.14 })); },
  explosion() {
    ruido({ dur: 1.1, f: 900, f2: 60, vol: 1.4, rate: 0.5 }); tono({ f: 70, f2: 25, dur: 0.8, vol: 1, tipo: 'sine' });
    ruido({ dur: 0.3, f: 3000, f2: 500, vol: 0.6 });
  },
  mecha() { tono({ f: 1400, dur: 0.05, vol: 0.18, tipo: 'square' }); },
  portazo() { ruido({ dur: 0.5, f: 600, f2: 120, vol: 1.0 }); tono({ f: 70, f2: 40, dur: 0.5, vol: 0.7, tipo: 'triangle' }); ruido({ dur: 0.2, f: 2500, tipo: 'bandpass', q: 4, vol: 0.4 }); },
  zap() { tono({ f: 1800, f2: 300, dur: 0.18, vol: 0.3, tipo: 'square' }); ruido({ dur: 0.15, f: 4000, tipo: 'bandpass', q: 2, vol: 0.35 }); },
  grito() { tono({ f: 650, f2: 1500, dur: 0.9, vol: 0.45, tipo: 'sawtooth' }); tono({ f: 990, f2: 1900, dur: 0.8, vol: 0.25, tipo: 'square' }); ruido({ dur: 0.9, f: 1800, f2: 3200, tipo: 'bandpass', q: 2, vol: 0.5 }); },
  escupe() { ruido({ dur: 0.25, f: 700, f2: 2400, tipo: 'bandpass', q: 3, vol: 0.6 }); tono({ f: 300, f2: 150, dur: 0.2, vol: 0.2, tipo: 'sawtooth' }); },
  salpica() { ruido({ dur: 0.3, f: 1500, f2: 300, vol: 0.5, rate: 0.8 }); },
  rebote() { tono({ f: 2400 + Math.random() * 1500, f2: 900, dur: 0.15, vol: 0.12, tipo: 'triangle' }); ruido({ dur: 0.04, f: 4000, tipo: 'highpass', vol: 0.3 }); },
  chapa() { ruido({ dur: 0.12, f: vr(2500, 0.2), tipo: 'bandpass', q: 2, vol: 0.4 }); tono({ f: 420 + Math.random() * 200, dur: 0.2, vol: 0.1, tipo: 'square' }); },
  rugido(grave = 1) {
    if (!ctx) return;
    const t = ctx.currentTime + desfase, d = 1.6;
    for (let k = 0; k < 3; k++) {
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      const f0 = (55 + k * 13) * grave; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * 1.5, t + 0.4); o.frequency.exponentialRampToValueAtTime(f0 * 0.6, t + d);
      const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 600; fl.Q.value = 4;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.35, t + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(fl).connect(g).connect(sfx); o.start(t); o.stop(t + d + 0.05);
    }
    ruido({ dur: 1.4, f: 500, vol: 0.5, rate: 0.4 });
  },
  // v8: jefes y armas nuevas
  tambor(fuerte = 1) { tono({ f: 92, f2: 48, dur: 0.35, vol: 0.9 * fuerte }); ruido({ dur: 0.09, f: 1800, f2: 600, tipo: 'bandpass', q: 1.2, vol: 0.55 * fuerte }); },
  repique() { [0, 0.07, 0.14].forEach(d => ruido({ dur: 0.05, f: 2600, tipo: 'bandpass', q: 3, vol: 0.35, delay: d })); },
  latigo() { ruido({ dur: 0.25, f: 600, f2: 4200, tipo: 'bandpass', q: 2, vol: 0.5, a: 0.02 }); },
  engancha() { tono({ f: 900, f2: 300, dur: 0.15, vol: 0.3, tipo: 'square' }); ruido({ dur: 0.1, f: 3000, tipo: 'highpass', vol: 0.4 }); },
  bengala() { ruido({ dur: 0.9, f: 3000, f2: 1200, tipo: 'bandpass', q: 0.8, vol: 0.35 }); tono({ f: 300, f2: 120, dur: 0.15, vol: 0.3 }); },
  fuego() { ruido({ dur: 0.4, f: 900, f2: 400, tipo: 'bandpass', q: 0.7, vol: 0.25 }); },
  helicoptero() { for (let i = 0; i < 30; i++) setTimeout(() => ruido({ dur: 0.07, f: 160 + Math.random() * 30, tipo: 'lowpass', vol: 0.03 + 0.22 * Math.sin(Math.PI * i / 30) }), i * 105); }, // v12: pasa un helicóptero (rotor que viene y se va)
  pito() { tono({ f: 1900, f2: 2100, dur: 0.35, vol: 0.25, tipo: 'square' }); tono({ f: 2100, dur: 0.25, vol: 0.22, tipo: 'square', delay: 0.4 }); },
  murga() { [523, 659, 784, 659, 523].forEach((f, i) => tono({ f, dur: 0.22, vol: 0.18, tipo: 'sawtooth', delay: i * 0.16 })); },
  ladrido() { [0, 0.16].forEach(d => { tono({ f: 520, f2: 300, dur: 0.09, vol: 0.32, tipo: 'sawtooth', delay: d }); ruido({ dur: 0.07, f: 1200, tipo: 'bandpass', q: 1.5, vol: 0.3, delay: d }); }); },
  mordida() { ruido({ dur: 0.06, f: 900, tipo: 'bandpass', q: 2, vol: 0.5 }); tono({ f: 180, f2: 90, dur: 0.12, vol: 0.35, tipo: 'square' }); },
  trueno() { ruido({ dur: 2.4, f: 380, f2: 50, vol: 1.1, rate: 0.45 }); tono({ f: 55, f2: 30, dur: 1.6, vol: 0.5, tipo: 'triangle' }); }, // v9.1
  lluvia() { ruido({ dur: 1.3, f: 2600, tipo: 'bandpass', q: 0.35, vol: 0.09, a: 0.3 }); },
  apagon() { tono({ f: 240, f2: 40, dur: 0.7, vol: 0.25, tipo: 'sawtooth' }); ruido({ dur: 0.08, f: 3000, vol: 0.5 }); },
  bombo() { tono({ f: 70, f2: 40, dur: 0.4, vol: 0.9 }); ruido({ dur: 0.12, f: 400, vol: 0.4 }); },
  tubo() { ruido({ dur: 0.35, f: 400, f2: 120, vol: 0.9, rate: 0.6 }); tono({ f: 90, f2: 40, dur: 0.3, vol: 0.6 }); },
  gomera() { ruido({ dur: 0.08, f: 1500, f2: 3000, tipo: 'bandpass', q: 3, vol: 0.3 }); tono({ f: 500, f2: 900, dur: 0.06, vol: 0.15, tipo: 'triangle' }); },
  fal() { ruido({ dur: 0.4, f: 3300, f2: 220, vol: 1.05 }); tono({ f: 130, f2: 40, dur: 0.28, vol: 0.7 }); },
  recortada() { ruido({ dur: 0.55, f: 2200, f2: 120, vol: 1.2 }); tono({ f: 80, f2: 30, dur: 0.4, vol: 0.9 }); },
  pisoton() { tono({ f: 55, f2: 22, dur: 0.7, vol: 1.1 }); ruido({ dur: 0.6, f: 300, f2: 60, vol: 1, rate: 0.4 }); },
  carga() { ruido({ dur: 0.5, f: 200, f2: 800, vol: 0.6, rate: 0.5 }); },
  tiraPiedra() { ruido({ dur: 0.4, f: 300, f2: 1200, tipo: 'bandpass', q: 1, vol: 0.5, a: 0.1 }); },
  plata() { tono({ f: 1320, dur: 0.06, vol: 0.12, tipo: 'square' }); tono({ f: 1760, dur: 0.08, vol: 0.1, tipo: 'square', delay: 0.05 }); },
  comprar() { [523, 659, 784, 1046].forEach((f, i) => tono({ f, dur: 0.12, vol: 0.18, tipo: 'triangle', delay: i * 0.05 })); ruido({ dur: 0.1, f: 6000, tipo: 'highpass', vol: 0.2, delay: 0.2 }); },
  noPlata() { tono({ f: 200, dur: 0.15, vol: 0.25, tipo: 'square' }); tono({ f: 150, dur: 0.2, vol: 0.25, tipo: 'square', delay: 0.12 }); },
  foco() { tono({ f: 1400, dur: 0.018, vol: 0.05, tipo: 'sine' }); },
  clic() { tono({ f: 900, dur: 0.03, vol: 0.12, tipo: 'triangle' }); },
  logro() { [659, 784, 988, 1318].forEach((f, i) => tono({ f, dur: 0.25, vol: 0.15, tipo: 'sine', delay: i * 0.09 })); },
  armadura() { ruido({ dur: 0.08, f: 3500, tipo: 'bandpass', q: 6, vol: 0.4 }); tono({ f: 700, dur: 0.1, vol: 0.12, tipo: 'square' }); },
  jefe() { [110, 104, 98, 82].forEach((f, i) => tono({ f, dur: 0.9, vol: 0.3, tipo: 'sawtooth', delay: i * 0.35 })); tono({ f: 41, dur: 2.5, vol: 0.5, tipo: 'sine' }); },
  victoria() { [392, 523, 659, 784, 1046].forEach((f, i) => { tono({ f, dur: 0.8, vol: 0.18, tipo: 'triangle', delay: i * 0.18 }); tono({ f: f / 2, dur: 0.8, vol: 0.12, tipo: 'sine', delay: i * 0.18 }); }); },
  fuegoArtificial() { ruido({ dur: 0.5, f: 1800, f2: 200, vol: 0.25, delay: 0.05 }); ruido({ dur: 0.9, f: 6000, tipo: 'highpass', vol: 0.08, delay: 0.15 }); },
  muerte() { [300, 240, 180, 110].forEach((f, i) => tono({ f, f2: f * 0.8, dur: 0.5, vol: 0.3, tipo: 'sawtooth', delay: i * 0.25 })); }
};

// ---------- Música procedural ----------
// Pad oscuro en La menor + pulso tipo latido + arpegio que aparece con la tensión. Con jefe, tambores graves.
// Se agenda con un reloj de lookahead para que no dependa de los FPS.
const ESCALA = [0, 3, 5, 7, 10, 12, 15]; // menor pentatónica sobre La
let mus = null;
export const musica = {
  iniciar() {
    if (!ctx || mus) return;
    const pad = ctx.createGain(); pad.gain.value = 0; pad.connect(musBus);
    const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 500; fl.Q.value = 2; fl.connect(pad);
    const oscs = [55, 55 * 1.006, 82.4, 110 * 0.997].map((f, i) => { const o = ctx.createOscillator(); o.type = i < 2 ? 'sawtooth' : 'triangle'; o.frequency.value = f; o.connect(fl); o.start(); return o; });
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = ctx.createGain(); lg.gain.value = 260; lfo.connect(lg).connect(fl.frequency); lfo.start();
    mus = { pad, fl, oscs, tension: 0, jefe: false, menu: true, paso: 0, prox: ctx.currentTime + 0.1, timer: null, pausa: false };
    mus.timer = setInterval(agendar, 50);
  },
  set(tension, jefe, menu) { if (!mus) return; mus.tension = tension; mus.jefe = jefe; mus.menu = menu; },
  pausa(v) { if (mus) mus.pausa = v; }
};
function nota(f, t, dur, vol, tipo = 'triangle', cutoff = 2000) {
  const o = ctx.createOscillator(); o.type = tipo; o.frequency.value = f;
  const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cutoff;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(fl).connect(g).connect(musBus); o.start(t); o.stop(t + dur + 0.05);
}
function bombo(t, vol, f0 = 90) {
  const o = ctx.createOscillator(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(35, t + 0.25);
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
  o.connect(g).connect(musBus); o.start(t); o.stop(t + 0.4);
}
function agendar() {
  if (!mus || !ctx) return;
  const ahora = ctx.currentTime + desfase, tens = mus.pausa ? 0 : mus.tension;
  const objetivo = mus.pausa ? 0.03 : mus.menu ? 0.09 : 0.06 + tens * 0.05;
  mus.pad.gain.setTargetAtTime(objetivo, ahora, 0.8);
  const bpm = mus.menu ? 70 : 78 + tens * 40 + (mus.jefe ? 14 : 0), corchea = 60 / bpm / 2;
  while (mus.prox < ahora + 0.2) {
    const t = mus.prox, p = mus.paso++;
    if (!mus.pausa) {
      // latido: pum-pum cada negra doble
      if (p % 8 === 0 || p % 8 === 1 && tens > 0.15) bombo(t, mus.menu ? 0.18 : 0.22 + tens * 0.2);
      if (mus.jefe && p % 2 === 0) bombo(t, 0.22, 60);
      if (mus.jefe && p % 4 === 3) ruidoMus(t, 0.12);
      // arpegio: aparece con la tensión
      if (!mus.menu && tens > 0.2 && (p % 2 === 0 || tens > 0.6)) {
        const grado = ESCALA[(p * 3 + (p >> 3)) % ESCALA.length] + (p % 16 >= 8 ? 0 : -2);
        nota(220 * Math.pow(2, grado / 12), t, corchea * 1.8, 0.04 + tens * 0.03, 'square', 900 + tens * 1600);
      }
      if (mus.menu && p % 16 === 0) nota(440 * Math.pow(2, ESCALA[(p >> 4) % 5] / 12), t, 2.5, 0.035, 'sine');
      // campana lejana cada tanto
      if (p % 64 === 32) nota(880 * Math.pow(2, ESCALA[(p >> 6) % 4] / 12), t, 3, 0.03, 'sine');
    }
    mus.prox += corchea;
  }
}
function ruidoMus(t, vol) {
  const s = ctx.createBufferSource(); s.buffer = ruidoBuf; const fl = ctx.createBiquadFilter(); fl.type = 'highpass'; fl.frequency.value = 5000;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
  s.connect(fl).connect(g).connect(musBus); s.start(t, Math.random()); s.stop(t + 0.1);
}

// v8: render offline con el mismo sintetizador (lo usa la herramienta del tráiler; el juego no lo llama)
export const audioOffline = {
  usar(oc) {
    if (mus && mus.timer) clearInterval(mus.timer); mus = null; ctx = oc; desfase = 0;
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ctx.destination);
    master = ctx.createGain(); master.gain.value = 0.6; master.connect(comp);
    sfx = ctx.createGain(); sfx.gain.value = 1; sfx.connect(master);
    musBus = ctx.createGain(); musBus.gain.value = 0.5; musBus.connect(master);
    ruidoBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate); const d = ruidoBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    musica.iniciar(); clearInterval(mus.timer); mus.timer = null;
  },
  en(t) { desfase = t; },
  musica(t, tension, jefe, menu) { desfase = t; if (mus) { mus.tension = tension; mus.jefe = jefe; mus.menu = menu; agendar(); } },
  volMusica(v) { if (musBus) musBus.gain.setValueAtTime(v, desfase); }
};

// ---------- v12: armas con capas (chasquido + cuerpo + golpe grave + cola con reverb), mecanismos por arma y rueda ----------
let revIn = null, uiBus = null, filtroSfx = null;
function buses() { // se arman la primera vez que hacen falta (después de iniciarAudio)
  if (!ctx || revIn) return !!ctx;
  const n = ctx.sampleRate * 1.6 | 0, ir = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) { const t = i / n; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 3.2) * (i < 200 ? i / 200 : 1); } }
  const conv = ctx.createConvolver(); conv.buffer = ir;
  revIn = ctx.createGain(); revIn.gain.value = 0.32; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
  revIn.connect(lp).connect(conv).connect(sfx);
  // los efectos pasan por un filtro que se cierra cuando la rueda está abierta (todo suena "lejos" menos la rueda)
  filtroSfx = ctx.createBiquadFilter(); filtroSfx.type = 'lowpass'; filtroSfx.frequency.value = 20000; sfx.disconnect(); sfx.connect(filtroSfx).connect(master);
  uiBus = ctx.createGain(); uiBus.gain.value = 0.9; uiBus.connect(master);
  return true;
}
function tiro({ k = 1, crack = 0.6, cf = 5200, cuerpo = 0.9, bf = 2600, bf2 = 260, bdur = 0.22, grave = 0.6, gf = 130, gf2 = 40, gdur = 0.18, cola = 0.5, cdur = 0.7, cf2 = 180 }) {
  if (!buses()) return;
  ruido({ dur: 0.025, f: vr(cf, 0.08) * k, tipo: 'highpass', vol: crack, a: 0.001 });
  ruido({ dur: vr(bdur, 0.08), f: vr(bf, 0.08) * k, f2: bf2, vol: cuerpo, rate: vr(1, 0.1) });
  tono({ f: vr(gf, 0.05) * k, f2: gf2, dur: gdur, vol: grave, a: 0.002 });
  if (cola > 0) ruido({ dur: cdur, f: 1100 * k, f2: cf2, vol: cola * 0.5, a: 0.01, rate: 0.6, dest: revIn });
}
function clic(f, vol = 0.5, delay = 0, dur = 0.03, q = 6) { ruido({ dur, f: vr(f, 0.06), tipo: 'bandpass', q, vol, delay, a: 0.001 }); }
function anillo(f, vol = 0.08, delay = 0, dur = 0.09) { tono({ f: vr(f, 0.03), dur, vol, tipo: 'triangle', delay }); }
function roce(f1, f2, dur, vol = 0.25, delay = 0) { ruido({ dur, f: f1, f2, tipo: 'bandpass', q: 2.5, vol, delay, a: dur * 0.3 }); }
function tela(vol = 0.12, delay = 0) { ruido({ dur: 0.22, f: 700, f2: 1500, tipo: 'bandpass', q: 0.9, vol, delay, a: 0.06 }); }
function vainas(n = 1, grande = false) { // vainas que caen y rebotan
  for (let i = 0; i < n; i++) { const d = 0.25 + Math.random() * 0.25 + i * 0.05; [0, 0.09, 0.15].forEach((r, j) => anillo((grande ? 2600 : 4200) * vr(1, 0.08) * (1 - j * 0.05), 0.05 / (j + 1), d + r, 0.06)); }
}
const TONO_ARMA = { pistola: 1.15, revolver: 1, metralleta: 1.05, fal: 0.85, escopeta: 0.8, recortada: 0.85, rifle: 0.9, bengalera: 0.7, gomera: 1, lanzagarrafas: 0.6 };
Object.assign(sonido, {
  pistola() { tiro({ k: 1.05, crack: 0.55, cuerpo: 0.85, bdur: 0.16, grave: 0.45, gf: 170, cola: 0.45, cdur: 0.55 }); clic(2600, 0.25, 0.03); },
  revolver() { tiro({ k: 0.95, crack: 0.8, cuerpo: 1.05, bdur: 0.3, grave: 0.7, gf: 120, gf2: 38, gdur: 0.24, cola: 0.7, cdur: 0.9 }); },
  metralleta() { tiro({ k: 1.1, crack: 0.4, cuerpo: 0.65, bdur: 0.09, grave: 0.3, gf: 200, gf2: 70, gdur: 0.07, cola: 0.25, cdur: 0.35 }); clic(3200, 0.18, 0.02); },
  fal() { tiro({ k: 0.9, crack: 0.85, cf: 4600, cuerpo: 1.05, bf: 3000, bdur: 0.32, grave: 0.75, gf: 120, gf2: 36, gdur: 0.26, cola: 0.85, cdur: 1.1 }); clic(1900, 0.22, 0.04); },
  escopeta() { tiro({ k: 0.75, crack: 0.6, cf: 3800, cuerpo: 1.25, bf: 1500, bf2: 110, bdur: 0.42, grave: 0.9, gf: 90, gf2: 28, gdur: 0.34, cola: 0.9, cdur: 1.2 }); },
  recortada() { tiro({ k: 0.72, crack: 0.75, cf: 3600, cuerpo: 1.35, bf: 1300, bf2: 100, bdur: 0.5, grave: 1.0, gf: 80, gf2: 26, gdur: 0.4, cola: 1.0, cdur: 1.3 }); },
  rifle() { tiro({ k: 0.9, crack: 1.0, cf: 5600, cuerpo: 1.1, bf: 3400, bf2: 160, bdur: 0.4, grave: 0.8, gf: 130, gf2: 32, gdur: 0.36, cola: 1.0, cdur: 1.5, cf2: 120 }); },
  bengala() { tiro({ k: 0.6, crack: 0.25, cf: 3000, cuerpo: 0.7, bf: 1200, bf2: 300, bdur: 0.18, grave: 0.5, gf: 110, cola: 0.3 }); ruido({ dur: 1.0, f: 3200, f2: 1400, tipo: 'bandpass', q: 0.8, vol: 0.3, a: 0.05 }); },
  tubo() { tiro({ k: 0.5, crack: 0.2, cf: 2000, cuerpo: 0.9, bf: 600, bf2: 120, bdur: 0.36, grave: 0.8, gf: 80, gf2: 34, gdur: 0.32, cola: 0.4, cdur: 0.6 }); ruido({ dur: 0.5, f: 1800, f2: 600, tipo: 'bandpass', q: 0.7, vol: 0.25, a: 0.04 }); },
  gomera() { ruido({ dur: 0.07, f: 1600, f2: 3400, tipo: 'bandpass', q: 3, vol: 0.32 }); tono({ f: 520, f2: 980, dur: 0.06, vol: 0.14, tipo: 'triangle' }); ruido({ dur: 0.25, f: 1200, f2: 4000, tipo: 'bandpass', q: 4, vol: 0.1, delay: 0.03 }); },
  vacio() { clic(2400, 0.35); clic(3600, 0.15, 0.012); },
  // mecanismos: los eventos salen de vista12.js (cargador fuera, corredera, tambor...) y suenan al compás de la animación
  mec(id, ev) {
    if (!buses()) return; const k = TONO_ARMA[id] || 1, f = x => x * k;
    switch (ev) {
      case 'sacar': tela(0.1); clic(f(1800), 0.25, 0.12); clic(f(2900), 0.15, 0.16); break;
      case 'inicio': case 'tela': case 'inspeccion': tela(0.12); break;
      case 'cargadorFuera': clic(f(2400), 0.45); roce(f(1400), f(2400), 0.09, 0.2, 0.02); break;
      case 'cargadorDentro': roce(f(1800), f(1100), 0.06, 0.2); clic(f(1500), 0.6, 0.05); clic(f(3200), 0.35, 0.06); anillo(f(2800), 0.05, 0.06); break;
      case 'corredera': roce(f(2200), f(3600), 0.07, 0.25); clic(f(2600), 0.55, 0.1); anillo(f(3400), 0.07, 0.1); break;
      case 'manija': roce(f(1500), f(2400), 0.09, 0.3); clic(f(1900), 0.65, 0.13); anillo(f(2600), 0.07, 0.13); break;
      case 'tamborAbre': clic(f(3000), 0.4); clic(f(2000), 0.3, 0.05); break;
      case 'expulsar': roce(f(2600), f(1600), 0.08, 0.2); vainas(id === 'revolver' ? 6 : 2, id === 'recortada'); break;
      case 'balas': for (let i = 0; i < 6; i++) clic(f(3400), 0.18, i * 0.05, 0.02); break;
      case 'tamborCierra': clic(f(1700), 0.6); for (let i = 0; i < 7; i++) clic(f(4200), 0.08, 0.06 + i * 0.03, 0.012, 9); break;
      case 'cartucho': ruido({ dur: 0.05, f: f(900), tipo: 'bandpass', q: 2, vol: 0.4 }); clic(f(2100), 0.35, 0.03); break;
      case 'quiebre': clic(f(1100), 0.65); anillo(f(1900), 0.06); roce(f(900), f(500), 0.12, 0.2, 0.02); break;
      case 'cierre': clic(f(1300), 0.8); anillo(f(2200), 0.08); break;
      case 'martillo': clic(f(3600), 0.4); clic(f(2700), 0.3, 0.035); break;
      case 'cerrojoAtras': clic(f(2500), 0.45); roce(f(1600), f(900), 0.1, 0.35, 0.04); break;
      case 'cerrojoAdelante': roce(f(900), f(1600), 0.09, 0.35); clic(f(2300), 0.6, 0.09); anillo(f(3000), 0.05, 0.09); break;
      case 'bombaAtras': ruido({ dur: 0.07, f: f(1100), tipo: 'bandpass', q: 2.2, vol: 0.75, a: 0.004 }); clic(f(2200), 0.4, 0.04); break;
      case 'bombaAdelante': ruido({ dur: 0.06, f: f(1500), tipo: 'bandpass', q: 2.2, vol: 0.75, a: 0.004 }); clic(f(2600), 0.5, 0.03); break;
      case 'bala': clic(f(2900), 0.3); anillo(f(3800), 0.04); break;
      case 'garrafa': ruido({ dur: 0.18, f: 320, tipo: 'lowpass', vol: 0.7 }); tono({ f: 140, f2: 90, dur: 0.18, vol: 0.4, tipo: 'triangle' }); ruido({ dur: 0.3, f: 6000, tipo: 'highpass', vol: 0.06, delay: 0.15 }); break;
      case 'estirar': tono({ f: 170, f2: 430, dur: 0.32, vol: 0.06, tipo: 'sawtooth', a: 0.08 }); roce(600, 1400, 0.3, 0.1); break;
      default: clic(f(2500), 0.3);
    }
  },
  // rueda de armas: sonidos sutiles por el bus de interfaz (no pasan por el filtro)
  rueda(ev) {
    if (!buses()) return; const d = uiBus;
    if (ev === 'abrir') { ruido({ dur: 0.2, f: 380, f2: 1400, tipo: 'bandpass', q: 1.4, vol: 0.22, a: 0.05, dest: d }); tono({ f: 196, f2: 262, dur: 0.18, vol: 0.06, dest: d }); }
    else if (ev === 'nav') { tono({ f: 1760, dur: 0.025, vol: 0.05, tipo: 'triangle', dest: d }); ruido({ dur: 0.02, f: 3800, tipo: 'bandpass', q: 5, vol: 0.12, dest: d }); }
    else if (ev === 'ok') { tono({ f: 660, dur: 0.06, vol: 0.07, tipo: 'triangle', dest: d }); tono({ f: 990, dur: 0.09, vol: 0.06, tipo: 'triangle', delay: 0.05, dest: d }); ruido({ dur: 0.18, f: 1400, f2: 400, tipo: 'bandpass', q: 1.4, vol: 0.14, dest: d }); }
    else { ruido({ dur: 0.16, f: 1300, f2: 380, tipo: 'bandpass', q: 1.4, vol: 0.16, dest: d }); }
  },
  amortiguar(on) { if (!buses()) return; filtroSfx.frequency.setTargetAtTime(on ? 700 : 20000, ctx.currentTime, on ? 0.04 : 0.08); },
});
