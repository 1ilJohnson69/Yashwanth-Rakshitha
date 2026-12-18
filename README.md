# Yaswanth & Rakshitha · Wedding invitation

A temple-inspired invitation, painted in the style of **Kalamkari**, Andhra's temple-cloth art: ink outlines, then madder red, indigo, mustard and leaf-green dyes on cream cotton. As guests scroll, each drawing inks itself in line by line and then its colours soak in, the way a Kalamkari artist works.

The guest taps the wax seal (the same opening as before), and the temple appears through a circle of light. The page then reads like one long painted cloth, from the gateway inwards:

1. **The gateway:** a gopuram with a turning sun behind it, temple lamps, a mango-leaf toranam, *Srirasthu · Subhamasthu · Avighnamasthu*, and the names written in letter by letter. As the page scrolls, the temple doors open.
2. **The blessing:** the conch, namam and discus of Sri Venkateswara, with both sets of parents.
3. **Two families:** the family photographs in arched temple niches. A painted lotus fills a niche until its photo arrives.
4. **The sacred moments:** Jeelakarra Bellam, Mangalya Dharana, Talambralu, Saptapadi and Arundhati Nakshatram, each with its own drawing.
5. **The countdown** to the muhurtham.
6. **The celebrations**, in date order, each with its own painting: Reception in Kadapa (elephants with a welcome garland), Wedding (the mandapam and sacred fire), Vratham (kalasam between banana plants at sunrise) and Reception in Vizag (lamps floating on the sea).
7. **RSVP** under the deepa stambham, the temple's pillar of lamps.
8. **Things to know**, and a **farewell**.

The falling petals run throughout. All the art is original and drawn in code (`art.js`), so it is sharp on every screen and adds almost nothing to the download.

It's a static site with no build step. Every push to `main` on GitHub deploys to Vercel.

## Files
| File | What it is |
|---|---|
| `content.js` | **All content**: names, parents, events, rituals, family photos, RSVP settings, things to know |
| `index.html`, `styles.css`, `main.js` | The page, its styles, and its behaviour (the seal, drawings, countdown, RSVP) |
| `art.js` | The Kalamkari drawings (gopuram, lamps, kalasam, rituals, event paintings, niches, icons) |
| `assets/` | The seal and its sky, petals, the cloth texture, family photos, and `og-image.jpg` (the WhatsApp link preview) |
| `google-apps-script/Code.gs` | The RSVP → Google Sheets backend (already deployed) |
| `js/vendor/gsap.min.js` | GSAP 3.12.5 (used for the seal and the RSVP sheet) |

## Adding the bride's family photo
Save it as `assets/photos/bride-family-niche.jpg`, roughly square (the niche crops the edges), with the faces near the middle. Then set it in `content.js`:
`{ name: "The Munaga family", photo: "assets/photos/bride-family-niche.jpg", alt: "Rakshitha with her parents" }`.

## RSVPs
Replies go to the Google Sheet through the Apps Script web app in `content.js → rsvp.sheetUrl`. Each reply is one row: name, phone, response, number of attendees, the celebrations chosen, a headcount for each celebration, food preferences and the note. A Summary tab totals them.

## Personal links
Add `?to=Ramesh%20Uncle%20%26%20Family` to greet a guest by name and pre-fill the RSVP name, and `&n=3` to cap the number of guests they can pick.

Preview shortcut: add `?open` to the address to skip the seal.
