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

  /* ─── sound: one hit per hero, built from oscillators + noise ─── */
  function makeSynth(ac, dest) {
    const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const noise = (dur, type, f0, f1, vol, at = 0) => {
      const s = ac.createBufferSource(); s.buffer = nb; const f = ac.createBiquadFilter(); f.type = type; f.Q.value = 1;
      const g = ac.createGain(), t = ac.currentTime + at;
      f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f).connect(g).connect(dest); s.start(t); s.stop(t + dur + 0.05);
    };
    const tone = (f0, f1, dur, vol, type = "sine", at = 0) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
      o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.05);
    };
    const sub = (v = 1) => { tone(130, 30, 0.9, 0.9 * v); noise(0.5, "lowpass", 2400, 90, 0.5 * v); };
    return {
      noise, tone, sub,
      hit: {
        shield: () => { sub(0.8); [520, 1310, 2090].forEach((f) => tone(f, f * 0.98, 1.2, 0.07, "square")); },
        reactor: () => { tone(300, 2400, 0.25, 0.12, "sawtooth"); noise(0.5, "bandpass", 3000, 300, 0.4, 0.2); sub(0.7); },
        storm: () => { noise(1.6, "lowpass", 5000, 60, 0.8); tone(90, 28, 1.4, 0.8); },
        hourglass: () => { for (let i = 0; i < 6; i++) noise(0.05, "highpass", 5000, 9000, 0.35, i * 0.045); tone(1800, 600, 0.3, 0.05, "square"); sub(0.5); },
        fist: () => { sub(1.4); noise(0.9, "lowpass", 1200, 40, 0.9); tone(60, 25, 1.2, 0.6, "triangle"); },
        arrow: () => { tone(900, 300, 0.18, 0.15, "triangle"); noise(0.25, "bandpass", 6000, 1500, 0.3); sub(0.6); },
        swell: () => { noise(1.2, "bandpass", 200, 5000, 0.35); tone(55, 110, 1.2, 0.2, "sawtooth"); },
        finale: () => { sub(1.6); [65.4, 98, 130.8, 196].forEach((f) => tone(f, f, 2.2, 0.12, "sawtooth")); noise(1.4, "lowpass", 6000, 80, 0.6); },
      },
    };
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
