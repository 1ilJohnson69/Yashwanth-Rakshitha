# Yaswanth & Rakshitha · Wedding invitation

A temple-inspired invitation in the style of **Kalamkari**, Andhra's temple-cloth art: hand-painted scenes in madder red, indigo, mustard and leaf green on cream cotton.

The guest taps the wax seal (the same opening as before), and the temple appears through a circle of light. The page then reads like one long painted cloth, from the gateway inwards:

1. **The gateway:** first the gopuram fades in, with a turning sun behind it, lit temple lamps and a mango-leaf toranam. Then *Srirasthu · Subhamasthu · Avighnamasthu*, the greeting, the names and the date float up from behind the tower and settle at the top of the screen. As the page scrolls, the temple doors open.
2. **The blessing:** the conch, namam and discus of Sri Venkateswara, with both sets of parents.
3. **Two families:** the family photographs in arched temple niches. A painted lotus fills a niche until its photo arrives.
4. **The sacred moments:** Jeelakarra Bellam, Mangalya Dharana, Talambralu, Saptapadi and Arundhati Nakshatram, each with its own drawing.
5. **The countdown** to the muhurtham.
6. **The celebrations**, in date order, each with its own painting: Reception in Kadapa (elephants with a welcome garland), Wedding (the mandapam and sacred fire), Vratham (kalasam between banana plants at sunrise) and Reception in Vizag (lamps floating on the sea).
7. **RSVP** under the deepa stambham, the temple's pillar of lamps.
8. **Things to know**, and a **farewell**.

The falling petals run throughout. The paintings are in `assets/art/`, generated from the prompts in `IMAGE-BRIEF.md` and prepared with `tools/prepare-art.py`, which removes the magenta background and the generator's sparkle mark. Each painting appears with a painted-on wipe as it scrolls into view. The border strips, side borders and small icons are drawn in code (`art.js`).

It's a static site with no build step. Every push to `main` on GitHub deploys to Vercel.

## Files
| File | What it is |
|---|---|
| `content.js` | **All content**: names, parents, events, rituals, family photos, RSVP settings, things to know |
| `index.html`, `styles.css`, `main.js` | The page, its styles, and its behaviour (the seal, drawings, countdown, RSVP) |
| `assets/art/` | The Kalamkari paintings (see `IMAGE-BRIEF.md`), prepared with `tools/prepare-art.py` |
| `art.js` | Small drawings in code: border strips, the lotus, the "Things to know" icons |
| `assets/` | The seal and its sky, petals, the cloth texture, family photos, and `og-image.jpg` (the WhatsApp link preview) |
| `google-apps-script/Code.gs` | The RSVP → Google Sheets backend (already deployed) |
| `js/vendor/gsap.min.js` | GSAP 3.12.5 (used for the seal and the RSVP sheet) |

## Adding the bride's family photo
Fit it to the arched frame (this keeps the whole photo and fills the top of the arch with its own softened background):
`python3 tools/fit-niche-photo.py photo.jpg assets/photos/bride-family-niche.jpg`
Then set it in `content.js`:
`{ name: "The Munaga family", photo: "assets/photos/bride-family-niche.jpg", alt: "Rakshitha with her parents" }`.

## RSVPs
Replies go to the Google Sheet through the Apps Script web app in `content.js → rsvp.sheetUrl`. Each reply is one row: name, phone, response, number of attendees, the celebrations chosen, a headcount for each celebration, food preferences and the note. A Summary tab totals them.

## Personal links
Add `?to=Ramesh%20Uncle%20%26%20Family` to greet a guest by name and pre-fill the RSVP name, and `&n=3` to cap the number of guests they can pick.

Preview shortcut: add `?open` to the address to skip the seal.
