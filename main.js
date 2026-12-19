(() => {
  'use strict';
  const C = window.INVITE;
  const M = C.media;
  const A = window.ART;
  const G = window.gsap;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(pointer: coarse)').matches;
  const landscapeMQ = matchMedia('(min-aspect-ratio: 1/1)');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const QS = new URLSearchParams(location.search);
  const invitee = (QS.get('to') || '').trim().slice(0, 80);
  const maxGuests = Math.min(12, Math.max(1, parseInt(QS.get('n'), 10) || 8));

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
  const cityShort = (c) => c === 'Visakhapatnam' ? 'Vizag' : c;
  const evLabel = (e) => e.name + (C.events.filter((x) => x.name === e.name).length > 1 ? ` (${cityShort(e.city)})` : '');
  const byTime = (a, b) => evStart(a) - evStart(b);
  // "Directions" opens Google Maps' route to the venue from wherever the guest is
  const dirUrl = (e) => {
    const u = e.mapUrl || '';
    const m = u.match(/[?&]query=([^&]+)/);
    if (m) return `https://www.google.com/maps/dir/?api=1&destination=${m[1]}`;
    return u || `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent([e.venue, e.address, e.city].filter(Boolean).join(', '))}`;
  };
  const pick = (src) => src ? (src[landscapeMQ.matches ? 'landscape' : 'portrait'] || src.landscape || src.portrait) : '';

  /* ---------- The strip behind the Dynamic Island and Safari's toolbar ----------
     Until the seal opens it takes the sky's colours; then the cloth's. */
  const EDGES = { landingSky: { landscape: ['#b782b7', '#ac758e'], portrait: ['#ac87a9', '#c7847a'] } };
  const CLOTH = '#F3E5C8';
  const themeMeta = $('meta[name="theme-color"]');
  const RUNWAY = touch ? 72 : 0; // phones: the seal sits slightly scrolled, so Safari shows it behind its bars
  if (touch) document.body.classList.add('runway');
  function setEdges(key) {
    if (key === 'cloth') { themeMeta.content = CLOTH; document.documentElement.style.backgroundColor = ''; document.body.style.backgroundColor = ''; return; }
    const [top] = EDGES.landingSky[landscapeMQ.matches ? 'landscape' : 'portrait'];
    themeMeta.content = top;
    document.documentElement.style.backgroundColor = top;
    document.body.style.backgroundColor = top;
  }
  setEdges('landingSky');

  /* ---------- Words and letters ---------- */
  // Wraps each word (or each letter, kept inside its word so lines never break mid-word) in a span
  function split(el) {
    if (el.dataset.done) return; el.dataset.done = '1';
    const mode = el.dataset.split, text = el.textContent.replace(/\s+/g, ' ').trim();
    if (!el.getAttribute('aria-hidden')) el.setAttribute('aria-label', text);
    el.textContent = '';
    let i = 0;
    text.split(' ').forEach((w, k) => {
      if (k) el.appendChild(document.createTextNode(' '));
      if (mode === 'chars') {
        const word = document.createElement('span'); word.className = 'sp'; word.setAttribute('aria-hidden', 'true'); word.style.whiteSpace = 'nowrap';
        [...w].forEach((ch) => { const c = document.createElement('span'); c.className = 'u'; c.textContent = ch; c.style.setProperty('--i', i++); word.appendChild(c); });
        el.appendChild(word);
      } else {
        const u = document.createElement('span'); u.className = 'u'; u.setAttribute('aria-hidden', 'true'); u.textContent = w; u.style.setProperty('--i', i++); el.appendChild(u);
      }
    });
  }

  /* ---------- Drawings: each outline draws in turn, then its colour soaks in ---------- */
  // a painting, revealed with a painted-on wipe as it scrolls into view
  const IMG = (src, cls = '', alt = '', eager = false) => src ? `<img class="paint ${cls}" src="${esc(src)}" alt="${esc(alt)}"${eager ? '' : ' loading="lazy"'} decoding="async">` : '';
  function mount(el, html) {
    if (!el) return;
    el.innerHTML = html;
    $$('svg.art', el).forEach(prep);
  }
  function prep(svg) {
    const parts = $$('.s', svg), n = parts.length;
    const total = Math.min(2.2, 0.8 + n * 0.008);
    parts.forEach((p, i) => p.style.setProperty('--d', (i / Math.max(1, n) * total).toFixed(3) + 's'));
    svg.style.setProperty('--dd', (total + 0.9).toFixed(2) + 's');
  }

  /* ---------- Render the invitation ---------- */
  function fill() {
    const map = {
      groom: C.couple.groom, bride: C.couple.bride, story: C.couple.story,
      invocation: C.families.invocation, blessing: C.families.blessing, groomParents: C.families.groomParents,
      brideParents: C.families.brideParents, invite: C.families.invite, signoff: C.families.signoff
    };
    $$('[data-f]').forEach((el) => { const v = map[el.dataset.f]; if (v != null) el.textContent = v; });
    document.title = `${C.couple.groom} & ${C.couple.bride} · Wedding Invitation`;
    $('#gateSky').style.backgroundImage = `url("${pick(M.landingSky)}")`;
    if (C.greeting) $('#tDear').textContent = C.greeting;
    if (C.invite) $('#homeInvite').textContent = C.invite;
    if (invitee) { $('#tDear').textContent = `Dear ${invitee},`; $('#rName').value = invitee; }

    // The gateway
    const R = M.art || {};
    $('#heroToranam').innerHTML = `<img src="${esc(R.toranam)}" alt="" decoding="async">`;
    $('#heroSun').innerHTML = `<img src="${esc(R.sun)}" alt="" decoding="async">`;
    $('#heroGopuram').innerHTML = `<img class="closed" src="${esc(R.gopuram)}" alt="" decoding="async" fetchpriority="high"><img class="open" src="${esc(R.gopuramOpen)}" alt="" decoding="async">`;
    ['#heroLampL', '#heroLampR'].forEach((sel) => { $(sel).innerHTML = `<img src="${esc(R.lamp)}" alt="" decoding="async"><i class="glow"></i>`; });
    const wedding = C.events.find((e) => e.id === 'wedding') || C.events[0];
    if (wedding) { const p = dateParts(wedding.date); $('#heroDate').textContent = `${p.rest} · ${wedding.city || C.city}`; }

    // The borders between the panels
    const band = A.band(360);
    $$('.band-top').forEach((b) => { b.innerHTML = band; });

    $('#blessingArt').innerHTML = IMG(R.emblem);

    // The two families, in temple niches
    $('#niches').innerHTML = (C.couple.families || []).map((fm) => `<figure class="niche-card">
        <div class="niche paint">
          ${fm.photo ? `<img class="niche-photo" src="${esc(fm.photo)}" alt="${esc(fm.alt || fm.name)}" loading="lazy" decoding="async">` : `<div class="niche-photo empty">${A.lotus(40).replace('class="art', 'class="art on')}</div>`}
          <img class="niche-frame" src="${esc(R.nicheFrame)}" alt="" loading="lazy" decoding="async">
        </div>
        <figcaption class="reveal">${esc(fm.name)}</figcaption></figure>`).join('');

    // The sacred moments
    $('#rites').innerHTML = (C.rituals || []).map((r) => `<div class="rite">
        <div class="rite-art">${IMG(r.image, '', r.name)}</div>
        <div class="rite-text reveal"><h3>${esc(r.name)}</h3><p>${esc(r.text)}</p></div>
      </div>`).join('');

    $('#countArt').innerHTML = IMG(R.kalasam);

    // The celebrations, in date order, each with its own painting
    const ART_FOR = { wedding: 'mandapam', reception_kadapa: 'elephants', vratham: 'vratham', reception_vizag: 'seaLamps' };
    $('#events').innerHTML = C.events.slice().sort(byTime).map((e) => {
      const p = dateParts(e.date), art = e.image ? () => IMG(e.image, '', `${e.name}, ${e.city}`) : (A[ART_FOR[e.id]] || A.kalasam);
      return `<article class="event" id="ev-${esc(e.id)}">
        <div class="event-art">${art()}</div>
        <p class="ev-name reveal">${esc(e.name)} · ${esc(cityShort(e.city))}</p>
        ${e.subtitle ? `<p class="ev-sub reveal">${esc(e.subtitle)}</p>` : ''}
        <h3 class="ev-date reveal">${esc(p.wd)},<br>${esc(p.rest)}</h3>
        ${e.muhurtham ? `<div class="muhurtham reveal"><span>Muhurtham</span><strong>${fmtTime(e.muhurtham)}</strong></div>` : ''}
        ${showTime(e) ? `<p class="ev-time reveal">${esc(timeText(e))}</p>` : ''}
        <p class="ev-venue reveal">${esc(e.venue)}<small>${esc(e.address)}</small></p>
        <div class="actions reveal">
          <a class="btn red" href="${esc(dirUrl(e))}" target="_blank" rel="noopener">Directions</a>
          <button class="btn ghost" type="button" data-details="${esc(e.id)}">Details</button>
        </div>
      </article>`;
    }).join('');
    $$('#events svg.art').forEach(prep);
    $$('.event').forEach((card) => $$('.reveal', card).forEach((r, i) => r.style.setProperty('--base', `${500 + i * 110}ms`)));

    $('#rsvpArt').innerHTML = IMG(R.stambham);
    mount($('#thanksArt'), A.lotus(40));
    $('#finaleArt').innerHTML = `<div class="finale-row paint"><img class="lamp" src="${esc(R.lamp)}" alt="" loading="lazy"><img class="temple" src="${esc(R.gopuram)}" alt="" loading="lazy"><img class="lamp r" src="${esc(R.lamp)}" alt="" loading="lazy"></div>`;

    // RSVP: one option per celebration, in date order
    $('#rChecks').insertAdjacentHTML('afterbegin', '<label class="all"><input type="checkbox" id="rAll" checked><span>All celebrations</span></label>'
      + C.events.slice().sort(byTime).map((e) => {
        const d = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' }).format(when(e.date, '12:00'));
        return `<label><input type="checkbox" name="events" value="${esc(evLabel(e))}" data-ev="${esc(e.id)}" checked><span>${esc(evLabel(e))} · ${esc(d)}</span></label>`;
      }).join(''));
    $('#rGuests').innerHTML = Array.from({ length: maxGuests }, (_, i) => `<option${i + 1 === Math.min(2, maxGuests) ? ' selected' : ''}>${i + 1}</option>`).join('');
    if (C.rsvp && C.rsvp.deadline) { const p = dateParts(C.rsvp.deadline); $('#rsvpLead').textContent = `Light a lamp for us: let us know you're coming by ${p.wd}, ${p.rest}.`; }
    if (C.rsvp && !C.rsvp.enabled) { $('#openRsvp').hidden = true; $('.bar-rsvp').hidden = true; }

    // Things to know
    $('#infoGrid').innerHTML = (C.info || []).map((it) => `<div class="info-item reveal">${A.icon(it.icon)}<h3>${esc(it.title)}</h3><p>${esc(it.text)}</p></div>`).join('')
      + (C.rsvp && C.rsvp.phones && C.rsvp.phones.length ? `<div class="info-item wide reveal">${A.icon('phone')}<h3>Contact</h3><p class="phone">${C.rsvp.phones.map((p) => `<a href="tel:${esc(p.replace(/[^+\d]/g, ''))}">${esc(p)}</a>`).join(' &nbsp;·&nbsp; ')}</p></div>` : '');
    $$('#infoGrid svg.art').forEach(prep);
    $$('#infoGrid .reveal').forEach((r, i) => r.style.setProperty('--base', `${(i % 2) * 120 + Math.floor(i / 2) * 80}ms`));

    const tag = (C.info || []).find((i) => i.icon === 'tag');
    $('#finaleTag').textContent = tag ? tag.text : '';
    if (M.music) { $('#bgm').src = M.music; $('#music').hidden = false; }

    $$('[data-split]').forEach(split);
  }

  /* ---------- Bring things in as they come into view ---------- */
  let io = null;
  function watch() {
    const items = $$('#walk svg.art, #walk [data-split], #walk .reveal, #walk .band-top, #walk .paint').filter((el) => !el.closest('.hero'));
    if (reduce || !('IntersectionObserver' in window)) { items.forEach((el) => el.classList.add('on', 'in', 'live', 'done')); return; }
    io = new IntersectionObserver((entries) => entries.forEach((en) => {
      const el = en.target;
      if (el.matches('svg.art')) {
        if (en.isIntersecting) el.classList.add('on', 'live'); else el.classList.remove('live');
      } else if (en.isIntersecting) {
        el.classList.add('in'); io.unobserve(el);
        if (el.classList.contains('paint')) setTimeout(() => el.classList.add('done'), 2300); // drop the mask once painted
      }
    }), { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    items.forEach((el) => io.observe(el));
    // the countdown rolls up the first time it is seen
    const cd = new IntersectionObserver((en) => { if (en[0].isIntersecting) { countUp(); cd.disconnect(); } }, { threshold: 0.4 });
    cd.observe($('#countRow'));
    // the hero's flames and flag only move while it is on screen
    const hv = new IntersectionObserver((en) => $$('.hero svg.art').forEach((s) => s.classList.toggle('live', en[0].isIntersecting)));
    hv.observe($('#home'));
  }

  /* ---------- The gateway's entrance, once the seal opens ---------- */
  function heroIntro() {
    const at = (ms, fn) => (reduce ? fn() : setTimeout(fn, ms));
    const words = ['.sri', '.dear', '.kicker', '.names', '.invite', '.hero .date'].map((q) => $(q)).filter(Boolean);
    words.forEach((el) => el.classList.add('float'));
    // 1. The temple fades in, with its garland, the sun behind it, and the lamps lit
    at(0, () => { $('#heroToranam').classList.add('in'); $('.hero-art').classList.add('in'); });
    at(700, () => $('#heroSun').classList.add('on'));
    at(1300, () => $$('.hero-lamp').forEach((l) => l.classList.add('lit')));
    // 2. Then the words float up from behind the temple and settle at the top: each one starts at the
    //    heart of the tower, the highest line first, so they rise one after another without crossing
    at(1500, () => {
      // positions from the layout itself (offsets ignore the words' current transforms)
      const top = (el) => { let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop; return y; };
      const g = $('#heroGopuram'), from = top(g) + g.offsetHeight * 0.42;
      words.forEach((el) => el.style.setProperty('--fy', `${Math.round(from - (top(el) + el.offsetHeight / 2))}px`));
      words.forEach((el, i) => at(60 + i * 320, () => {
        el.classList.add('up');
        $$('[data-split]', el).concat(el.matches('[data-split]') ? [el] : []).forEach((sp) => sp.classList.add('in'));
        if (el.classList.contains('names')) {
          const [gr, br] = $$('.name', el);
          gr.style.setProperty('--base', '250ms'); br.style.setProperty('--base', '700ms');
          $('.amp', el).style.setProperty('--base', '520ms');
          el.classList.add('in');
        }
        if (el.classList.contains('reveal')) el.classList.add('in');
      }));
    });
    at(2600, () => petals.on());
  }

  /* ---------- Scrolling: the temple doors open as the gateway scrolls away ---------- */
  function onScroll() {
    const hero = $('#home'), bar = $('#bar');
    let ticking = false, lastP = -1;
    const update = () => {
      ticking = false;
      const y = window.scrollY - RUNWAY, h = hero.offsetHeight;
      const p = Math.max(0, Math.min(1, y / (h * 0.7)));
      if (Math.abs(p - lastP) > 0.002) { hero.style.setProperty('--p', p.toFixed(3)); lastP = p; }
      bar.classList.toggle('show', revealed && y > h * 0.6);
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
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
  function detailsHTML(e) {
    const p = dateParts(e.date);
    const chips = (e.highlights || []).map((h) => `<span>${esc(h)}</span>`).join('');
    return `<p class="eyebrow">${esc(e.name)} · ${esc(cityShort(e.city))}</p>
      <h2 class="title">${esc(p.wd)}, ${esc(p.rest)}</h2>
      <dl class="details">
        ${e.muhurtham ? `<dt>Muhurtham</dt><dd>${fmtTime(e.muhurtham)}</dd>` : ''}
        ${showTime(e) ? `<dt>Time</dt><dd>${esc(timeText(e))}</dd>` : ''}
        <dt>Venue</dt><dd>${esc(e.venue)}<small>${esc(e.address)}</small></dd>
        ${e.dress ? `<dt>Dress</dt><dd>${esc(e.dress)}</dd>` : ''}
        ${e.food ? `<dt>Food</dt><dd>${esc(e.food.meal)}${e.food.time ? ' at ' + fmtTime(e.food.time) : ''}<small>${[e.food.type, e.food.cuisine].filter(Boolean).map(esc).join(' · ')}</small></dd>` : ''}
        ${chips ? `<dt>Moments</dt><dd><div class="chips">${chips}</div></dd>` : ''}
      </dl>
      <div class="actions">
        <a class="btn red" href="${esc(dirUrl(e))}" target="_blank" rel="noopener">Directions</a>
        <a class="btn ghost" href="${esc(gcalUrl(e))}" target="_blank" rel="noopener">Google Calendar</a>
        <button class="btn ghost" type="button" data-ics="${esc(e.id)}">Apple / Outlook</button>
      </div>`;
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
    document.documentElement.style.overflow = 'hidden';
    if (G && !reduce) {
      const narrow = matchMedia('(max-width:719px)').matches;
      const sec = which === 'rsvp' ? '#sheetRsvp' : '#sheetDetails';
      const items = $$(`${sec} > :not([hidden]):not(form), ${sec} #rsvpForm:not([hidden]) > :not([type=hidden]):not([hidden])`);
      G.killTweensOf(['.sheet-backdrop', '.sheet-panel'].concat(items));
      G.fromTo('.sheet-backdrop', { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'sine.out' });
      if (narrow) G.fromTo('.sheet-panel', { yPercent: 100, y: 0, opacity: 1, scale: 1 }, { yPercent: 0, duration: 0.85, ease: 'expo.out' });
      else G.fromTo('.sheet-panel', { y: 50, yPercent: 0, scale: 0.94, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.8, ease: 'expo.out' });
      G.fromTo(items, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.055, delay: 0.22, ease: 'power3.out', clearProps: 'transform' });
    }
    setTimeout(() => $('.sheet-close').focus({ preventScroll: true }), 50);
  }
  function closeSheet() {
    const done = () => { sheet.hidden = true; document.documentElement.style.overflow = ''; if (lastFocus) lastFocus.focus({ preventScroll: true }); };
    if (G && !reduce) {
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
  $('.bar-rsvp').addEventListener('click', (ev) => { ev.preventDefault(); openSheet('rsvp'); });

  /* ---------- Countdown ---------- */
  let counting = false;
  function tick() {
    if (counting) return;
    const now = new Date();
    const next = C.events.filter((e) => !C.countdownTo || e.id === C.countdownTo || !C.events.some((x) => x.id === C.countdownTo)).map((e) => ({ e, t: when(e.date, e.muhurtham || e.start || '06:00') })).sort((a, b) => a.t - b.t).find((x) => x.t > now);
    if (!next) { $('#countLabel').textContent = 'Thank you for celebrating with us'; $('#countRow').hidden = true; return; }
    $('#countLabel').textContent = next.e.muhurtham ? 'Counting down to the muhurtham' : `Counting down to the ${next.e.name.toLowerCase()}`;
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
  function countUp() {
    if (!G || reduce) return;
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
    const BASE = touch ? 14 : 34;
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
    document.addEventListener('visibilitychange', () => { if (document.hidden && raf) { cancelAnimationFrame(raf); raf = 0; } else if (!document.hidden && active) start(); });
    return {
      on() { if (reduce) return; active = true; while (items.length < BASE) items.push(make()); start(); },
      off() { active = false; },
      burst(n = 24) { if (reduce) return; for (let i = 0; i < n; i++) items.push(Object.assign(make(-10 - Math.random() * H * 0.5), { once: true })); start(); }
    };
  })();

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

  /* ---------- The seal ----------
     Tap: the seal gives a little under the thumb, warms into a soft glow, and dissolves into light;
     then a circle of light opens from where it was and the temple appears through it. */
  let opened = false, revealed = false;
  function openInvite() {
    if (opened) return; opened = true;
    setMusic(true);
    const seal = $('#seal'), gate = $('#gate');
    seal.classList.add('opening');
    if (!G || reduce) { gate.remove(); reveal(); return; }
    const r = seal.getBoundingClientRect(), g = gate.getBoundingClientRect();
    gate.style.setProperty('--ix', `${(r.left + r.width / 2 - g.left).toFixed(0)}px`);
    gate.style.setProperty('--iy', `${(r.top + r.height / 2 - g.top).toFixed(0)}px`);
    $$('.gate-hint, .gate-pre').forEach((e) => { e.style.animation = 'none'; });
    const parts = ['.seal > .seal-img', '.seal > .seal-mono'];
    G.timeline()
      .to('.gate-pre, .gate-hint', { opacity: 0, y: -8, duration: 0.7, ease: 'power2.out' }, 0)
      .to(seal, { scale: 0.965, duration: 0.16, ease: 'power2.out' }, 0)
      .to(seal, { scale: 1, duration: 0.7, ease: 'power3.out' }, 0.16)
      .fromTo('.seal-glow', { opacity: 0, scale: 0.55 }, { opacity: 0.95, scale: 1.25, duration: 1.0, ease: 'sine.out' }, 0.08)
      .to(parts, { opacity: 0, scale: 1.14, duration: 1.05, ease: 'power2.inOut' }, 0.5)
      .to(parts, touch ? { duration: 0.01 } : { filter: 'blur(6px) brightness(1.25)', duration: 1.05, ease: 'power2.in' }, 0.5)
      .to('.seal-glow', { opacity: 0, scale: 2.4, duration: 1.2, ease: 'power2.out' }, 1.05)
      .add(() => { gate.classList.add('iris'); gate.style.setProperty('--iris', '0'); }, 1.0)
      .add(reveal, 1.05)
      .to(gate, { '--iris': 1, duration: 1.9, ease: 'sine.inOut', onComplete: () => gate.remove() }, 1.05);
  }
  $('#seal').addEventListener('click', openInvite);
  function reveal() {
    if (revealed) return; revealed = true;
    document.body.classList.remove('locked');
    setEdges('cloth');
    window.scrollTo(0, RUNWAY);
    heroIntro();
  }

  if (document.fonts && document.fonts.load) ['500 40px Cinzel', '500 20px "Cormorant Garamond"', 'italic 500 20px "Cormorant Garamond"', '400 20px "Pinyon Script"', '400 15px "Tiro Telugu"']
    .forEach((f) => document.fonts.load(f).catch(() => {}));

  /* ---------- A small celebration over the thank-you card ---------- */
  function fireworks(target) {
    if (reduce || !target) return;
    const cv = document.createElement('canvas'); cv.className = 'fireworks'; cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    const D = Math.min(window.devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
    cv.width = W * D; cv.height = H * D;
    const ctx = cv.getContext('2d'); ctx.scale(D, D);
    const r = target.getBoundingClientRect();
    const COLS = ['#D69A2D', '#A8322A', '#F0C75E', '#26416B', '#E07A3A', '#5F7340'];
    const spots = [[r.left + r.width * 0.5, Math.max(40, r.top - 10), 0], [r.left + r.width * 0.12, r.top + r.height * 0.16, 260], [r.right - r.width * 0.12, r.top + r.height * 0.22, 480], [r.left + r.width * 0.5, r.top + r.height * 0.42, 760]];
    const per = touch ? 46 : 70, P = [];
    const t0 = performance.now();
    const burst = (x, y) => {
      const hue = COLS[(Math.random() * COLS.length) | 0];
      for (let i = 0; i < per; i++) {
        const a = (i / per) * Math.PI * 2 + Math.random() * 0.2, sp = 2.6 + Math.random() * 3.8;
        P.push({ x, y, px: x, py: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, decay: 0.012 + Math.random() * 0.012, c: Math.random() < 0.7 ? hue : COLS[(Math.random() * COLS.length) | 0], s: 1.5 + Math.random() * 1.8, tw: Math.random() < 0.3 });
      }
    };
    const pending = spots.slice();
    (function frame(now) {
      const t = now - t0;
      while (pending.length && t >= pending[0][2]) { const [x, y] = pending.shift(); burst(x, y); }
      ctx.clearRect(0, 0, W, H);
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i];
        p.px = p.x; p.py = p.y; p.vx *= 0.965; p.vy = p.vy * 0.965 + 0.06; p.x += p.vx; p.y += p.vy; p.life -= p.decay;
        if (p.life <= 0) { P.splice(i, 1); continue; }
        ctx.globalAlpha = Math.max(0, p.tw ? p.life * (0.55 + 0.45 * Math.sin(now / 45 + i)) : p.life);
        ctx.strokeStyle = p.c; ctx.lineWidth = p.s; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
        ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * 0.75, 0, 6.283); ctx.fill();
      }
      if (P.length || pending.length) requestAnimationFrame(frame); else cv.remove();
    })(t0);
  }

  /* ---------- RSVP: replies go to the Google Sheet ---------- */
  function setupRsvp() {
    const form = $('#rsvpForm'); if (!form) return;
    const none = $('#rNone'), all = $('#rAll'), guests = $('#rGuests');
    const evBoxes = () => $$('input[data-ev]', form);
    // "All celebrations" ticks every celebration; "Sorry, can't make it" clears them; any celebration clears "Sorry"
    const sync = () => {
      const boxes = evBoxes(), on = boxes.filter((x) => x.checked).length;
      if (all) all.checked = on === boxes.length && on > 0;
      guests.disabled = none.checked; guests.closest('.fld').classList.toggle('muted', none.checked);
    };
    form.addEventListener('change', (e) => {
      const t = e.target;
      if (t === all) { evBoxes().forEach((x) => { x.checked = all.checked; }); if (all.checked) none.checked = false; }
      else if (t === none && none.checked) { evBoxes().forEach((x) => { x.checked = false; }); }
      else if (t.dataset && t.dataset.ev && t.checked) none.checked = false;
      sync();
    });
    sync();
    const url = C.rsvp && C.rsvp.sheetUrl;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!$$('input[name="events"]:checked', form).length) { $('#rsvpStatus').textContent = 'Please choose the celebrations you\'ll attend, or "Sorry, can\'t make it".'; return; }
      $('#rsvpStatus').textContent = 'Sending…';
      const fd = new FormData(form);
      const done = (preview) => {
        const declined = none.checked, chosen = evBoxes().filter((x) => x.checked);
        const first = String(fd.get('name') || '').trim().split(/\s+/)[0];
        const n = +guests.value || 1;
        const list = chosen.length === evBoxes().length ? 'all the celebrations' : chosen.map((x) => x.value).join(', ').replace(/, ([^,]*)$/, ' and $1');
        $('#thanksTitle').textContent = first ? `Thank you, ${first}` : 'Thank you';
        $('#thanksText').textContent = declined
          ? 'We will miss you dearly, and we are grateful for your love and blessings. Thank you for letting us know.'
          : 'Your reply has reached both families. We can\'t wait to celebrate with you.';
        const sum = $('#thanksSummary');
        sum.hidden = declined;
        if (!declined) sum.textContent = `${n} ${n === 1 ? 'guest' : 'guests'} · ${list}`;
        $('#thanksSign').textContent = `With love, ${C.couple.groom} & ${C.couple.bride}`;
        if (preview) $('#thanksText').textContent += ' (This is a preview: replies start arriving once the RSVP sheet is connected.)';
        form.hidden = true; $('#rsvpStatus').textContent = '';
        $('#sheetRsvp').classList.add('done'); $('#rsvpThanks').hidden = false;
        $('#rsvpDone').hidden = false; $('#openRsvp').textContent = 'View your RSVP';
        const art = $('#thanksArt svg'); if (art) { art.classList.remove('on'); requestAnimationFrame(() => requestAnimationFrame(() => art.classList.add('on', 'live'))); }
        if (G && !reduce) G.fromTo($$('#rsvpThanks > *'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out', clearProps: 'transform' });
        petals.burst();
        fireworks($('.sheet-panel'));
      };
      if (fd.get('botcheck')) { done(false); return; }
      if (!url) { setTimeout(() => done(true), 700); return; }
      const declined = none.checked;
      const chosen = evBoxes().filter((x) => x.checked);
      const body = new URLSearchParams({
        name: fd.get('name') || '', phone: fd.get('phone') || '',
        attending: declined ? 'no' : 'yes',
        events: declined ? 'Sorry, can\'t make it' : (chosen.length === evBoxes().length ? 'All celebrations' : chosen.map((x) => x.value).join(', ')),
        guests: declined ? '0' : guests.value, food: fd.get('food') || '', message: fd.get('message') || '',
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
  fill();
  watch();
  onScroll();
  setupRsvp();
  tick(); setInterval(tick, 1000);
  if (touch) {
    const toRunway = () => { if (!revealed) window.scrollTo(0, RUNWAY); };
    toRunway(); requestAnimationFrame(toRunway);
    addEventListener('load', toRunway); addEventListener('pageshow', toRunway);
    document.addEventListener('touchmove', (e) => { if (document.body.classList.contains('locked')) e.preventDefault(); }, { passive: false });
    // pulled down past the top of the gateway: glide back so it sits flush under the island
    let touching = false, settle = 0;
    const arm = () => { clearTimeout(settle); settle = setTimeout(() => {
      if (revealed && !touching && sheet.hidden && window.scrollY < RUNWAY - 2) window.scrollTo({ top: RUNWAY, behavior: 'smooth' });
    }, 160); };
    addEventListener('touchstart', () => { touching = true; clearTimeout(settle); }, { passive: true });
    addEventListener('touchend', () => { touching = false; arm(); }, { passive: true });
    addEventListener('scroll', arm, { passive: true });
  }
  // Preview helper: add ?open to the address to skip the seal while editing
  if (/[?&]open\b/.test(location.search)) { $('#gate').remove(); reveal(); }
})();
