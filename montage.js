/* ═════════════════════════════════════════════════════════
   ROLL CALL montage — an original cinematic sequence drawn on canvas.
   Each hero gets a hard cut, a portrait push-in, a name slam and their
   own sound hit, then the whole team lines up for the "ASSEMBLE" finale.
   Used live as the site intro, and recorded to media/montage.webm.
   ═════════════════════════════════════════════════════════ */
(() => {
  const { EMBLEMS, HEROES } = window.ASSEMBLE_DATA;
  const PORTRAIT = window.ASSEMBLE_PORTRAIT;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const eo = (t) => 1 - Math.pow(1 - clamp(t), 3);
  const eio = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  const T0 = 0.9, PER = 1.0, FIN = T0 + HEROES.length * PER, SLAM = FIN + 1.25, END = SLAM + 1.6, END_VIDEO = END + 2.0;

  // inline the CSS-styled emblem strokes so the SVG renders as a standalone image
  const inline = (s) => s
    .replace(/class="em em-draw"/g, 'fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"')
    .replace(/class="em"/g, 'fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"')
    .replace(/class="em-fill"/g, 'fill="currentColor"')
    .replace('class="portrait" ', "");
  function loadImages() {
    return Promise.all(HEROES.map((h) => new Promise((res) => {
      const img = new Image();
      img.onload = () => res(img); img.onerror = () => res(null);
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(inline(PORTRAIT(h, EMBLEMS, "m")));
    })));
  }

  /* ─── sound: a signature sound per hero, all synthesized (no audio files) ─── */
  function makeSynth(ac, dest) {
    const nb = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
    const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // glue everything through a limiter so stacked layers never clip on phone speakers
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 8; comp.attack.value = 0.003; comp.release.value = 0.25;
    comp.connect(dest);
    const now = () => ac.currentTime;
    const bus = (v = 1) => { const g = ac.createGain(); g.gain.value = v; g.connect(comp); return g; };
    const env = (g, t, a, peak, dur) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); };
    const curve = (k) => { const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; c[i] = ((1 + k) * x) / (1 + k * Math.abs(x)); } return c; };

    // building blocks, each with an optional start offset and output
    const N = (dur, type, f0, f1, vol, at = 0, out = comp, q = 1, a = 0.01) => {
      const s = ac.createBufferSource(); s.buffer = nb; s.playbackRate.value = 0.8 + Math.random() * 0.4;
      const f = ac.createBiquadFilter(); f.type = type; f.Q.value = q;
      const g = ac.createGain(), t = now() + at;
      f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      env(g, t, a, vol, dur);
      s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
    };
    const O = (f0, f1, dur, vol, type = "sine", at = 0, out = comp, a = 0.004) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = now() + at;
      o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      env(g, t, a, vol, dur);
      o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
      return o;
    };
    // the original API, still used by other effects
    const noise = (dur, type, f0, f1, vol, at = 0) => N(dur, type, f0, f1, vol, at);
    const tone = (f0, f1, dur, vol, type = "sine", at = 0) => { O(f0, f1, dur, vol, type, at); };
    const sub = (v = 1, at = 0, out = comp) => { O(140, 32, 0.9, 0.9 * v, "sine", at, out); N(0.5, "lowpass", 2400, 90, 0.5 * v, at, out); };
    // metal: inharmonic partials that ring and beat against each other
    const metal = (base, dur, vol, at = 0, out = comp) => {
      [1, 2.27, 3.58, 5.07, 6.55, 8.1].forEach((r, i) => {
        O(base * r, base * r * 0.995, dur * (1 - i * 0.12), vol / (1 + i * 0.6), "sine", at, out, 0.002);
        O(base * r * 1.004, base * r * 0.999, dur * (1 - i * 0.12), vol / (1.4 + i * 0.6), "sine", at, out, 0.002);
      });
      N(0.06, "highpass", 3000, 9000, vol * 2.5, at, out);
    };

    const SIG = {
      // CAPTAIN AMERICA — the throw: a spinning whoosh that passes by
      shieldThrow(v = 1) {
        const o = bus(v);
        N(0.55, "bandpass", 500, 2600, 1.1, 0, o, 3, 0.25);
        N(0.4, "bandpass", 2600, 700, 1, 0.4, o, 3, 0.02);
        const t = now(), lfo = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain();
        lfo.frequency.value = 18; lg.gain.value = 0.5; g.gain.value = 0.7; lfo.connect(lg).connect(g.gain);
        const w = ac.createBufferSource(); w.buffer = nb; const f = ac.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 6;
        f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(1800, t + 0.45); f.frequency.exponentialRampToValueAtTime(800, t + 0.8);
        const e = ac.createGain(); env(e, t, 0.2, 1, 0.85);
        w.connect(f).connect(g).connect(e).connect(o); lfo.start(t); w.start(t); lfo.stop(t + 0.9); w.stop(t + 0.9);
      },
      // CAPTAIN AMERICA — the vibranium CLANG, with a long ringing tail
      shield(v = 1) {
        const o = bus(v);
        sub(0.7, 0, o);
        metal(612, 2.2, 0.16, 0, o);
        metal(918, 1.4, 0.07, 0.01, o);
        O(1224, 1220, 2.6, 0.05, "sine", 0.02, o, 0.01);
        N(0.25, "bandpass", 4000, 1500, 0.4, 0, o, 2);
      },
      // IRON MAN — repulsor: a rising charge whine, then the blast
      reactor(v = 1) {
        const o = bus(v);
        O(380, 3400, 0.38, 0.12, "sine", 0, o, 0.3);
        O(760, 6800, 0.38, 0.04, "square", 0, o, 0.3);
        const t = now(), tr = ac.createOscillator(), tg = ac.createGain(), car = ac.createOscillator(), cg = ac.createGain();
        tr.frequency.value = 36; tg.gain.value = 0.05; car.type = "sawtooth"; car.frequency.setValueAtTime(1200, t); car.frequency.exponentialRampToValueAtTime(5200, t + 0.36);
        cg.gain.setValueAtTime(0.0001, t); cg.gain.linearRampToValueAtTime(0.05, t + 0.34); cg.gain.linearRampToValueAtTime(0, t + 0.38);
        tr.connect(tg).connect(cg.gain); car.connect(cg).connect(o); tr.start(t); car.start(t); tr.stop(t + 0.4); car.stop(t + 0.4);
        const b = 0.36;
        N(0.55, "bandpass", 3200, 380, 0.9, b, o, 1.4, 0.003);
        N(0.9, "lowpass", 5000, 120, 0.5, b, o, 0.7, 0.003);
        O(1600, 140, 0.45, 0.18, "sawtooth", b, o);
        O(2400, 300, 0.3, 0.08, "square", b, o);
        sub(0.9, b, o);
        N(0.7, "highpass", 6000, 9000, 0.12, b + 0.05, o);
      },
      // THOR — hammer strike, a crack of lightning, then rolling thunder
      storm(v = 1) {
        const o = bus(v);
        N(0.35, "lowpass", 3500, 90, 1, 0, o, 0.8, 0.002);
        O(150, 34, 0.7, 0.9, "sine", 0, o);
        metal(220, 0.5, 0.09, 0, o);
        for (let i = 0; i < 9; i++) N(0.04 + Math.random() * 0.08, "highpass", 2000 + Math.random() * 3000, 1200, 0.5 + Math.random() * 0.4, 0.12 + Math.random() * 0.3, o);
        const z = O(55, 50, 0.7, 0.06, "sawtooth", 0.12, o);
        z.frequency.setValueCurveAtTime?.(new Float32Array([55, 140, 60, 180, 70, 110, 50]), now() + 0.12, 0.6);
        for (let i = 0; i < 6; i++) N(1.4 + Math.random(), "lowpass", 600 - i * 60, 45, 0.55 - i * 0.06, 0.25 + i * 0.28 + Math.random() * 0.15, o, 0.7, 0.12);
        O(55, 28, 2.6, 0.35, "sine", 0.3, o, 0.2);
      },
      // BLACK WIDOW — widow's bite: two crackling electric zaps
      hourglass(v = 1) {
        const o = bus(v);
        [0, 0.22].forEach((at, k) => {
          const t = now() + at, m = ac.createOscillator(), mg = ac.createGain(), c = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
          m.frequency.value = 47 + k * 13; mg.gain.value = 900; c.type = "square"; c.frequency.value = 1700 + k * 400;
          f.type = "bandpass"; f.frequency.value = 2600; f.Q.value = 2; env(g, t, 0.005, 0.12, 0.28);
          m.connect(mg).connect(c.frequency); c.connect(f).connect(g).connect(o); m.start(t); c.start(t); m.stop(t + 0.32); c.stop(t + 0.32);
          for (let i = 0; i < 5; i++) N(0.03, "highpass", 5000, 9000, 0.4, at + i * 0.04 + Math.random() * 0.02, o);
        });
        sub(0.45, 0, o);
      },
      // HULK — a distorted, vowel-shaped roar, then the smash
      fist(v = 1) {
        const o = bus(v), t = now(), dur = 1.5;
        const pre = ac.createGain(); pre.gain.value = 0.6;
        const sh = ac.createWaveShaper(); sh.curve = curve(60); sh.oversample = "2x";
        const body = ac.createGain(); env(body, t, 0.14, 0.9, dur);
        pre.connect(sh);
        [[650, 6, 1], [1080, 7, 0.7], [2450, 9, 0.35], [180, 1, 0.6]].forEach(([fq, q, gn]) => {
          const f = ac.createBiquadFilter(); f.type = fq < 300 ? "lowpass" : "bandpass"; f.frequency.value = fq; f.Q.value = q;
          const g = ac.createGain(); g.gain.value = gn; sh.connect(f).connect(g).connect(body);
        });
        body.connect(o);
        const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 6.5; lg.gain.value = 7; lfo.connect(lg);
        [0, 7, -9].forEach((det, i) => {
          const s = ac.createOscillator(); s.type = "sawtooth"; s.detune.value = det * 3;
          s.frequency.setValueAtTime(72, t); s.frequency.exponentialRampToValueAtTime(118 - i * 4, t + 0.3);
          s.frequency.setValueAtTime(118 - i * 4, t + 0.95); s.frequency.exponentialRampToValueAtTime(58, t + dur);
          lg.connect(s.frequency); s.connect(pre); s.start(t); s.stop(t + dur + 0.05);
        });
        lfo.start(t); lfo.stop(t + dur + 0.05);
        const br = ac.createBufferSource(); br.buffer = nb; const bf = ac.createBiquadFilter(); bf.type = "bandpass"; bf.frequency.value = 1100; bf.Q.value = 0.8;
        const bg = ac.createGain(); env(bg, t, 0.12, 0.5, dur); br.connect(bf).connect(bg).connect(pre); br.start(t); br.stop(t + dur + 0.05);
        O(48, 40, dur, 0.5, "sine", 0, o, 0.15);
        sub(1.5, dur * 0.82, o);
        N(1.1, "lowpass", 1400, 40, 0.9, dur * 0.82, o, 0.8, 0.003);
        O(62, 24, 1.2, 0.7, "triangle", dur * 0.82, o);
      },
      // HAWKEYE — bowstring twang and arrow whoosh
      arrowShot(v = 1) {
        const o = bus(v);
        O(196, 188, 0.55, 0.45, "triangle", 0, o, 0.002);
        O(392, 380, 0.35, 0.16, "sawtooth", 0, o, 0.002);
        O(1180, 900, 0.08, 0.2, "square", 0, o, 0.001);
        N(0.32, "bandpass", 5200, 1400, 0.9, 0.02, o, 4, 0.02);
      },
      // HAWKEYE — the arrow lands: a thunk and a small explosive pop
      arrow(v = 1) {
        const o = bus(v);
        O(210, 70, 0.14, 0.7, "sine", 0, o, 0.001);
        N(0.12, "lowpass", 2500, 300, 0.6, 0, o, 1, 0.001);
        N(0.5, "lowpass", 3000, 80, 0.45, 0.06, o, 0.7, 0.004);
        sub(0.6, 0.06, o);
      },
      swell(v = 1) { const o = bus(v); N(1.2, "bandpass", 200, 5000, 0.35, 0, o); O(55, 110, 1.2, 0.2, "sawtooth", 0, o, 0.4); },
      finale(v = 1) {
        const o = bus(v); sub(1.6, 0, o);
        [65.4, 98, 130.8, 196].forEach((f) => O(f, f, 2.2, 0.12, "sawtooth", 0, o, 0.02));
        N(1.4, "lowpass", 6000, 80, 0.6, 0, o);
        metal(306, 2.4, 0.05, 0.02, o);
      },
    };
    const hit = SIG;
    const signature = (emblem, v = 1) => {
      if (emblem === "shield") { SIG.shieldThrow(v * 0.8); setTimeout(() => SIG.shield(v), 380); }
      else if (emblem === "arrow") { SIG.arrowShot(v); setTimeout(() => SIG.arrow(v), 300); }
      else SIG[emblem]?.(v);
    };
    return { noise, tone, sub, hit, signature };
  }

  /* ─── renderer ─── */
  function create(canvas, opts = {}) {
    const ctx = canvas.getContext("2d");
    let imgs = [], W = 0, H = 0, dpr = 1;
    const sparks = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), s: Math.random() * 2 + 0.5, v: Math.random() * 0.3 + 0.1 }));
    function size(w, h, d = 1) { W = w; H = h; dpr = d; canvas.width = w * d; canvas.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0); }
    const font = (px) => `400 ${px}px Anton, Impact, sans-serif`;
    const mono = (px) => `400 ${px}px "Space Mono", monospace`;

    function letterbox(a = 1) { const b = H * 0.1 * a; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, b); ctx.fillRect(0, H - b, W, b); }
    function slamText(txt, x, y, px, u, color = "#fff", align = "left") {
      const s = 1 + (1 - eo(u / 0.22)) * 1.6, a = clamp(u / 0.06);
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha = a; ctx.font = font(px); ctx.textAlign = align; ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(230,36,41,.85)"; ctx.fillText(txt, -px * 0.03, 0);
      ctx.fillStyle = "rgba(59,232,255,.7)"; ctx.fillText(txt, px * 0.03, 0);
      ctx.fillStyle = color; ctx.fillText(txt, 0, 0); ctx.restore();
    }
    function speedLines(c, t, cx, cy, n = 26, a = 0.35) {
      ctx.save(); ctx.strokeStyle = c; ctx.globalAlpha = a; ctx.lineWidth = 2;
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2 + i * 0.37, r0 = ((t * 900 + i * 97) % 600) + 80;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
        ctx.lineTo(cx + Math.cos(ang) * (r0 + 160), cy + Math.sin(ang) * (r0 + 160)); ctx.stroke();
      }
      ctx.restore();
    }
    function embers(t, color) {
      ctx.save(); ctx.fillStyle = color; ctx.globalCompositeOperation = "lighter";
      for (const p of sparks) { const y = (p.y - t * p.v * 0.25 + 10) % 1; ctx.globalAlpha = 0.6; ctx.fillRect(p.x * W, y * H, p.s, p.s); }
      ctx.restore();
    }

    function hero(i, u, t) {
      const h = HEROES[i], img = imgs[i];
      // background: colour flood + radial light
      const g = ctx.createRadialGradient(W * 0.66, H * 0.42, 0, W * 0.66, H * 0.42, Math.max(W, H) * 0.75);
      g.addColorStop(0, h.color); g.addColorStop(0.35, "rgba(10,10,14,.9)"); g.addColorStop(1, "#000");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      speedLines(h.color, t, W * 0.66, H * 0.42);
      embers(t, h.color);
      // giant ghost name
      ctx.save(); ctx.globalAlpha = 0.09; ctx.font = font(H * 0.62); ctx.fillStyle = "#fff"; ctx.textBaseline = "middle";
      ctx.fillText(h.name.toUpperCase(), W * 0.1 - u * W * 0.25, H * 0.52); ctx.restore();
      // portrait push-in
      if (img) {
        const s = 1.28 - eo(u / 0.5) * 0.28 + u * 0.04, ph = H * 0.92 * s, pw = ph * (400 / 520);
        ctx.save(); ctx.globalAlpha = clamp(u / 0.08); ctx.drawImage(img, W * 0.66 - pw / 2 + (1 - eo(u / 0.4)) * W * 0.06, H * 0.98 - ph * 0.98, pw, ph); ctx.restore();
      }
      // left gradient for type
      const lg = ctx.createLinearGradient(0, 0, W * 0.6, 0); lg.addColorStop(0, "rgba(0,0,0,.85)"); lg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = lg; ctx.fillRect(0, 0, W * 0.6, H);
      // type
      ctx.save(); ctx.globalAlpha = clamp((u - 0.1) / 0.1); ctx.font = mono(Math.max(11, H * 0.018)); ctx.fillStyle = h.color; ctx.textBaseline = "middle";
      ctx.fillText(`${String(i + 1).padStart(2, "0")} / 0${HEROES.length}  ·  ${h.alias.toUpperCase()}`, W * 0.07, H * 0.36); ctx.restore();
      const words = h.name.toUpperCase().split(" ");
      words.forEach((w, k) => slamText(w, W * 0.07, H * (0.47 + k * 0.15), Math.min(H * 0.17, W * 0.1), u - k * 0.05));
      // flash on the cut + exit wipe
      if (u < 0.1) { ctx.fillStyle = `rgba(255,255,255,${(1 - u / 0.1) * 0.85})`; ctx.fillRect(0, 0, W, H); }
      if (u > 0.86) { const k = eio((u - 0.86) / 0.14); ctx.fillStyle = "#000"; ctx.beginPath(); ctx.moveTo(W * (1.2 - k * 1.5), 0); ctx.lineTo(W * (1.5 - k * 1.5), 0); ctx.lineTo(W * (1.3 - k * 1.5), H); ctx.lineTo(W * (1.0 - k * 1.5), H); ctx.fill(); }
    }

    function finale(t) {
      const u = t - FIN;
      const g = ctx.createRadialGradient(W / 2, H * 0.55, 0, W / 2, H * 0.55, Math.max(W, H) * 0.8);
      g.addColorStop(0, "#5a0a0d"); g.addColorStop(0.5, "#16060a"); g.addColorStop(1, "#000");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      speedLines("#e62429", t, W / 2, H * 0.5, 34, 0.25);
      embers(t, "#ff5a3c");
      // lineup rises in
      const n = HEROES.length, slot = W / (n + 0.4), ph = Math.min(H * 0.62, slot * 1.55), pw = ph * (400 / 520);
      const order = [3, 1, 0, 2, 4, 5]; // hulk & thor in the middle back, cap centre front
      order.forEach((hi, k) => {
        const img = imgs[hi]; if (!img) return;
        const d = clamp((u - k * 0.1) / 0.55), x = W / 2 + (k - (n - 1) / 2) * slot * 0.82;
        const y = H * 0.98 - ph + (1 - eo(d)) * H * 0.5, s = (k === 2 || k === 3) ? 1.12 : 1;
        ctx.save(); ctx.globalAlpha = d; ctx.drawImage(img, x - (pw * s) / 2, y - ph * (s - 1), pw * s, ph * s); ctx.restore();
      });
      const lg = ctx.createLinearGradient(0, H * 0.55, 0, H); lg.addColorStop(0, "rgba(0,0,0,0)"); lg.addColorStop(1, "rgba(0,0,0,.9)");
      ctx.fillStyle = lg; ctx.fillRect(0, H * 0.55, W, H * 0.45);
      // the slam
      const v = t - SLAM;
      if (v > 0) {
        slamText("AVENGERS", W / 2, H * 0.27, Math.min(H * 0.26, W * 0.15), v, "#fff", "center");
        ctx.save(); ctx.globalAlpha = clamp((v - 0.25) / 0.3); ctx.font = mono(Math.max(12, H * 0.022)); ctx.fillStyle = "#f5b942"; ctx.textAlign = "center";
        ctx.fillText("A S S E M B L E", W / 2, H * 0.44); ctx.restore();
        // shockwave ring
        const r = eo(v / 0.9) * Math.max(W, H) * 0.9;
        ctx.save(); ctx.strokeStyle = `rgba(255,255,255,${clamp(1 - v / 0.9)})`; ctx.lineWidth = 3 + 20 * clamp(1 - v / 0.9);
        ctx.beginPath(); ctx.arc(W / 2, H * 0.27, r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        if (v < 0.15) { ctx.fillStyle = `rgba(255,255,255,${(1 - v / 0.15) * 0.95})`; ctx.fillRect(0, 0, W, H); }
      }
    }

    function endCard(t) {
      const u = t - END;
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.globalAlpha = clamp(u / 0.4) * clamp((END_VIDEO - t) / 0.4);
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = font(Math.min(H * 0.12, W * 0.08)); ctx.fillStyle = "#fff"; ctx.fillText("EVERY HERO. EVERY TIMELINE.", W / 2, H * 0.46);
      ctx.font = mono(Math.max(11, H * 0.02)); ctx.fillStyle = "#e62429"; ctx.fillText("AN ASSEMBLE FAN PRODUCTION", W / 2, H * 0.58);
      ctx.restore();
    }

    function draw(t, { video = false } = {}) {
      ctx.clearRect(0, 0, W, H);
      if (t < T0) {
        ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
        const k = eo(t / 0.7);
        ctx.fillStyle = "#e62429"; ctx.fillRect(W / 2 - (W / 2) * k, H / 2 - 1, W * k, 2);
        ctx.save(); ctx.globalAlpha = clamp((t - 0.2) / 0.3); ctx.font = mono(Math.max(11, H * 0.02)); ctx.fillStyle = "#fff"; ctx.textAlign = "center";
        ctx.fillText("PROTOCOL A-1  //  CALLING EVERYONE", W / 2, H / 2 - 30); ctx.restore();
      } else if (t < FIN) {
        const i = Math.floor((t - T0) / PER);
        hero(i, (t - T0 - i * PER) / PER, t);
      } else if (t < END || !video) {
        finale(t);
      } else endCard(t);
      letterbox(1);
      // timecode
      ctx.save(); ctx.font = mono(Math.max(10, H * 0.016)); ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.textAlign = "right";
      ctx.fillText(`ASSEMBLE // ROLL CALL  ${t.toFixed(2).padStart(5, "0")}`, W - W * 0.04, H * 0.06); ctx.restore();
    }

    // sound cues, fired as their time passes
    function cues() {
      return [
        ...HEROES.map((h, i) => ({ t: T0 + i * PER, k: h.emblem })),
        { t: FIN, k: "swell" }, { t: SLAM, k: "finale" },
      ];
    }

    return { size, draw, load: async () => { imgs = await loadImages(); }, cues };
  }

  window.ASSEMBLE_MONTAGE = { create, makeSynth, T: { T0, PER, FIN, SLAM, END, END_VIDEO } };
})();
