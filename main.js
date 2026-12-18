(() => {
  'use strict';
  const C = window.INVITE;
  const M = C.media;
  const G = window.gsap;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(pointer: coarse)').matches; // phones and tablets: native momentum scrolling and lighter effects
  const SCRUB = touch ? 0.5 : true; // on phones the scene blends ease after the finger for a softer glide
  const landscapeMQ = matchMedia('(min-aspect-ratio: 1/1)');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const QS = new URLSearchParams(location.search);
  const invitee = (QS.get('to') || '').trim().slice(0, 80);
  const maxGuests = Math.min(12, Math.max(1, parseInt(QS.get('n'), 10) || 8));
  document.body.classList.add('locked');

  /* ---------- Dates (event times are India time) ---------- */
  const when = (date, time = '00:00') => new Date(`${date}T${time}:00+05:30`);
  const dateParts = (date) => {
    const d = when(date, '12:00');
    return {
      wd: new Intl.DateTimeFormat('en-IN', { weekday: 'long', timeZone: 'Asia/Kolkata' }).format(d),
      rest: new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(d)
    };
  };
  const fmtTime = (t) => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`; };
  const utcStamp = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const timeText = (e) => e.start && e.end ? `${fmtTime(e.start)} to ${fmtTime(e.end)}` : e.start ? `${fmtTime(e.start)} onwards` : (e.timeText || 'To be announced');
  const showTime = (e) => !(e.muhurtham && e.start === e.muhurtham && !e.end); // the muhurtham line already says it
  const evStart = (e) => when(e.date, e.start || '06:00');
  const evEnd = (e) => e.end ? when(e.date, e.end) : new Date(evStart(e).getTime() + 3 * 3600e3);
  const dayStamp = (date, plus = 0) => { const d = new Date(date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + plus); return d.toISOString().slice(0, 10).replace(/-/g, ''); };
  const evLabel = (e) => e.name + (C.events.filter((x) => x.name === e.name).length > 1 ? ` (${e.city === 'Visakhapatnam' ? 'Vizag' : e.city})` : '');
  const byTime = (a, b) => evStart(a) - evStart(b);

  /* ---------- Media helpers ---------- */
  const orient = () => (landscapeMQ.matches ? 'landscape' : 'portrait');
  const pick = (src) => src ? (src[orient()] || src.landscape || src.portrait) : '';
  const picture = (src) => src ? `<picture><source media="(min-aspect-ratio: 1/1)" srcset="${esc(src.landscape || src.portrait)}"><img src="${esc(src.portrait || src.landscape)}" alt="" decoding="async" loading="lazy"></picture>` : '';
  const cssUrl = (u) => u ? `url("${u}")` : 'none';
  // "Directions" opens Google Maps' route to the venue from wherever the guest is
  const dirUrl = (e) => {
    const u = e.mapUrl || '';
    const m = u.match(/[?&]query=([^&]+)/);
    if (m) return `https://www.google.com/maps/dir/?api=1&destination=${m[1]}`;
    return u || `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent([e.venue, e.address, e.city].filter(Boolean).join(', '))}`;
  };

  // Safari paints the strip behind the Dynamic Island (theme-color) and behind its bottom toolbar
  // (page background) in flat colours. Matching them to each scene's own top and bottom edge makes
  // the art appear to run edge to edge, through the island and under the toolbar.
  const EDGES = {
    landingSky: { landscape: ['#b782b7', '#ac758e'], portrait: ['#ac87a9', '#c7847a'] },
    introStart: { landscape: ['#e4d4e2', '#ead8d2'], portrait: ['#dbcade', '#eddbd6'] },
    blessing:   { landscape: ['#b49d89', '#d4bab2'], portrait: ['#9f8768', '#d7bfa7'] },
    story:      { landscape: ['#a6827c', '#b1908a'], portrait: ['#bf9a92', '#ad8b92'] },
    countdown:  { landscape: ['#f5a69c', '#db9286'], portrait: ['#bc89b7', '#b7767e'] },
    wedding:    { landscape: ['#c3a9a6', '#d1b1a3'], portrait: ['#ab9184', '#c59c84'] },
    reception:  { landscape: ['#241d5c', '#422341'], portrait: ['#1f1c4b', '#472740'] },
    rsvp:       { landscape: ['#f9eddf', '#f7eadc'], portrait: ['#f9eddf', '#f7eadc'] },
    info:       { landscape: ['#f6f2e9', '#f7f3ea'], portrait: ['#f6f2e9', '#f7f3ea'] },
    finale:     { landscape: ['#241d5c', '#422341'], portrait: ['#29224b', '#683b52'] },
    home:       { landscape: ['#3a2430', '#2e1a26'], portrait: ['#b2856e', '#28151f'] },
    vratham:    { landscape: ['#f5a69b', '#dd9487'], portrait: ['#ba89a1', '#9e6f70'] }
  };
  let themeMeta = document.querySelector('meta[name="theme-color"]');
  if (!themeMeta) { themeMeta = document.createElement('meta'); themeMeta.name = 'theme-color'; document.head.appendChild(themeMeta); }
  // Phones (iOS 26 Safari): Safari shows the page's own scrolling content behind its see-through bars,
  // but only once the page is scrolled a little (at the very top it paints a flat colour). So on touch
  // screens the whole invitation, seal and film included, sits slightly scrolled on a short runway.
  const RUNWAY = touch ? 72 : 0;
  if (touch) document.body.classList.add('runway');
  let gateUp = true; // until the seal opens, the edges keep the seal's sky colour
  function setEdges(key) {
    if (gateUp && key !== 'landingSky') return;
    const e = EDGES[key === 'hero' ? 'landingSky' : key]; if (!e) return;
    const [top, bottom] = e[landscapeMQ.matches ? 'landscape' : 'portrait'];
    themeMeta.content = top;
    // the page colour shows only past the very top or bottom; near the opening it matches the sky above
    const bg = touch && /^(hero|landingSky|home)$/.test(key) ? top : bottom;
    document.documentElement.style.backgroundColor = bg;
    document.body.style.backgroundColor = bg;
  }
  setEdges('landingSky');

  // Background films: the still shows first; the film fades in once it is really playing
  const films = {};
  function makeFilm(el, key) {
    const v = document.createElement('video');
    Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'none' });
    v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
    v.addEventListener('playing', () => v.classList.add('playing'));
    el.appendChild(v);
    films[key] = { v, src: M[key], loaded: false, want: false };
  }
  function loadFilm(key) { const F = films[key]; if (!F || !F.src || F.loaded || reduce) return; F.loaded = true; F.v.src = pick(F.src); F.v.load(); }
  function playFilm(key, on) {
    const F = films[key]; if (!F || !F.src || reduce) return;
    F.want = on;
    if (on) { loadFilm(key); F.v.play().catch(() => {}); } else F.v.pause();
  }

  function emblemHTML() {
    return `<svg class="ring" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="45" fill="rgba(250,246,238,.82)"/>
        <circle cx="50" cy="50" r="48" fill="none" stroke="url(#gGold)" stroke-width=".8" pathLength="100"/>
        <circle cx="50" cy="50" r="45.5" fill="none" stroke="#C9A44E" stroke-width=".3" opacity=".7" pathLength="100"/>
      </svg>
      <img class="letters" src="${esc(M.monogram)}" alt="${esc(C.couple.monogram.join(' '))}">
      <img class="branch l" src="${esc(M.flowers)}" alt="">
      <img class="branch r" src="${esc(M.flowers)}" alt="">`;
  }

  const CORNER = `<svg class="corner" viewBox="0 0 130 130" aria-hidden="true"><g fill="none" stroke="url(#gGold)" stroke-linecap="round">
      <path d="M0 0 H124" stroke-width="1.4"/><path d="M0 0 V124" stroke-width="1.4"/>
      <path d="M7 7 H96" stroke-width=".8"/><path d="M7 7 V96" stroke-width=".8"/>
      <path d="M18 60 C18 36 36 18 60 18" stroke-width="1.1"/>
      <path d="M30 30 C42 34 50 44 48 58 C44 48 38 42 30 40 Z" fill="rgba(230,199,122,.35)" stroke-width=".8"/>
      <path d="M30 30 C34 42 44 50 58 48 C48 44 42 38 40 30 Z" fill="rgba(230,199,122,.35)" stroke-width=".8"/>
      <path d="M60 18 C70 10 82 14 84 22 C78 18 72 20 70 26" stroke-width=".9"/>
      <path d="M18 60 C10 70 14 82 22 84 C18 78 20 72 26 70" stroke-width=".9"/>
      <path d="M84 7 C92 14 102 14 112 8" stroke-width=".8"/><path d="M7 84 C14 92 14 102 8 112" stroke-width=".8"/>
    </g><rect x="-5" y="-5" width="10" height="10" transform="rotate(45)" fill="url(#gGold)"/><circle cx="30" cy="30" r="3.2" fill="url(#gGold)"/></svg>`;
  const CREST = `<svg class="crest" viewBox="0 0 240 56" aria-hidden="true"><g fill="none" stroke="url(#gGold)" stroke-linecap="round">
      <path d="M0 50 H66 C78 50 82 42 88 36 C94 30 102 32 106 25 C110 17 115 11 120 5 C125 11 130 17 134 25 C138 32 146 30 152 36 C158 42 162 50 174 50 H240" stroke-width="1.4"/>
      <path d="M40 55 H72 C82 55 88 47 94 41 C100 36 107 37 111 31 C114 26 117 22 120 18 C123 22 126 26 129 31 C133 37 140 36 146 41 C152 47 158 55 168 55 H200" stroke-width=".8"/>
      <path d="M120 5 C116 -1 124 -1 120 5" stroke-width="1"/>
    </g><circle cx="120" cy="10" r="2.6" fill="url(#gGold)"/></svg>`;
  function goldFrameHTML() {
    return `<span class="gf-line o"></span><span class="gf-line i"></span>
      ${['tl', 'tr', 'bl', 'br'].map((c) => CORNER.replace('class="corner"', `class="corner ${c}"`)).join('')}
      ${CREST}${CREST.replace('class="crest"', 'class="crest b"')}
      <img class="spray tl" src="${esc(M.flowers)}" alt=""><img class="spray tr" src="${esc(M.flowers)}" alt="">`;
  }

  const ICONS = {
    stay: '<path d="M4 32V12M4 24h32v8M36 32v-8M9 24v-4a3 3 0 0 1 3-3h7a3 3 0 0 1 3 3v4"/>',
    travel: '<path d="M5 25l30-11-3 6-12 4-6 10-3-1 3-8-7 2-2-2z"/>',
    weather: '<circle cx="14" cy="13" r="5"/><path d="M14 3v2M14 21v2M4 13h2M22 13h2M7 6l1.5 1.5M21 6l-1.5 1.5"/><path d="M15 34h16a6 6 0 0 0 0-12 8.5 8.5 0 0 0-16 3 4.5 4.5 0 0 0 0 9z"/>',
    parking: '<rect x="7" y="4" width="26" height="32" rx="4"/><path d="M16 28V12h6a5 5 0 0 1 0 10h-6"/>',
    gift: '<rect x="6" y="16" width="28" height="19"/><path d="M4 11h32v5H4zM20 11v24M20 11c-4-8-12-6-10-1 1 2 6 1 10 1zM20 11c4-8 12-6 10-1-1 2-6 1-10 1z"/>',
    tag: '<path d="M15 5l-4 30M29 5l-4 30M7 14h28M5 26h28"/>',
    phone: '<path d="M10 4h6l3 8-4 3a20 20 0 0 0 10 10l3-4 8 3v6a3 3 0 0 1-3 3C18 33 7 22 7 7a3 3 0 0 1 3-3z"/>'
  };
  const icon = (k) => `<svg viewBox="0 0 40 40" fill="none" stroke="#B8913A" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k] || ICONS.tag}</svg>`;

  function lanternsHTML(n) {
    let h = '';
    for (let i = 0; i < n; i++) {
      const s = 16 + Math.random() * 26, d = 18 + Math.random() * 16;
      h += `<i class="lantern" style="left:${(Math.random() * 94).toFixed(1)}%;--s:${s.toFixed(0)}px;--b:${(s / 18).toFixed(1)}px;--d:${d.toFixed(1)}s;--dl:${(-Math.random() * d).toFixed(1)}s;--sway:${(Math.random() * 40 - 20).toFixed(0)}px;opacity:${(0.45 + s / 90).toFixed(2)}"></i>`;
    }
    return h;
  }

  /* ---------- Render content ---------- */
  function fill() {
    const root = document.documentElement.style;
    root.setProperty('--paper-url', cssUrl(M.paper));
    root.setProperty('--floral-url', cssUrl(M.floral));
    root.setProperty('--paisley-url', cssUrl(M.paisley));
    root.setProperty('--mono-url', cssUrl(M.monogram));

    const map = {
      groom: C.couple.groom, bride: C.couple.bride, tagline: C.couple.tagline, story: C.couple.story,
      invocation: C.families.invocation, blessing: C.families.blessing, groomParents: C.families.groomParents,
      brideParents: C.families.brideParents, invite: C.families.invite, signoff: C.families.signoff
    };
    $$('[data-f]').forEach((el) => {
      const v = map[el.dataset.f]; if (v == null) return;
      el.textContent = v;
      if (el.classList.contains('foil-chars')) { delete el.dataset.split; splitChars(el, 'fc'); } // names: letter by letter
    });
    document.title = `${C.couple.groom} & ${C.couple.bride} · Wedding Invitation`;

    // Page backgrounds
    $$('.page-bg[data-bg]').forEach((el) => {
      const key = el.dataset.bg;
      const src = M[key] || (key === 'weddingBg' ? M.weddingFallback : null);
      if (src) { el.innerHTML = picture(src); el.classList.add('has-art'); }
      if (el.dataset.video) makeFilm(el, el.dataset.video);
    });
    $$('.stage[data-stage]').forEach((el) => { el.insertAdjacentHTML('afterbegin', picture(M[el.dataset.stage])); });
    // The first page's sky loads immediately
    $$('#hero img').forEach((i) => i.removeAttribute('loading'));

    // Frames and emblems
    $$('.gold-frame').forEach((f) => { f.innerHTML = goldFrameHTML(); });
    ['#heroEmblem', '#rsvpEmblem', '#finaleEmblem', '#thanksEmblem'].forEach((s) => { const e = $(s); if (e) e.innerHTML = emblemHTML(); });
    // Story card: carved gold corners and a champa sprig, like the invitation's frame
    const st = $('.story-text');
    if (st) st.insertAdjacentHTML('beforeend', ['tl', 'tr', 'bl', 'br'].map((c) => CORNER.replace('class="corner"', `class="corner sc ${c}"`)).join('')
      + `<img class="sprig" src="${esc(M.flowers)}" alt="">`);
    $('#recLanterns').innerHTML = lanternsHTML(touch ? 4 : 10);
    $('#finLanterns').innerHTML = lanternsHTML(touch ? 4 : 10);
    $('#gateSky').style.backgroundImage = cssUrl(pick(M.landingSky));

    // Hero date
    const wedding = C.events.find((e) => e.id === 'wedding') || C.events[0];
    if (wedding) { const p = dateParts(wedding.date); $('#heroDate').textContent = `${p.wd} · ${p.rest}${C.city ? ' · ' + C.city : ''}`; }

    // Couple photos inside the painted ovals
    $$('.oval').forEach((o) => { const src = (C.couple.photos || [])[+o.dataset.oval]; if (src) o.innerHTML = `<img src="${esc(src)}" alt="${esc(C.couple.groom)} and ${esc(C.couple.bride)}" loading="lazy">`; });
    placeOnArt();

    // Events: each event page shows its own events (the Reception page lists both receptions)
    $$('[data-event-page]').forEach((card) => { card.innerHTML = pagePanel(card.dataset.eventPage); });

    // RSVP: one option per celebration, in date order
    const rc = $('#rChecks');
    if (rc) rc.insertAdjacentHTML('afterbegin', '<label class="all"><input type="checkbox" id="rAll" checked><span>All celebrations</span></label>'
      + C.events.slice().sort(byTime).map((e) => {
        const d = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' }).format(when(e.date, '12:00'));
        return `<label><input type="checkbox" name="events" value="${esc(evLabel(e))}" data-ev="${esc(e.id)}" checked><span>${esc(evLabel(e))} · ${esc(d)}</span></label>`;
      }).join(''));
    const gs = $('#rGuests');
    if (gs) { gs.innerHTML = Array.from({ length: maxGuests }, (_, i) => `<option${i + 1 === Math.min(2, maxGuests) ? ' selected' : ''}>${i + 1}</option>`).join(''); }
    // the greeting is the same for everyone (the link is shared in WhatsApp groups); a personal link still works
    if (C.greeting && $('#tDear')) $('#tDear').textContent = C.greeting;
    if (C.invite && $('#homeInvite')) $('#homeInvite').textContent = C.invite;
    if (invitee) { $('#tDear').textContent = `Dear ${invitee},`; $('#rName').value = invitee; }

    // RSVP
    if (C.rsvp && C.rsvp.deadline) { const p = dateParts(C.rsvp.deadline); $('#rsvpLead').textContent = `We would be delighted to have you with us. Please let us know by ${p.wd}, ${p.rest}.`; }
    if (C.rsvp && !C.rsvp.enabled) { $('#openRsvp').hidden = true; }

    // Info
    $('#infoGrid').innerHTML = (C.info || []).map((it) => `<div class="info-item">${icon(it.icon)}<h3>${esc(it.title)}</h3><p>${esc(it.text)}</p></div>`).join('')
      + (C.rsvp && C.rsvp.phones && C.rsvp.phones.length ? `<div class="info-item">${icon('phone')}<h3>Contact</h3><p class="phone">${C.rsvp.phones.map((p) => `<a href="tel:${esc(p.replace(/[^+\d]/g, ''))}">${esc(p)}</a>`).join('<br>')}</p></div>` : '');

    const tag = (C.info || []).find((i) => i.icon === 'tag');
    $('#finaleTag').textContent = tag ? tag.text : '';
    if (C.showSampleBadge) $('#sampleBadge').hidden = false;
    if (M.music) { $('#bgm').src = M.music; $('#music').hidden = false; }
  }

  // Put the blessing text inside the arch opening and photos inside the frame ovals (positions are % of the art)
  let probe = null;
  const visH = () => { if (!probe) { probe = document.createElement('div'); probe.style.cssText = 'position:absolute;top:0;left:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none'; document.body.appendChild(probe); } return probe.offsetHeight; };
  function placeOnArt() {
    const o = orient();
    const a = M.archOpening && M.archOpening[o];
    const t = $('#archText');
    if (a && t) {
      let bottom = a[3];
      if (touch) { // phones: the art fills the whole screen, but the words end above Safari's toolbar
        const st = t.parentNode, pg = st.closest('.page'), sh = st.offsetHeight;
        if (sh && pg) { const vis = visH(), top0 = (pg.offsetHeight - sh) / 2; bottom = Math.min(bottom, ((vis - 14) - top0) / sh * 100); }
      }
      Object.assign(t.style, { left: a[0] + '%', top: a[1] + '%', width: (a[2] - a[0]) + '%', height: (bottom - a[1]) + '%' });
    }
    const ov = M.frameOvals && M.frameOvals[o];
    $$('.oval').forEach((el, i) => {
      const v = ov && ov[i]; if (!v) return;
      Object.assign(el.style, { left: v[0] + '%', top: v[1] + '%', width: v[2] + '%', height: v[3] + '%' });
      let cap = el.parentNode.querySelector(`.oval-cap[data-cap="${i}"]`);
      if (!cap) { cap = document.createElement('p'); cap.className = 'oval-cap'; cap.dataset.cap = i; cap.textContent = i === 0 ? C.couple.groom : C.couple.bride; el.parentNode.appendChild(cap); }
      Object.assign(cap.style, { left: v[0] + '%', top: (v[1] + v[3] / 2 + (o === 'portrait' ? 3.2 : 4.6)) + '%' });
    });
  }

  function eventPanel(e) {
    const p = dateParts(e.date);
    return `<p class="eyebrow">The ${esc(e.name)}</p>
      <h2 class="ev-date">${esc(p.wd)}<br>${esc(p.rest)}</h2>
      ${e.subtitle ? `<p class="ev-sub">${esc(e.subtitle)}</p>` : ''}
      ${e.muhurtham ? `<div class="muhurtham"><span>Muhurtham</span><strong class="foil">${fmtTime(e.muhurtham)}</strong></div>` : ''}
      <dl class="details">
        ${showTime(e) ? `<dt>Time</dt><dd>${esc(timeText(e))}</dd>` : ''}
        <dt>Venue</dt><dd>${esc(e.venue)}<small>${esc(e.address)}</small></dd>
      </dl>
      <div class="actions">
        <a class="btn gold" href="${esc(dirUrl(e))}" target="_blank" rel="noopener">Directions</a>
        <button class="btn ghost" type="button" data-details="${esc(e.id)}">Full details</button>
      </div>`;
  }
  // A page with several events (the receptions in Kadapa and Vizag) lists each one in the same panel
  function pagePanel(pg) {
    const evs = C.events.filter((e) => (e.page || e.id) === pg).sort(byTime);
    if (!evs.length) return '';
    if (evs.length === 1) return eventPanel(evs[0]);
    const n = ['', 'One', 'Two', 'Three', 'Four'][evs.length] || evs.length;
    return `<p class="eyebrow">The ${esc(evs[0].name)}s</p>
      <h2 class="ev-date">${n} evenings,<br>${n.toLowerCase()} cities</h2>
      ${evs.map((e) => { const p = dateParts(e.date); return `<div class="ev-stop">
        <p class="ev-city">${esc(e.city)}</p>
        <p class="ev-when">${esc(p.wd)}, ${esc(p.rest)}</p>
        <dl class="details"><dt>Time</dt><dd>${esc(timeText(e))}</dd><dt>Venue</dt><dd>${esc(e.venue)}<small>${esc(e.address)}</small></dd></dl>
        <div class="actions"><a class="btn gold" href="${esc(dirUrl(e))}" target="_blank" rel="noopener">Directions</a><button class="btn ghost" type="button" data-details="${esc(e.id)}">Full details</button></div>
      </div>`; }).join('')}`;
  }
  function detailsHTML(e) {
    const p = dateParts(e.date);
    const chips = (e.highlights || []).map((h) => `<span>${esc(h)}</span>`).join('');
    return `<p class="eyebrow">The ${esc(evLabel(e))}</p>
      <h2 class="page-title">${esc(p.wd)}, ${esc(p.rest)}</h2>
      <dl class="details">
        ${e.muhurtham ? `<dt>Muhurtham</dt><dd>${fmtTime(e.muhurtham)}</dd>` : ''}
        ${showTime(e) ? `<dt>Time</dt><dd>${esc(timeText(e))}</dd>` : ''}
        <dt>Venue</dt><dd>${esc(e.venue)}<small>${esc(e.address)}</small></dd>
        ${e.dress ? `<dt>Dress</dt><dd>${esc(e.dress)}</dd>` : ''}
        ${e.food ? `<dt>Food</dt><dd>${esc(e.food.meal)}${e.food.time ? ' at ' + fmtTime(e.food.time) : ''}<small>${[e.food.type, e.food.cuisine].filter(Boolean).map(esc).join(' · ')}</small></dd>` : ''}
        ${chips ? `<dt>Moments</dt><dd><div class="chips">${chips}</div></dd>` : ''}
        ${e.contact ? `<dt>Contact</dt><dd>${esc(e.contact.name)}<small class="phone">${esc(e.contact.phone)}</small></dd>` : ''}
      </dl>
      <div class="actions">
        <a class="btn gold" href="${esc(e.mapUrl)}" target="_blank" rel="noopener">Open in Maps</a>
        <a class="btn ghost" href="${esc(gcalUrl(e))}" target="_blank" rel="noopener">Google Calendar</a>
        <button class="btn ghost" type="button" data-ics="${esc(e.id)}">Apple / Outlook</button>
      </div>`;
  }

  /* ---------- Calendar ---------- */
  const evTitle = (e) => `${C.couple.groom} & ${C.couple.bride}: ${evLabel(e)}`;
  const evDetails = (e) => [e.muhurtham ? `Muhurtham ${fmtTime(e.muhurtham)}` : '', e.dress ? `Dress: ${e.dress}` : '', location.href.split('#')[0]].filter(Boolean).join('\n');
  function gcalUrl(e) {
    const dates = e.start ? `${utcStamp(evStart(e))}/${utcStamp(evEnd(e))}` : `${dayStamp(e.date)}/${dayStamp(e.date, 1)}`;
    const q = new URLSearchParams({ action: 'TEMPLATE', text: evTitle(e), dates, location: `${e.venue}, ${e.address}`, details: evDetails(e) });
    return `https://calendar.google.com/calendar/render?${q}`;
  }
  function downloadIcs(e) {
    const ie = (s) => String(s).replace(/[\\,;]/g, (m) => '\\' + m).replace(/\n/g, '\\n');
    const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wedding Invite//EN', 'BEGIN:VEVENT', `UID:${e.id}-${e.date}@invite`, `DTSTAMP:${utcStamp(new Date())}`,
      ...(e.start ? [`DTSTART:${utcStamp(evStart(e))}`, `DTEND:${utcStamp(evEnd(e))}`] : [`DTSTART;VALUE=DATE:${dayStamp(e.date)}`, `DTEND;VALUE=DATE:${dayStamp(e.date, 1)}`]), `SUMMARY:${ie(evTitle(e))}`, `LOCATION:${ie(e.venue + ', ' + e.address)}`,
      `DESCRIPTION:${ie(evDetails(e))}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const url = URL.createObjectURL(new Blob([body], { type: 'text/calendar' }));
    const a = document.createElement('a'); a.href = url; a.download = `${e.id}.ics`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  /* ---------- Bottom sheet ---------- */
  const sheet = $('#sheet');
  let lastFocus = null;
  function openSheet(which, html) {
    lastFocus = document.activeElement;
    $('#sheetDetails').hidden = which !== 'details';
    $('#sheetRsvp').hidden = which !== 'rsvp';
    if (which === 'details') $('#sheetDetails').innerHTML = html;
    sheet.hidden = false;
    if (lenis) lenis.stop();
    if (G) {
      const narrow = matchMedia('(max-width:719px)').matches;
      const sec = which === 'rsvp' ? '#sheetRsvp' : '#sheetDetails';
      const items = $$(`${sec} > :not([hidden]):not(form), ${sec} #rsvpForm:not([hidden]) > :not([type=hidden]):not([hidden])`);
      G.killTweensOf(['.sheet-backdrop', '.sheet-panel'].concat(items));
      G.fromTo('.sheet-backdrop', { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'sine.out' });
      if (narrow) G.fromTo('.sheet-panel', { yPercent: 100, y: 0, opacity: 1, scale: 1 }, { yPercent: 0, duration: 0.85, ease: 'expo.out' });
      else G.fromTo('.sheet-panel', { y: 50, yPercent: 0, scale: 0.94, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.8, ease: 'expo.out' });
      G.fromTo(items, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.055, delay: 0.22, ease: 'power3.out', clearProps: 'transform' });
    }
    setTimeout(() => $('.sheet-close').focus(), 50);
  }
  function closeSheet() {
    const done = () => { sheet.hidden = true; if (lenis) lenis.start(); if (lastFocus) lastFocus.focus(); };
    if (G) {
      if (matchMedia('(max-width:719px)').matches) G.to('.sheet-panel', { yPercent: 100, duration: 0.45, ease: 'power3.in' });
      else G.to('.sheet-panel', { y: 30, scale: 0.97, opacity: 0, duration: 0.35, ease: 'power2.in' });
      G.to('.sheet-backdrop', { opacity: 0, duration: 0.45, onComplete: done });
    } else done();
  }
  document.addEventListener('click', (ev) => {
    const d = ev.target.closest('[data-details]');
    if (d) { const e = C.events.find((x) => x.id === d.dataset.details); if (e) openSheet('details', detailsHTML(e)); return; }
    const ics = ev.target.closest('[data-ics]');
    if (ics) { ev.preventDefault(); const e = C.events.find((x) => x.id === ics.dataset.ics); if (e) downloadIcs(e); return; }
    if (ev.target.closest('[data-close]')) closeSheet();
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !sheet.hidden) closeSheet(); });
  $('#openRsvp').addEventListener('click', () => openSheet('rsvp'));

  /* ---------- Countdown ---------- */
  let counting = false;
  function tick() {
    if (counting) return;
    const now = new Date();
    const next = C.events.filter((e) => !C.countdownTo || e.id === C.countdownTo || !C.events.some((x) => x.id === C.countdownTo)).map((e) => ({ e, t: when(e.date, e.muhurtham || e.start || '06:00') })).sort((a, b) => a.t - b.t).find((x) => x.t > now);
    if (!next) { $('#countLabel').textContent = 'Thank you for celebrating with us'; $('#countRow').hidden = true; return; }
    $('#countLabel').textContent = `Counting down to the ${next.e.name.toLowerCase()}`;
    let s = Math.floor((next.t - now) / 1000);
    const d = Math.floor(s / 86400); s -= d * 86400; const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60); s -= m * 60;
    const row = $('#countRow').getBoundingClientRect(), live = G && !reduce && row.bottom > 0 && row.top < innerHeight;
    const put = (id, v) => {
      const el = $('#' + id), t = String(v).padStart(2, '0'); if (el.textContent === t) return;
      el.textContent = t;
      if (live) G.fromTo(el, { yPercent: -45, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: 'power3.out', overwrite: true });
    };
    put('cD', d); put('cH', h); put('cM', m); put('cS', s);
  }

  // The numbers roll up from zero to the real countdown as the boxes fly into formation
  function countUp() {
    const els = ['cD', 'cH', 'cM', 'cS'].map((id) => $('#' + id)); const target = els.map((e) => +e.textContent || 0);
    const o = { p: 0 }; counting = true;
    G.to(o, { p: 1, duration: 1.7, ease: 'expo.out',
      onUpdate: () => els.forEach((e, k) => { e.textContent = String(Math.round(target[k] * o.p)).padStart(2, '0'); }),
      onComplete: () => { counting = false; tick(); } });
  }

  /* ---------- Petals (sprite sheet: 3 columns × 2 rows) ---------- */
  const petals = (() => {
    const cv = $('#petals'); const ctx = cv.getContext('2d');
    const sheetImg = new Image(); let ready = false; sheetImg.onload = () => { ready = true; }; if (M.petals) sheetImg.src = M.petals;
    let W = 0, H = 0, items = [], active = false, raf = 0;
    const BASE = touch ? 16 : 40;
    const size = () => { const dpr = Math.min(touch ? 1.5 : 2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const make = (y) => ({ x: Math.random() * W, y: y ?? -30 - Math.random() * H * 0.6, r: (W < 720 ? 9 : 12) + Math.random() * 10, vy: 0.5 + Math.random() * 0.8, vx: -0.3 + Math.random() * 0.6,
      rot: Math.random() * 6.28, vr: -0.02 + Math.random() * 0.04, sw: Math.random() * 6.28, cell: Math.floor(Math.random() * 6) });
    function frame() {
      ctx.clearRect(0, 0, W, H);
      let alive = 0;
      for (const p of items) {
        p.y += p.vy; p.x += p.vx + Math.sin(p.sw) * 0.45; p.rot += p.vr; p.sw += 0.02;
        if (p.y > H + 40) { if (active && !p.once) Object.assign(p, make()); else { p.gone = true; continue; } }
        alive++;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(p.sw)));
        if (ready) { const cw = sheetImg.width / 3, ch = sheetImg.height / 2; ctx.drawImage(sheetImg, (p.cell % 3) * cw, Math.floor(p.cell / 3) * ch, cw, ch, -p.r, -p.r, p.r * 2, p.r * 2); }
        ctx.restore();
      }
      if (items.some((p) => p.gone)) items = items.filter((p) => !p.gone);
      if (alive || active) raf = requestAnimationFrame(frame); else { raf = 0; ctx.clearRect(0, 0, W, H); }
    }
    const start = () => { if (!raf) raf = requestAnimationFrame(frame); };
    addEventListener('resize', size); size();
    return {
      on() { if (reduce) return; active = true; while (items.length < BASE) items.push(make()); start(); },
      off() { active = false; },
      // a shower: extra petals that fall once, then the steady rain carries on
      burst(n = 24) { if (reduce) return; for (let i = 0; i < n; i++) items.push(Object.assign(make(-10 - Math.random() * H * 0.5), { once: true })); start(); }
    };
  })();

  /* ---------- Golden sparks for the seal ---------- */
  function sparkBurst(cx, cy) {
    const cv = $('#sparks'); const ctx = cv.getContext('2d');
    const dpr = Math.min(2, devicePixelRatio || 1); const W = cv.clientWidth, H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const parts = Array.from({ length: touch ? 46 : 110 }, () => {
      const a = Math.random() * Math.PI * 2, sp = 0.6 + Math.random() * 3.4;
      return { x: cx + Math.cos(a) * 30, y: cy + Math.sin(a) * 30, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.6, r: 0.8 + Math.random() * 2.4, life: 0, max: 70 + Math.random() * 70 };
    });
    function frame() {
      ctx.clearRect(0, 0, W, H);
      let alive = 0;
      for (const p of parts) {
        if (p.life > p.max) continue; alive++;
        p.life++; p.x += p.vx; p.y += p.vy; p.vx *= 0.975; p.vy = p.vy * 0.975 - 0.02;
        const k = 1 - p.life / p.max;
        ctx.globalAlpha = Math.max(0, k);
        ctx.fillStyle = k > 0.5 ? '#FFF3C8' : '#F2CF78';
        if (!touch) { ctx.shadowColor = 'rgba(255,214,130,.9)'; ctx.shadowBlur = 10; }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.6 + k * 0.6), 0, Math.PI * 2); ctx.fill();
      }
      if (alive) requestAnimationFrame(frame); else ctx.clearRect(0, 0, W, H);
    }
    requestAnimationFrame(frame);
  }

  /* ---------- Music ---------- */
  const bgm = $('#bgm');
  function setMusic(on) {
    if (!M.music) return;
    const btn = $('#music');
    if (on) { bgm.volume = 0; bgm.play().then(() => { if (G) G.to(bgm, { volume: 0.7, duration: 2.5 }); else bgm.volume = 0.7; }).catch(() => {}); }
    else bgm.pause();
    btn.setAttribute('aria-pressed', String(on)); btn.setAttribute('aria-label', on ? 'Pause music' : 'Play music');
  }
  $('#music').addEventListener('click', () => setMusic(bgm.paused));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !bgm.paused) { bgm.pause(); bgm.dataset.resume = '1'; }
    else if (!document.hidden && bgm.dataset.resume) { bgm.play().catch(() => {}); delete bgm.dataset.resume; }
  });

  /* ---------- Gate ---------- */
  let opened = false;
  // Tap: the seal gives a little under the thumb, warms into a soft glow, and dissolves into light;
  // then a circle of light opens from where it was and the invitation appears through it.
  function openInvite() {
    if (opened) return; opened = true;
    setMusic(true);
    const seal = $('#seal'), gate = $('#gate');
    seal.classList.add('opening');
    if (!G) { gate.remove(); reveal(); return; }
    const r = seal.getBoundingClientRect(), g = gate.getBoundingClientRect();
    gate.style.setProperty('--ix', `${(r.left + r.width / 2 - g.left).toFixed(0)}px`);
    gate.style.setProperty('--iy', `${(r.top + r.height / 2 - g.top).toFixed(0)}px`);
    $$('.gate-hint, .gate-pre').forEach((e) => { e.style.animation = 'none'; }); // stop the hint's breathing so it can fade
    const parts = ['.seal > .seal-img', '.seal > .seal-mono'];
    const tl = G.timeline();
    tl.to('.gate-pre, .gate-hint', { opacity: 0, y: -8, duration: 0.7, ease: 'power2.out' }, 0)
      // the press
      .to(seal, { scale: 0.965, duration: 0.16, ease: 'power2.out' }, 0)
      .to(seal, { scale: 1, duration: 0.7, ease: 'power3.out' }, 0.16)
      // the glow gathers behind the wax…
      .fromTo('.seal-glow', { opacity: 0, scale: 0.55 }, { opacity: 0.95, scale: 1.25, duration: 1.0, ease: 'sine.out' }, 0.08)
      // …and the seal melts into it: brighter, lighter, a little larger, gone
      .to(parts, { opacity: 0, scale: 1.14, duration: 1.05, ease: 'power2.inOut' }, 0.5)
      .to(parts, touch ? { duration: 0.01 } : { filter: 'blur(6px) brightness(1.25)', duration: 1.05, ease: 'power2.in' }, 0.5)
      .to('.seal-glow', { opacity: 0, scale: 2.4, duration: 1.2, ease: 'power2.out' }, 1.05)
      // the invitation, through a widening circle of light
      .add(() => { gate.classList.add('iris'); gate.style.setProperty('--iris', '0'); }, 1.0)
      .add(reveal, 1.05)
      .to(gate, { '--iris': 1, duration: 1.9, ease: 'sine.inOut', onComplete: () => gate.remove() }, 1.05);
  }
  $('#seal').addEventListener('click', openInvite);

  if (document.fonts && document.fonts.load) ['500 40px Cinzel', '400 20px "Cormorant Garamond"', 'italic 400 20px "Cormorant Garamond"', '400 20px "Pinyon Script"', '500 13px Jost']
    .forEach((f) => document.fonts.load(f).catch(() => {}));

  /* ---------- Letters: split text into characters for letter-by-letter entrances ---------- */
  function splitChars(el, cls) {
    if (el.dataset.split) return $$('.' + cls, el);
    const text = el.textContent; el.textContent = ''; el.setAttribute('aria-label', text); el.dataset.split = '1';
    text.split(/(\s+)/).forEach((w) => {
      if (!w) return;
      if (/^\s+$/.test(w)) { el.appendChild(document.createTextNode(' ')); return; }
      const word = document.createElement('span'); word.className = 'w'; word.setAttribute('aria-hidden', 'true');
      [...w].forEach((ch) => { const c = document.createElement('span'); c.className = cls; c.textContent = ch; word.appendChild(c); });
      el.appendChild(word);
    });
    return $$('.' + cls, el);
  }
  // The names are gold foil letter by letter: each letter shows its own slice of one shared foil, so the
  // shine still sweeps across the whole name while every letter can move on its own.
  function fitFoil() {
    $$('.foil-chars').forEach((n) => {
      const w = n.offsetWidth; if (!w) return;
      n.style.setProperty('--fw', `${w * 3}px`); n.style.setProperty('--fw2', `${w * 2}px`);
      $$('.fc', n).forEach((c) => c.style.setProperty('--ox', `${-c.offsetLeft}px`)); // offsets measured inside the name
    });
  }

  /* ---------- The landing page: the couple's photograph ----------
     After the seal opens, the photograph settles from a slow push-in, then the words arrive in order:
     the monogram turns into place and a glint crosses it, the greeting drifts up word by word, the kicker unveils from
     its centre, the names rise letter by letter (each turning up into place), the "&" swings in, then the invitation
     line, the date and the RSVP button. Scrolling away lifts the words and dims the photograph. */
  const home = (() => {
    const el = $('#home'); if (!el) return null;
    const img = $('.home-photo img', el);
    // the line at top right: the wedding day, as 21.02.2027
    const wd = (C.events || []).find((e) => e.id === 'wedding');
    const m = wd && String(wd.date || wd.start || '').match(/(\d{4})-(\d{2})-(\d{2})/);
    if (m && $('#homeMetaR')) $('#homeMetaR').textContent = `${m[3]}.${m[2]}.${m[1]}`;
    // words for the word-by-word lines
    const splitWords = (node) => {
      if (!node || node.dataset.words) return;
      const text = node.textContent; node.dataset.words = '1'; node.setAttribute('aria-label', text); node.textContent = '';
      text.split(/(\s+)/).forEach((w) => {
        if (!w) return;
        if (/^\s+$/.test(w)) { node.appendChild(document.createTextNode(' ')); return; }
        const s = document.createElement('span'); s.className = 'wd'; s.setAttribute('aria-hidden', 'true'); s.textContent = w; node.appendChild(s);
      });
    };
    const glint = () => { const e = $('#heroEmblem'); if (e && !$('.glint', e)) { const g = document.createElement('span'); g.className = 'glint'; g.setAttribute('aria-hidden', 'true'); e.appendChild(g); } return $('#heroEmblem .glint'); };
    const WORDS = ['.home-meta > span', '#heroEmblem', '.home-kicker', '.home-names .fc', '.home-names .amp', '#heroDate', '.home-rsvp'];
    function entrance() {
      if (!G) return;
      splitWords($('#tDear')); splitWords($('#homeInvite'));
      const gl = glint();
      WORDS.concat(['#tDear .wd', '#homeInvite .wd']).forEach((q) => { const n = $$(q, el); if (n.length) G.set(n, { opacity: 0 }); });
      G.fromTo(img, { scale: 1.14 }, { scale: 1, duration: 3.6, ease: 'power2.out' });
      G.fromTo('.home-veil', { opacity: 0.4 }, { opacity: 1, duration: 2.2, ease: 'sine.out' });
      const fontsReady = document.fonts ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1800))]) : Promise.resolve();
      fontsReady.then(() => requestAnimationFrame(() => {
        fitFoil();
        const CLIP_ALL = 'inset(-25% -25% -25% -25%)';
        const soft = touch ? {} : { filter: 'blur(0px)', clearProps: 'filter' };
        const tl = G.timeline({ defaults: { ease: 'power3.out' } });
        tl.fromTo('.home-meta > span', { opacity: 0, y: -6 }, { opacity: 1, y: 0, duration: 1.3, stagger: 0.12 }, 0.7)
          // the monogram turns gently into place and comes into focus…
          .fromTo('#heroEmblem', { opacity: 0, scale: 0.72, rotationY: -55, transformPerspective: 500 }, { opacity: 1, scale: 1, rotationY: 0, duration: 1.8, ease: 'expo.out' }, 0.35)
          .fromTo('#heroEmblem .ring circle[pathLength]', { strokeDasharray: 100, strokeDashoffset: 100 }, { strokeDashoffset: 0, duration: 1.8, stagger: 0.12, ease: 'power2.inOut' }, 0.45)
          .fromTo('#heroEmblem .letters', touch ? { opacity: 0, scale: 0.86 } : { opacity: 0, scale: 0.86, filter: 'blur(4px)' }, Object.assign({ opacity: 1, scale: 1, duration: 1.4 }, soft), 0.75)
          // …its sprays of flowers grow outward from it…
          .fromTo('#heroEmblem .branch', { opacity: 0, clipPath: 'inset(-25% 100% -25% -25%)' }, { opacity: 1, clipPath: CLIP_ALL, duration: 1.6, stagger: 0.08, ease: 'power3.out' }, 1.0)
          // …and a glint of light crosses it
          .fromTo(gl, { '--gx': '-130%' }, { '--gx': '130%', duration: 1.2, ease: 'power2.inOut' }, 1.7)
          // the greeting, word by word
          .fromTo('#tDear .wd', touch ? { opacity: 0, y: 10 } : { opacity: 0, y: 10, filter: 'blur(5px)' }, Object.assign({ opacity: 1, y: 0, duration: 1.2, stagger: 0.09 }, soft), 1.2)
          // the kicker unveils from its centre outward
          .fromTo('.home-kicker', { opacity: 0, clipPath: 'inset(-20% 50% -20% 50%)' }, { opacity: 1, clipPath: 'inset(-20% 0% -20% 0%)', duration: 1.4, ease: 'power3.inOut' }, 1.55)
          // the names: each letter turns up into place
          .fromTo('.home-names .fc', touch ? { opacity: 0, yPercent: 55, rotationX: -75 } : { opacity: 0, yPercent: 55, rotationX: -75, filter: 'blur(5px)' },
            Object.assign({ opacity: 1, yPercent: 0, rotationX: 0, duration: 1.35, stagger: 0.055, ease: 'expo.out' }, soft), 1.85)
          // the "&" swings in on a little arc and settles
          .fromTo('.home-names .amp', { opacity: 0, scale: 0.35, rotation: -28, y: -6 }, { opacity: 1, scale: 1, rotation: 0, y: 0, duration: 1.3, ease: 'back.out(2.1)' }, 2.35)
          .fromTo('.home-names .name', { '--p': 1 }, { '--p': 0, duration: 2.6, ease: 'power2.inOut', stagger: 0.3 }, 3.0)
          // the invitation line, word by word; the date unveils from its centre
          .fromTo('#homeInvite .wd', touch ? { opacity: 0, y: 8 } : { opacity: 0, y: 8, filter: 'blur(4px)' }, Object.assign({ opacity: 1, y: 0, duration: 1.1, stagger: 0.07 }, soft), 2.75)
          .fromTo('#heroDate', { opacity: 0, clipPath: 'inset(-30% 50% -30% 50%)' }, { opacity: 1, clipPath: 'inset(-30% 0% -30% 0%)', duration: 1.4, ease: 'power3.inOut' }, 3.1)
          .fromTo('.home-rsvp', { opacity: 0, y: 10, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 1.2 }, 3.55)
          // now and then: the foil light along the names, the glint across the monogram
          .add(() => {
            G.fromTo('.home-names .name', { '--p': 1 }, { '--p': 0, duration: 2.6, ease: 'power2.inOut', stagger: 0.3, repeat: -1, repeatDelay: 9 });
            G.fromTo(gl, { '--gx': '-130%' }, { '--gx': '130%', duration: 1.2, ease: 'power2.inOut', repeat: -1, repeatDelay: 10.4, delay: 1.4 });
          }, 9);
      }));
    }
    // scrolling away: the words lift and fade, the photograph dims into its own dark foot.
    // On iPhones this runs on the browser's own scroll timeline (CSS), so it moves exactly with the finger.
    const cssScroll = window.CSS && CSS.supports && CSS.supports('animation-timeline: scroll()');
    function scroll() {
      if (!G || !window.ScrollTrigger || reduce) return;
      if (touch) {
        if (cssScroll && !matchMedia('(min-aspect-ratio: 3/4)').matches) return;
        G.to('#homeWords', { opacity: 0, y: -48, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: '36% top', scrub: true } });
        G.to('.home-card', { opacity: 0.32, ease: 'none', scrollTrigger: { trigger: el, start: '6% top', end: '80% top', scrub: true } });
        return;
      }
      // wide screens: it stays in place and dissolves into the Blessing page as that rises underneath
      // (one timeline on the pin itself: separate triggers on a pinned element would only start after the pin ends)
      const tl = G.timeline({ defaults: { ease: 'none' } })
        .to('#homeWords', { opacity: 0, y: -40, duration: 0.37 }, 0)
        .to('.home-photo img', { scale: 1.06, duration: 0.74 }, 0)
        .fromTo(el, { opacity: 1 }, { opacity: 0, duration: 0.74, ease: 'sine.inOut' }, 0)
        .to({}, { duration: 0.26 });
      ScrollTrigger.create({ trigger: el, start: 'top top', end: '+=95%', pin: true, pinSpacing: false, animation: tl, scrub: true });
    }
    addEventListener('resize', fitFoil);
    return { entrance, scroll };
  })();

  let revealed = false;
  let lenis = null;
  function reveal() {
    if (revealed) return; revealed = true;
    document.body.classList.remove('locked');
    document.body.classList.add('ready');
    gateUp = false;
    setEdges('home');
    window.scrollTo(0, RUNWAY);
    if (home) home.entrance();
    if (G) ScrollTrigger.refresh();
    if (lenis) lenis.start();
  }

  /* ---------- Pages: each new page glides up over the last ---------- */
  const pages = $$('.page');
  const pageTop = (el) => el.getBoundingClientRect().top + window.scrollY;
  function setupScroll() {
    if (!G || !window.ScrollTrigger) return;
    G.registerPlugin(ScrollTrigger);
    if (!reduce && !touch && window.Lenis) {
      lenis = new Lenis({ lerp: 0.075, smoothWheel: true, wheelMultiplier: 0.9 });
      lenis.on('scroll', ScrollTrigger.update);
      G.ticker.add((t) => lenis.raf(t * 1000));
      G.ticker.lagSmoothing(0);
      lenis.stop();
    }
    $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const t = $(a.getAttribute('href')); if (!t) return;
      e.preventDefault();
      const y = pageTop(t);
      if (lenis) lenis.scrollTo(y, { duration: 2.2 }); else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    }));

    // One continuous film: the scenes live in a fixed layer and dissolve into each other
    // while the words scroll naturally through. Nothing stacks on top of anything.
    pages.forEach((page, i) => {
      const scene = page.scene;
      const bg = $(':scope > .page-bg, :scope > .stage', scene);
      const inner = $(':scope > .page-inner', page);
      const content = inner ? $$(':scope > *', inner) : [];
      const archText = $('#archText', scene);
      const next = pages[i + 1];

      // slow, continuous drift of each scene for the whole time it is on screen
      // (phones: the scenes scroll natively and blend through soft edges instead)
      if (bg && !touch) G.fromTo(bg, { scale: 1.07 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: page, start: 'top bottom', end: 'bottom top', scrub: SCRUB } });

      if (i > 0 && solo == null) {
        const prev = pages[i - 1].scene;
        // dissolve from the previous scene into this one as this page arrives
        if (!touch) G.timeline({ scrollTrigger: { trigger: page, start: 'top 72%', end: 'top 28%', scrub: SCRUB } })
          .fromTo(scene, { autoAlpha: 0 }, { autoAlpha: 1, ease: 'none', duration: 1 }, 0)
          .set(prev, { autoAlpha: 0 }, 1);
        // words float up into place
        const words = content.filter(Boolean); // the arch text travels with its scene, so it never lags behind the scroll
        if (words.length && !touch) G.fromTo(words, { y: 50, opacity: 0 }, { y: 0, opacity: 1, ease: 'power2.out', stagger: 0.06,
          scrollTrigger: { trigger: page, start: 'top 50%', end: 'top 12%', scrub: SCRUB } });
      }
      if (next && solo == null) {
        // words drift away as the page leaves
        const words = content.filter(Boolean); // the arch text travels with its scene, so it never lags behind the scroll
        if (words.length && !touch) G.fromTo(words, { opacity: 1 }, { opacity: 0, y: -40, ease: 'power1.in', immediateRender: false,
          scrollTrigger: { trigger: next, start: 'top 95%', end: 'top 62%', scrub: SCRUB } });
      }
      // Edge colours follow whichever scene fills the middle of the screen
      ScrollTrigger.create({ trigger: page, start: 'top 50%', end: 'bottom 50%', onToggle: (s) => { if (s.isActive) setEdges(page.id); } });
      // Media for this scene runs only while it can be seen
      const key = bg && bg.dataset && bg.dataset.video;
      const fx = $('.lanterns', scene);
      ScrollTrigger.create({
        trigger: page, start: 'top bottom', end: 'bottom top',
        onToggle: (s) => { if (key) playFilm(key, s.isActive); if (fx) fx.classList.toggle('on', s.isActive); },
        onEnter: () => { const n2 = pages[i + 1]; const k2 = n2 && $('.page-bg[data-video]', n2.scene); if (k2) loadFilm(k2.dataset.video); }
      });
    });

    $$('.card-names, .muhurtham').forEach((el) => {
      const pg = el.closest('.page') || $('#' + el.closest('.scene').dataset.page);
      ScrollTrigger.create({ trigger: pg, start: 'top 30%', once: true, onEnter: () => el.classList.add('shine') });
    });
    // Keep the gold-framed opening and closing pages clean: the menu steps aside there
    const framed = { hero: true, finale: false };
    // petals rain from the Blessing page onwards (not over the photograph)
    if ($('#blessing') && solo == null) ScrollTrigger.create({ trigger: '#blessing', start: 'top 70%',
      onEnter: () => { petals.on(); petals.burst(touch ? 16 : 32); }, onLeaveBack: () => petals.off() });
    if ($('#home') && solo == null) ScrollTrigger.create({ trigger: '#home', start: 'top 50%', end: 'bottom 50%', onToggle: (s) => { if (s.isActive) setEdges('home'); } });
    if (home) home.scroll();
    const setFramed = () => document.body.classList.toggle('framed', framed.hero || framed.finale);
    if ($('#home') && solo == null) {
      const t = ScrollTrigger.create({ trigger: '#home', start: 'top bottom', end: 'bottom 45%', onToggle: (s) => { framed.hero = s.isActive; setFramed(); }, onRefresh: (s) => { framed.hero = s.isActive; setFramed(); } });
      framed.hero = t.isActive;
    }
    if ($('#finale') && solo == null) {
      const t = ScrollTrigger.create({ trigger: '#finale', start: 'top 45%', end: 'bottom top', onToggle: (s) => { framed.finale = s.isActive; setFramed(); }, onRefresh: (s) => { framed.finale = s.isActive; setFramed(); } });
      framed.finale = t.isActive;
    }
    setFramed();
    // Liquid glass menu: a glass pill glides to the current section (and follows the pointer)
    const nav = $('.nav-links');
    const pill = document.createElement('span'); pill.className = 'glass-pill'; nav.prepend(pill);
    const links = $$('a', nav);
    let current = null;
    const moveTo = (a) => {
      if (!a) { G.to(pill, { opacity: 0, duration: 0.35 }); return; }
      const r = a.getBoundingClientRect(), n = nav.getBoundingClientRect();
      G.to(pill, { x: r.left - n.left, width: r.width, opacity: 1, duration: 0.7, ease: 'elastic.out(1, 0.75)' });
      // a soft squash-and-stretch so the pill feels liquid as it travels
      G.fromTo(pill, { scaleY: 0.86 }, { scaleY: 1, duration: 0.6, ease: 'elastic.out(1.1, 0.5)' });
    };
    const setActive = (a) => { current = a; links.forEach((l) => l.classList.toggle('active', l === a)); moveTo(a); };
    links.forEach((a) => {
      a.addEventListener('pointerenter', () => { a.classList.add('hover'); moveTo(a); });
      a.addEventListener('pointerleave', () => { a.classList.remove('hover'); moveTo(current); });
      a.addEventListener('click', () => setActive(a));
    });
    ['wedding', 'reception', 'vratham', 'rsvp'].forEach((id) => {
      const link = $(`.nav-links a[href="#${id}"]`); const pg = $('#' + id); if (!link || !pg) return;
      const nx = pages[pages.indexOf(pg) + 1];
      ScrollTrigger.create({ trigger: pg, start: 'top 50%', endTrigger: nx || pg, end: nx ? 'top 50%' : 'bottom top',
        onToggle: (s) => { if (s.isActive) setActive(link); else if (current === link) setActive(null); } });
    });
    // Light text over the night scene, dark text elsewhere
    if ($('#reception')) ScrollTrigger.create({ trigger: '#reception', start: 'top 50%', end: 'bottom 50%', onToggle: (s) => document.body.classList.toggle('nav-dark', s.isActive) });
    addEventListener('resize', () => moveTo(current));
    landscapeMQ.addEventListener('change', () => { placeOnArt(); Object.values(films).forEach((F) => { if (F.loaded) { F.v.classList.remove('playing'); F.v.src = pick(F.src); F.v.load(); if (F.want) F.v.play().catch(() => {}); } }); ScrollTrigger.refresh(); });
  }

  // Phones: every section introduces itself once, the first time it comes into view
  function entrances() {
    const CLIP_HIDE = 'inset(-30% -10% 100% -10%)', CLIP_SHOW = 'inset(-30% -10% -30% -10%)';
    const E = (sel, build, start = 'top 55%') => {
      const pg = $(sel); if (!pg || pg.hidden) return;
      const tl = G.timeline({ paused: true, defaults: { ease: 'power3.out' } });
      build(tl, pg);
      ScrollTrigger.create({ trigger: pg, start, once: true, onEnter: () => tl.play() });
    };
    E('#blessing', (tl) => {
      tl.from('#archText .deity', { opacity: 0, scale: 0.5, rotate: -40, duration: 1.4, ease: 'back.out(1.6)' }, 0)
        .from($$('#archText > :not(.deity)'), { opacity: 0, y: 20, duration: 1, stagger: 0.1 }, 0.3);
    });
    E('#story', (tl) => {
      const card = $('.story-text'); if (!card) return;
      const title = $('.page-title', card);
      if (title && !$('.tl-line', title)) title.innerHTML = title.innerHTML.split(/<br\s*\/?>/i).map((l) => `<span class="tl-line">${l}</span>`).join('');
      tl.from(card, { opacity: 0, y: 80, scale: 0.92, duration: 1.3, ease: 'expo.out' }, 0)
        .from($$('.sc', card), { opacity: 0, duration: 0.9, stagger: 0.08 }, 0.5)
        .from('.story-text .eyebrow', { opacity: 0, letterSpacing: '0.75em', duration: 1.2, clearProps: 'letterSpacing' }, 0.4)
        .fromTo($$('.tl-line', card), { opacity: 0, y: 28, clipPath: CLIP_HIDE }, { opacity: 1, y: 0, clipPath: CLIP_SHOW, duration: 1.1, stagger: 0.16, ease: 'expo.out', clearProps: 'clipPath' }, 0.6)
        .fromTo('.story-text .divider i', { scaleX: 0, transformOrigin: (k) => (k % 2 ? '0% 50%' : '100% 50%') }, { scaleX: 1, duration: 0.9, ease: 'power2.inOut' }, 1.0)
        .from('.story-text .divider b', { opacity: 0, duration: 0.6 }, 1.3)
        .from('.story-text .prose', { opacity: 0, y: 18, duration: 1.1 }, 1.15)
        .fromTo('.story-text .sprig', { opacity: 0, clipPath: 'inset(-20% -20% 100% -20%)' }, { opacity: 1, clipPath: 'inset(-20% -20% -20% -20%)', duration: 1.4, ease: 'power2.out' }, 0.8)
        .from($$('.oval'), { opacity: 0, duration: 1.4, stagger: 0.2, ease: 'sine.out' }, 0.2);
    });
    E('#countdown', (tl) => {
      const boxes = $$('#countRow > div');
      tl.from('#countLabel', { opacity: 0, y: 14, letterSpacing: '0.6em', duration: 1.4, clearProps: 'letterSpacing,transform' }, 0)
        .fromTo(boxes, { opacity: 0, y: 36, scale: 0.9 }, { opacity: 1, y: 0, scale: 1, duration: 1.3, stagger: 0.12, ease: 'expo.out', clearProps: 'transform' }, 0.25)
        .add(countUp, 0.3)
        .add(() => boxes.forEach((b, k) => setTimeout(() => b.classList.add('sheen'), k * 150)), 1.1);
    });
    ['#wedding', '#reception', '#vratham'].forEach((sel) => E(sel, (tl, pg) => {
      const panel = $('.panel', pg); if (!panel) return;
      const date = $('.ev-date', panel);
      if (date && !$('.tl-line', date)) date.innerHTML = date.innerHTML.split(/<br\s*\/?>/i).map((l) => `<span class="tl-line">${l}</span>`).join('');
      tl.fromTo(panel, { opacity: 0, y: 60, clipPath: 'inset(0% 0% 100% 0% round 6px)' }, { opacity: 1, y: 0, clipPath: 'inset(0% 0% 0% 0% round 6px)', duration: 1.2, ease: 'expo.out', clearProps: 'clipPath,transform' }, 0)
        .from($$('.eyebrow', panel), { opacity: 0, letterSpacing: '0.7em', duration: 1.3, clearProps: 'letterSpacing' }, 0.35)
        .fromTo($$('.tl-line', panel), { opacity: 0, y: 26, clipPath: CLIP_HIDE }, { opacity: 1, y: 0, clipPath: CLIP_SHOW, duration: 1.1, stagger: 0.15, ease: 'expo.out', clearProps: 'clipPath,transform' }, 0.45)
        .from($$('.ev-sub', panel), { opacity: 0, x: -16, duration: 1, clearProps: 'transform' }, 0.8)
        .fromTo($$('.muhurtham', panel), { opacity: 0, clipPath: 'inset(0% 50% 0% 50%)' }, { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'power3.inOut', clearProps: 'clipPath' }, 0.9)
        .from($$('.details > *', panel), { opacity: 0, y: 12, duration: 0.8, stagger: 0.06, clearProps: 'transform' }, 1.1)
        .from($$('.actions > *', panel), { opacity: 0, y: 14, scale: 0.92, duration: 0.8, stagger: 0.1, ease: 'back.out(1.6)', clearProps: 'transform' }, 1.4);
    }));
    E('#rsvp', (tl, pg) => {
      const panel = $('.rsvp-panel', pg); if (!panel) return;
      tl.from(panel, { opacity: 0, y: 50, scale: 0.9, duration: 1.3, ease: 'expo.out', clearProps: 'transform' }, 0)
        .from('#rsvpEmblem', { opacity: 0, scale: 0.6, duration: 1.3, ease: 'back.out(1.5)' }, 0.15)
        .fromTo('#rsvpEmblem .ring circle[pathLength]', { strokeDasharray: 100, strokeDashoffset: 100 }, { strokeDashoffset: 0, duration: 1.6, stagger: 0.15, ease: 'power2.inOut' }, 0.2)
        .from($$(':scope > :not(.emblem):not([hidden])', panel), { opacity: 0, y: 18, duration: 0.9, stagger: 0.1, clearProps: 'transform' }, 0.45)
        .add(() => $('#openRsvp').classList.add('glow'));
    });
    E('#info', (tl, pg) => {
      tl.from($$('.info-inner > .eyebrow, .info-inner > .page-title', pg), { opacity: 0, y: 22, duration: 1, stagger: 0.12 }, 0)
        .from($$('.info-item', pg), { opacity: 0, y: 30, scale: 0.9, duration: 0.9, stagger: 0.08, ease: 'back.out(1.4)' }, 0.3);
    });
    E('#finale', (tl, pg) => {
      tl.from($('.gold-frame', pg), { opacity: 0, duration: 1.8, ease: 'sine.out' }, 0)
        .from('#finaleEmblem', { opacity: 0, scale: 0.7, duration: 1.4, ease: 'back.out(1.4)' }, 0.2)
        .fromTo('#finaleEmblem .ring circle[pathLength]', { strokeDasharray: 100, strokeDashoffset: 100 }, { strokeDashoffset: 0, duration: 1.8, stagger: 0.15, ease: 'power2.inOut' }, 0.3)
        .fromTo('.finale-line', { opacity: 0, y: 26, clipPath: CLIP_HIDE }, { opacity: 1, y: 0, clipPath: CLIP_SHOW, duration: 1.2, ease: 'expo.out', clearProps: 'clipPath' }, 0.6)
        .from('.signoff', { opacity: 0, letterSpacing: '0.55em', duration: 1.5, clearProps: 'letterSpacing' }, 0.95)
        .from('#finaleTag', { opacity: 0, y: 14, duration: 0.9 }, 1.4);
    });
  }

  /* ---------- A small celebration over the thank-you card ----------
     Four soft bursts of gold, blush and lavender sparks around the card (one canvas, a few hundred
     particles at most, about two and a half seconds), then the canvas removes itself. */
  function fireworks(target) {
    if (reduce || !target) return;
    const cv = document.createElement('canvas'); cv.className = 'fireworks'; cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    const D = Math.min(window.devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
    cv.width = W * D; cv.height = H * D;
    const ctx = cv.getContext('2d'); ctx.scale(D, D);
    const r = target.getBoundingClientRect();
    const COLS = ['#D4A53A', '#B8862A', '#F0C75E', '#D9688C', '#9B6FC8', '#E89A3C'];
    const spots = [ // around the card: above it, and at its upper corners and sides
      [r.left + r.width * 0.5, Math.max(40, r.top - 10), 0],
      [r.left + r.width * 0.12, r.top + r.height * 0.16, 260],
      [r.right - r.width * 0.12, r.top + r.height * 0.22, 480],
      [r.left + r.width * 0.5, r.top + r.height * 0.42, 760]
    ];
    const per = touch ? 46 : 70, P = [];
    const t0 = performance.now();
    const burst = (x, y) => {
      const hue = COLS[(Math.random() * COLS.length) | 0];
      for (let i = 0; i < per; i++) {
        const a = (i / per) * Math.PI * 2 + Math.random() * 0.2, sp = 2.6 + Math.random() * 3.8;
        P.push({ x, y, px: x, py: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, decay: 0.012 + Math.random() * 0.012,
          c: Math.random() < 0.7 ? hue : COLS[(Math.random() * COLS.length) | 0], s: 1.5 + Math.random() * 1.8, tw: Math.random() < 0.3 });
      }
    };
    const pending = spots.slice();
    (function frame(now) {
      const t = now - t0;
      while (pending.length && t >= pending[0][2]) { const [x, y] = pending.shift(); burst(x, y); }
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i];
        p.px = p.x; p.py = p.y;
        p.vx *= 0.965; p.vy = p.vy * 0.965 + 0.06; // air drag and a little gravity
        p.x += p.vx; p.y += p.vy; p.life -= p.decay;
        if (p.life <= 0) { P.splice(i, 1); continue; }
        const a = p.tw ? p.life * (0.55 + 0.45 * Math.sin(now / 45 + i)) : p.life;
        ctx.globalAlpha = Math.max(0, a);
        ctx.strokeStyle = p.c; ctx.lineWidth = p.s; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
        ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * 0.75, 0, 6.283); ctx.fill();
      }
      if (P.length || pending.length) requestAnimationFrame(frame); else cv.remove();
    })(t0);
  }

  /* ---------- RSVP ---------- */
  function setupRsvp() {
    const form = $('#rsvpForm'); if (!form) return;
    const none = $('#rNone'), all = $('#rAll'), guests = $('#rGuests');
    const evBoxes = () => $$('input[data-ev]', form);
    // "All celebrations" ticks every celebration; "Sorry, can't make it" clears them; any celebration clears "Sorry"
    const sync = () => {
      const boxes = evBoxes(), on = boxes.filter((x) => x.checked).length;
      if (all) all.checked = on === boxes.length && on > 0;
      if (guests) { guests.disabled = none.checked; guests.closest('.fld').classList.toggle('muted', none.checked); }
    };
    form.addEventListener('change', (e) => {
      const t = e.target;
      if (t === all) { evBoxes().forEach((x) => { x.checked = all.checked; }); if (all.checked) none.checked = false; }
      else if (t === none && none.checked) { evBoxes().forEach((x) => { x.checked = false; }); }
      else if (t.dataset && t.dataset.ev && t.checked) none.checked = false;
      sync();
    });
    sync();
    // Replies are written to a Google Sheet by a Google Apps Script web app (content.js → rsvp.sheetUrl)
    const url = C.rsvp && C.rsvp.sheetUrl;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!$$('input[name="events"]:checked', form).length) { $('#rsvpStatus').textContent = 'Please choose the celebrations you\'ll attend, or "Sorry, can\'t make it".'; return; }
      $('#rsvpStatus').textContent = 'Sending…';
      const done = (preview) => {
        // the thank-you card: words that answer what the guest said
        const declined = none.checked, chosen = evBoxes().filter((x) => x.checked);
        const first = String(fd.get('name') || '').trim().split(/\s+/)[0];
        const n = guests ? +guests.value : 1;
        const list = chosen.length === evBoxes().length ? 'all the celebrations'
          : chosen.map((x) => x.value).join(', ').replace(/, ([^,]*)$/, ' and $1');
        $('#thanksTitle').textContent = first ? `Thank you, ${first}` : 'Thank you';
        $('#thanksText').textContent = declined
          ? 'We will miss you dearly, and we are grateful for your love and blessings. Thank you for letting us know.'
          : 'Your reply has reached both families. We can\'t wait to celebrate with you.';
        const sum = $('#thanksSummary');
        sum.hidden = declined;
        if (!declined) sum.textContent = `${n} ${n === 1 ? 'guest' : 'guests'} · ${list}`;
        $('#thanksSign').textContent = `With love, ${C.couple.groom} & ${C.couple.bride}`;
        if (preview) $('#thanksText').textContent += ' (This is a preview: replies start arriving once the RSVP sheet is connected.)';
        form.hidden = true; $('#sheetRsvp').classList.add('done'); $('#rsvpThanks').hidden = false;
        $('#rsvpDone').hidden = false; $('#openRsvp').textContent = 'View your RSVP';
        if (G) {
          G.fromTo($$('#rsvpThanks > *'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out', clearProps: 'transform' });
          G.fromTo('#thanksEmblem .ring circle[pathLength]', { strokeDasharray: 100, strokeDashoffset: 100 }, { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut', delay: 0.2 });
        }
        petals.burst();
        fireworks($('.sheet-panel'));
      };
      const fd = new FormData(form);
      if (fd.get('botcheck')) { done(false); return; }
      if (!url) { setTimeout(() => done(true), 700); return; }
      const declined = none.checked;
      const chosen = evBoxes().filter((x) => x.checked);
      const body = new URLSearchParams({
        name: fd.get('name') || '', phone: fd.get('phone') || '',
        attending: declined ? 'no' : 'yes',
        events: declined ? 'Sorry, can\'t make it' : (chosen.length === evBoxes().length ? 'All celebrations' : chosen.map((x) => x.value).join(', ')),
        guests: declined ? '0' : (guests ? guests.value : '1'), food: fd.get('food') || '', message: fd.get('message') || '',
        invitee
      });
      evBoxes().forEach((x) => body.append(`ev_${x.dataset.ev}`, !declined && x.checked ? 'yes' : ''));
      const submit = form.querySelector('[type="submit"]'); submit.disabled = true;
      // a "simple" form post: no CORS preflight, which Apps Script can't answer
      fetch(url, { method: 'POST', mode: 'no-cors', body })
        .then(() => done(false))
        .catch(() => { $('#rsvpStatus').textContent = `Your RSVP couldn't be sent. Please try again, or call ${(C.rsvp.phones || [])[0] || 'the family'}.`; })
        .finally(() => { submit.disabled = false; });
    });
  }

  /* ---------- Boot ---------- */
  // Preview helper: ?open&solo=N shows a single page (for layout checks)
  const solo = new URLSearchParams(location.search).get('solo');
  if (solo != null) {
    pages.forEach((p, i) => { if (i !== +solo) p.hidden = true; });
    pages.splice(0, pages.length, pages[+solo]);
    $$('img[loading]').forEach((i) => i.removeAttribute('loading'));
  }
  fill();
  // Phones: every scene stays in its page and scrolls natively (only scrolling content shows behind
  // iOS Safari's bars). Each scene continues past its lower edge as a mirrored reflection that the next
  // scene fades in over, so the art flows from section to section with no seams.
  function mirror(page, art, up) {
    const b = document.createElement('div'); b.className = 'bleed ' + (up ? 'up' : 'down') + (art.classList.contains('stage') ? ' of-stage' : '') + (page === pages[0] ? ' first' : '');
    b.setAttribute('aria-hidden', 'true');
    let copy;
    if (art.classList.contains('stage')) { copy = document.createElement('div'); const pic = $(':scope > picture', art); if (pic) copy.appendChild(pic.cloneNode(true)); }
    else { copy = art.cloneNode(true); $$('video', copy).forEach((v) => v.remove()); copy.removeAttribute('data-bg'); copy.removeAttribute('data-video'); }
    copy.className = (copy.className || '') + ' bleed-art';
    $$('img', copy).forEach((im) => im.setAttribute('loading', 'eager'));
    b.appendChild(copy); page.appendChild(b);
  }
  if (touch) {
    pages.forEach((page, i) => {
      page.scene = page; page.dataset.page = page.id;
      const art = $(':scope > .page-bg, :scope > .stage', page);
      if (art && i === 0 && !$('#home')) mirror(page, art, true); // fills the runway above the landing page
      if (i < pages.length - 1) { const g = document.createElement('div'); g.className = 'gap'; g.setAttribute('aria-hidden', 'true'); g.dataset.from = page.id; g.dataset.to = pages[i + 1].id; page.appendChild(g); }
    });
  } else (() => {
  // Move every page's scenery into one fixed layer of scenes; the words stay in the scrolling pages
    const holder = document.createElement('div'); holder.id = 'scenes'; holder.setAttribute('aria-hidden', 'true');
    $('#pages').parentNode.insertBefore(holder, $('#pages'));
    pages.forEach((page, i) => {
      const scene = document.createElement('div');
      scene.className = 'scene' + (i === 0 || solo != null ? ' on' : '');
      scene.dataset.page = page.id;
      Array.from(page.children).forEach((c) => { if (!c.matches('.page-inner, .scroll-hint')) scene.appendChild(c); });
      holder.appendChild(scene); page.scene = scene;
    });
  })();
  // (no colour band after the landing page: its photograph fades straight into the first page)
  // the gap between two scenes: a soft wash from one scene's lower edge colour to the next one's upper edge colour
  const paintGaps = () => $$('.gap').forEach((g) => {
    const o = orient(), ek = (id) => EDGES[id === 'hero' ? 'landingSky' : id];
    const a = ek(g.dataset.from), b = ek(g.dataset.to); if (!a || !b) return;
    g.style.setProperty('--ga', a[o][1]); g.style.setProperty('--gb', b[o][0]);
  });
  paintGaps(); landscapeMQ.addEventListener('change', paintGaps);
  setupScroll();
  if (touch && G && window.ScrollTrigger && !reduce) entrances();
  setupRsvp();
  tick(); setInterval(tick, 1000);
  if (touch) {
    // the seal and the film sit on the runway too, so Safari shows them behind its bars
    const toRunway = () => { if (!revealed) window.scrollTo(0, RUNWAY); };
    toRunway(); requestAnimationFrame(toRunway);
    addEventListener('load', toRunway); addEventListener('pageshow', toRunway);
    document.addEventListener('touchmove', (e) => { if (document.body.classList.contains('locked')) e.preventDefault(); }, { passive: false });
    // pulled down past the top of the landing page: glide back so it sits flush under the island
    let touching = false, settle = 0;
    const arm = () => { clearTimeout(settle); settle = setTimeout(() => {
      if (revealed && !touching && sheet.hidden && window.scrollY < RUNWAY - 2) window.scrollTo({ top: RUNWAY, behavior: 'smooth' });
    }, 160); };
    addEventListener('touchstart', () => { touching = true; clearTimeout(settle); }, { passive: true });
    addEventListener('touchend', () => { touching = false; arm(); }, { passive: true });
    addEventListener('scroll', arm, { passive: true });
  }
  // Preview helper: add ?open to the address to skip the seal and the film while editing
  if (/[?&]open\b/.test(location.search)) {
    $('#gate').remove(); reveal();
    const pg = +(new URLSearchParams(location.search).get('page') || 0);
    if (pg) setTimeout(() => { window.scrollTo(0, pageTop(pages[pg])); if (window.ScrollTrigger) ScrollTrigger.update(); }, 300);
  }
})();
