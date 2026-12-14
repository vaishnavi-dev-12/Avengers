/* ═════════════════════════════════════════════════════════
   Original character portrait art (no photos, no official assets).
   Each hero is a back-lit silhouette with a coloured rim light,
   their own gear and glowing details. Returns an SVG string.
   ═════════════════════════════════════════════════════════ */
(() => {
  const C = 200; // centre x, viewBox 400 x 520

  function bust({ sw = 150, headY = 150, headR = 62, neckW = 36, shoulderY = 266 } = {}) {
    return [
      `<path d="M${C - sw} 540 L${C - sw} 440 Q${C - sw} ${shoulderY + 20} ${C - sw * 0.42} ${shoulderY} L${C + sw * 0.42} ${shoulderY} Q${C + sw} ${shoulderY + 20} ${C + sw} 440 L${C + sw} 540 Z"/>`,
      `<rect x="${C - neckW}" y="${headY + headR * 0.4}" width="${neckW * 2}" height="${shoulderY + 14 - headY - headR * 0.4}"/>`,
      `<ellipse cx="${C}" cy="${headY}" rx="${headR * 0.82}" ry="${headR}"/>`,
    ];
  }

  // Per-hero gear: back = behind the body, shapes = part of the silhouette, light = glowing details on top
  const GEAR = {
    shield: () => ({
      body: bust({ sw: 152 }),
      shapes: [`<path d="M150 132 L118 108 L140 150 Z"/>`, `<path d="M250 132 L282 108 L260 150 Z"/>`, `<circle cx="132" cy="438" r="96"/>`],
      light: (c) => `<circle cx="132" cy="438" r="80" fill="none" stroke="${c}" stroke-width="6"/><circle cx="132" cy="438" r="56" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="4"/><circle cx="132" cy="438" r="34" fill="${c}" opacity=".85"/><path d="M132 414 L139 432 L158 432 L143 444 L149 462 L132 451 L115 462 L121 444 L106 432 L125 432 Z" fill="#fff"/><path d="M172 150 h22 M206 150 h22" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`,
    }),
    reactor: () => ({
      body: [bust({ sw: 158 })[0], bust()[1], `<path d="M150 92 L250 92 L264 150 L246 206 L200 222 L154 206 L136 150 Z"/>`],
      shapes: [`<path d="M60 360 L120 318 L150 350 L90 400 Z"/>`, `<path d="M340 360 L280 318 L250 350 L310 400 Z"/>`],
      light: (c) => `<path d="M158 146 L192 152 L190 160 L160 156 Z M242 146 L208 152 L210 160 L240 156 Z" fill="#dff7ff"/><path d="M158 146 L192 152 L190 160 L160 156 Z M242 146 L208 152 L210 160 L240 156 Z" fill="none" stroke="#8fe9ff" stroke-width="6" opacity=".45"/><path d="M200 178 V214 M172 196 L186 206 M228 196 L214 206" stroke="${c}" stroke-width="2" opacity=".6"/><circle cx="200" cy="384" r="30" fill="none" stroke="${c}" stroke-width="4"/><circle cx="200" cy="384" r="20" fill="#dff7ff"/><circle cx="200" cy="384" r="36" fill="none" stroke="#8fe9ff" stroke-width="10" opacity=".25"/><path d="M110 340 L150 370 M290 340 L250 370" stroke="${c}" stroke-width="3" opacity=".7"/>`,
    }),
    storm: () => ({
      back: [`<path d="M52 540 L104 300 L296 300 L348 540 Z"/>`],
      body: bust({ sw: 156 }),
      shapes: [`<path d="M136 140 Q132 68 200 66 Q268 68 264 140 L280 306 L242 306 L236 184 L164 184 L158 306 L120 306 Z"/>`, `<rect x="322" y="150" width="14" height="190" rx="4"/>`, `<rect x="292" y="104" width="74" height="54" rx="6"/>`],
      light: (c) => `<path d="M330 100 L314 60 L338 64 L320 12" fill="none" stroke="#e8fbff" stroke-width="4" stroke-linejoin="round"/><path d="M330 100 L314 60 L338 64 L320 12" fill="none" stroke="${c}" stroke-width="12" opacity=".35" stroke-linejoin="round"/><path d="M366 132 L392 150 L380 160 L400 186" fill="none" stroke="#e8fbff" stroke-width="3"/><path d="M174 152 h18 M208 152 h18" stroke="${c}" stroke-width="5" stroke-linecap="round"/><path d="M300 112 h58 M300 150 h58" stroke="${c}" stroke-width="2" opacity=".7"/>`,
    }),
    hourglass: () => ({
      body: bust({ sw: 124, headR: 56, neckW: 30, shoulderY: 272 }),
      shapes: [`<path d="M140 150 Q134 80 200 78 Q266 80 262 150 Q274 236 252 270 L234 204 L166 204 L148 270 Q126 236 140 150 Z"/>`],
      light: (c) => `<path d="M104 486 L186 392 M296 486 L214 392" stroke="${c}" stroke-width="20" opacity=".25" stroke-linecap="round"/><path d="M104 486 L186 392 M296 486 L214 392" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M186 392 l10 -12 M214 392 l-10 -12" stroke="${c}" stroke-width="10" stroke-linecap="round"/><path d="M186 420 L214 420 L203 436 L214 452 L186 452 L197 436 Z" fill="${c}"/><path d="M176 150 h16 M208 150 h16" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`,
    }),
    fist: () => ({
      body: bust({ sw: 198, headY: 200, headR: 58, neckW: 58, shoulderY: 300 }),
      shapes: [`<path d="M104 330 Q150 236 200 236 Q250 236 296 330 Z"/>`, `<path d="M156 176 L166 140 L176 160 L188 132 L198 156 L212 128 L222 156 L236 138 L244 176 Z"/>`, `<circle cx="70" cy="470" r="62"/><circle cx="330" cy="470" r="62"/>`],
      light: (c) => `<path d="M174 200 L194 206 M226 200 L206 206" stroke="${c}" stroke-width="7" stroke-linecap="round"/><path d="M174 200 L194 206 M226 200 L206 206" stroke="${c}" stroke-width="18" stroke-linecap="round" opacity=".3"/><path d="M40 450 q30 -18 60 0 M300 450 q30 -18 60 0 M130 360 q70 40 140 0" fill="none" stroke="${c}" stroke-width="3" opacity=".6"/>`,
    }),
    arrow: () => ({
      back: [`<path d="M248 330 L312 196 L326 202 L264 336 Z"/>`, `<path d="M262 336 L334 214 L346 222 L276 342 Z"/>`],
      body: bust({ sw: 142 }),
      shapes: [`<path d="M144 132 Q140 84 200 80 Q262 84 258 132 Q246 112 200 112 Q154 112 144 132 Z"/>`, `<path d="M306 186 L320 176 L322 200 Z M330 204 L346 196 L346 220 Z"/>`],
      light: (c) => `<path d="M58 120 Q-6 330 58 540" fill="none" stroke="${c}" stroke-width="16" opacity=".25"/><path d="M58 120 Q-6 330 58 540" fill="none" stroke="#fff" stroke-width="6"/><path d="M58 120 L58 540" stroke="${c}" stroke-width="2"/><rect x="158" y="140" width="84" height="18" rx="6" fill="${c}"/><rect x="158" y="140" width="84" height="18" rx="6" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>`,
    }),
  };

  window.ASSEMBLE_PORTRAIT = function portrait(h, emblems, idSuffix = "") {
    const g = GEAR[h.emblem]();
    const id = `p${h.code.replace(/\W/g, "")}${idSuffix}`;
    const all = [...(g.body || []), ...(g.shapes || [])];
    const back = g.back || [];
    const chest = h.emblem === "shield" || h.emblem === "reactor" ? "" :
      (emblems[h.emblem] || "").replace("<svg ", `<svg x="172" y="${h.emblem === "fist" ? 368 : 372}" width="56" height="56" style="color:${h.color}" `);
    return `<svg class="portrait" viewBox="0 0 400 520" xmlns="http://www.w3.org/2000/svg" aria-label="${h.name}">
      <defs>
        <radialGradient id="${id}g" cx="50%" cy="34%" r="55%"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".18" stop-color="${h.color}" stop-opacity=".95"/><stop offset=".55" stop-color="${h.color}" stop-opacity=".25"/><stop offset="1" stop-color="${h.color}" stop-opacity="0"/></radialGradient>
        <linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#15171d"/><stop offset=".6" stop-color="#07080b"/><stop offset="1" stop-color="#000"/></linearGradient>
      </defs>
      <circle cx="200" cy="170" r="230" fill="url(#${id}g)"/>
      <g opacity=".35" stroke="${h.color}" stroke-width="2">${Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return `<line x1="${200 + Math.cos(a) * 120}" y1="${170 + Math.sin(a) * 120}" x2="${200 + Math.cos(a) * 260}" y2="${170 + Math.sin(a) * 260}"/>`; }).join("")}</g>
      <g fill="${h.color}" stroke="${h.color}" stroke-width="7" stroke-linejoin="round">${back.join("")}</g>
      <g fill="url(#${id}f)">${back.join("")}</g>
      <g fill="#fff" stroke="#fff" stroke-width="9" stroke-linejoin="round" opacity=".85">${all.join("")}</g>
      <g fill="${h.color}" stroke="${h.color}" stroke-width="6" stroke-linejoin="round">${all.join("")}</g>
      <g fill="url(#${id}f)">${all.join("")}</g>
      ${chest}
      ${g.light(h.color)}
    </svg>`;
  };
})();
