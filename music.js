/* ═════════════════════════════════════════════════════════
   ORIGINAL SCORE — a small generative "orchestra" built with Web Audio.
   One main heroic theme plus a variation for each hero (own key, tempo,
   rhythm and instrument colour). Nothing is sampled or copied: every
   note is composed here and every sound is synthesized live.
   ═════════════════════════════════════════════════════════ */
(() => {
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const triad = (root, q) => [root, root + (q === "m" ? 3 : 4), root + 7];
  const P = (s) => s.split("").map((c) => (c === "x" ? 1 : c === "o" ? 0.6 : 0)); // 16-step patterns

  // chords: [root midi (octave 2-3), "m" | "M"]; lead: per bar, [step, semitones above key root, length in steps]
  const THEMES = {
    main: { name: "Assemble", bpm: 92, key: 62, chords: [[50, "m"], [46, "M"], [43, "m"], [45, "M"]], pad: 1400, padVol: 0.05,
      bass: P("x.x.x.x.x.x.x.xo"), bassType: "sawtooth", bassCut: 420,
      kick: P("x.......x.....x."), snare: P("....x.......x..."), hat: P("..x...x...x...x."), timp: P("x.........x....."),
      lead: [[[0, 3, 6], [6, 5, 2], [8, 7, 4], [12, 10, 4]], [[0, 12, 8], [8, 10, 8]], [[0, 5, 6], [6, 7, 2], [8, 10, 4], [12, 14, 4]], [[0, 13, 12], [12, 12, 4]]] },
    shield: { name: "Captain America", bpm: 104, key: 62, chords: [[50, "M"], [43, "M"], [47, "m"], [45, "M"]], pad: 1700, padVol: 0.05,
      bass: P("x...x...x...x..."), bassType: "triangle", bassCut: 600,
      kick: P("x.......x......."), snare: P("....x.xo....x.xx"), hat: P("x.x.x.x.x.x.x.x."), timp: P("x.......x......."),
      lead: [[[0, 7, 4], [4, 7, 2], [6, 9, 2], [8, 11, 8]], [[0, 12, 6], [6, 11, 2], [8, 9, 8]], [[0, 7, 4], [4, 9, 2], [6, 11, 2], [8, 14, 8]], [[0, 12, 12], [12, 14, 4]]] },
    reactor: { name: "Iron Man", bpm: 116, key: 64, chords: [[52, "m"], [48, "M"], [50, "M"], [47, "M"]], pad: 900, padVol: 0.035,
      bass: P("xoxoxoxoxoxoxoxo"), bassType: "sawtooth", bassCut: 900, drive: true,
      kick: P("x...x...x...x..."), snare: P("....x.......x..."), hat: P("xxxxxxxxxxxxxxxx"), timp: P("................"),
      arp: P("x.x.x.x.x.x.x.x."), arpType: "square", arpOct: 24 },
    storm: { name: "Thor", bpm: 84, key: 60, chords: [[48, "m"], [44, "M"], [51, "M"], [46, "M"]], pad: 1100, padVol: 0.06, choir: true,
      bass: P("x.......x.......") , bassType: "sawtooth", bassCut: 300,
      kick: P("x.....x.x......."), snare: P("........x......."), hat: P("................"), timp: P("x.....xxx...x.xx"), thunder: true,
      lead: [[[0, 7, 8], [8, 12, 8]], [[0, 8, 16]], [[0, 3, 8], [8, 10, 8]], [[0, 7, 12], [12, 10, 4]]] },
    hourglass: { name: "Black Widow", bpm: 98, key: 57, chords: [[45, "m"], [41, "M"], [50, "m"], [52, "M"]], pad: 800, padVol: 0.035,
      bass: P("x..x..x...x..x.."), bassType: "triangle", bassCut: 500,
      kick: P("x.........x....."), snare: P("....x.......x..."), hat: P("x.xx.xx.x.xx.xx."), timp: P("................"),
      arp: P("x.xo.xo.x.xo.xo."), arpType: "triangle", arpOct: 24, pizz: true },
    fist: { name: "Hulk", bpm: 78, key: 53, chords: [[41, "m"], [37, "M"], [46, "m"], [48, "M"]], pad: 600, padVol: 0.05,
      bass: P("x.x...x.x.x....."), bassType: "sawtooth", bassCut: 260, drive: true,
      kick: P("x.x...x.x.x...x."), snare: P("....x.......x..x"), hat: P("................"), timp: P("x...x...x.x.x.xx") },
    arrow: { name: "Hawkeye", bpm: 108, key: 55, chords: [[43, "m"], [39, "M"], [46, "M"], [41, "M"]], pad: 1300, padVol: 0.04,
      bass: P("x...x.x.x...x.x."), bassType: "triangle", bassCut: 700,
      kick: P("x.......x.x....."), snare: P("....x.......x..."), hat: P("..x...x...x...x."), timp: P("................"),
      arp: P("xxxxxxxxxxxxxxxx"), arpType: "triangle", arpOct: 24 },
  };

  function create(ac, dest) {
    const out = ac.createGain(); out.gain.value = 0; out.connect(dest);
    const bus = ac.createGain(); bus.gain.value = 1; bus.connect(out);
    // a little room so the synth "orchestra" doesn't sound dry
    const verb = ac.createConvolver(); {
      const len = ac.sampleRate * 2.2, b = ac.createBuffer(2, len, ac.sampleRate);
      for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
      verb.buffer = b;
    }
    const wet = ac.createGain(); wet.gain.value = 0.35; verb.connect(wet).connect(out);
    const send = (node, amt) => { const g = ac.createGain(); g.gain.value = amt; node.connect(g).connect(verb); };
    const shaper = ac.createWaveShaper(); { const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; c[i] = Math.tanh(x * 6); } shaper.curve = c; }
    const driveOut = ac.createGain(); driveOut.gain.value = 0.35; shaper.connect(driveOut).connect(bus);
    const nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); { const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }

    const voice = (t, f, dur, type, vol, cut, a = 0.005, to = bus, rev = 0.15, q = 1) => {
      const o = ac.createOscillator(), g = ac.createGain(), fl = ac.createBiquadFilter();
      o.type = type; o.frequency.value = f; fl.type = "lowpass"; fl.frequency.value = cut; fl.Q.value = q;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.setValueAtTime(vol, t + Math.max(a, dur * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(fl).connect(g).connect(to); if (rev) send(g, rev); o.start(t); o.stop(t + dur + 0.05);
      return { o, fl };
    };
    const hit = (t, dur, type, f0, f1, vol, rev = 0.1) => {
      const s = ac.createBufferSource(); s.buffer = nb; const f = ac.createBiquadFilter(); f.type = type;
      f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f).connect(g).connect(bus); if (rev) send(g, rev); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
    };
    const kick = (t, v = 1) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.18); g.gain.setValueAtTime(0.5 * v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); o.connect(g).connect(bus); o.start(t); o.stop(t + 0.4); };
    const timp = (t, m, v = 1) => { const o = ac.createOscillator(), g = ac.createGain(); const f = mtof(m); o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.08); g.gain.setValueAtTime(0.32 * v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1); o.connect(g).connect(bus); send(g, 0.3); o.start(t); o.stop(t + 1.2); hit(t, 0.12, "lowpass", 900, 200, 0.18 * v); };

    let th = THEMES.main, pending = null, step = 0, bar = 0, next = 0, timer = null, playing = false, cur = "main";
    const stepDur = () => 60 / th.bpm / 4;

    function schedule(t) {
      const s = step % 16, ch = th.chords[bar % 4], notes = triad(ch[0], ch[1]), sd = stepDur();
      if (s === 0) {
        // pad / strings: the chord held across the bar (choir colour for Thor)
        const barLen = sd * 16;
        [...notes.map((n) => n + 12), notes[0] + 24].forEach((n, i) => {
          [-7, 7].forEach((det) => {
            const v = voice(t, mtof(n), barLen * 1.05, th.choir ? "sawtooth" : "sawtooth", th.padVol, th.pad, barLen * 0.25, bus, 0.45);
            v.o.detune.value = det + (i === 3 ? 3 : 0);
          });
        });
        if (th.choir) notes.forEach((n) => { const v = voice(t, mtof(n + 12), barLen, "sawtooth", 0.03, 900, barLen * 0.3, bus, 0.5, 6); v.fl.type = "bandpass"; v.fl.frequency.value = 750; });
        if (th.thunder && bar % 4 === 0) hit(t, 3.2, "lowpass", 380, 50, 0.18, 0.4);
      }
      // bass ostinato
      if (th.bass[s]) voice(t, mtof(ch[0] - 12 + (th.bass[s] < 1 ? 12 : 0)), sd * 0.9, th.bassType, 0.14 * th.bass[s], th.bassCut, 0.004, th.drive ? shaper : bus, 0.05);
      // arpeggio across the chord
      if (th.arp?.[s]) { const n = notes[(step >> (th.pizz ? 1 : 0)) % 3] + th.arpOct - 12 + (s >= 8 ? 12 : 0); voice(t, mtof(n), sd * (th.pizz ? 0.6 : 1.2), th.arpType, 0.05 * th.arp[s], th.pizz ? 2200 : 3200, 0.003, bus, 0.25); }
      // drums
      if (th.kick[s]) kick(t, th.drive ? 1.2 : 1);
      if (th.snare[s]) { hit(t, 0.16, "highpass", 1500, 900, 0.16 * th.snare[s], 0.2); hit(t, 0.08, "bandpass", 300, 200, 0.12); }
      if (th.hat[s]) hit(t, 0.04, "highpass", 7000, 9000, 0.05);
      if (th.timp[s]) timp(t, ch[0], s === 0 ? 1.1 : 0.8);
      // the lead line (brass)
      const L = th.lead?.[bar % 4]; if (L) L.forEach(([st, semi, len]) => {
        if (st !== s) return;
        const f = mtof(th.key + semi), d = sd * len;
        [0, 5].forEach((det, k) => { const v = voice(t, f * (k ? 0.5 : 1), d, "sawtooth", k ? 0.03 : 0.05, 1800, 0.04, bus, 0.4, 2); v.o.detune.value = det; v.fl.frequency.setValueAtTime(600, t); v.fl.frequency.exponentialRampToValueAtTime(2600, t + 0.08); v.fl.frequency.exponentialRampToValueAtTime(1100, t + d); });
      });
    }
    function tick() {
      while (next < ac.currentTime + 0.15) {
        if (step % 16 === 0 && pending) {
          // switch on a bar line with a short swell so the change feels like a scene cut
          th = THEMES[pending]; cur = pending; pending = null; bar = 0;
          const t = next; bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(0.35, t); bus.gain.linearRampToValueAtTime(1, t + 0.6);
          hit(t, 0.9, "bandpass", 300, 4000, 0.08, 0.5); timp(t, th.chords[0][0], 1.2);
        }
        schedule(next);
        next += stepDur(); step++; if (step % 16 === 0) bar++;
      }
    }
    return {
      themes: THEMES,
      get playing() { return playing; },
      get theme() { return pending || cur; },
      start() {
        if (playing) return; playing = true; ac.resume?.();
        next = ac.currentTime + 0.1; step = 0; bar = 0;
        out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(0.5, ac.currentTime, 0.8);
        timer = setInterval(tick, 30); tick();
      },
      stop() {
        if (!playing) return; playing = false;
        out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(0, ac.currentTime, 0.25);
        setTimeout(() => { if (!playing) clearInterval(timer); }, 900);
      },
      set(key) {
        if (!THEMES[key]) key = "main";
        if (key === (pending || cur)) return;
        if (key === cur) { pending = null; return; }
        // jump in quickly: shorten the wait to the next bar to at most half a bar
        pending = key;
        if (playing && step % 16 > 8) { step = Math.ceil(step / 16) * 16; bar++; }
      },
    };
  }
  window.ASSEMBLE_MUSIC = { create, THEMES };
})();
