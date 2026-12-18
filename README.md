# Yaswanth & Rakshitha · Wedding invitation

This is the original invitation site (same art, seal, fonts, pages and animations) with two changes:
- **The landing page** (replacing the original landing page and the flamingo film) is the couple's photograph, laid out after the reference invitation they chose: the monogram at the top centre, then "Dear family & friends,", the names, "invite you to celebrate their wedding", the date and an RSVP button. Tap the seal and it cracks open onto the photograph, which settles while the words arrive in order. Scrolling melts it into the Blessing page. The greeting is the same for every guest (the link goes out in WhatsApp groups); the wording is in `content.js` (`greeting`, `invite`).
- **The real events:** the Wedding (Madhavi Convention, Kadapa, 21 Feb, muhurtham 10:50 AM); both Receptions on the Reception page (Meda Convention, Kadapa, 20 Feb, 7 PM, and Radisson Blu Resort, Vizag, 24 Feb, 7 PM); and the Vratham (Varsha Marina, Vizag, 24 Feb morning).

It's a static site with no build step: upload the folder to the same Vercel project to replace the live site.

## Files
| File | What it is |
|---|---|
| `index.html`, `styles.css`, `main.js` | The site (the original files, extended) |
| `content.js` | **All content**: names, parents, events, the landing-page greeting, RSVP settings, art paths |
| `assets/couple/` | The landing photograph (`hero.jpg`/`.webp`) and a tiny blurred copy for the soft sides on wide screens |
| `google-apps-script/Code.gs` | RSVP → Google Sheets backend |
| `VRATHAM-PROMPT.md` | Prompts for the Vratham page art |
| `js/vendor/` | GSAP 3.12.5, ScrollTrigger and Lenis 1.1.13 (the same versions the site used from CDNs) |

## RSVPs into a Google Sheet (5 minutes)
1. Create a Google Sheet. **Extensions → Apps Script**, then paste `google-apps-script/Code.gs` over the sample code and save.
2. **Deploy → New deployment → Web app**, with Execute as **Me** and access set to **Anyone**. Authorise, then copy the URL ending in `/exec`.
3. Paste it into `content.js`: `rsvp: { sheetUrl: "https://script.google.com/macros/s/…/exec", … }`.
4. Redeploy the site. Each reply becomes a row with these columns: name, phone, attending, guests, one Yes column per celebration, food, note, and the name on a personal link.

Until `sheetUrl` is set, the form shows its thank-you screen but saves nothing.

## Personal links
Add `?to=Ramesh%20Uncle%20%26%20Family` to the link to greet the guest above the names and pre-fill the RSVP name.
Add `&n=3` to cap the number of guests they can pick.

## Changing the landing photograph
Replace `assets/couple/hero.jpg` with a portrait photo (about 2:3). Keep the faces in the upper half: the words sit over the lower part.
`assets/og-image.jpg` (1200×630) is the preview WhatsApp shows with the link; it is cropped from the same photo.

## Swapping the Vratham art
Generate the two images from `VRATHAM-PROMPT.md`, save them as `assets/vratham-landscape.jpg` and `assets/vratham-portrait.jpg`, and point `content.js → media.vrathamBg` at them.
Until then, the page uses the existing palace sunrise art.

Preview shortcut: add `?open` to the address to skip the seal.
