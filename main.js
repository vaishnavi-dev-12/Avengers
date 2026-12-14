/* ═════════════════════════════════════════════════════════
   ASSEMBLE v2 — cinematic engine
   One requestAnimationFrame loop drives everything. Layout is
   measured once (and on resize); per-frame work only writes
   transform / opacity, so the page stays at 60fps.
   ═════════════════════════════════════════════════════════ */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const cfg = window.SITE_CONFIG || {};
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const range = (v, a, b) => clamp((v - a) / (b - a));
  const easeIn = (t) => t * t * t;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  let vw = innerWidth, vh = innerHeight;

  const { EMBLEMS, HEROES } = window.ASSEMBLE_DATA;
  const PORTRAIT = window.ASSEMBLE_PORTRAIT;

  /* ─────────── FILM GRAIN (rendered once to a tile) ─────────── */
  (() => {
    const c = document.createElement("canvas"); c.width = c.height = 180;
    const g = c.getContext("2d"), img = g.createImageData(180, 180);
    for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0);
    $("#grain").style.backgroundImage = `url(${c.toDataURL()})`;
  })();

  /* ─────────── SOUND FX (synthesised, only after the user turns sound on) ─────────── */
  // Everything is generated live with the Web Audio API: no sound files, no licensing.
  const sfx = (() => {
    let ac = null, on = false, noiseBuf = null, master = null, wind = null, windF = null, droneG = null, bedLevel = 1;
    const ensure = () => {
      if (ac) return;
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = 0;
      const comp = ac.createDynamicsCompressor(); master.connect(comp).connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // scroll "wind": looping noise whose loudness + pitch follow scroll speed
      const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      windF = ac.createBiquadFilter(); windF.type = "bandpass"; windF.frequency.value = 500; windF.Q.value = 0.8;
      wind = ac.createGain(); wind.gain.value = 0;
      src.connect(windF).connect(wind).connect(master); src.start();
      // low cinematic drone bed
      droneG = ac.createGain(); droneG.gain.value = 0.05;
      lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 220;
      drone = [55, 55.4, 82.5].map((f) => { const o = ac.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; o.connect(lp); o.start(); return o; });
      lp.connect(droneG).connect(master);
    };
    let lp = null, drone = [];
    // Each section ("scene") has its own chord, tone colour and entry stinger
    const SCENES = {
      "AVENGERS":      { f: [55, 82.5, 110],     w: "sawtooth", cut: 260, hit: "boom" },
      "THE PROMISE":   { f: [65.4, 98, 130.8],   w: "triangle", cut: 900, hit: "chime" },
      "PROTOCOL A-1":  { f: [49, 73.4, 98],      w: "sawtooth", cut: 380, hit: "riser" },
      "THE TEAM":      { f: [58.3, 87.3, 116.5], w: "sawtooth", cut: 520, hit: "impact" },
      "HALL OF HEROES":{ f: [61.7, 92.5, 123.5], w: "square",   cut: 300, hit: "chime" },
      "THE RECORD":    { f: [55, 82.5, 110],     w: "triangle", cut: 600, hit: "impact" },
      "THE ARCHIVE":   { f: [46.2, 69.3, 92.5],  w: "triangle", cut: 500, hit: "chime" },
      "DOOMSDAY":      { f: [41.2, 43.7, 61.7],  w: "sawtooth", cut: 160, hit: "clang" },
      "THE SAGA":      { f: [73.4, 110, 146.8],  w: "triangle", cut: 800, hit: "chime" },
      "THE VOW":       { f: [55, 65.4, 82.5],    w: "sawtooth", cut: 340, hit: "boom" },
      "WATCH":         { f: [49, 73.4, 98],      w: "sawtooth", cut: 420, hit: "riser" },
      "YOUR HERO":     { f: [61.7, 77.8, 92.5],  w: "triangle", cut: 650, hit: "chime" },
      "ENLIST":        { f: [65.4, 98, 130.8],   w: "sawtooth", cut: 700, hit: "impact" },
    };
    const noise = (dur, type, f0, f1, vol) => {
      const src = ac.createBufferSource(); src.buffer = noiseBuf;
      const f = ac.createBiquadFilter(); f.type = type; f.Q.value = 1.2;
      const g = ac.createGain(), t = ac.currentTime;
      f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f).connect(g).connect(master); src.start(t); src.stop(t + dur);
    };
    const tone = (f0, f1, dur, vol, type = "sine") => {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.2);
      o.connect(g).connect(master); o.start(t); o.stop(t + dur * 1.3);
    };
    let lastHit = 0;
    const ok = () => on && ac;
    return {
      get on() { return on; },
      bed(v) { bedLevel = v; if (droneG) droneG.gain.setTargetAtTime(0.05 * v, ac.currentTime, 0.4); },
      set(v) {
        on = v; try { localStorage.setItem("assembleSound", v ? "1" : "0"); } catch {}
        if (v) { ensure(); ac.resume(); }
        if (ac) master.gain.setTargetAtTime(v ? 0.9 : 0, ac.currentTime, 0.15);
      },
      scroll(speed) { // called every frame
        if (!ok()) return;
        const s = Math.min(Math.abs(speed) / 50, 1), t = ac.currentTime;
        wind.gain.setTargetAtTime(s * 0.45, t, 0.08);
        windF.frequency.setTargetAtTime(350 + s * 2600, t, 0.1);
        droneG.gain.setTargetAtTime((0.04 + s * 0.06) * bedLevel, t, 0.3);
      },
      whoosh() { if (ok()) noise(0.7, "bandpass", 250, 4000, 0.55); },
      riser() { if (ok()) { noise(1.1, "bandpass", 200, 6000, 0.35); tone(110, 880, 1.0, 0.08, "sawtooth"); } },
      boom(v = 1) {
        if (!ok()) return;
        const now = performance.now(); if (now - lastHit < 120) return; lastHit = now;
        tone(150, 30, 0.9, 0.9 * v); noise(0.55, "lowpass", 2600, 100, 0.6 * v);
      },
      impact() { if (ok()) { this.boom(0.8); tone(880, 440, 0.4, 0.05, "triangle"); noise(0.25, "highpass", 3000, 8000, 0.2); } },
      tick() { if (ok()) noise(0.06, "highpass", 4000, 7000, 0.18); },
      io() { ensure(); ac.resume(); return { ac, dest: master }; },
      chime() { if (ok()) [523.3, 784, 1046.5].forEach((f, i) => setTimeout(() => tone(f, f * 0.99, 1.4, 0.06, "sine"), i * 70)); },
      clang() { // metallic, inharmonic hit + sub drop
        if (!ok()) return;
        [180, 433, 721, 1187, 1690].forEach((f) => tone(f, f * 0.97, 1.8, 0.09, "square"));
        this.boom(1.2); noise(1.2, "bandpass", 900, 120, 0.35);
      },
      scene(name) {
        const s = SCENES[name]; if (!s || !ac) return;
        const t = ac.currentTime;
        drone.forEach((o, i) => { o.type = s.w; o.frequency.setTargetAtTime(s.f[i], t, 0.4); });
        lp.frequency.setTargetAtTime(s.cut, t, 0.5);
        if (ok()) this[s.hit]();
      },
    };
  })();
  const wantSound = (() => { try { return localStorage.getItem("assembleSound") !== "0"; } catch { return true; } })();

  /* ─────────── VIDEOS ─────────── */
  function setVideo(el, src, start = 0, fallback = null) {
    if (!el || !src) return;
    el.src = src;
    el.addEventListener("loadedmetadata", () => { if (start && el.duration > start) el.currentTime = start; }, { once: true });
    el.addEventListener("canplay", () => el.classList.add("is-ready"), { once: true });
    // If the high-quality stream is slow, drop to the lighter one so the screen is never empty
    if (fallback) setTimeout(() => { if (el.readyState < 3 && el.src !== fallback) { el.src = fallback; el.addEventListener("loadedmetadata", () => { if (start && el.duration > start) el.currentTime = start; }, { once: true }); el.play().catch(() => {}); } }, 6000);
  }
  const heroVideo = $("#heroVideo");
  setVideo(heroVideo, cfg.heroVideo, cfg.heroVideoStart, cfg.heroVideoFallback || cfg.quoteVideo);
  setVideo($("#maskVideo"), cfg.maskVideo || cfg.quoteVideo, cfg.maskVideoStart || 0);
  setVideo($("#quoteVideo"), cfg.quoteVideo, cfg.quoteVideoStart);
  setVideo($("#trailerPreview"), cfg.trailerPreview || cfg.trailerVideo, cfg.trailerPreviewStart || 0);
  // Only decode videos that are on screen
  const vidObs = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target; if (e.isIntersecting) v.play().catch(() => {}); else v.pause();
  }), { threshold: 0.01 });
  $$("video[muted]").forEach((v) => vidObs.observe(v));

  /* ─────────── SOUND TOGGLE ─────────── */
  const soundBtn = $("#soundBtn");
  function setSound(v) { sfx.set(v); soundBtn.classList.toggle("is-on", v); syncMusic(); }

  /* ─────────── MUSIC (original score in music.js, a theme per hero) ─────────── */
  let music = null, musicTheme = "";
  let musicWanted = (() => { try { return localStorage.getItem("assembleMusic") !== "0"; } catch { return true; } })();
  function syncMusic() {
    const btn = $("#musicBtn"), should = sfx.on && musicWanted && introDone;
    if (should) {
      if (!music) { const io = sfx.io(); music = window.ASSEMBLE_MUSIC.create(io.ac, io.dest); }
      if (!music.playing) { music.start(); musicTheme = ""; musicPick(); }
      sfx.bed(0.3);
    } else if (music?.playing) { music.stop(); sfx.bed(1); }
    btn.classList.toggle("is-on", sfx.on && musicWanted); btn.setAttribute("aria-pressed", sfx.on && musicWanted);
  }
  $("#musicBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    musicWanted = !(sfx.on && musicWanted);
    try { localStorage.setItem("assembleMusic", musicWanted ? "1" : "0"); } catch {}
    if (musicWanted && !sfx.on) setSound(true); else syncMusic();
  });
  // pick the theme for whatever hero is on screen
  let npTimer = 0;
  function musicPick() {
    if (!music?.playing) return;
    const name = scenes[sceneIdx]?.name; let k = "main";
    if (dossier.classList.contains("is-open")) k = HEROES[dIdx].emblem;
    else if (name === "THE TEAM") { const a = panels.findIndex((p) => p.active); if (a >= 0) k = HEROES[a].emblem; }
    else if (name === "HALL OF HEROES" && front >= 0) k = HEROES[front].emblem;
    else if (name === "YOUR HERO" && !$("#matchResult").hidden) k = HEROES[+$("#matchResult").dataset.hero].emblem;
    if (k === musicTheme) return;
    musicTheme = k; music.set(k);
    const np = $("#nowPlaying"), h = HEROES.find((x) => x.emblem === k);
    np.querySelector("span").textContent = `NOW PLAYING · ${h ? h.name.toUpperCase() + " THEME" : "ASSEMBLE THEME"}`;
    np.style.setProperty("--c", h ? h.color : "#e62429");
    np.classList.add("is-on"); clearTimeout(npTimer); npTimer = setTimeout(() => np.classList.remove("is-on"), 2600);
  }
  soundBtn.addEventListener("click", () => { setSound(!sfx.on); if (sfx.on) sfx.impact(); });
  // Browsers only allow audio after a click/key: switch it on at the first one (unless muted before)
  const firstGesture = () => { if (wantSound && !sfx.on) setSound(true); removeEventListener("pointerdown", firstGesture, true); removeEventListener("keydown", firstGesture, true); };
  addEventListener("pointerdown", firstGesture, true); addEventListener("keydown", firstGesture, true);
  document.addEventListener("pointerover", (e) => { const b = e.target.closest?.(".btn, .nav__links a"); if (b && !b.contains(e.relatedTarget)) sfx.tick(); });

  /* ─────────── CURSOR ─────────── */
  const cursor = $("#cursor"), dot = $("#cursorDot"), cursorLabel = $("#cursorLabel");
  const mouse = { x: vw / 2, y: vh / 2, nx: 0, ny: 0 };
  const ring = { x: vw / 2, y: vh / 2 };
  const par = { x: 0, y: 0 }; // smoothed parallax
  if (finePointer) document.body.classList.add("has-cursor");
  addEventListener("pointermove", (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    mouse.nx = e.clientX / vw - 0.5; mouse.ny = e.clientY / vh - 0.5;
  }, { passive: true });
  addEventListener("pointerdown", () => cursor.classList.add("is-down"));
  addEventListener("pointerup", () => cursor.classList.remove("is-down"));
  document.addEventListener("mouseover", (e) => {
    const t = e.target.closest("[data-cursor], a, button, input, .panel__open");
    cursor.classList.remove("is-hover", "is-label");
    if (!t) return;
    const label = t.dataset.cursor || "";
    if (label) { cursorLabel.textContent = label; cursor.classList.add("is-label"); }
    else cursor.classList.add("is-hover");
  });

  /* ─────────── MAGNETIC BUTTONS (rect cached on enter) ─────────── */
  $$(".magnetic").forEach((b) => {
    let r = null;
    b.addEventListener("pointerenter", () => { r = b.getBoundingClientRect(); b.style.transition = "transform .15s linear"; });
    b.addEventListener("pointermove", (e) => {
      if (!r) return;
      b.style.transform = `translate3d(${(e.clientX - r.left - r.width / 2) * 0.3}px, ${(e.clientY - r.top - r.height / 2) * 0.4}px, 0)`;
    });
    b.addEventListener("pointerleave", () => { r = null; b.style.transition = "transform .7s cubic-bezier(.16,1,.3,1)"; b.style.transform = ""; });
  });

  /* ─────────── SPLIT TEXT ─────────── */
  $$("[data-split]").forEach((el) => {
    el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="sw"><span>${w}</span></span>`).join(" ");
    $$(".sw > span", el).forEach((s, i) => (s.style.transitionDelay = `${i * 0.08}s`));
  });
  $$(".split-words").forEach((el) => {
    const walk = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/\s+/).filter(Boolean).forEach((w) => { const s = document.createElement("span"); s.className = "w"; s.textContent = w; frag.appendChild(s); });
        n.replaceWith(frag);
      } else walk(n);
    });
    walk(el);
  });
  const words = $$(".manifesto .w");
  $$(".quote__line").forEach((l) => (l.innerHTML = `<span>${l.innerHTML}</span>`));

  /* ─────────── HERO TITLE ─────────── */
  const heroTitle = $("#heroTitle");
  heroTitle.innerHTML = [...heroTitle.textContent].map((c, i) => `<span class="ch" style="animation-delay:${i * 0.065}s">${c}</span>`).join("");
  const heroIns = $$("#hero [data-in]");
  let heroReady = false;

  /* ─────────── ENERGY CANVAS (sprite particles, no shadowBlur) ─────────── */
  const cv = $("#energyCanvas"), ctx = cv.getContext("2d");
  let W = 0, H = 0, particles = [], sparks = [], waves = [], bolt = null, nextBolt = performance.now() + 2500;
  const sprite = (rgb) => {
    const s = document.createElement("canvas"); s.width = s.height = 64;
    const g = s.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(255,255,255,1)`); gr.addColorStop(0.18, `rgba(${rgb},.95)`); gr.addColorStop(0.45, `rgba(${rgb},.25)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return s;
  };
  const SPR = [sprite("255,60,50"), sprite("245,185,66"), sprite("80,220,255")];
  function sizeCanvas() {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.min(finePointer ? 150 : 60, Math.round((W * H) / 11000));
    particles = Array.from({ length: n }, () => ({
      x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.3, vy: -Math.random() * 0.6 - 0.15,
      s: Math.random() * 10 + 4, k: Math.random() < 0.7 ? 0 : 1, tw: Math.random() * 6.28,
    }));
  }
  function shockwave(x, y, power = 1) {
    waves.push({ x, y, r: 10, life: 1, p: power });
    for (let i = 0; i < 70 * power; i++) {
      const a = Math.random() * Math.PI * 2, sp = (2 + Math.random() * 9) * power;
      sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, s: 6 + Math.random() * 14, k: Math.random() < 0.5 ? 0 : 1 + (Math.random() < 0.4) });
    }
    particles.forEach((p) => { const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) || 1; if (d < 500) { p.vx += dx / d * 6 * power * (1 - d / 500); p.vy += dy / d * 6 * power * (1 - d / 500); } });
  }
  function makeBolt() {
    const pts = []; let x = W * (0.15 + Math.random() * 0.7), y = 0;
    while (y < H * (0.45 + Math.random() * 0.4)) { pts.push([x, y]); x += (Math.random() - 0.5) * 90; y += 18 + Math.random() * 40; }
    return { pts, life: 1 };
  }
  function drawEnergy(now) {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";
    const mx = mouse.x, my = mouse.y;
    for (const p of particles) {
      const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
      if (d2 < 22000) { const d = Math.sqrt(d2) || 1; p.vx += dx / d * 0.25; p.vy += dy / d * 0.25; }
      p.vx *= 0.96; p.vy = p.vy * 0.96 - 0.012;
      p.x += p.vx; p.y += p.vy; p.tw += 0.05;
      if (p.y < -20) { p.y = H + 20; p.x = Math.random() * W; }
      if (p.x < -20) p.x = W + 20; else if (p.x > W + 20) p.x = -20;
      ctx.globalAlpha = 0.55 + Math.sin(p.tw) * 0.35;
      ctx.drawImage(SPR[p.k], p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; s.x += s.vx; s.y += s.vy; s.vx *= 0.94; s.vy = s.vy * 0.94 + 0.08; s.life -= 0.018;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.globalAlpha = s.life; const z = s.s * s.life; ctx.drawImage(SPR[s.k], s.x - z / 2, s.y - z / 2, z, z);
    }
    ctx.globalAlpha = 1;
    for (let i = waves.length - 1; i >= 0; i--) {
      const w = waves[i]; w.r += (Math.max(W, H) * 1.1 - w.r) * 0.06; w.life -= 0.022;
      if (w.life <= 0) { waves.splice(i, 1); continue; }
      ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,90,70,${w.life * 0.8})`; ctx.lineWidth = 2 + w.life * 18 * w.p; ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${w.life})`; ctx.lineWidth = 1.5; ctx.stroke();
    }
    if (now > nextBolt) { bolt = makeBolt(); nextBolt = now + 3500 + Math.random() * 5000; }
    if (bolt) {
      ctx.beginPath(); bolt.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.lineJoin = "round";
      ctx.strokeStyle = `rgba(60,200,255,${bolt.life * 0.35})`; ctx.lineWidth = 14; ctx.stroke();
      ctx.strokeStyle = `rgba(220,250,255,${bolt.life})`; ctx.lineWidth = 2; ctx.stroke();
      if (bolt.life > 0.8) { ctx.fillStyle = `rgba(120,220,255,${(bolt.life - 0.8) * 0.5})`; ctx.fillRect(0, 0, W, H); }
      bolt.life -= 0.05; if (bolt.life <= 0) bolt = null;
    }
    ctx.globalCompositeOperation = "source-over";
  }
  const heroPin = $("#heroPin");
  heroPin.addEventListener("click", (e) => {
    if (e.target.closest("a, button")) return;
    shockwave(e.clientX, e.clientY, 1); sfx.boom();
    heroPin.classList.remove("shake"); void heroPin.offsetWidth; heroPin.classList.add("shake");
  });
  heroPin.dataset.cursor = "";

  /* ─────────── TEAM PANELS ─────────── */
  const panelsWrap = $("#panels");
  const media = (h) => (cfg.characters || {})[h.code] || {};
  panelsWrap.innerHTML = HEROES.map((h, i) => `
    <article class="panel ${media(h).photo ? "has-photo" : ""}" style="--c:${h.color}" data-i="${i}">
      <div class="panel__inner">
        <div class="panel__bg"></div>
        ${media(h).video ? `<video class="panel__video" muted loop playsinline preload="none"></video><div class="panel__grade"></div>` : ""}
        <div class="panel__stripes"></div>
        <div class="panel__ghost">${h.name}</div>
        <div class="panel__emblem"><div class="panel__halo"></div>${media(h).photo ? `<img class="panel__photo" src="${media(h).photo}" alt="${h.name}" loading="lazy" />` : PORTRAIT(h, EMBLEMS, "a")}</div>
        <p class="panel__num"><b>0${i + 1}</b>/ 0${HEROES.length} · ${h.code}</p>
        <div class="panel__info">
          <p class="panel__alias">${h.alias}</p>
          <h3 class="panel__name">${h.name.split(" ").map((w) => `<span class="pw">${[...w].map((c, j) => `<span class="pc" style="transition-delay:${j * 0.035}s">${c}</span>`).join("")}</span>`).join("")}</h3>
          <p class="panel__bio">${h.bio}</p>
          <div class="panel__stats">${Object.entries(h.stats).map(([k, v]) => `<div class="pstat">${k} · ${v}<i style="--v:${v / 100}"></i></div>`).join("")}</div>
          <button class="btn btn--primary panel__open" data-open="${i}" data-cursor="OPEN"><span>Open dossier →</span></button>
        </div>
        <div class="panel__shade"></div>
      </div>
      <div class="panel__edge"></div>
    </article>`).join("");
  const panels = $$(".panel").map((el, i) => ({
    el, inner: $(".panel__inner", el), ghost: $(".panel__ghost", el), emblem: $(".panel__emblem", el), shade: $(".panel__shade", el),
    video: $(".panel__video", el), m: media(HEROES[i]), near: false,
    top: 0, active: false, last: "",
  }));
  // Character clips load only when their panel is close, and pause when it leaves
  function panelVideo(P, near) {
    if (!P.video || near === P.near) return;
    P.near = near;
    if (near) {
      if (!P.video.src) setVideo(P.video, P.m.video, P.m.start || 0);
      P.video.play().catch(() => {});
    } else P.video.pause();
  }
  $$("[data-open]").forEach((b) => b.addEventListener("click", (e) => openDossier(+b.dataset.open, e)));

  /* ─────────── DOSSIER ─────────── */
  const dossier = $("#dossier");
  let dIdx = 0;
  function fillDossier(i) {
    const h = HEROES[i];
    dossier.style.setProperty("--c", h.color);
    const m = media(h);
    $("#dEmblem").innerHTML = m.photo ? `<img class="dossier__photo" src="${m.photo}" alt="${h.name}" />` : PORTRAIT(h, EMBLEMS, "c");
    const dv = $("#dVideo");
    if (m.video) { if (dv.dataset.src !== m.video + m.start) { dv.dataset.src = m.video + m.start; dv.classList.remove("is-ready"); setVideo(dv, m.video, m.start || 0); } dv.play().catch(() => {}); }
    $("#dGhost").textContent = h.name;
    $("#dCode").textContent = `// FILE ${h.code} — CLEARANCE LEVEL 10`;
    $("#dName").textContent = h.name;
    $("#dAlias").textContent = h.alias;
    $("#dBio").textContent = h.bio;
    $("#dStats").innerHTML = Object.entries(h.stats).map(([k, v]) =>
      `<div class="dstat"><span>${k}</span><div class="dstat__bar"><i data-v="${v}"></i></div><b>${v}</b></div>`).join("");
    setTimeout(() => $$(".dstat__bar i", dossier).forEach((b, j) => setTimeout(() => (b.style.transform = `scaleX(${b.dataset.v / 100})`), j * 90)), 650);
  }
  function openDossier(i, e) {
    dIdx = i;
    dossier.style.setProperty("--ox", `${e?.clientX ?? vw / 2}px`); dossier.style.setProperty("--oy", `${e?.clientY ?? vh / 2}px`);
    fillDossier(i);
    dossier.classList.add("is-open"); dossier.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden"; sfx.boom(); musicPick();
  }
  function closeDossier() {
    if (!dossier.classList.contains("is-open")) return;
    dossier.classList.remove("is-open"); dossier.setAttribute("aria-hidden", "true"); $("#dVideo").pause();
    document.body.style.overflow = ""; sfx.whoosh(); setTimeout(musicPick, 50);
  }
  function swapDossier(dir) {
    dossier.classList.add("is-swapping"); sfx.whoosh();
    setTimeout(() => { dIdx = (dIdx + dir + HEROES.length) % HEROES.length; fillDossier(dIdx); dossier.classList.remove("is-swapping"); musicPick(); }, 280);
  }
  $("#dossierClose").addEventListener("click", closeDossier);
  $("#dPrev").addEventListener("click", () => swapDossier(-1));
  $("#dNext").addEventListener("click", () => swapDossier(1));

  /* ─────────── TRAILER MODAL ─────────── */
  const modal = $("#trailerModal"), tv = $("#trailerVideo");
  function openTrailer() {
    if (!tv.src) tv.src = cfg.trailerVideo;
    modal.classList.add("is-open"); modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden"; tv.play().catch(() => {}); sfx.whoosh();
  }
  function closeTrailer() {
    if (!modal.classList.contains("is-open")) return;
    modal.classList.remove("is-open"); modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = ""; tv.pause();
  }
  $$("[data-open-trailer]").forEach((b) => b.addEventListener("click", openTrailer));
  $("#modalClose").addEventListener("click", closeTrailer);
  modal.addEventListener("click", (e) => e.target === modal && closeTrailer());
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") { closeTrailer(); closeDossier(); }
    if (dossier.classList.contains("is-open")) { if (e.key === "ArrowRight") swapDossier(1); if (e.key === "ArrowLeft") swapDossier(-1); }
  });

  /* ─────────── SHARD WIPE TRANSITIONS ─────────── */
  const wipe = $("#wipe"), wipeWord = $("#wipeWord");
  let wiping = false;
  $$("[data-transition]").forEach((a) => a.addEventListener("click", (e) => {
    const id = a.getAttribute("href");
    if (!id || !id.startsWith("#")) return;
    e.preventDefault();
    if (wiping) return; wiping = true;
    wipeWord.textContent = a.dataset.word || "ASSEMBLE";
    wipe.className = "wipe is-in"; sfx.whoosh();
    setTimeout(() => { wipe.classList.add("is-word"); sfx.boom(); }, 380);
    setTimeout(() => {
      const top = id === "#top" ? 0 : $(id).getBoundingClientRect().top + scrollY;
      scrollTo({ top, behavior: "instant" });
      wipe.className = "wipe is-out";
    }, 1050);
    setTimeout(() => { wipe.className = "wipe"; wiping = false; }, 1750);
  }));

  /* ─────────── HALL OF HEROES: 3D poster ring ─────────── */
  const ringEl = $("#ring");
  ringEl.innerHTML = HEROES.map((h, i) => {
    const m = media(h);
    return `<figure class="poster ${m.photo ? "has-photo" : ""}" style="--c:${h.color}" data-i="${i}" data-cursor="OPEN">
      ${m.photo ? `<img class="poster__img" src="${m.photo}" alt="${h.name}" loading="lazy" />` : ""}
      <div class="poster__art">
        <div class="poster__glow"></div><div class="poster__rays"></div>
        <div class="poster__em">${PORTRAIT(h, EMBLEMS, "b")}</div>
      </div>
      <figcaption class="poster__cap">
        <p class="poster__tag">${h.alias}</p>
        <h3 class="poster__name">${h.name}</h3>
        <p class="poster__credits">AN ASSEMBLE FAN PRODUCTION · FILE ${h.code} · IN EVERY TIMELINE</p>
      </figcaption>
    </figure>`;
  }).join("");
  const posters = $$(".poster", ringEl);
  posters.forEach((p) => p.addEventListener("click", (e) => openDossier(+p.dataset.i, e)));
  const posterName = $("#posterName"), posterIdx = $("#posterIdx"), postersEl = $("#posters");
  let ringR = 400, front = -1;

  /* ─────────── DOOMSDAY ─────────── */
  const doomCfg = cfg.doomsday || {};
  const doomAt = new Date(doomCfg.release || "2026-12-18T00:00:00").getTime();
  const dEls = ["dD", "dH", "dM", "dS"].map((id) => $("#" + id));
  function doomTick() {
    let ms = doomAt - Date.now();
    if (ms <= 0) { $("#doomCount").classList.add("is-live"); $("#doomRelease").textContent = "NOW IN THEATERS"; ms = 0; }
    const s = Math.floor(ms / 1000);
    [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].forEach((v, i) => {
      const t = String(v).padStart(2, "0"); if (dEls[i].textContent !== t) dEls[i].textContent = t;
    });
  }
  doomTick(); setInterval(doomTick, 1000);
  $("#doomRelease").textContent = `In theaters ${new Date(doomAt).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}`;
  const doomScreen = $("#doomScreen");
  if (doomCfg.trailer) {
    doomScreen.insertAdjacentHTML("afterbegin", `<video class="doom__media" src="${doomCfg.trailer}" controls playsinline preload="metadata" ${doomCfg.poster ? `poster="${doomCfg.poster}"` : ""}></video>`);
    doomScreen.classList.add("has-media");
  } else if (doomCfg.poster) {
    doomScreen.insertAdjacentHTML("afterbegin", `<img class="doom__media" src="${doomCfg.poster}" alt="Doomsday poster" />`);
    doomScreen.classList.add("has-media");
  }

  /* ─────────── THE ARCHIVE: original poster art + user images, parallax masonry, lightbox ─────────── */
  const P = (i, s) => PORTRAIT(HEROES[i], EMBLEMS, s);
  const HOOD = `<svg class="hood" viewBox="0 0 400 520"><defs><linearGradient id="hoodg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c2a20"/><stop offset="1" stop-color="#020302"/></linearGradient><linearGradient id="maskg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#cfd8d2"/><stop offset=".5" stop-color="#6b766f"/><stop offset="1" stop-color="#2b322e"/></linearGradient></defs>
    <path d="M200 30 Q312 40 330 210 L360 540 L40 540 L70 210 Q88 40 200 30 Z" fill="url(#hoodg)" stroke="#3dff8a" stroke-width="3"/>
    <path d="M200 92 Q268 100 272 200 Q268 300 200 318 Q132 300 128 200 Q132 100 200 92 Z" fill="#000"/>
    <path d="M200 128 Q252 134 254 206 Q250 278 200 292 Q150 278 146 206 Q148 134 200 128 Z" fill="url(#maskg)"/>
    <path d="M160 198 L190 204 L188 214 L162 210 Z M240 198 L210 204 L212 214 L238 210 Z" fill="#3dff8a"/><path d="M178 248 H222 M184 262 H216" stroke="#1a1f1c" stroke-width="5"/>
    <path d="M200 140 V190" stroke="#2b322e" stroke-width="3"/><circle cx="200" cy="420" r="26" fill="none" stroke="#3dff8a" stroke-width="3"/></svg>`;
  const TEAM = (s) => `<div class="pa__team">${[3, 1, 0, 2, 4, 5].map((i) => `<div>${P(i, s + i)}</div>`).join("")}</div>`;
  const ART = [
    { cls: "pa--team pa--red tall", title: "Avengers: Assemble", html: `${TEAM("t1")}<div class="pa__type"><small>EARTH'S MIGHTIEST</small><b>AVENGERS</b><em>ASSEMBLE</em></div>` },
    { cls: "pa--doom tall", title: "Doomsday — teaser", html: `<div class="pa__hood">${HOOD}</div><div class="pa__type"><b class="g">DOOMSDAY</b><em>12 . 18 . 26</em></div>` },
    { cls: "pa--solo", h: 2, title: "Thor — character poster", html: `<div class="pa__portrait">${P(2, "g2")}</div><div class="pa__type"><small>GOD OF THUNDER</small><b>THOR</b></div>` },
    { cls: "pa--quote", title: "Quote card", html: `<div class="pa__quote">NOT ALONE.<br/>NOT BROKEN.<br/><span>NOT FINISHED.</span></div>` },
    { cls: "pa--solo tall", h: 1, title: "Iron Man — character poster", html: `<div class="pa__portrait">${P(1, "g1")}</div><div class="pa__type"><small>GENIUS · BILLIONAIRE</small><b>IRON MAN</b></div>` },
    { cls: "pa--doom-wide", title: "Doomsday — lineup", html: `<div class="pa__team pa__team--doom">${[0, 1, 2].map((i) => `<div>${P(i, "dd" + i)}</div>`).join("")}<div class="pa__hood sm">${HOOD}</div>${[3, 4, 5].map((i) => `<div>${P(i, "dd" + i)}</div>`).join("")}</div><div class="pa__type"><b class="g">AVENGERS</b><em>D O O M S D A Y</em></div>` },
    { cls: "pa--solo", h: 0, title: "Captain America — character poster", html: `<div class="pa__portrait">${P(0, "g0")}</div><div class="pa__type"><small>THE FIRST AVENGER</small><b>CAPTAIN</b></div>` },
    { cls: "pa--team pa--violet", title: "Avengers: Endgame era", html: `${TEAM("t2")}<div class="pa__type"><small>PART OF THE JOURNEY IS THE END</small><b>ENDGAME</b></div>` },
    { cls: "pa--solo tall", h: 3, title: "Black Widow — character poster", html: `<div class="pa__portrait">${P(3, "g3")}</div><div class="pa__type"><small>THE SPY</small><b>WIDOW</b></div>` },
    { cls: "pa--doom", title: "Doomsday — the mask", html: `<div class="pa__hood big">${HOOD}</div><div class="pa__type"><em>EVERY TIMELINE ENDS</em><b class="g">HERE</b></div>` },
    { cls: "pa--solo", h: 4, title: "Hulk — character poster", html: `<div class="pa__portrait">${P(4, "g4")}</div><div class="pa__type"><small>THE STRONGEST THERE IS</small><b>HULK</b></div>` },
    { cls: "pa--team pa--gold tall", title: "Infinity era", html: `${TEAM("t3")}<div class="pa__type"><small>EVERYTHING IS AT STAKE</small><b>INFINITY</b><em>THE WAR BEGINS</em></div>` },
    { cls: "pa--solo", h: 5, title: "Hawkeye — character poster", html: `<div class="pa__portrait">${P(5, "g5")}</div><div class="pa__type"><small>NEVER MISSES</small><b>HAWKEYE</b></div>` },
    { cls: "pa--quote pa--quote-g", title: "Doomsday quote card", html: `<div class="pa__quote">HE DOESN'T WANT<br/>TO END THE WORLD.<br/><span>HE WANTS TO RULE IT.</span></div>` },
  ];
  const userImgs = (cfg.gallery || []).map((g) => ({ cls: `pa--img ${g.tall ? "tall" : ""}`, title: g.title || "", html: `<img src="${g.src}" alt="${g.title || ""}" loading="lazy" />` }));
  const tiles = [...userImgs, ...ART];
  const grid = $("#archiveGrid");
  const nCols = () => (innerWidth < 700 ? 2 : innerWidth < 1100 ? 3 : 4);
  let cols = [], colN = 0;
  function buildArchive() {
    colN = nCols();
    grid.innerHTML = Array.from({ length: colN }, () => `<div class="archive__col"></div>`).join("");
    cols = $$(".archive__col", grid);
    tiles.forEach((t, i) => cols[i % colN].insertAdjacentHTML("beforeend",
      `<figure class="pa ${t.cls}" ${t.h != null ? `style="--c:${HEROES[t.h].color}"` : ""} data-tile="${i}" data-cursor="VIEW">${t.html}<figcaption>${t.title}</figcaption></figure>`));
  }
  buildArchive();
  addEventListener("resize", () => { if (nCols() !== colN) buildArchive(); });
  const archiveEl = $("#archive");
  // lightbox
  const lb = $("#lightbox"), lbFrame = $("#lbFrame"), lbCap = $("#lbCap"); let lbI = 0;
  function showTile(i) {
    lbI = (i + tiles.length) % tiles.length; const t = tiles[lbI];
    lbFrame.className = "lightbox__frame"; void lbFrame.offsetWidth;
    lbFrame.innerHTML = `<figure class="pa ${t.cls}" ${t.h != null ? `style="--c:${HEROES[t.h].color}"` : ""}>${t.html.replace(/id="(hoodg|maskg)"/g, 'id="$1L"').replace(/url\(#(hoodg|maskg)\)/g, "url(#$1L)")}</figure>`;
    lbFrame.classList.add("in"); lbCap.textContent = t.title; sfx.whoosh();
  }
  grid.addEventListener("click", (e) => { const f = e.target.closest("[data-tile]"); if (!f) return; showTile(+f.dataset.tile); lb.classList.add("is-open"); document.body.style.overflow = "hidden"; sfx.impact(); });
  const closeLb = () => { lb.classList.remove("is-open"); document.body.style.overflow = ""; };
  $("#lbClose").addEventListener("click", closeLb); lb.addEventListener("click", (e) => e.target === lb && closeLb());
  $("#lbPrev").addEventListener("click", () => showTile(lbI - 1)); $("#lbNext").addEventListener("click", () => showTile(lbI + 1));
  addEventListener("keydown", (e) => { if (!lb.classList.contains("is-open")) return; if (e.key === "Escape") closeLb(); if (e.key === "ArrowRight") showTile(lbI + 1); if (e.key === "ArrowLeft") showTile(lbI - 1); });

  /* ─────────── CAMERA: dolly-in for [data-cam], cut between scenes ─────────── */
  const cams = $$("[data-cam]").map((el) => ({ el, top: 0 }));
  const scenes = $$("[data-scene]").map((el) => ({ el, name: el.dataset.scene, top: 0 }));
  const cutEl = $("#cut"), cutLabel = $("#cutLabel");
  let sceneIdx = -1, lastCut = 0;
  function cameraCut(i) {
    const now = performance.now(); if (now - lastCut < 450 || wiping) return; lastCut = now;
    cutLabel.textContent = `SCENE ${String(i + 1).padStart(2, "0")} — ${scenes[i].name}`;
    cutEl.classList.remove("go"); void cutEl.offsetWidth; cutEl.classList.add("go");
  }

  /* ─────────── REVEALS (IntersectionObserver, no scroll math) ─────────── */
  const revObs = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in");
    if (e.target.matches(".stat")) countUp(e.target.querySelector("b"));
    if (e.target.matches(".section-title, .quote")) sfx.boom(0.6);
    if (e.target.id === "snapItem") setTimeout(snapDust, 900);
    revObs.unobserve(e.target);
  }), { threshold: 0.08, rootMargin: "0px 0px -4% 0px" });
  $$("[data-split], .reveal-side, .quote, .stat, .doom").forEach((el) => revObs.observe(el));
  function countUp(el) {
    const to = +el.dataset.count, t0 = performance.now(), dur = 1800;
    (function step(now) {
      const p = clamp((now - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(to * e).toLocaleString();
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ─────────── THE SNAP: title turns to dust ─────────── */
  function snapDust() {
    if (reduced) return;
    const item = $("#snapItem"), h3 = $("#snapTitle"), c = $("#snapCanvas");
    const r = h3.getBoundingClientRect(), ir = item.getBoundingClientRect();
    const pad = 40, w = Math.ceil(r.width + pad * 2 + 260), h = Math.ceil(r.height + pad * 2 + 120);
    c.width = w; c.height = h; c.style.width = w + "px"; c.style.height = h + "px";
    c.style.left = (r.left - ir.left - pad) + "px"; c.style.top = (r.top - ir.top - pad - 60) + "px";
    const g = c.getContext("2d"), cs = getComputedStyle(h3);
    g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; g.textBaseline = "top"; g.fillStyle = cs.color;
    g.fillText(h3.textContent.toUpperCase(), pad, pad + 60 + (r.height - parseFloat(cs.fontSize)) / 2);
    const data = g.getImageData(0, 0, w, h).data, pts = [], step = 3;
    for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) if (data[(y * w + x) * 4 + 3] > 120) pts.push({ x, y, ox: x, vx: 0, vy: 0, d: (x / w) * 70 + Math.random() * 30 });
    item.classList.add("dusted"); sfx.whoosh();
    let f = 0;
    (function anim() {
      f++; g.clearRect(0, 0, w, h); g.fillStyle = cs.color;
      let alive = 0;
      for (const p of pts) {
        if (f > p.d) { p.vx += 0.12 + Math.random() * 0.15; p.vy -= 0.06 + Math.random() * 0.08; p.x += p.vx; p.y += p.vy; }
        const a = 1 - (f - p.d) / 70;
        if (f <= p.d || a > 0) { alive++; g.globalAlpha = f <= p.d ? 1 : Math.max(a, 0); g.fillRect(p.x, p.y, 2.4, 2.4); }
      }
      g.globalAlpha = 1;
      if (alive && f < 260) requestAnimationFrame(anim);
      else { g.clearRect(0, 0, w, h); setTimeout(() => item.classList.remove("dusted"), 900); }
    })();
  }

  /* ─────────── LAYOUT CACHE ─────────── */
  const nav = $("#nav"), bar = $("#progressBar");
  const heroEl = $("#hero"), heroMedia = $("#heroMedia"), heroHud = $("#heroHud"), heroScroll = $("#heroScroll"), heroFlash = $("#heroFlash");
  const lbT = $("#lbT"), lbB = $("#lbB");
  const maskEl = $("#assemble"), maskWord = $("#maskWord"), maskLayer = $("#maskLayer"), maskCaption = $("#maskCaption");
  const manifesto = $("#manifesto"), sagaEl = $("#saga"), sagaFill = $("#sagaFill");
  const quoteEl = $("#quote"), quoteVid = $("#quoteVideo"), quoteText = $("#quoteText");
  const frame = $("#trailerFrame"), framePrev = $("#trailerPreview");
  const mq = [$("#mq1"), $("#mq2")], mqX = [0, 0]; let mqW = [1, 1];
  const L = {};
  const absTop = (el) => { let t = 0; while (el) { t += el.offsetTop; el = el.offsetParent; } return t; };
  function measure() {
    vw = innerWidth; vh = innerHeight;
    L.max = document.documentElement.scrollHeight - vh;
    L.heroH = heroEl.offsetHeight;
    L.maskTop = absTop(maskEl); L.maskH = maskEl.offsetHeight;
    L.manTop = absTop(manifesto); L.manH = manifesto.offsetHeight;
    L.sagaTop = absTop(sagaEl); L.sagaH = sagaEl.offsetHeight;
    L.quoteTop = absTop(quoteEl); L.quoteH = quoteEl.offsetHeight;
    L.frameTop = absTop(frame); L.frameH = frame.offsetHeight;
    // sticky elements report their stuck offset, so derive natural tops from heights
    let pt = absTop(panelsWrap);
    panels.forEach((p) => { p.top = pt; pt += p.el.offsetHeight; });
    mqW = mq.map((m) => m.scrollWidth / 2 || 1);
    L.postTop = absTop(postersEl); L.postH = postersEl.offsetHeight;
    L.archTop = absTop(archiveEl); L.archH = archiveEl.offsetHeight;
    ringR = Math.round((posters[0].offsetWidth / (2 * Math.tan(Math.PI / HEROES.length))) * 1.3);
    posters.forEach((p, i) => (p.style.transform = `rotateY(${i * (360 / HEROES.length)}deg) translateZ(${ringR}px)`));
    cams.forEach((c) => { c.el.style.transform = ""; c.top = absTop(c.el); });
    scenes.forEach((s) => (s.top = absTop(s.el)));
    sizeCanvas();
    lastScroll = -1;
  }
  new ResizeObserver(() => measure()).observe(document.body);
  addEventListener("resize", measure);

  /* ─────────── THE LOOP ─────────── */
  let lastScroll = -1, prevY = scrollY, vel = 0, lastT = performance.now(), lastNavY = 0, wordsOn = -1, maskZone = 0, heroZone = 0;
  const clock = $("#clock"); let lastSec = -1;
  function frameLoop(now) {
    requestAnimationFrame(frameLoop);
    const dt = Math.min(50, now - lastT) / 16.667; lastT = now;
    const y = scrollY;
    vel = lerp(vel, y - prevY, 0.2); prevY = y;

    // cursor (dot is exact, ring trails slightly)
    if (finePointer) {
      const k = 1 - Math.pow(1 - 0.32, dt);
      ring.x = lerp(ring.x, mouse.x, k); ring.y = lerp(ring.y, mouse.y, k);
      dot.style.transform = `translate3d(${mouse.x}px,${mouse.y}px,0)`;
      cursor.style.transform = `translate3d(${ring.x}px,${ring.y}px,0)`;
    }
    par.x = lerp(par.x, mouse.nx, 0.08 * dt); par.y = lerp(par.y, mouse.ny, 0.08 * dt);

    // marquee driven by scroll velocity
    const boost = 1 + Math.min(Math.abs(vel) * 0.35, 18);
    mqX[0] = (mqX[0] - 1.1 * boost * dt) % mqW[0];
    mqX[1] = (mqX[1] + 0.9 * boost * dt) % mqW[1];
    if (y < L.manTop + vh) {
      mq[0].style.transform = `translate3d(${mqX[0]}px,0,0) rotate(-2.5deg)`;
      mq[1].style.transform = `translate3d(${mqX[1] - mqW[1]}px,0,0) rotate(1.5deg)`;
    }

    // hero (always runs while visible so mouse parallax stays alive)
    const heroRange = L.heroH - vh;
    const hp = clamp(y / heroRange);
    if (y < L.heroH) {
      if (!reduced) drawEnergy(now);
      const ts = 1 + Math.pow(hp, 2.4) * 30;
      heroTitle.style.transform = `translate3d(${par.x * -30}px,${par.y * -20}px,0) scale(${ts})`;
      heroTitle.style.opacity = 1 - range(hp, 0.6, 0.85);
      heroMedia.style.transform = `translate3d(${par.x * 30}px,${par.y * 20}px,0) scale(${1.12 + hp * 0.6})`;
      heroMedia.style.opacity = 1 - range(hp, 0.9, 1) * 0.5;
      heroHud.style.transform = `translate3d(${par.x * -12}px,${par.y * -12}px,0) scale(${1 + hp * 0.5})`;
      heroHud.style.opacity = 1 - range(hp, 0, 0.35);
      const lb = 1 - range(hp, 0, 0.3);
      lbT.style.transform = `scaleY(${lb})`; lbB.style.transform = `scaleY(${lb})`;
      heroScroll.style.opacity = 1 - range(hp, 0, 0.1);
      if (heroReady) heroIns.forEach((el, i) => { const o = 1 - range(hp, 0.02 + i * 0.03, 0.22 + i * 0.03); el.style.opacity = o; el.style.transform = `translate3d(0,${(1 - o) * -60}px,0)`; });
      heroFlash.style.opacity = hp < 0.78 ? 0 : hp < 0.9 ? range(hp, 0.78, 0.9) * 0.95 : 0.95 * (1 - range(hp, 0.9, 1));
      const hz = hp < 0.35 ? 0 : hp < 0.86 ? 1 : 2;
      if (hz !== heroZone) { if (hz === 1 && heroZone === 0) sfx.riser(); if (hz === 2) sfx.boom(1.1); heroZone = hz; }
    }
    sfx.scroll(vel);

    if (y !== lastScroll) {
      // progress + nav
      bar.style.transform = `scaleX(${clamp(y / L.max)})`;
      nav.classList.toggle("is-scrolled", y > 60);
      if (Math.abs(y - lastNavY) > 6) { nav.classList.toggle("is-hidden", y > lastNavY && y > vh); lastNavY = y; }

      // manifesto words
      if (y > L.manTop - vh && y < L.manTop + L.manH) {
        const on = Math.ceil(range(y, L.manTop - vh * 0.9, L.manTop + L.manH * 0.45 - vh * 0.55) * words.length);
        if (on !== wordsOn) { words.forEach((w, i) => w.classList.toggle("on", i < on)); wordsOn = on; }
      }

      // video-in-text zoom
      if (y > L.maskTop - vh && y < L.maskTop + L.maskH) {
        const p = range(y, L.maskTop, L.maskTop + L.maskH - vh);
        const s = p < 0.12 ? lerp(0.85, 1, easeOut(p / 0.12)) : 1 + easeIn(range(p, 0.18, 0.8)) * 55;
        maskWord.style.transform = `scale(${s})`;
        const zone = p < 0.18 ? 0 : p < 0.7 ? 1 : 2; // 1 = zooming, 2 = through
        if (zone !== maskZone) { if (zone === 1 && maskZone === 0) sfx.riser(); if (zone === 2) sfx.boom(1); maskZone = zone; }
        maskLayer.style.opacity = 0.9 - range(p, 0.6, 0.78) * 0.9;
        const c = range(p, 0.72, 0.86);
        maskCaption.style.opacity = c; maskCaption.style.transform = `translate3d(0,${(1 - c) * 60}px,0)`;
      }

      // stacked panels
      for (let i = 0; i < panels.length; i++) {
        const P = panels[i];
        panelVideo(P, y > P.top - vh * 1.6 && y < P.top + vh * 1.2);
        if (y < P.top - vh * 1.05 || y > P.top + vh * 2.1) { if (P.active) { P.active = false; P.el.classList.remove("is-active"); } continue; }
        const e = range(y, P.top - vh, P.top);
        const n = panels[i + 1]; const c = n ? range(y, n.top - vh, n.top) : 0;
        const clip = e >= 1 ? "none" : `polygon(0 ${(1 - e) * 26}%, 100% 0, 100% 100%, 0 100%)`;
        if (clip !== P.last) { P.el.style.clipPath = clip; P.last = clip; }
        P.inner.style.transform = `translate3d(0,${-c * 8}vh,0) scale(${1 - c * 0.14})`;
        P.shade.style.opacity = c * 0.85;
        const g = e + c;
        P.ghost.style.transform = `translate3d(${(0.55 - g * 0.6) * vw}px,0,0)`;
        P.emblem.style.transform = `translate3d(0,${(1 - easeOut(e)) * 30}vh,0) rotate(${(g - 1) * 6}deg) scale(${0.8 + easeOut(e) * 0.2 - c * 0.1})`;
        const act = e > 0.55 && c < 0.6;
        if (act !== P.active) { P.active = act; P.el.classList.toggle("is-active", act); if (act) { const s = sfx.on && synth(); s ? s.signature(HEROES[i].emblem, 0.6) : sfx.impact(); } }
      }

      // poster ring spins with scroll
      if (y > L.postTop - vh && y < L.postTop + L.postH) {
        const step = 360 / HEROES.length;
        const ang = -range(y, L.postTop, L.postTop + L.postH - vh) * step * (HEROES.length - 1);
        ringEl.style.transform = `translate3d(0,0,${-ringR}px) rotateY(${ang}deg)`;
        posters.forEach((p, i) => {
          const rel = ((i * step + ang) % 360 + 540) % 360 - 180; // -180..180, 0 = facing camera
          p.style.opacity = Math.max(0.12, (Math.cos(rel * Math.PI / 180) + 1) / 2).toFixed(3);
        });
        const f = ((Math.round(-ang / step) % HEROES.length) + HEROES.length) % HEROES.length;
        if (f !== front) { front = f; posterName.textContent = HEROES[f].name; posterIdx.textContent = `0${f + 1}`; postersEl.style.setProperty("--c", HEROES[f].color); sfx.tick(); }
      }

      // archive columns drift at different speeds
      if (y > L.archTop - vh && y < L.archTop + L.archH) {
        const ap = range(y, L.archTop - vh, L.archTop + L.archH) - 0.5;
        cols.forEach((c, i) => (c.style.transform = `translate3d(0,${ap * [40, -160, 90, -220][i % 4]}px,0)`));
      }

      // camera dolly-in for marked blocks
      for (const c of cams) {
        if (y < c.top - vh * 1.1 || y > c.top + vh) continue;
        const t = easeOut(range(y, c.top - vh, c.top - vh * 0.72));
        c.el.style.transform = t >= 1 ? "" : `perspective(1400px) translate3d(0,${(1 - t) * 90}px,0) rotateX(${(1 - t) * 16}deg) scale(${0.9 + t * 0.1})`;
        c.el.style.opacity = (0.55 + t * 0.45).toFixed(3);
      }

      // which scene is on screen → sound palette + camera cut
      let si = 0; for (let i = 0; i < scenes.length; i++) if (scenes[i].top <= y + vh * 0.5) si = i;
      if (si !== sceneIdx) { if (sceneIdx !== -1) cameraCut(si); sceneIdx = si; sfx.scene(scenes[si].name); document.body.dataset.scene = scenes[si].name; }
      musicPick();

      // saga line
      if (y > L.sagaTop - vh && y < L.sagaTop + L.sagaH) sagaFill.style.transform = `scaleY(${range(y + vh * 0.6, L.sagaTop + vh * 0.5, L.sagaTop + L.sagaH - vh * 0.2)})`;

      // quote parallax
      if (y > L.quoteTop - vh && y < L.quoteTop + L.quoteH) {
        const q = range(y, L.quoteTop - vh, L.quoteTop + L.quoteH);
        quoteVid.style.transform = `translate3d(0,${(q - 0.5) * -16}vh,0) scale(1.05)`;
        quoteText.style.transform = `scale(${1.18 - q * 0.3})`;
      }

      // trailer frame opens as it scrolls in
      if (y > L.frameTop - vh && y < L.frameTop + L.frameH) {
        const t = easeOut(range(y, L.frameTop - vh, L.frameTop - vh * 0.15));
        frame.style.clipPath = t >= 1 ? "none" : `inset(${(1 - t) * 16}% ${(1 - t) * 26}% round 6px)`;
        framePrev.style.transform = `scale(${1.35 - t * 0.35})`;
      }
      lastScroll = y;
    }

    const sec = Math.floor(Date.now() / 1000);
    if (sec !== lastSec) { lastSec = sec; clock.textContent = new Date().toLocaleTimeString("en-GB"); }
  }

  /* ─────────── CINEMATIC INTRO: sound gate → hero roll call → reveal ─────────── */
  const intro = $("#intro"), gate = $("#gate"), introSkip = $("#introSkip"), introCanvas = $("#introCanvas"), introStage = $("#introStage");
  const M = window.ASSEMBLE_MONTAGE, MT = M.T;
  const film = M.create(introCanvas);
  const seen = (() => { try { return localStorage.getItem("assembleIntroSeen") === "1"; } catch { return false; } })();
  if (seen) $("#replayIntro").hidden = false;
  let introDone = false, playing = false;
  const filmReady = Promise.race([Promise.all([document.fonts?.ready, film.load()]), new Promise((r) => setTimeout(r, 2500))]);
  function sizeFilm() { film.size(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, 1.5)); }
  sizeFilm(); addEventListener("resize", () => !introDone && sizeFilm());

  async function playFilm(full) {
    await filmReady;
    gate.classList.add("is-gone"); introSkip.hidden = false; playing = true;
    const synth = sfx.on ? M.makeSynth(...Object.values(sfx.io())) : null;
    const from = full ? 0 : MT.FIN - 0.2;
    const cues = film.cues().filter((c) => c.t >= from);
    const t0 = performance.now();
    (function frame(now) {
      if (introDone) return;
      const t = from + (now - t0) / 1000;
      film.draw(t);
      while (cues.length && cues[0].t <= t) { const c = cues.shift(); synth?.hit[c.k]?.(); }
      if (t >= MT.END) return finale();
      requestAnimationFrame(frame);
    })(t0);
  }
  function finale() {
    if (introDone) return; introDone = true; setTimeout(syncMusic, 1400);
    try { localStorage.setItem("assembleIntroSeen", "1"); } catch {}
    gate.classList.add("is-gone"); introSkip.hidden = true;
    introStage.classList.add("is-out");
    setTimeout(() => {
      intro.classList.add("is-open");
      document.body.classList.remove("is-loading");
      measure(); startHero();
    }, 120);
    setTimeout(() => intro.classList.add("is-gone"), 1400);
  }
  $("#enterSound").addEventListener("click", () => { setSound(true); playFilm(!seen); });
  $("#enterMute").addEventListener("click", () => { setSound(false); playFilm(!seen); });
  $("#replayIntro").addEventListener("click", () => { setSound(true); playFilm(true); });
  introSkip.addEventListener("click", finale);
  addEventListener("keydown", (e) => { if (playing && !introDone && (e.key === "Escape" || e.key === " ")) finale(); });
  if (reduced) finale();

  function startHero() {
    heroTitle.classList.add("in");
    const landAt = 850 + (HEROES.length + 2) * 65;
    setTimeout(() => {
      heroTitle.classList.add("landed");
      heroPin.classList.remove("shake"); void heroPin.offsetWidth; heroPin.classList.add("shake");
      shockwave(vw / 2, vh / 2, 1.4);
    }, landAt);
    heroIns.forEach((el, i) => setTimeout(() => el.classList.add("in"), landAt + 150 + i * 160));
    setTimeout(() => { heroIns.forEach((el) => (el.style.transition = "none")); heroReady = true; lastScroll = -1; }, landAt + 1600);
    setInterval(() => { heroTitle.classList.remove("glitch"); void heroTitle.offsetWidth; heroTitle.classList.add("glitch"); }, 4800);
  }

  measure();
  requestAnimationFrame(frameLoop);

  /* ─────────── HERO POWERS: one signature effect + sound per hero ─────────── */
  const fxc = document.createElement("canvas"); fxc.className = "fx-layer"; document.body.appendChild(fxc);
  const fx = fxc.getContext("2d");
  let fxList = [], fxNew = [], fxRunning = false, fxSynth = null;
  const synth = () => (sfx.on ? (fxSynth ||= M.makeSynth(...Object.values(sfx.io()))) : null);
  function sizeFx() { const d = Math.min(devicePixelRatio || 1, 1.5); fxc.width = innerWidth * d; fxc.height = innerHeight * d; fx.setTransform(d, 0, 0, d, 0, 0); }
  sizeFx(); addEventListener("resize", sizeFx);
  const jag = (x1, y1, x2, y2, n = 10, amp = 40) => { const p = [[x1, y1]]; for (let i = 1; i < n; i++) { const k = i / n; p.push([lerp(x1, x2, k) + (Math.random() - 0.5) * amp, lerp(y1, y2, k) + (Math.random() - 0.5) * amp]); } p.push([x2, y2]); return p; };
  const line = (pts, c, w, a) => { fx.globalAlpha = a; fx.strokeStyle = c; fx.lineWidth = w; fx.beginPath(); pts.forEach(([x, y], i) => (i ? fx.lineTo(x, y) : fx.moveTo(x, y))); fx.stroke(); };
  function burst(x, y, c, n = 40, sp = 8) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = Math.random() * sp + 2; fxNew.push({ k: "spark", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c, life: 1 }); } }
  const POWERS = {
    shield(x, y, c) { const tx = innerWidth * 0.12, ty = innerHeight * 0.3; fxList.push({ k: "shield", x, y, tx, ty, c, t: 0, dur: 1.3, hit: false }); synth()?.hit.shieldThrow(); },
    reactor(x, y, c) { fxList.push({ k: "charge", x, y, c, t: 0, dur: 0.36 }, { k: "beam", x, y, c, t: -0.36, dur: 0.7 }); synth()?.hit.reactor(); },
    storm(x, y, c) { for (let i = 0; i < 5; i++) fxList.push({ k: "bolt", x: x + (Math.random() - 0.5) * 500, y: y + (Math.random() - 0.3) * 200, c, t: -i * 0.08, dur: 0.5 }); fxList.push({ k: "flash", c: "#dff8ff", t: 0, dur: 0.35 }); synth()?.hit.storm(); },
    hourglass(x, y, c) { fxList.push({ k: "arcs", x, y, c, t: 0, dur: 0.9 }); synth()?.hit.hourglass(); },
    fist(x, y, c) {
      // the roar builds first (rumble + green pulse), then the smash lands
      const cracks = Array.from({ length: 9 }, (_, i) => jag(x, y, x + Math.cos(i * 0.7 + Math.random()) * 520, y + Math.sin(i * 0.7 + Math.random()) * 420, 9, 50));
      fxList.push({ k: "roar", x, y, c, t: 0, dur: 1.15 }, { k: "smash", x, y, c, t: -1.15, dur: 1.4, cracks });
      synth()?.hit.fist(); navigator.vibrate?.([300, 60, 300, 400, 200]);
      setTimeout(() => { burst(x, y, c, 70, 14); shakeBody(); }, 1150);
    },
    arrow(x, y, c) { for (let i = 0; i < 6; i++) fxList.push({ k: "arrow", x: -40, y: y + (Math.random() - 0.5) * 360, tx: x + (Math.random() - 0.5) * 320, ty: y + (Math.random() - 0.5) * 260, c, t: -i * 0.09, dur: 0.38, hit: false }); synth()?.hit.arrowShot(); },
  };
  function shakeBody() { const m = $(".panel.is-active") || heroPin; m.classList.remove("shake"); void m.offsetWidth; m.classList.add("shake"); setTimeout(() => m.classList.remove("shake"), 500); }
  function unleash(i, el) {
    const h = HEROES[i], r = el.getBoundingClientRect();
    if (h.emblem !== "fist") navigator.vibrate?.([25, 30, 50]);
    POWERS[h.emblem](r.left + r.width / 2, r.top + r.height * 0.55, h.color);
    const panel = el.closest(".panel"); if (panel) { panel.classList.remove("powered"); void panel.offsetWidth; panel.classList.add("powered"); }
    if (!fxRunning) { fxRunning = true; lastFx = performance.now(); requestAnimationFrame(fxLoop); }
  }
  let lastFx = 0, lastThunk = 0;
  function fxLoop(now) {
    const dt = Math.min(0.05, (now - lastFx) / 1000); lastFx = now;
    fx.clearRect(0, 0, innerWidth, innerHeight);
    fx.globalCompositeOperation = "lighter"; fx.lineCap = "round"; fx.lineJoin = "round";
    fxList = fxList.filter((e) => {
      if (e.k === "spark") { e.x += e.vx; e.y += e.vy; e.vy += 0.15; e.vx *= 0.96; e.life -= dt * 1.4; fx.globalAlpha = Math.max(e.life, 0); fx.fillStyle = e.c; fx.fillRect(e.x - 2, e.y - 2, 4, 4); return e.life > 0; }
      e.t += dt; const u = e.t / e.dur; if (u < 0) return true; if (u > 1) return false;
      if (e.k === "shield") {
        const go = u < 0.5 ? easeOut(u * 2) : 1 - easeIn((u - 0.5) * 2), px = lerp(e.x, e.tx, go), py = lerp(e.y, e.ty, go) - Math.sin(go * Math.PI) * 120;
        if (u >= 0.5 && !e.hit) { e.hit = true; burst(e.tx, e.ty, e.c, 40, 9); synth()?.hit.shield(); }
        fx.save(); fx.translate(px, py); fx.rotate(e.t * 22);
        [[60, e.c], [44, "#fff"], [28, e.c]].forEach(([r, col]) => { fx.globalAlpha = 0.9; fx.strokeStyle = col; fx.lineWidth = 9; fx.beginPath(); fx.arc(0, 0, r, 0, 6.283); fx.stroke(); });
        fx.fillStyle = "#fff"; fx.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, rr = k % 2 ? 7 : 17; fx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } fx.fill(); fx.restore();
      } else if (e.k === "beam") {
        const a = u < 0.15 ? u / 0.15 : 1 - easeIn((u - 0.15) / 0.85), ex = -50;
        line([[e.x, e.y], [ex, e.y - 40]], e.c, 70 * a, 0.35); line([[e.x, e.y], [ex, e.y - 40]], "#e8fbff", 18 * a, 0.95);
        for (let k = 0; k < 3; k++) { fx.globalAlpha = (1 - u) * 0.8; fx.strokeStyle = e.c; fx.lineWidth = 4; fx.beginPath(); fx.arc(e.x, e.y, 30 + ((u * 3 + k / 3) % 1) * 140, 0, 6.283); fx.stroke(); }
        if (u < 0.05) burst(e.x, e.y, "#bff3ff", 10, 6);
      } else if (e.k === "bolt") {
        if (!e.pts || Math.random() < 0.35) e.pts = jag(e.x + (Math.random() - 0.5) * 120, -20, e.x, e.y, 12, 70);
        const a = 1 - u; line(e.pts, e.c, 16, a * 0.35); line(e.pts, "#ffffff", 3, a);
        if (u < 0.1) burst(e.x, e.y, e.c, 6, 6);
      } else if (e.k === "charge") {
        const r = 16 + u * 26; fx.globalAlpha = 0.35 + u * 0.6; fx.fillStyle = "#e8fbff"; fx.beginPath(); fx.arc(e.x, e.y, r * 0.5, 0, 6.283); fx.fill();
        for (let k = 0; k < 3; k++) { fx.globalAlpha = u * 0.8; fx.strokeStyle = e.c; fx.lineWidth = 3; fx.beginPath(); fx.arc(e.x, e.y, (1 - ((u * 2 + k / 3) % 1)) * 160, 0, 6.283); fx.stroke(); }
      } else if (e.k === "roar") {
        for (let k = 0; k < 4; k++) { const q = (u * 2.5 + k / 4) % 1; fx.globalAlpha = (1 - q) * 0.5; fx.strokeStyle = e.c; fx.lineWidth = 14 * (1 - q); fx.beginPath(); fx.arc(e.x, e.y, 40 + q * 420, 0, 6.283); fx.stroke(); }
        fx.globalAlpha = 0.12 * Math.sin(u * Math.PI); fx.fillStyle = e.c; fx.fillRect(0, 0, innerWidth, innerHeight);
      } else if (e.k === "flash") {
        fx.globalAlpha = (1 - u) * 0.55; fx.fillStyle = e.c; fx.fillRect(0, 0, innerWidth, innerHeight);
      } else if (e.k === "arcs") {
        for (let k = 0; k < 5; k++) { const a1 = Math.random() * 6.283, a2 = a1 + 1 + Math.random() * 2, r = 120 + Math.random() * 120; const p = jag(e.x + Math.cos(a1) * r, e.y + Math.sin(a1) * r, e.x + Math.cos(a2) * r, e.y + Math.sin(a2) * r, 8, 36); line(p, e.c, 10, (1 - u) * 0.3); line(p, "#fff", 2, 1 - u); }
      } else if (e.k === "smash") {
        const a = 1 - easeIn(u);
        e.cracks.forEach((p) => { const n = Math.ceil(p.length * Math.min(1, u * 5)); line(p.slice(0, n), e.c, 12, a * 0.3); line(p.slice(0, n), "#fff", 3, a); });
        fx.globalAlpha = a; fx.strokeStyle = e.c; fx.lineWidth = 20 * a; fx.beginPath(); fx.arc(e.x, e.y, easeOut(u) * 700, 0, 6.283); fx.stroke();
      } else if (e.k === "arrow") {
        const k = easeIn(u), px = lerp(e.x, e.tx, k), py = lerp(e.y, e.ty, k), ang = Math.atan2(e.ty - e.y, e.tx - e.x);
        fx.save(); fx.translate(px, py); fx.rotate(ang); fx.globalAlpha = 1; fx.strokeStyle = "#fff"; fx.lineWidth = 3; fx.beginPath(); fx.moveTo(-70, 0); fx.lineTo(0, 0); fx.stroke();
        fx.fillStyle = e.c; fx.beginPath(); fx.moveTo(10, 0); fx.lineTo(-6, -7); fx.lineTo(-6, 7); fx.fill(); line([[-200, 0], [-70, 0]], e.c, 6, 0.3); fx.restore();
        if (u > 0.95 && !e.hit) { e.hit = true; burst(e.tx, e.ty, e.c, 30, 8); if (now - lastThunk > 120) { lastThunk = now; synth()?.hit.arrow(0.7); } }
      }
      return true;
    });
    if (fxNew.length) { fxList = fxList.concat(fxNew); fxNew = []; }
    fx.globalAlpha = 1; fx.globalCompositeOperation = "source-over";
    if (fxList.length) requestAnimationFrame(fxLoop); else { fx.clearRect(0, 0, innerWidth, innerHeight); fxRunning = false; }
  }
  // buttons on each panel + click the portrait itself
  panels.forEach((P, i) => {
    const open = $(".panel__open", P.el);
    open.insertAdjacentHTML("beforebegin", `<button class="btn btn--ghost panel__power" data-cursor="POWER"><span>⚡ Unleash power</span></button>`);
    $(".panel__power", P.el).addEventListener("click", () => unleash(i, P.emblem));
    P.emblem.addEventListener("click", () => unleash(i, P.emblem));
    P.emblem.dataset.cursor = "POWER";
  });
  posters.forEach((p, i) => p.addEventListener("pointerenter", () => sfx.on && synth()?.tone(600 + i * 80, 900 + i * 80, 0.15, 0.04, "triangle")));

  /* ─────────── TEAM-UP: replay the "ASSEMBLE" finale on demand ─────────── */
  function teamUp() {
    if (!introDone) return;
    intro.classList.remove("is-gone", "is-open"); introStage.classList.remove("is-out"); gate.classList.add("is-gone");
    sizeFilm();
    const s = synth(), from = MT.FIN - 0.1, cues = film.cues().filter((c) => c.t >= from), t0 = performance.now();
    (function frame(now) {
      const t = from + (now - t0) / 1000;
      film.draw(t);
      while (cues.length && cues[0].t <= t) { const c = cues.shift(); s?.hit[c.k]?.(); }
      if (t < MT.END) return requestAnimationFrame(frame);
      intro.classList.add("is-open"); introStage.classList.add("is-out");
      setTimeout(() => intro.classList.add("is-gone"), 1200);
    })(t0);
  }
  $$("[data-teamup]").forEach((b) => b.addEventListener("click", teamUp));

  /* ─────────── ENLIST ─────────── */
  $("#enlistForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = e.target.querySelector("input").value.trim() || "Recruit";
    const ok = $("#enlistOk");
    ok.hidden = false;
    ok.textContent = `WELCOME TO THE INITIATIVE, ${name.toUpperCase()}. STAND BY FOR ORDERS.`;
    e.target.reset(); sfx.boom();
    const r = e.target.getBoundingClientRect();
    ok.animate([{ opacity: 0, transform: "translateY(20px)" }, { opacity: 1, transform: "none" }], { duration: 600, easing: "cubic-bezier(.16,1,.3,1)" });
  });

  /* ─────────── MOBILE MENU ─────────── */
  const navEl = $("#nav"), burger = $("#navBurger");
  const setMenu = (open) => { navEl.classList.toggle("menu-open", open); burger.setAttribute("aria-expanded", open); burger.setAttribute("aria-label", open ? "Close menu" : "Open menu"); document.documentElement.classList.toggle("no-scroll", open); };
  burger.addEventListener("click", () => { setMenu(!navEl.classList.contains("menu-open")); sfx.tick(); });
  $$(".nav__links a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  addEventListener("keydown", (e) => e.key === "Escape" && setMenu(false));

  /* ─────────── WHICH AVENGER ARE YOU? ─────────── */
  // keys are indexes into HEROES: 0 Cap, 1 Iron Man, 2 Thor, 3 Widow, 4 Hulk, 5 Hawkeye
  const QUIZ = [
    { q: "Pick your weapon.", a: [
      ["A round shield", { 0: 3 }], ["A suit you built yourself", { 1: 3 }], ["Lightning on call", { 2: 3 }],
      ["Wits and wrist gadgets", { 3: 3 }], ["Pure, unstoppable strength", { 4: 3 }], ["A bow and one perfect shot", { 5: 3 }] ] },
    { q: "The battle is going badly. You…", a: [
      ["Rally everyone and hold the line", { 0: 2, 2: 1 }], ["Invent a new plan in ten seconds", { 1: 2, 4: 1 }],
      ["Go all in, full power", { 2: 2, 4: 1 }], ["Slip behind enemy lines", { 3: 2, 5: 1 }],
      ["Take the shot nobody else can", { 5: 2, 3: 1 }], ["Let the anger do the talking", { 4: 2, 1: 1 }] ] },
    { q: "Your perfect day off?", a: [
      ["Old records and a sunrise run", { 0: 2 }], ["Tinkering in the lab", { 1: 2, 4: 1 }], ["A loud feast with friends", { 2: 2 }],
      ["Reading every room at a party", { 3: 2 }], ["Quiet time with family on the farm", { 5: 2 }], ["Somewhere calm. Very calm.", { 4: 2 }] ] },
  ];
  const mz = { card: $("#matchCard"), bar: $("#matchBar"), step: $("#matchStep"), q: $("#matchQ"), opts: $("#matchOpts"), res: $("#matchResult") };
  let qi = 0, score = [];
  function quizStart() { qi = 0; score = HEROES.map(() => 0); mz.res.hidden = true; mz.card.hidden = false; quizShow(); }
  function quizShow() {
    const Q = QUIZ[qi];
    mz.step.textContent = `QUESTION 0${qi + 1} / 0${QUIZ.length}`;
    mz.bar.style.transform = `scaleX(${qi / QUIZ.length})`;
    mz.q.textContent = Q.q;
    mz.opts.innerHTML = Q.a.map(([t], k) => `<button class="match__opt" data-k="${k}" style="--d:${k * 0.05}s"><b>${String.fromCharCode(65 + k)}</b><span>${t}</span></button>`).join("");
    mz.card.classList.remove("is-in"); void mz.card.offsetWidth; mz.card.classList.add("is-in");
  }
  mz.opts.addEventListener("click", (e) => {
    const b = e.target.closest(".match__opt"); if (!b || mz.card.classList.contains("is-busy")) return;
    Object.entries(QUIZ[qi].a[+b.dataset.k][1]).forEach(([h, v]) => (score[h] += v));
    b.classList.add("is-picked"); mz.card.classList.add("is-busy"); sfx.tick(); navigator.vibrate?.(15);
    setTimeout(() => { mz.card.classList.remove("is-busy"); qi++; qi < QUIZ.length ? quizShow() : quizResult(); }, 380);
  });
  function quizResult() {
    const best = score.indexOf(Math.max(...score)), h = HEROES[best], pct = Math.min(99, 72 + score[best] * 4);
    mz.card.hidden = true; mz.res.hidden = false; mz.res.style.setProperty("--c", h.color); $("#match").style.setProperty("--c", h.color); mz.res.dataset.hero = best;
    $("#matchPortrait").innerHTML = PORTRAIT(h, EMBLEMS, "q");
    $("#matchPct").textContent = `${pct}% MATCH · ${h.code}`;
    $("#matchAlias").textContent = h.alias;
    $("#matchName").innerHTML = [...h.name].map((c, j) => `<span style="animation-delay:${0.25 + j * 0.04}s">${c === " " ? "&nbsp;" : c}</span>`).join("");
    $("#matchBio").textContent = h.bio;
    mz.res.classList.remove("is-in"); void mz.res.offsetWidth; mz.res.classList.add("is-in");
    sfx.boom(1); musicPick();
    setTimeout(() => unleash(best, $("#matchPortrait")), 700);
  }
  $("#matchPower").addEventListener("click", () => unleash(+mz.res.dataset.hero, $("#matchPortrait")));
  $("#matchPortrait").addEventListener("click", () => unleash(+mz.res.dataset.hero, $("#matchPortrait")));
  $("#matchAgain").addEventListener("click", () => { quizStart(); mz.card.scrollIntoView({ behavior: "smooth", block: "center" }); });
  $("#matchShare").addEventListener("click", async () => {
    const h = HEROES[+mz.res.dataset.hero], text = `I got ${h.name} on the ASSEMBLE hero match. Which Avenger are you?`, url = location.href.split("#")[0] + "#match";
    const lbl = $("#matchShare span");
    try {
      if (navigator.share) await navigator.share({ title: "Which Avenger are you?", text, url });
      else { await navigator.clipboard.writeText(`${text} ${url}`); lbl.textContent = "Link copied ✓"; setTimeout(() => (lbl.textContent = "Share"), 1800); }
    } catch {}
  });
  quizStart();

  /* ─────────── SWIPE BETWEEN HEROES (phones) ─────────── */
  let sw = null;
  $("#panels").addEventListener("touchstart", (e) => { const t = e.touches[0]; sw = { x: t.clientX, y: t.clientY, at: performance.now() }; }, { passive: true });
  $("#panels").addEventListener("touchend", (e) => {
    if (!sw) return; const t = e.changedTouches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y; const quick = performance.now() - sw.at < 600; sw = null;
    if (!quick || Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    const a = Math.max(0, panels.findIndex((p) => p.active)), to = Math.min(panels.length - 1, Math.max(0, a + (dx < 0 ? 1 : -1)));
    if (to === a) return;
    sfx.whoosh(); navigator.vibrate?.(12);
    window.scrollTo({ top: panels[to].top + 2, behavior: "smooth" });
  }, { passive: true });
})();
