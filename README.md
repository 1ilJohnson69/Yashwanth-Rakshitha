# Yaswanth & Rakshitha · Wedding invitation

A minimal, modern invitation with a traditional touch, made for phones (most guests open it from WhatsApp). The whole page is one long sheet of watercolour paper, with each painting laid onto it.

**The opening is the wax seal** (below). A second opening, a 3D diary, is kept ready: add `?diary` to the link to see it, or set `launch: "diary"` in `content.js` to make it the opening for everyone; its files (`js/diary.js`, three.js, `assets/diary/`) load only when it is used.

**The diary** (`js/diary.js`, drawn live in 3D with three.js). A maroon leather diary lies on an old teak table set with a brass diya, kumkum and turmeric, jasmine, mango and betel leaves and a maroon silk with a gold zari border. Its cover carries the couple's monogram blind-pressed into the leather; as the page opens, a thin double gold ring (the seal's) traces itself with a point of light, the monogram fills in gold foil, the stitched border follows, and the room's light drifts across the laid gold. "Tap to open" starts the music (the voice comes in 1.6 s later) with a soft creak of leather and paper (synthesised: `tools/make_sfx.py`); the cover swings open over the spine, the first page writes itself in ink (the landing's own words, laid out afresh at the tap exactly where the landing shows them), the lamp-lit paper eases into the website's own colour as the camera settles straight above the page, and the page becomes the website. Everything moves on one clock (GSAP's), so the motion stays even; a phone that draws the scene slowly is found behind the opening veil and drawn at a lower resolution from the first frame. Leather (a 1024 px pebbled grain with soft creaks and pores), foil, stitching, edge wear, endpaper and leaf shadows come from `tools/make_diary_textures.py` (the foil art from `assets/monogram.svg`, rendered by `tools/rasterize.js`); the tabletop is a photograph (`assets/diary/plate.webp`, its generator's mark lifted by `tools/remove_sparkle.py`). On phones the scene runs on 72 px above and below the screen, under the status bar and Safari's toolbar (iOS draws the page behind both): the camera keeps the same shot on the screen and continues it into those strips, the tabletop photo is extended at its far end to fill them (`tools/make_diary_textures.py`), and the last page fills them with paper. On the landing, the strip behind the Dynamic Island continues the sky's own glow (`body.runway::before`). Without WebGL, or if its files take over 12 s, the wax seal shows instead.

**Switching between the seal and the diary.** To compare the two, open the live link with `?seal` at the end (the wax seal) or `?diary` (the diary), e.g. `https://yaswanth-rakshitha-invitee.vercel.app/?diary`. To switch everyone:
1. On GitHub, open `content.js`, tap the pencil (Edit), set `launch:` to `"seal"` or `"diary"`, and commit to `main`. Vercel publishes it in about a minute; the `?seal` and `?diary` links work either way.
2. Or, in Vercel, open the project's Deployments and choose Instant Rollback on an earlier deployment (before the diary: the "Auto-scroll" commit, `5df1830`). That is immediate, and the next push to `main` replaces it.
3. Or, for the code exactly as it was before the diary: revert to commit `5df1830` (`git revert --no-edit 5df1830..main`).

**The seal** (the opening, and the diary's fallback): the guest taps the maroon wax seal (recoloured by `tools/recolour_seal.py`), which sits high in the clouds of a watercolour of the Vizag coast (the paper of the painting is the paper of the screen), and the landing appears through a circle of light. Either way, the page then shows:

1. **Landing:** a watercolour of a gopuram by its temple tank in the misty hills, laid on the page's paper. The couple's gold monogram (with a slow shine passing over it), a small gold ornament, the groom's parents (Mrs. Sanagapalli Girija & Mr. Srinivas), "invite you to the wedding of their son", the names in deep maroon (letter by letter, "Yaswanth with Rakshitha") and the date float up from behind the tower and settle above it; mist drifts across the hills and the lamps at the temple door flicker. The tower is cut out of the painting (`tools/prep_illustrations.py`) and laid over the words, so they pass behind it. On scroll, the words drift up more slowly than the page and slip behind the tower as the scene grows slightly.
2. **Blessing:** a painted doorway with a watercolour Sri Ganesha in its arch, then the blessing, both sets of parents and the invitation. The doorway draws itself as a pencil sketch, then its colour washes in. It grows taller (more pillar panels) until the text fits inside.
3. **Families:** each family photo (the Sanagapalli and the Munaga families) in a painted frame cut from the doorway's own border. The photo develops from sepia to colour.
4. **Celebrations:** the four dates in order, over a sketched gopuram.
5. Then each event in the order it happens: the **Reception in Kadapa** (on paper, under a lotus), the **Wedding** (the details above a Cheriyal-style frieze of the Sita Rama pattabhishekam, printed on the section's beige: the heart of the procession, enlarged by Real-ESRGAN with every face kept as drawn, by `tools/prep_wedding_frieze.py`), the **Satya Narayana Swamy Vratham** (on paper, over a drawing of the pooja) and the **Reception in Vizag** (on paper, over an ink-and-watercolour drawing of the Radisson Blu Resort), each with Directions and Add to calendar. Every date is set large, the weekday small above it.
9. **RSVP** with a watercolour of the nadaswaram and mridangam below it, its edges dissolving into the paper, 10. **Things to know** and who to call, on paper above a watercolour of a lit brass peacock deepam before a carved door, 11. the **Countdown** to the muhurtham (10:15 – 11:15 AM), on a frosted plaque inside a watercolour temple courtyard under its bell, and last of all 12. the **Farewell:** the closing words in the open sky of a watercolour of lake palaces.

The link preview (WhatsApp and others: `og-image.jpg` and the page's `og:` tags) is the parents' invitation too, with the watercolour gopuram, and points at the invitee address.

**Auto-scroll:** so no guest takes the landing for the whole invitation, the page tours itself once the names have settled: each section is brought into view and held for as long as it takes to read (landing 7 s, blessing 11, families 8, celebrations 8, Kadapa reception 6, wedding 7, vratham 7, Vizag reception 7, RSVP 7, Things to know 10, countdown 6), and it ends at the farewell, about 1 min 45 s in all. A section taller than the screen arrives at its top, then glides slowly to its end. Any touch, wheel or scrolling key hands control to the guest; after 8 quiet seconds it carries on from wherever they are. The RSVP form and the calendar sheet pause it. A gold ring round the pause button (beside the music note) fills over each section's time; the button pauses and resumes it. The first move shows a small hint: "Scrolling by itself · touch to take over". The times are in `content.js` (`autoScroll`). It is off for guests whose phones ask for reduced motion.

A band of slowly drifting mist runs across every seam between sections, and a small watercolour lotus marks the seam above the families. Each painting has its own entrance, played once as it scrolls into view:
- the doorway shows its pencil lines first, then its colour; the family photos develop from sepia;
- the countdown's courtyard appears as two banks of cloud part to either side;
- the celebrations' gopuram is drawn stroke by stroke (`celebrations-sketch.svg`), then its colour washes in;
- the wedding's kalyanam starts dim and light shafts flood it, with the homam and the two lamps glowing;
- the vratham's pooja is drawn stroke by stroke (`vratham-sketch.svg`), then coloured, like the gopuram;
- the receptions' Radisson Blu Resort is drawn stroke by stroke, then coloured, like the gopuram;
- the RSVP photo of the musicians develops from a sepia print into colour;
- Things to know is washed in and the deepam's flame lights;
- the farewell's wax seal with the couple's monogram is pressed on the letter; then water runs down the page and washes the painting in: broad runs race ahead and a wet, blooming front follows (a canvas of the page's own paper, lined up with it, washed away with watercolour blots from `blots.webp`, made by `tools/make_blots.py`).

Text arrives line by line (GSAP). The falling petals run throughout. Every painting reserves its space before it loads, so the page never jumps as you scroll.

Built for smooth scrolling on phones: every reveal only moves or fades layers (no masks, blurs or blend modes, which Safari has to repaint), paintings are decoded before they appear, and the landing's scroll motion runs on the browser's compositor where it can (Safari 26 and Chrome, via CSS scroll timelines), with GSAP easing it elsewhere.

**Music:** *Seetha Kalyana Vaibhogame* (`assets/music/seetha-kalyana-vaibhogame.m4a`), cut to 3 min 5 s for the diary, so the voice comes in about 1.6 s after its tap, as the first page begins to write itself; with the seal it starts 0.35 s in, so the voice comes in 1.25 s after the tap, as the landing opens through the circle of light. It ends at a natural pause with a gentle fade, loops, and is levelled for the background (-19 LUFS). It loads with the page and starts when the guest taps the seal (phones only allow sound after a tap). If a phone takes a moment to start it, it skips ahead by that moment, so the voice still arrives with the landing; and the gold music note in the top corner mutes or resumes it. To change it, put a track in `assets/music/` and set `media.music` in `content.js`. (`tools/compose_music.py` can still make the original Mohanam piece.)

It's a static site with no build step. Every push to `main` on GitHub deploys to Vercel.

## Files
| File | What it is |
|---|---|
| `content.js` | **All content**: names, parents, events, family photos, RSVP settings, things to know |
| `index.html`, `styles.css`, `main.js` | The page, its styles, and its behaviour (the seal, the landing, reveals, countdown, calendar, RSVP) |
| `assets/paint/` | The paintings, prepared for phones: soft painted edges, light backgrounds made white so they melt into the paper, pencil-line layers for the sketch reveal |
| `assets/` | The seal and its sky, petals, family photos, and `og-image.jpg` (the WhatsApp link preview) |
| `tools/` | The scripts that made `assets/paint/` from the original images (`prep_illustrations.py`: the client's watercolours for the seal's screen, the landing, the countdown, the vratham, RSVP, Things to know and the farewell, laid onto the paper; `prep_radisson.py`: the watercolour of the Radisson Blu Resort and its pen strokes; `prep_final.py`: the RSVP musicians and the toned-down vratham; sky painting, edges, the taller doorways and lamp frames, transparency, the photo frame, the mist, each section's reveal layers in `prep_reveals.py`, and `prep_round4.py`: the Vizag gate photo, the watercolour Ganesha, the kalyanam with its printed text painted out, the deepam and the couple's portrait) |
| `google-apps-script/Code.gs` | The RSVP → Google Sheets backend (already deployed) |
| `js/vendor/gsap.min.js` | GSAP 3.12.5 (used for the seal and the RSVP sheet) |

## Adding the bride's family photo
Save it as `assets/photos/bride-family.jpg` (any landscape photo; it is shown at 3:2, so keep people away from the very edges), then set it in `content.js`:
`{ name: "The Munaga family", photo: "assets/photos/bride-family.jpg", alt: "Rakshitha with her parents" }`.

## RSVPs
The form opens with the couple's watercolour portrait, cut out so they stand on the form's paper.

Replies go to the Google Sheet through the Apps Script web app in `content.js → rsvp.sheetUrl`. Each reply is one row: name, phone, response, number of attendees, the celebrations chosen, a headcount for each celebration, food preferences and the note. A Summary tab totals them.

## Personal links
Add `?to=Ramesh%20Uncle%20%26%20Family` to greet a guest by name and pre-fill the RSVP name, and `&n=3` to cap the number of guests they can pick.

Preview shortcuts: add `?open` to skip the seal, or `?still` to show every section at once with no motion (for screenshots).
