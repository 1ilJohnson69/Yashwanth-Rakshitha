/*
 * The invitation's art: original Kalamkari-style drawings, made of SVG paths.
 * Kalamkari ("pen work") is first drawn in ink with a bamboo pen, then filled with natural dyes:
 * madder red, indigo, mustard and leaf green on unbleached cotton. The site animates that same order:
 * every outline (class "s") draws itself, then its colour soaks in.
 * Fill classes: r madder · i indigo · m mustard · g leaf · c cloth · w white · b brown · k ink · n none
 */
window.ART = (() => {
  'use strict';
  const f = (n) => +n.toFixed(1);
  // one inked shape
  const S = (d, c = 'n', x = '') => `<path class="s ${c}" pathLength="1" d="${d}"${x ? ' ' + x : ''}/>`;
  const circ = (cx, cy, r) => `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
  const ell = (cx, cy, rx, ry) => `M${f(cx - rx)} ${f(cy)}a${f(rx)} ${f(ry)} 0 1 0 ${f(2 * rx)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-2 * rx)} 0Z`;
  const rect = (x, y, w, h) => `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`;
  const dot = (x, y, r = 1.3) => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}"/>`;
  // the small dots a Kalamkari artist fills borders with; they appear once the dye has soaked in
  const dots = (list, cls = '') => `<g class="dots ${cls}">${list.join('')}</g>`;
  const svg = (vb, body, cls = '', extra = '') => `<svg class="art ${cls}" viewBox="${vb}" aria-hidden="true" focusable="false"${extra}>${body}</svg>`;
  const rowDots = (x0, x1, y, step, r) => { const o = []; for (let x = x0; x <= x1 + 0.01; x += step) o.push(dot(x, y, r)); return o; };

  /* ---------- Motifs ---------- */
  // a mango leaf hanging from (x, y), length L, tilted by a degrees
  const leaf = (x, y, L, a = 0, c = 'g') => {
    const w = L * 0.22;
    return `<g transform="translate(${f(x)} ${f(y)}) rotate(${a})">${S(`M0 0C${f(-w)} ${f(L * .28)} ${f(-w * .8)} ${f(L * .72)} 0 ${f(L)}C${f(w * .8)} ${f(L * .72)} ${f(w)} ${f(L * .28)} 0 0Z`, c)}${S(`M0 ${f(L * .1)}V${f(L * .86)}`, 'n t')}</g>`;
  };
  // a marigold seen face on
  const marigold = (x, y, r) => S(circ(x, y, r), 'm') + S(circ(x, y, r * .45), 'r t');
  // flame for lamps: drawn upright from its base at (x, y); the "fl" group flickers
  const flame = (x, y, h, cls = '') => `<g class="fl ${cls}" style="transform-origin:${f(x)}px ${f(y)}px">${S(`M${f(x)} ${f(y - h)}C${f(x - h * .42)} ${f(y - h * .42)} ${f(x - h * .34)} ${f(y)} ${f(x)} ${f(y)}C${f(x + h * .34)} ${f(y)} ${f(x + h * .42)} ${f(y - h * .42)} ${f(x)} ${f(y - h)}Z`, 'm')}${S(`M${f(x)} ${f(y - h * .58)}C${f(x - h * .18)} ${f(y - h * .25)} ${f(x - h * .14)} ${f(y - h * .04)} ${f(x)} ${f(y - h * .04)}C${f(x + h * .14)} ${f(y - h * .04)} ${f(x + h * .18)} ${f(y - h * .25)} ${f(x)} ${f(y - h * .58)}Z`, 'r t')}</g>`;
  // a clay lamp (diya) with its flame
  const diya = (x, y, w) => S(`M${f(x - w)} ${f(y)}Q${f(x)} ${f(y + w * 1.1)} ${f(x + w)} ${f(y)}Q${f(x + w * .4)} ${f(y - w * .12)} ${f(x)} ${f(y - w * .1)}Q${f(x - w * .5)} ${f(y - w * .12)} ${f(x - w)} ${f(y)}Z`, 'r') + flame(x + w * .55, y - w * .08, w * 1.05);
  // a lotus seen from the side: petals fanning out from (x, y)
  const lotus = (x, y, s, c1 = 'r', c2 = 'm') => {
    const p = (a, L, w, c) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${a})">${S(`M0 0C${f(-w)} ${f(-L * .35)} ${f(-w * .6)} ${f(-L * .8)} 0 ${f(-L)}C${f(w * .6)} ${f(-L * .8)} ${f(w)} ${f(-L * .35)} 0 0Z`, c)}</g>`;
    return p(-68, s * .8, s * .2, c2) + p(68, s * .8, s * .2, c2) + p(-40, s * .95, s * .24, c1) + p(40, s * .95, s * .24, c1) + p(-15, s, s * .25, c2) + p(15, s, s * .25, c2) + p(0, s * 1.05, s * .26, c1);
  };

  /* ---------- Gopuram: the temple gateway tower ---------- */
  function gopuram() {
    const cx = 160; let b = '';
    // plinth and walls
    b += S(rect(34, 410, 252, 20), 'r') + S(rect(42, 398, 236, 12), 'm');
    b += S(rect(52, 330, 216, 68), 'c');
    [64, 92, 212, 240].forEach((x) => { b += S(rect(x, 336, 12, 62), 'i'); });
    // the door: a mustard frame, two madder leaves with studs
    b += S(`M124 398V352Q124 334 160 330Q196 334 196 352V398Z`, 'm');
    b += `<g class="door l" style="transform-origin:132px 0">${S('M132 398V356Q132 342 160 338V398Z', 'r')}</g>`;
    b += `<g class="door r" style="transform-origin:188px 0">${S('M188 398V356Q188 342 160 338V398Z', 'r')}</g>`;
    const studs = [];
    for (let y = 356; y <= 390; y += 11) { studs.push(dot(143, y, 1.6), dot(150, y, 1.6), dot(170, y, 1.6), dot(177, y, 1.6)); }
    // the cornice over the walls
    b += S('M44 330Q48 318 60 318H260Q272 318 276 330Z', 'r');
    // the tiers, each narrower than the one below, with a row of niches and a cornice
    const tiers = 5, th = 42; let top = 318;
    for (let k = 0; k < tiers; k++) {
      const yb = top, yt = yb - th, wb = 100 - k * 15, wt = wb - 7;
      b += S(`M${cx - wb} ${yb}L${cx - wt} ${yt + 7}H${cx + wt}L${cx + wb} ${yb}Z`, k % 2 ? 'm' : 'c');
      const n = [5, 5, 3, 3, 1][k], span = (wt - 8) * 2, step = span / n;
      for (let j = 0; j < n; j++) {
        const nx = cx - wt + 8 + step * (j + .5), nw = Math.min(9, step * .3), ny = yb - 6;
        b += S(`M${f(nx - nw)} ${ny}V${f(ny - 15)}Q${f(nx - nw)} ${f(ny - 25)} ${f(nx)} ${f(ny - 27)}Q${f(nx + nw)} ${f(ny - 25)} ${f(nx + nw)} ${f(ny - 15)}V${ny}Z`, j % 2 ? 'r' : 'i');
      }
      b += S(`M${cx - wt - 6} ${yt + 7}Q${cx - wt - 4} ${yt} ${cx - wt + 4} ${yt}H${cx + wt - 4}Q${cx + wt + 4} ${yt} ${cx + wt + 6} ${yt + 7}Z`, 'r');
      studs.push(...rowDots(cx - wt + 2, cx + wt - 2, yt + 3.6, 7, 1.1));
      top = yt;
    }
    // the crowning vault (shala) with the sacred namam, and five kalasams on top
    const sy = top;
    b += S(`M${cx - 46} ${sy}V${sy - 20}Q${cx - 46} ${sy - 42} ${cx - 24} ${sy - 42}H${cx + 24}Q${cx + 46} ${sy - 42} ${cx + 46} ${sy - 20}V${sy}Z`, 'm');
    b += S(circ(cx - 46, sy - 16, 7), 'r') + S(circ(cx + 46, sy - 16, 7), 'r');
    b += S(`M${cx - 7} ${sy - 33}V${sy - 18}Q${cx - 7} ${sy - 8} ${cx} ${sy - 8}Q${cx + 7} ${sy - 8} ${cx + 7} ${sy - 18}V${sy - 33}H${cx + 3}V${sy - 18}Q${cx + 3} ${sy - 12} ${cx} ${sy - 12}Q${cx - 3} ${sy - 12} ${cx - 3} ${sy - 18}V${sy - 33}Z`, 'w');
    b += S(`M${cx - 1.2} ${sy - 33}H${cx + 1.2}V${sy - 13}H${cx - 1.2}Z`, 'r t');
    [-36, -18, 0, 18, 36].forEach((dx, i) => {
      const x = cx + dx, y = sy - 42, h = i === 2 ? 1.25 : 1;
      b += S(`M${x - 5 * h} ${y}Q${x - 8 * h} ${y - 7 * h} ${x} ${y - 11 * h}Q${x + 8 * h} ${y - 7 * h} ${x + 5 * h} ${y}Z`, 'm');
      b += S(`M${x} ${y - 11 * h}V${f(y - 19 * h)}`, 'n t');
      b += S(circ(x, y - 20 * h, 1.8 * h), 'r t');
    });
    // a small flag on the central kalasam
    b += `<g class="flag" style="transform-origin:${cx}px ${sy - 66}px">${S(`M${cx} ${sy - 66}V${sy - 90}`, 'n t')}${S(`M${cx} ${sy - 90}Q${cx + 10} ${sy - 92} ${cx + 18} ${sy - 86}Q${cx + 10} ${sy - 82} ${cx} ${sy - 82}Z`, 'r t')}</g>`;
    return svg('0 0 320 440', b + dots(studs), 'gopuram');
  }

  // A Kalamkari sun: a disc with a ring of lotus-petal rays (it turns, slowly, behind the tower)
  function sun() {
    let b = '';
    for (let i = 0; i < 24; i++) {
      const a = i * 15;
      b += `<g transform="rotate(${a} 100 100)">${S('M100 18C94 30 94 38 100 46C106 38 106 30 100 18Z', i % 2 ? 'r' : 'm')}</g>`;
    }
    b += S(circ(100, 100, 50), 'm') + S(circ(100, 100, 42), 'n t');
    const d = []; for (let i = 0; i < 36; i++) { const a = i * Math.PI / 18; d.push(dot(100 + Math.cos(a) * 46, 100 + Math.sin(a) * 46, 1.1)); }
    return svg('0 0 200 200', b + dots(d), 'sun');
  }

  /* ---------- Toranam: mango leaves and marigolds strung over a doorway ---------- */
  function toranam(w = 400) {
    const n = Math.round(w / 30); let b = S(`M0 6Q${w / 2} 20 ${w} 6`, 'n');
    for (let i = 0; i <= n; i++) {
      const x = (i + .5) * (w / (n + 1)), t = x / w, y = 6 + 4 * 14 * t * (1 - t) * 1.0;
      b += i % 2 ? `<g class="sway" style="transform-origin:${f(x)}px ${f(y)}px">${leaf(x, y, 34)}</g>` : marigold(x, y + 4, 5.5);
    }
    return svg(`0 0 ${w} 50`, b, 'toranam', ' preserveAspectRatio="none"');
  }

  /* ---------- A band border, like the borders between the panels of a temple cloth ---------- */
  function band(w = 360) {
    let b = S(`M0 3H${w}`, 'n t') + S(`M0 25H${w}`, 'n t'), d = [];
    for (let x = 0; x < w; x += 24) {
      b += S(`M${x} 25L${x + 6} 13L${x + 12} 25Z`, 'r t') + S(`M${x + 12} 25L${x + 18} 13L${x + 24} 25Z`, 'i t');
      b += S(`M${x + 12} 11C${x + 9} 8 ${x + 9} 5 ${x + 12} 4C${x + 15} 5 ${x + 15} 8 ${x + 12} 11Z`, 'm t');
      d.push(dot(x + 3, 8, .9), dot(x + 21, 8, .9));
    }
    return svg(`0 0 ${w} 28`, b + dots(d), 'band', ' preserveAspectRatio="none"');
  }

  /* ---------- Lamps ---------- */
  // a standing temple lamp (samai)
  function samai() {
    let b = '';
    b += S('M14 196Q30 176 46 196Z', 'm') + S('M8 196H52V200H8Z', 'r t');
    b += S(rect(27, 112, 6, 72), 'm');
    [120, 140, 160, 178].forEach((y) => { b += S(ell(30, y, 7, 3), 'r t'); });
    b += S('M10 104Q30 120 50 104Q40 100 30 100Q20 100 10 104Z', 'm');
    b += S('M28 100L30 84L32 100Z', 'm t');
    b += flame(16, 104, 18, 'a') + flame(30, 100, 22, 'b') + flame(44, 104, 18, 'c');
    return svg('0 0 60 202', b, 'samai');
  }
  // the deepa stambham, the temple's tall pillar of lamps
  function stambham() {
    let b = '';
    b += S(rect(20, 316, 80, 14), 'r') + S(rect(28, 304, 64, 12), 'm') + S(rect(36, 294, 48, 10), 'r t');
    b += S(rect(52, 70, 16, 224), 'm');
    const fl = [];
    [270, 226, 182, 138, 96].forEach((y, k) => {
      const w = 44 - k * 5;
      b += S(`M${60 - w} ${y}Q60 ${y + 12} ${60 + w} ${y}Q60 ${y - 5} ${60 - w} ${y}Z`, k % 2 ? 'r' : 'i');
      [-1, -.5, 0, .5, 1].forEach((p, j) => { const x = 60 + p * (w - 5); fl.push(flame(x, y - 1, 13, 'd' + ((k + j) % 3))); });
    });
    b += S('M44 70Q60 46 76 70Z', 'r') + S('M57 46L60 30L63 46Z', 'm t') + S(circ(60, 28, 3), 'm t');
    return svg('0 0 120 334', b + fl.join(''), 'stambham');
  }

  /* ---------- The kalasam: a pot of water crowned with mango leaves and a coconut ---------- */
  function kalasam() {
    let b = '';
    b += lotus(80, 182, 26, 'r', 'm');
    b += S('M46 112C30 124 32 154 56 166H104C128 154 130 124 114 112Z', 'r');
    b += S('M38 132Q80 146 122 132L120 142Q80 156 40 142Z', 'm t');
    b += S(rect(60, 98, 40, 14), 'm') + S(ell(80, 98, 24, 5), 'r t');
    [-62, -34, 34, 62, -10, 10].forEach((a) => { b += `<g transform="translate(80 96) rotate(${a + 180})">${S('M0 0C-9 14-8 36 0 50C8 36 9 14 0 0Z', 'g')}${S('M0 5V44', 'n t')}</g>`; });
    b += S(ell(80, 74, 17, 21), 'b') + S('M74 56Q80 46 86 56', 'n t') + S('M80 54V44M76 52L72 44M84 52L88 44', 'n t');
    const d = [...rowDots(46, 114, 124, 8, 1.4), ...rowDots(52, 108, 154, 8, 1.4), dot(80, 70, 2.2)];
    return svg('0 0 160 200', b + dots(d), 'kalasam');
  }

  /* ---------- Homa kundam: the sacred fire the couple walk around ---------- */
  function homa() {
    let b = '';
    b += S(rect(30, 122, 140, 18), 'r') + S(rect(44, 106, 112, 16), 'm') + S(rect(58, 92, 84, 14), 'r');
    b += flame(78, 92, 34, 'a') + flame(122, 92, 34, 'c') + flame(100, 92, 56, 'b');
    const d = [...rowDots(36, 164, 131, 8, 1.3), ...rowDots(64, 136, 99, 8, 1.2)];
    return svg('0 0 200 146', b + dots(d) + '<g class="sparks"><i></i></g>', 'homa');
  }

  /* ---------- The mangalsutra: a turmeric thread, two gold discs (one from each family), three knots ---------- */
  function mangalsutra() {
    let b = '';
    b += S('M30 26C26 70 56 108 74 112M126 26C130 70 104 108 86 112', 'n thread');
    b += S('M30 26Q78 6 126 26', 'n thread');
    [66, 78, 90].forEach((x) => { b += S(ell(x, 16 + Math.abs(x - 78) * .08, 3.4, 2.4), 'm t'); });
    b += S(circ(68, 122, 12), 'm') + S(circ(92, 122, 12), 'm');
    b += S(circ(68, 122, 6), 'r t') + S(circ(92, 122, 6), 'r t');
    const d = [dot(80, 110, 1.6)];
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; d.push(dot(68 + Math.cos(a) * 9, 122 + Math.sin(a) * 9, .8), dot(92 + Math.cos(a) * 9, 122 + Math.sin(a) * 9, .8)); }
    return svg('0 0 160 150', b + dots(d), 'mangalsutra');
  }

  /* ---------- Talambralu: turmeric rice on a brass plate ---------- */
  function talambralu() {
    let b = S(ell(80, 118, 56, 12), 'm') + S(ell(80, 114, 46, 8), 'n t');
    b += S('M40 114Q80 66 120 114Z', 'm');
    const d = []; for (let i = 0; i < 26; i++) { const t = i / 25, x = 46 + t * 68, y = 112 - Math.sin(t * Math.PI) * (18 + (i % 3) * 7); d.push(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="2.2" ry="1.1" transform="rotate(${(i * 47) % 180} ${f(x)} ${f(y)})"/>`); }
    let fly = ''; for (let i = 0; i < 9; i++) fly += `<i style="--x:${(i * 37) % 100}%;--dl:${(i * .37).toFixed(2)}s"></i>`;
    return svg('0 0 160 140', b + dots(d, 'rice')) + `<div class="rice-rain">${fly}</div>`;
  }

  /* ---------- Jeelakarra bellam: cumin and jaggery, on a betel leaf ---------- */
  function jeelakarra() {
    let b = S('M80 128C40 104 22 70 34 44C44 22 70 22 80 40C90 22 116 22 126 44C138 70 120 104 80 128Z', 'g');
    b += S('M80 40V124M80 62L56 46M80 62L104 46M80 84L50 70M80 84L110 70M80 104L60 96M80 104L100 96', 'n t');
    b += S(ell(80, 76, 14, 11), 'b');
    const d = []; for (let i = 0; i < 10; i++) d.push(dot(72 + (i * 7) % 17, 70 + (i * 5) % 12, .9));
    return svg('0 0 160 140', b + dots(d, 'light'), 'jeela');
  }

  /* ---------- Saptapadi: seven steps, in kumkum footprints ---------- */
  function saptapadi() {
    let b = '';
    // one footprint, toes forward (up); m = 1 right foot, -1 left foot
    const foot = (x, y, a, m) => `<g class="step" transform="translate(${f(x)} ${f(y)}) rotate(${f(a)}) scale(${m * .9} .9)">`
      + S('M0 11C-5 11-6 5-5-1C-4-8-1-11 2-11C6-11 7-6 6 0C5 5 4 11 0 11Z', 'r t')
      + [[-2.6, -14.4, 2], [1.2, -15.4, 1.5], [4, -14.4, 1.3], [6.2, -12.4, 1.1], [7.6, -9.8, .9]].map(([tx, ty, r]) => S(circ(tx, ty, r), 'r t')).join('') + '</g>';
    const P = (t) => [16 + t * 128, 70 - Math.sin(Math.PI * t) * 44];
    for (let i = 0; i < 7; i++) {
      const t = i / 6, [x, y] = P(t), [x2, y2] = P(Math.min(1, t + .01)), [x1, y1] = P(Math.max(0, t - .01));
      const th = Math.atan2(y2 - y1, x2 - x1), side = i % 2 ? 1 : -1;
      b += foot(x - Math.sin(th) * 6 * side, y + Math.cos(th) * 6 * side, th * 180 / Math.PI + 90, side);
    }
    b += flame(80, 106, 30);
    b += S('M62 110H98L94 118H66Z', 'm t');
    return svg('0 0 160 130', b, 'sapta');
  }

  /* ---------- Arundhati: the faithful star beside Vasishta, shown to the couple at night ---------- */
  function arundhati() {
    const star = (x, y, r, c) => { let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; p += `${i ? 'L' : 'M'}${f(x + Math.cos(a) * rr)} ${f(y + Math.sin(a) * rr)}`; } return S(p + 'Z', c); };
    let b = S('M20 136V60Q20 12 80 10Q140 12 140 60V136Z', 'i');
    b += S('M48 52A22 22 0 1 0 72 26A17 17 0 1 1 48 52Z', 'm');
    b += `<g class="twinkle">${star(106, 58, 11, 'w')}</g><g class="twinkle b">${star(118, 72, 6, 'm')}</g>`;
    const d = [[40, 96], [62, 112], [100, 104], [120, 120], [34, 120], [84, 86], [128, 92]].map(([x, y]) => dot(x, y, 1.2));
    return svg('0 0 160 140', b + dots(d, 'light'), 'arun');
  }

  /* ---------- Elephants: a pair, trunks raised, holding up a garland of welcome ---------- */
  function elephant() {
    let b = '';
    // tail and legs (inked tubes)
    b += S('M38 74C32 82 30 92 32 100', 'n', 'stroke-width="2.4"');
    [[56, 96, 58, 136], [76, 100, 78, 138], [114, 100, 114, 138], [134, 94, 136, 134]].forEach(([x1, y1, x2, y2]) => {
      b += `<path class="tube o" d="M${x1} ${y1}L${x2} ${y2}"/><path class="tube i2" d="M${x1} ${y1}L${x2} ${y2}"/>`;
      b += S(`M${x2 - 9} ${y2 + 2}H${x2 + 9}`, 'n t');
    });
    // body and head
    b += S('M40 76C38 50 64 36 98 36C124 36 140 44 148 58C152 80 140 100 116 104C92 108 66 106 52 98C44 92 40 86 40 76Z', 'i');
    b += S(circ(152, 60, 24), 'i');
    // trunk, raised and curling, and a small tusk
    b += '<path class="tube o" d="M168 74C180 66 186 48 182 30C180 22 186 14 194 16"/><path class="tube i2" d="M168 74C180 66 186 48 182 30C180 22 186 14 194 16"/>';
    b += S('M162 78Q172 84 178 80Q170 76 164 72Z', 'w t');
    // ear, caparison with its border and tassels, and the forehead ornament
    b += S('M134 46C124 52 124 74 136 82C144 76 146 58 140 48Z', 'r');
    b += S('M66 42C84 34 110 34 126 40L124 86C104 94 84 94 66 88Z', 'r');
    b += S('M72 48C86 42 106 42 120 46L118 80C102 86 86 86 72 82Z', 'm t');
    let d = [dot(160, 54, 2.2)];
    for (let x = 70; x <= 122; x += 8) { b += S(`M${x} ${x < 96 ? 88 + (x - 66) * .12 : 90 - (x - 96) * .14}v8`, 'n t'); d.push(dot(x, x < 96 ? 98 + (x - 66) * .12 : 100 - (x - 96) * .14, 1.5)); }
    b += S('M150 36Q156 30 162 36L158 44H152Z', 'm t');
    d.push(...rowDots(80, 112, 64, 8, 1.4));
    return b + dots(d);
  }
  function elephants() {
    // the garland swings between the two raised trunks
    let g = S('M194 16Q220 76 246 16', 'n thread');
    for (let i = 0; i < 7; i++) { const t = (i + .5) / 7, x = 194 + 52 * t, y = 16 + 2 * t * (1 - t) * 60; g += marigold(x, y, 4.2); }
    return svg('0 0 440 150', `<g>${elephant()}</g><g transform="translate(440 0) scale(-1 1)">${elephant()}</g><g class="sway" style="transform-origin:220px 16px">${g}</g>`, 'elephants');
  }

  /* ---------- The sea at Vizag, with floating lamps under a crescent moon ---------- */
  function seaLamps() {
    let b = S('M224 26A20 20 0 1 0 250 50A15 15 0 1 1 224 26Z', 'm');
    const d = [[46, 24], [90, 40], [140, 18], [300, 30], [340, 54], [190, 46]].map(([x, y]) => dot(x, y, 1.4));
    [[60, 92], [168, 100], [276, 90]].forEach(([x, y], i) => { b += `<g class="bob" style="--dl:${i * .8}s">${diya(x, y, 16)}</g>`; });
    for (let r = 0; r < 3; r++) {
      const y = 108 + r * 14; let p = `M0 ${y + 10}`;
      for (let x = 0; x < 400; x += 40) p += `C${x + 6} ${y - 4} ${x + 24} ${y - 6} ${x + 26} ${y + 4}C${x + 27} ${y + 8} ${x + 21} ${y + 9} ${x + 20} ${y + 4}C${x + 22} ${y + 12} ${x + 34} ${y + 12} ${x + 40} ${y + 10}`;
      b += S(p + `V150H0Z`, ['i', 'c', 'i'][r]);
    }
    return svg('0 0 400 150', b + dots(d), 'sea');
  }

  /* ---------- The wedding mandapam: pillars, a toranam, and the sacred fire ---------- */
  function mandapam() {
    let b = '';
    b += S(rect(20, 160, 280, 12), 'r') + S(rect(30, 150, 260, 10), 'm');
    [[34, 'i'], [270, 'i']].forEach(([x, c]) => {
      b += S(rect(x, 40, 16, 110), c) + S(rect(x - 6, 140, 28, 10), 'm t') + S(rect(x - 6, 32, 28, 10), 'm t');
      for (let y = 56; y < 136; y += 20) b += S(ell(x + 8, y, 10, 3), 'r t');
    });
    b += S('M18 32Q160 4 302 32L296 22Q160 -6 24 22Z', 'r');
    let tl = ''; for (let i = 0; i < 11; i++) { const x = 52 + i * 21.6, t = (x - 20) / 280, y = 30 - 4 * 18 * t * (1 - t) + 2; tl += i % 2 ? `<g class="sway" style="transform-origin:${f(x)}px ${f(y)}px">${leaf(x, y, 22)}</g>` : marigold(x, y + 3, 4); }
    b += tl;
    b += `<g transform="translate(80 40) scale(.8)">${homaBody()}</g>`;
    return svg('0 0 320 176', b, 'mandapam');
  }
  function homaBody() {
    return S(rect(30, 122, 140, 18), 'r') + S(rect(44, 106, 112, 16), 'm') + S(rect(58, 92, 84, 14), 'r') + flame(78, 92, 30, 'a') + flame(122, 92, 30, 'c') + flame(100, 92, 50, 'b');
  }

  /* ---------- The vratham: a kalasam between banana plants, at sunrise ---------- */
  function vratham() {
    let b = '';
    // rising sun
    for (let i = 0; i < 13; i++) { const a = 180 + i * 15; b += `<g transform="rotate(${a + 90} 160 120)">${S('M160 52C155 62 155 68 160 74C165 68 165 62 160 52Z', i % 2 ? 'r' : 'm')}</g>`; }
    b += S('M116 120A44 44 0 0 1 204 120Z', 'm');
    // banana plants
    const banana = (x, m) => {
      let p = `<g transform="translate(${x} 0) scale(${m} 1)">` + S('M-4 172V62Q0 56 4 62V172Z', 'g');
      [[64, -34], [62, 30], [92, -52], [96, 46], [60, 0]].forEach(([y, a]) => { p += `<g transform="translate(0 ${y}) rotate(${a})">${S('M0 0C-8-16-7-46 0-60C7-46 8-16 0 0Z', 'g')}${S('M0-4V-56', 'n t')}</g>`; });
      return p + '</g>';
    };
    b += banana(58, 1) + banana(262, -1);
    b += `<g transform="translate(104 34) scale(.7)">${kalasamBody()}</g>`;
    b += S(rect(70, 170, 180, 8), 'r t');
    b += `<g transform="translate(70 110) scale(.32)">${samaiBody()}</g><g transform="translate(231 110) scale(.32)">${samaiBody()}</g>`;
    return svg('0 0 320 180', b, 'vratham');
  }
  function kalasamBody() { return kalasam().replace(/^<svg[^>]*>|<\/svg>$/g, ''); }
  function samaiBody() { return samai().replace(/^<svg[^>]*>|<\/svg>$/g, ''); }

  /* ---------- The emblem of Sri Venkateswara: conch, namam and discus ---------- */
  function emblem() {
    let b = '';
    // namam: the white U of the Vaishnava mark with the red line of srichurnam
    b += S('M86 34V78Q86 98 100 98Q114 98 114 78V34H106V78Q106 88 100 88Q94 88 94 78V34Z', 'w');
    b += S('M98 40H102V86H98Z', 'r t');
    b += lotus(100, 112, 16, 'r', 'm');
    // shankha: the conch
    b += S('M44 100C32 88 25 68 28 54C31 43 38 38 46 38C56 39 62 48 61 60C60 76 53 90 44 100Z', 'w');
    b += S('M35 42Q44 22 54 41Z', 'w t') + S('M39 33Q44 28 49 33', 'n t');
    b += S('M30 56Q45 62 60 55M32 70Q45 75 58 68M37 84Q45 87 52 82', 'n t');
    b += S('M59 50C68 58 67 74 55 84', 'n t');
    // chakra: the discus, with flames around it
    b += S(circ(156, 66, 20), 'm') + S(circ(156, 66, 7), 'r t');
    let sp = ''; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; sp += `M${f(156 + Math.cos(a) * 7)} ${f(66 + Math.sin(a) * 7)}L${f(156 + Math.cos(a) * 18)} ${f(66 + Math.sin(a) * 18)}`; }
    b += S(sp, 'n t');
    for (let i = 0; i < 12; i++) b += `<g transform="rotate(${i * 30} 156 66)">${S('M156 40C153 44 153 46 156 48C159 46 159 44 156 40Z', 'r t')}</g>`;
    return svg('0 0 200 130', b, 'emblem');
  }

  /* ---------- An arched temple niche: a frame for the family photographs ---------- */
  function niche(id, img, alt) {
    const open = 'M34 262V112C34 66 90 36 150 36C210 36 266 66 266 112V262Z';
    let b = `<defs><clipPath id="${id}"><path d="${open}"/></clipPath></defs>`;
    b += img
      ? `<image href="${img}" x="34" y="36" width="232" height="226" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"><title>${alt || ''}</title></image>`
      : `<path d="${open}" fill="#EBD9B4"/><g transform="translate(150 196)">${lotus(0, 0, 46, 'r', 'm')}</g>`;
    b += S('M24 270V110C24 58 86 24 150 24C214 24 276 58 276 110V270', 'n') + S(open.replace('Z', ''), 'n');
    // a scalloped inner edge, a crowning lotus, and pillars at the sides
    let sc = ''; for (let i = 0; i <= 14; i++) { const a = Math.PI * (1 - i / 14), x = 150 + Math.cos(a) * 116, y = 112 - Math.sin(a) * 76; if (y < 110) sc += S(circ(x, y, 3.4), 'r t'); }
    b += sc + S('M136 24Q150 2 164 24Z', 'm') + S(circ(150, 8, 3), 'r t');
    [[6, 276], [276, 6]].forEach(([x]) => { b += S(rect(x, 128, 18, 142), 'i') + S(rect(x - 3, 118, 24, 10), 'm t') + S(rect(x - 3, 266, 24, 8), 'm t'); });
    const d = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * (1 - i / 24); d.push(dot(150 + Math.cos(a) * 121, 111 - Math.sin(a) * 82, 1.3)); }
    return svg('0 0 300 276', b + dots(d), 'niche');
  }

  /* ---------- Small icons for "Things to know" ---------- */
  const ICON = {
    stay: S('M10 26v-3a3 3 0 0 1 3-3h18a3 3 0 0 1 3 3v3z', 'r') + S(rect(9, 18, 8, 5), 'c') + S('M6 32V12M6 26h28v6M34 32v-6', 'n'),
    travel: S('M5 25l30-11-3 6-12 4-6 10-3-1 3-8-7 2-2-2z', 'm'),
    weather: S(circ(20, 20, 7), 'm') + S('M20 5v4M20 31v4M5 20h4M31 20h4M9 9l3 3M31 9l-3 3M9 31l3-3M31 31l-3-3', 'n'),
    parking: S('M8 4h24v32H8z', 'i') + S('M12 8h16v24H12z', 'c') + S('M16 28V12h6a5 5 0 0 1 0 10h-6', 'n'),
    gift: S('M6 16h28v19H6z', 'r') + S('M4 11h32v5H4z', 'm') + S('M20 11v24M20 11c-4-8-12-6-10-1 1 2 6 1 10 1zM20 11c4-8 12-6 10-1-1 2-6 1-10 1z', 'n'),
    tag: S(circ(20, 20, 16), 'm') + S('M17 9l-3 22M26 9l-3 22M11 16h19M10 24h19', 'n'),
    phone: S('M10 4h6l3 8-4 3a20 20 0 0 0 10 10l3-4 8 3v6a3 3 0 0 1-3 3C18 33 7 22 7 7a3 3 0 0 1 3-3z', 'm')
  };
  const icon = (k) => svg('0 0 40 40', ICON[k] || ICON.tag, 'icon');

  return { gopuram, sun, toranam, band, samai, stambham, kalasam, homa, mangalsutra, talambralu, jeelakarra, saptapadi, arundhati, elephants, seaLamps, mandapam, vratham, emblem, niche, icon, lotus: (s = 40) => svg('-60 -64 120 70', lotus(0, 0, s), 'lotus') };
})();
