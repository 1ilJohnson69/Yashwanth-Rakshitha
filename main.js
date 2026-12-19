(() => {
  'use strict';
  const C = window.INVITE;
  const M = C.media;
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
  const still = QS.has('still'); // preview helper: everything shown at once, no motion (for screenshots)

  /* ---------- Dates (event times are India time) ---------- */
  const when = (date, time = '00:00') => new Date(`${date}T${time}:00+05:30`);
  const fmt = (date, o) => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...o }).format(when(date, '12:00'));
  const dateParts = (date) => ({ wd: fmt(date, { weekday: 'long' }), rest: fmt(date, { day: 'numeric', month: 'long', year: 'numeric' }), dm: fmt(date, { day: 'numeric', month: 'long' }) });
  const fmtTime = (t) => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`; };
  const utcStamp = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const timeText = (e) => e.start && e.end ? `${fmtTime(e.start)} to ${fmtTime(e.end)}` : e.start ? `${fmtTime(e.start)} onwards` : (e.timeText || 'To be announced');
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
     The seal's sky, then the landing's blue sky, then the paper once the landing has scrolled away. */
  const GATE = { landscape: '#4f6789', portrait: '#9ca5b4' };
  const SKY = '#E6DCD2', PAPER = '#F8F3E9';
  const themeMeta = $('meta[name="theme-color"]');
  const RUNWAY = touch ? 72 : 0; // phones: the page sits slightly scrolled, so Safari shows it behind its bars
  if (touch) document.body.classList.add('runway');
  let edge = '';
  function setEdges(key) {
    if (key === edge) return; edge = key;
    if (key === 'gate') {
      const c = GATE[landscapeMQ.matches ? 'landscape' : 'portrait'];
      themeMeta.content = c; document.documentElement.style.backgroundColor = c; document.body.style.backgroundColor = c; return;
    }
    themeMeta.content = key === 'sky' ? SKY : PAPER;
    document.documentElement.style.backgroundColor = ''; document.body.style.backgroundColor = '';
  }
  setEdges('gate');

  /* ---------- Render the invitation from content.js ---------- */
  const events = C.events.slice().sort(byTime);
  const byId = (id) => C.events.find((e) => e.id === id);
  const wedding = byId('wedding') || events[0];
  const calBtn = (e) => `<button class="btn" type="button" data-cal="${esc(e.id)}">Add to calendar</button>`;
  const dirBtn = (e, fill) => `<a class="btn${fill ? ' fill' : ''}" href="${esc(dirUrl(e))}" target="_blank" rel="noopener">Directions</a>`;

  // a few photos of a venue, swiped sideways, with dots below
  const galleryHTML = (e) => (e.gallery && e.gallery.length) ? `<div class="venue" aria-label="Photos of ${esc(e.venue)}">
      <div class="venue-track">${e.gallery.map((g) => `<figure><img src="${esc(g.src)}" width="${g.width || 960}" height="${g.height || 600}" alt="${esc(g.caption ? `${e.venue}: ${g.caption}` : e.venue)}" loading="lazy" decoding="async">${g.caption ? `<figcaption>${esc(g.caption)}</figcaption>` : ''}</figure>`).join('')}</div>
      ${e.gallery.length > 1 ? `<div class="venue-dots">${e.gallery.map((_, k) => `<button type="button" aria-label="Photo ${k + 1}"${k ? '' : ' class="on"'}></button>`).join('')}</div>` : ''}
    </div>` : '';
  function setupGalleries() {
    $$('.venue').forEach((v) => {
      const track = $('.venue-track', v), dots = $$('.venue-dots button', v), figs = [...track.children], n = figs.length;
      if (n < 2) return;
      let cur = 0, timer = 0, touched = false;
      const show = (k) => { cur = (k + n) % n; const f = figs[cur]; track.scrollTo({ left: f.offsetLeft - (track.clientWidth - f.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' }); };
      track.addEventListener('scroll', () => {
        const mid = track.scrollLeft + track.clientWidth / 2;
        let best = 0; figs.forEach((f, k) => { if (Math.abs(f.offsetLeft + f.offsetWidth / 2 - mid) < Math.abs(figs[best].offsetLeft + figs[best].offsetWidth / 2 - mid)) best = k; });
        cur = best; dots.forEach((d, k) => d.classList.toggle('on', k === best));
      }, { passive: true });
      dots.forEach((d, k) => d.addEventListener('click', () => { touched = true; show(k); }));
      ['touchstart', 'pointerdown', 'wheel'].forEach((t) => track.addEventListener(t, () => { touched = true; }, { passive: true }));
      // the photos turn by themselves while the gallery is on screen, until the guest swipes
      new IntersectionObserver((es) => { clearInterval(timer); if (es[0].isIntersecting && !reduce && !still) timer = setInterval(() => { if (!touched) show(cur + 1); }, 4200); }, { threshold: 0.6 }).observe(v);
    });
  }

  function fill() {
    const map = { groom: C.couple.groom, bride: C.couple.bride, blessing: C.families.blessing, groomParents: C.families.groomParents,
      brideParents: C.families.brideParents, invite: C.families.invite, signoff: C.families.signoff };
    $$('[data-f]').forEach((el) => { const v = map[el.dataset.f]; if (v != null) el.textContent = v; });
    $$('.names .nm').forEach((el) => { const t = el.textContent; el.setAttribute('aria-label', t); el.innerHTML = [...t].map((c) => `<span class="ch" aria-hidden="true">${esc(c)}</span>`).join(''); });
    // the parents' names break after the mother's name, as on a printed card
    $$('.par').forEach((el) => { el.innerHTML = esc(el.textContent).replace(/ &amp; /, '<br>&amp; '); });
    document.title = `${C.couple.groom} & ${C.couple.bride} · Wedding Invitation`;
    $('#gateSky').style.backgroundImage = `url("${pick(M.landingSky)}")`;
    if (C.greeting) $('#tDear').textContent = C.greeting;
    if (C.invite) $('#homeInvite').textContent = C.invite;
    if (invitee) { $('#tDear').textContent = `Dear ${invitee},`; $('#rName').value = invitee; }

    if (wedding) {
      const [y, mo, d] = wedding.date.split('-');
      $('#heroDate').textContent = `${d} · ${mo} · ${y} · ${wedding.city || C.city}`;
      $('#countWhen').textContent = `${fmt(wedding.date, { weekday: 'long' })}, ${dateParts(wedding.date).dm}${wedding.muhurtham ? ` · Muhurtham ${fmtTime(wedding.muhurtham)}` : ''}`;
    }

    // The two families, each in a painted frame
    $('#famList').innerHTML = (C.couple.families || []).map((fm) => `<figure class="framed rise">
        <div class="mat">${fm.photo ? `<img src="${esc(fm.photo)}" alt="${esc(fm.alt || fm.name)}" loading="lazy" decoding="async">` : `<div class="soon">Photo coming soon</div>`}</div>
        <figcaption>${esc(fm.name)}</figcaption></figure>`).join('');

    // The celebrations: the dates in order
    if (events.length) {
      const first = events[0].date, last = events[events.length - 1].date;
      const sameMonth = first.slice(0, 7) === last.slice(0, 7);
      $('#celRange').textContent = first === last ? dateParts(first).dm
        : sameMonth ? `${fmt(first, { day: 'numeric' })} – ${dateParts(last).dm}` : `${dateParts(first).dm} – ${dateParts(last).dm}`;
    }
    $('#sched').innerHTML = events.map((e) => `<li><b>${esc(fmt(e.date, { weekday: 'short' }))} ${esc(fmt(e.date, { day: 'numeric' }))}</b><span>${esc(e.name)}</span><i>${esc(e.city)}</i></li>`).join('');

    // The wedding, the vratham and the receptions, each over its painting
    const head = (e) => `<p class="kick">${esc(fmt(e.date, { weekday: 'long' }))} · ${esc(dateParts(e.date).dm)}</p><p class="t">${esc(e.name)}</p>`;
    if (wedding) $('#evWedding').innerHTML = head(wedding)
      + (wedding.muhurtham ? `<p class="when">Muhurtham · ${fmtTime(wedding.muhurtham)}</p>` : `<p class="when">${esc(timeText(wedding))}</p>`)
      + `<p class="where">${esc(wedding.venue)}, ${esc(wedding.city)}</p><div class="btns">${dirBtn(wedding, true)}${calBtn(wedding)}</div>`;
    const vr = byId('vratham');
    if (vr) $('#evVratham').innerHTML = head(vr) + `<p class="when">${esc(timeText(vr))}</p>`
      + `<p class="where">${esc(vr.venue)},<br>${esc(vr.address.split(',')[0])}</p><div class="btns">${dirBtn(vr)}${calBtn(vr)}</div>`;
    $('#evReceptions').innerHTML = events.filter((e) => e.name === 'Reception').map((e) => `<div class="rec">
        <p class="kick">${esc(fmt(e.date, { weekday: 'long' }))} · ${esc(dateParts(e.date).dm)}</p>
        <p class="where">${esc(e.venue)}, ${esc(e.city)}</p>
        <p class="when">${esc(timeText(e))}</p>
        <div class="btns sm">${dirBtn(e)}${calBtn(e)}</div>${galleryHTML(e)}</div>`).join('');
    $('.sparks').innerHTML = [[12, 9, .3], [31, 4, 1.6], [47, 13, 2.2], [66, 6, .9], [84, 11, 2.7], [22, 19, 1.2], [58, 22, .1], [78, 26, 1.9], [40, 30, 2.5], [90, 34, .6]]
      .map(([x, y, d]) => `<i class="spark" style="left:${x}%;top:${y}%;animation-delay:-${d}s"></i>`).join('');

    // RSVP: one option per celebration, in date order
    $('#rChecks').insertAdjacentHTML('afterbegin', '<label class="all"><input type="checkbox" id="rAll" checked><span>All celebrations</span></label>'
      + events.map((e) => `<label><input type="checkbox" name="events" value="${esc(evLabel(e))}" data-ev="${esc(e.id)}" checked><span>${esc(evLabel(e))} · ${esc(fmt(e.date, { day: 'numeric', month: 'short' }))}</span></label>`).join(''));
    $('#rGuests').innerHTML = Array.from({ length: maxGuests }, (_, i) => `<option${i + 1 === Math.min(2, maxGuests) ? ' selected' : ''}>${i + 1}</option>`).join('');
    $('#rsvpLead').textContent = C.rsvp && C.rsvp.deadline ? `Kindly reply by ${dateParts(C.rsvp.deadline).dm}` : 'Kindly let us know if you can come';
    if (C.rsvp && !C.rsvp.enabled) { $('#openRsvp').hidden = true; $('.bar-rsvp').hidden = true; }

    // Things to know, and who to call
    $('#infoGrid').innerHTML = (C.info || []).filter((it) => !['gift', 'tag'].includes(it.icon)).map((it) => `<div class="tile"><b>${esc(it.title)}</b><p>${esc(it.text)}</p></div>`).join('');
    const phones = (C.rsvp && C.rsvp.phones) || [];
    $('#callUs').innerHTML = phones.length ? `<p class="kick">Need a hand? Call us</p><div class="btns">${phones.map((p) => `<a class="btn" href="tel:${esc(p.replace(/[^+\d]/g, ''))}">${esc(p.replace(/^\+91\s*/, ''))}</a>`).join('')}</div>` : '';
    const tag = (C.info || []).find((i) => i.icon === 'tag');
    $('#finaleTag').textContent = tag ? tag.text : '';
    if (M.music) { $('#bgm').src = M.music; $('#music').hidden = false; }
  }

  /* ---------- The doorway grows (more pillar panels) until the blessing fits inside it ---------- */
  const ARCH = { 0: 985, 1: 1133, 2: 1281, 3: 1429, 4: 1577, 5: 1725 }, ARCH_TOP = 352, PANEL = 148;
  function fitArch() {
    const frame = $('#door'), ins = $('#archInside');
    const s = frame.clientWidth / 735;
    ins.style.top = (ARCH_TOP * s) + 'px'; ins.style.bottom = 'auto'; ins.style.justifyContent = 'flex-start'; ins.style.gap = '10px';
    const need = ins.scrollHeight / s + 40;
    let n = 0; while (n < 5 && (886 + PANEL * n - ARCH_TOP) < need) n++;
    const H = ARCH[n], img = $('#archImg');
    if (!img.src.endsWith(`arch-${n}.webp`)) { img.src = `assets/paint/arch-${n}.webp`; $('#archLines').src = `assets/paint/arch-${n}-lines.webp`; }
    frame.style.aspectRatio = `735 / ${H}`;
    ins.style.top = (ARCH_TOP / H * 100) + '%'; ins.style.bottom = ((H - 886 - PANEL * n) / H * 100) + '%';
    ins.style.justifyContent = ''; ins.style.gap = '';
  }

  /* ---------- Things to know: the lamp frame grows until the notes fit between its borders ---------- */
  // the deepam photo, extended upward into darkness by 520, 620, 720 or 820 px (at 780 wide), and below by 170
  const THINGS = [1650, 1750, 1850, 1950], T_TOP = 96, T_ROOM = 650, T_BAND = 100, FLAME = [82.2, 923];
  function fitThings() {
    const sec = $('#info'), ins = $('#thingsInside'), w = sec.clientWidth, s = w / 780;
    const need = (ins.offsetHeight + 28) / s;
    let n = 0; while (n < 3 && T_ROOM + T_BAND * n - T_TOP < need) n++;
    const img = $('#thingsImg');
    if (!img.src.endsWith(`deepam-${n}.webp`)) img.src = `assets/paint/deepam-${n}.webp`;
    img.style.aspectRatio = `780 / ${THINGS[n]}`;
    ins.style.top = `${(T_TOP * s).toFixed(1)}px`;
    const f = $('#info .flame'); f.style.left = FLAME[0] + '%'; f.style.top = ((FLAME[1] + T_BAND * n) / THINGS[n] * 100).toFixed(2) + '%';
  }

  /* ---------- Receptions: the venue photos shrink a little on small phones, so they never cover the dancing couple ---------- */
  function fitReceptions() {
    const sec = $('#receptions'), over = $('#receptions .over'), figs = $$('#receptions .venue figure');
    if (!figs.length) return;
    const limit = sec.offsetHeight * 0.735;                          // where the couple begins
    let basis = 86;
    figs.forEach((f) => { f.style.flexBasis = basis + '%'; });
    while (over.offsetTop + over.offsetHeight > limit && basis > 56) { basis -= 4; figs.forEach((f) => { f.style.flexBasis = basis + '%'; }); }
  }

  /* ---------- The landing: a full-width temple, from just under the words to past the foot of the screen ---------- */
  const hero = $('#home'), wordsBox = $('.hero-words'), skyWrap = $('.sky-wrap'), templeWrap = $('.temple-wrap'), sceneBg = $('.scene-bg');
  let VH = Math.max(innerHeight, document.documentElement.clientHeight), TT = 0, TH = 0, lastW = 0;
  function fitHero(force) {
    if (!force && innerWidth === lastW) return; // Safari's toolbars change the height while scrolling: ignore that
    lastW = innerWidth; VH = Math.max(innerHeight, document.documentElement.clientHeight);
    // the photograph is full width; its tower's top (9.4% down the photo) sits just under the words
    const PH = hero.clientWidth * 1280 / 720;
    const wb = wordsBox.offsetTop + wordsBox.offsetHeight;
    const pt = Math.round(Math.max(wb + 14 - PH * 0.094, VH - PH));
    TT = pt + PH * 0.094; TH = PH * 0.6;                            // the tower: its top, and its height to the cornice
    templeWrap.style.top = sceneBg.style.top = pt + 'px';
    hero.style.height = Math.max(VH, pt + PH - 2) + 'px';
  }

  /* ---------- Bring things in as they come into view ---------- */
  function watch() {
    const sections = $$('#walk > section:not(.hero)');
    // each full-width painting sits in a frame with a sheet of paper over it, slid off when it is revealed
    $$('img.wash').forEach((img) => {
      const wrap = document.createElement('div'); wrap.className = 'wash-wrap';
      img.parentNode.insertBefore(wrap, img); wrap.appendChild(img);
      const c = document.createElement('i'); c.className = 'cover'; c.setAttribute('aria-hidden', 'true'); wrap.appendChild(c);
      c.addEventListener('transitionend', () => c.classList.add('gone'), { once: true });
    });
    $$('.sketch').forEach((sk) => {
      const c = document.createElement('i'); c.className = 'cover-x'; c.setAttribute('aria-hidden', 'true'); sk.appendChild(c);
      c.addEventListener('transitionend', () => c.classList.add('gone'), { once: true });
    });
    const staggers = $$('[data-stagger]');
    if (G && !reduce && !still) document.documentElement.classList.add('gs');
    const playStagger = (box) => {
      if (!document.documentElement.classList.contains('gs')) return;
      const delay = parseFloat(box.dataset.stagger) || 0.2;
      if (box.hasAttribute('data-whole')) G.fromTo(box, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', delay, clearProps: 'transform' });
      else {
        const quick = box.hasAttribute('data-quick');
        G.fromTo([...box.children].filter((c) => !c.hasAttribute('data-own')), { opacity: 0, y: quick ? 12 : 18 }, { opacity: 1, y: 0, duration: quick ? 0.55 : 0.95, ease: 'power3.out', stagger: quick ? 0.05 : 0.09, delay, clearProps: 'transform' });
      }
    };
    // each painting's own entrance, played once when its section is revealed
    const REVEAL = {
      clouds(st) {   // the countdown: banks of cloud part to either side, and the courtyard settles into place
        const [l, r] = $$('.cloud', st);
        G.fromTo($('.art', st), { scale: 1.07 }, { scale: 1, duration: 3.4, ease: 'power2.out', clearProps: 'transform' });
        G.to(l, { xPercent: -88, opacity: 0, duration: 3.1, ease: 'power2.inOut' });
        G.to(r, { xPercent: 88, opacity: 0, duration: 3.1, ease: 'power2.inOut', delay: 0.12, onComplete: () => { l.remove(); r.remove(); } });
      },
      mist(st, sec) { // the farewell: mist lifts off the lake, then the wax seal is pressed onto the letter
        const [l, r] = $$('.cloud', st);
        G.to(l, { xPercent: -80, opacity: 0, duration: 3.6, ease: 'sine.inOut' });
        G.to(r, { xPercent: 80, opacity: 0, duration: 3.6, ease: 'sine.inOut', onComplete: () => { l.remove(); r.remove(); } });
        G.fromTo($('.end-seal', sec), { opacity: 0, scale: 1.8, rotate: -16, y: -10 }, { opacity: 1, scale: 1, rotate: 0, y: 0, duration: 0.85, ease: 'back.out(1.5)', delay: 1.2 });
      },
      light(st) {    // the wedding: light shafts flood the dim mandapam, then settle into a slow glow
        const dim = $('.dim', st), rays = $('.rays', st);
        G.timeline()
          .fromTo(rays, { opacity: 0 }, { opacity: 0.9, duration: 1.3, ease: 'sine.out' }, 0.15)
          .to(dim, { opacity: 0, duration: 2.6, ease: 'power2.inOut', onComplete: () => dim.remove() }, 0.5)
          .to(rays, { opacity: 0.3, duration: 1.8, ease: 'sine.inOut' }, 1.9);
      },
      lights(st) {   // the receptions: a spotlight, then the room's lights come up
        const dark = $('.dark', st), spot = $('.spot', st);
        G.timeline()
          .fromTo(spot, { opacity: 0, scaleY: 0.55 }, { opacity: 1, scaleY: 1, duration: 1.1, ease: 'power2.out' }, 0.1)
          .to(dark, { opacity: 0, duration: 1.9, ease: 'power2.inOut', onComplete: () => dark.remove() }, 0.9)
          .to(spot, { opacity: 0.4, duration: 1.6, ease: 'sine.inOut' }, 2.2);
      },
      sunrise(st) {  // RSVP: dawn breaks, the sun rises and warms the white temple, three birds cross the sky
        const dawn = $('.dawn', st), sun = $('.sunglow', st), birds = $('.birds', st);
        G.timeline()
          .fromTo(sun, { opacity: 0, yPercent: 35 }, { opacity: 1, yPercent: 0, duration: 3, ease: 'power2.out' }, 0.1)
          .to(dawn, { opacity: 0, duration: 2.8, ease: 'power1.inOut', onComplete: () => dawn.remove() }, 0.4)
          .fromTo(birds, { opacity: 0, x: -30, y: 24 }, { opacity: 0.8, x: () => st.clientWidth * 0.75, y: -40, duration: 12, ease: 'none' }, 1.4)
          .to(birds, { opacity: 0, duration: 1.4 }, 11.8);
      }
    };
    // the celebrations' line drawing is fetched once and laid over its painting
    const svgReady = Promise.all($$('.svg-host[data-svg]').map((h) => fetch(h.dataset.svg).then((r) => r.text()).then((t) => { h.innerHTML = t; }).catch(() => {})));
    // a drifting band of mist across the seam at the top of every section after the landing
    sections.forEach((s) => { const m = document.createElement('div'); m.className = 'mist'; m.setAttribute('aria-hidden', 'true'); s.prepend(m); });
    const inner = $$('.doorframe .rise, .fam .rise');
    if (still) $$('img[loading="lazy"]').forEach((i) => { i.loading = 'eager'; });
    if (still || reduce || !('IntersectionObserver' in window)) {
      sections.concat(inner).forEach((el) => el.classList.add('go')); $$('.mist').forEach((m) => m.classList.add('live'));
      $$('.cover, .cover-x').forEach((c) => c.classList.add('gone')); return;
    }
    // a section's painting is revealed only once it has loaded (or after 4 s, whichever comes first)
    const loaded = (i) => (i.complete ? Promise.resolve() : new Promise((r) => { i.addEventListener('load', r, { once: true }); i.addEventListener('error', r, { once: true }); }))
      .then(() => (i.decode ? i.decode().catch(() => {}) : null));
    const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const ready = (el) => Promise.race([new Promise((r) => setTimeout(r, 4000)), Promise.all($$('img', el).map(loaded).concat($('.svg-host', el) ? [svgReady] : []))]).then(frame);
    // start loading and decoding a section's paintings well before it arrives, so revealing it never stalls a frame
    const pre = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { pre.unobserve(e.target); $$('img', e.target).forEach((i) => { i.loading = 'eager'; loaded(i); }); } }), { rootMargin: '120% 0px' });
    sections.forEach((s) => pre.observe(s));
    const once = (els, opts) => { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); ready(e.target).then(() => {
      e.target.classList.add('go');
      $$('[data-stagger]', e.target).forEach(playStagger);
      const st = $('[data-reveal]', e.target);
      if (st && document.documentElement.classList.contains('gs') && REVEAL[st.dataset.reveal]) REVEAL[st.dataset.reveal](st, e.target);
    }); } }), opts); els.forEach((el) => io.observe(el)); };
    once(sections, { threshold: 0.22 });
    once(inner, { threshold: 0.3 });
    // the mist, the stars and the sun glow only move while on screen
    const live = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('live', e.isIntersecting)), { rootMargin: '60px 0px' });
    $$('.mist, .scene').forEach((el) => live.observe(el));
    new IntersectionObserver((es) => hero.classList.toggle('away', !es[0].isIntersecting)).observe(hero);
    // the countdown rolls up the first time it is seen
    const cd = new IntersectionObserver((en) => { if (en[0].isIntersecting) { countUp(); cd.disconnect(); } }, { threshold: 0.4 });
    cd.observe($('#countRow'));
  }

  /* ---------- The landing's entrance, once the seal opens (GSAP) ----------
     The sky fades in and the temple rises; then each line floats up from behind the temple and settles,
     the monogram first; the names arrive letter by letter; a gold shine passes over the monogram. */
  function heroIntro() {
    const words = $$('.hero .fl'), photo = $$('.hero .bgimg, .hero .temple');
    requestAnimationFrame(() => hero.classList.add('on'));
    if (!G || reduce || still) { hero.classList.add('shown', 'lit'); if (!still) petals.on(); return; }
    const from = TT + TH * 0.45, top = (el) => { let y = 0; for (let n = el; n && n !== hero; n = n.offsetParent) y += n.offsetTop; return y; };
    G.set(words, { y: (i, el) => Math.max(120, from - top(el)), opacity: 0 });
    G.set('.names .ch', { opacity: 0, yPercent: 35 });
    G.set('.orn i', { scaleX: 0 });
    G.timeline({ defaults: { overwrite: 'auto' } })
      .fromTo(photo, { opacity: 0, scale: 1.08, y: 30 }, { opacity: 1, scale: 1, y: 0, duration: 2.6, ease: 'power3.out', transformOrigin: '50% 70%', clearProps: 'transform' }, 0.15)
      .add(() => hero.classList.add('lit'), 1.6)
      .to(words, { y: 0, duration: 2.4, ease: 'power3.out', stagger: 0.17 }, 1.25)
      .to(words, { opacity: 1, duration: 1, ease: 'sine.out', stagger: 0.17 }, 1.45)
      .to('.names .ch', { opacity: 1, yPercent: 0, duration: 0.9, ease: 'power2.out', stagger: 0.035 }, 1.9)
      .to('.orn i', { scaleX: 1, duration: 1.3, ease: 'expo.out' }, 2.0)
      .add(() => petals.on(), 2.6)
      .add(() => G.fromTo('.mono', { backgroundPosition: '100% 0' }, { backgroundPosition: '0% 0', duration: 2.2, ease: 'sine.inOut', repeat: -1, repeatDelay: 5 }), 3.0);
  }

  /* ---------- Scrolling: the sky and the words drift up slower than the page, so the temple rises over them ----------
     Where the browser can run scroll-linked animation itself (Safari 26, Chrome), the CSS does it off the main
     thread, so it stays smooth whatever else is happening. Elsewhere, GSAP eases towards the scroll position. */
  const sdt = !reduce && window.CSS && CSS.supports('animation-timeline: scroll()');
  if (sdt) document.documentElement.classList.add('sdt');
  function setScrollVars() {
    const r = document.documentElement.style;
    r.setProperty('--r0', RUNWAY + 'px'); r.setProperty('--r1', (RUNWAY + VH) + 'px');
    r.setProperty('--sky', (VH * 0.3).toFixed(0) + 'px'); r.setProperty('--wy', (VH * 0.6).toFixed(0) + 'px');
  }
  function onScroll() {
    const bar = $('#bar');
    setScrollVars();
    let cur = 0, ticking = false;
    const apply = (y) => {
      skyWrap.style.transform = `translate3d(0,${(y * 0.3).toFixed(1)}px,0)`;
      wordsBox.style.transform = `translate3d(0,${(y * 0.6).toFixed(1)}px,0)`;
      wordsBox.style.opacity = Math.max(0, 1 - y / (VH * 0.55)).toFixed(3);
    };
    if (!sdt && !reduce && G) {
      // ease towards the scroll position every frame: no jumps when scroll events arrive unevenly
      G.ticker.add(() => {
        const t = Math.min(Math.max(0, window.scrollY - RUNWAY), hero.offsetHeight);
        if (Math.abs(t - cur) < 0.1) return;
        cur += (t - cur) * 0.22; apply(cur);
      });
    }
    const update = () => {
      ticking = false;
      const y = Math.max(0, window.scrollY - RUNWAY), h = hero.offsetHeight;
      if (!sdt && !reduce && !G && y <= h) apply(y);
      bar.classList.toggle('show', revealed && y > h * 0.6);
      if (revealed) setEdges(y > h * 0.55 ? 'paper' : 'sky');
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  /* ---------- Calendar ---------- */
  const evTitle = (e) => `${C.couple.groom} & ${C.couple.bride}: ${evLabel(e)}`;
  const evDetails = (e) => [e.muhurtham ? `Muhurtham ${fmtTime(e.muhurtham)}` : '', location.href.split(/[?#]/)[0]].filter(Boolean).join('\n');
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
  const calHTML = (e) => `<p class="eyebrow">${esc(e.name)} · ${esc(cityShort(e.city))}</p>
      <h2 class="title">${esc(fmt(e.date, { weekday: 'long' }))}, ${esc(dateParts(e.date).rest)}</h2>
      <p class="prose">${e.muhurtham ? `Muhurtham ${fmtTime(e.muhurtham)}` : esc(timeText(e))} · ${esc(e.venue)}, ${esc(e.city)}</p>
      <div class="cal-actions">
        <a class="btn fill" href="${esc(gcalUrl(e))}" target="_blank" rel="noopener">Google Calendar</a>
        <button class="btn ghost" type="button" data-ics="${esc(e.id)}">Apple / Outlook calendar</button>
        <a class="btn ghost" href="${esc(dirUrl(e))}" target="_blank" rel="noopener">Directions</a>
      </div>`;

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
    const c = ev.target.closest('[data-cal]');
    if (c) { const e = byId(c.dataset.cal); if (e) openSheet('details', calHTML(e)); return; }
    const ics = ev.target.closest('[data-ics]');
    if (ics) { ev.preventDefault(); const e = byId(ics.dataset.ics); if (e) downloadIcs(e); return; }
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
    const BASE = touch ? 14 : 30;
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
     then a circle of light opens from where it was and the landing appears through it. */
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
    setEdges('sky');
    window.scrollTo(0, RUNWAY);
    fitHero(true); setScrollVars();
    heroIntro();
  }

  if (document.fonts && document.fonts.load) ['500 13px Cinzel', '500 50px "Cormorant Garamond"', 'italic 400 20px "Cormorant Garamond"', '300 14px Jost', '400 15px "Tiro Telugu"']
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
    const COLS = ['#D69A2D', '#B8862F', '#F0C75E', '#6497CF', '#E07A3A', '#C2566B'];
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
        if (!declined) sum.innerHTML = `<li class="n">${n} ${n === 1 ? 'guest' : 'guests'}</li>`
          + chosen.map((x) => { const ev = byId(x.dataset.ev); return `<li>${esc(ev ? `${ev.name} · ${cityShort(ev.city)} · ${fmt(ev.date, { day: 'numeric', month: 'short' })}` : x.value)}</li>`; }).join('');
        $('#thanksSign').textContent = `With love, ${C.couple.groom} & ${C.couple.bride}`;
        if (preview) $('#thanksText').textContent += ' (This is a preview: replies start arriving once the RSVP sheet is connected.)';
        form.hidden = true; $('#rsvpStatus').textContent = '';
        $('#sheetRsvp').classList.add('done'); $('#rsvpThanks').hidden = false;
        $('#rsvpDone').hidden = false; $('#openRsvp').textContent = 'View your RSVP';
        if (G && !reduce) {
          const ty = $('#rsvpThanks .ty');
          G.timeline()
            .fromTo(ty, { opacity: 0, y: 24, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.9, ease: 'power3.out', clearProps: 'transform' })
            .fromTo('.ty-medal', { scale: 0.4, rotate: -40, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 1, ease: 'back.out(1.7)' }, 0.2)
            .fromTo('.ty-ring', { scale: 0.7, opacity: 0.9 }, { scale: 1.35, opacity: 0, duration: 1.4, ease: 'power2.out' }, 0.7)
            .fromTo('.ty .mono', { backgroundPosition: '100% 0' }, { backgroundPosition: '0% 0', duration: 1.6, ease: 'sine.inOut' }, 0.8)
            .fromTo($$('.ty > .eyebrow, .ty > .title, .ty > .prose'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out', clearProps: 'transform' }, 0.45)
            .fromTo('.ty-orn i', { scaleX: 0 }, { scaleX: 1, duration: 1, ease: 'expo.out' }, 0.7)
            .fromTo('#thanksSummary li', { opacity: 0, y: 10, scale: 0.9 }, { opacity: 1, y: 0, scale: 1, duration: 0.6, stagger: 0.07, ease: 'back.out(2)', clearProps: 'transform' }, 0.95)
            .fromTo($$('.ty > .thanks-sign, .ty > .thanks-close'), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.12, ease: 'power3.out', clearProps: 'transform' }, 1.3);
        }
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
  if (still) document.documentElement.classList.add('still');
  fill();
  const fitAll = (force) => { fitArch(); fitThings(); fitReceptions(); fitHero(force); setScrollVars(); };
  fitAll(true); addEventListener('resize', () => fitAll(false));
  if (document.fonts) document.fonts.ready.then(() => fitAll(true));
  watch();
  onScroll();
  setupRsvp();
  setupGalleries();
  tick(); setInterval(tick, 1000);
  if (touch) {
    const toRunway = () => { if (!revealed) window.scrollTo(0, RUNWAY); };
    toRunway(); requestAnimationFrame(toRunway);
    addEventListener('load', toRunway); addEventListener('pageshow', toRunway);
    document.addEventListener('touchmove', (e) => { if (document.body.classList.contains('locked')) e.preventDefault(); }, { passive: false });
    // pulled down past the top of the landing: glide back so it sits flush under the island
    let touching = false, settle = 0;
    const arm = () => { clearTimeout(settle); settle = setTimeout(() => {
      if (revealed && !touching && sheet.hidden && window.scrollY < RUNWAY - 2) window.scrollTo({ top: RUNWAY, behavior: 'smooth' });
    }, 160); };
    addEventListener('touchstart', () => { touching = true; clearTimeout(settle); }, { passive: true });
    addEventListener('touchend', () => { touching = false; arm(); }, { passive: true });
    addEventListener('scroll', arm, { passive: true });
  }
  // Preview helper: add ?open to the address to skip the seal while editing
  if (/[?&]open\b/.test(location.search) || still) { $('#gate').remove(); reveal(); }
})();
