# Vratham page: art prompts

The Vratham page uses the same layout as the Wedding page: the details panel sits on the **right** on
laptops, and across the **lower half** on phones. Generate two images in the same style as the rest of the
invitation art (soft pastel sunrise, ivory marble, lavender and champa flowers, touches of gold).

Save them as `assets/vratham-landscape.jpg` and `assets/vratham-portrait.jpg` and send them to me, and I'll
wire them in. They go in `content.js` → `media.vrathamBg`, and I'll set the page's edge colours to match.

**Negative prompt (both):**
```text
people, faces, hands, deity idols, statues, text, letters, logo, watermark, frame, border, cartoon, flat illustration, harsh shadows, oversaturated, neon, clutter, modern objects, plastic, low resolution
```

---

## LANDSCAPE · 16:9 · 1920×1080 or larger → `assets/vratham-landscape.jpg`
```text
Horizontal 16:9 frame. A serene sunrise pooja setting for a Satyanarayana Vratham inside an open ivory-white marble pavilion beside a calm sea. On the LEFT half of the frame: a low carved wooden peetham draped in pale gold silk, a polished brass kalasham crowned with fresh mango leaves and a coconut, small brass diya lamps glowing softly, a brass plate of flowers, fruits and betel leaves, slender banana stems tied to the carved marble pillars, garlands of marigold, jasmine and soft lavender flowers, and a delicate rangoli of petals on the marble floor. The RIGHT 40% of the frame stays calm and uncluttered: the pavilion opens onto a soft, misty sea and a glowing pastel sunrise sky in peach, rose and lavender, with a few champa (frangipani) blossoms and petals drifting. Dreamy, luxurious, photorealistic with a soft painterly glow, warm golden light, gentle haze, pastel lavender-peach palette with ivory and gold accents, high detail, elegant Indian wedding invitation art, no people.
```

## PORTRAIT · 9:16 · 1080×1920 or larger → `assets/vratham-portrait.jpg`
```text
Vertical 9:16 frame. A serene sunrise pooja setting for a Satyanarayana Vratham inside an open ivory-white marble pavilion beside a calm sea. In the UPPER HALF of the frame: two carved marble pillars with slender banana stems and garlands of marigold, jasmine and soft lavender flowers, framing a low carved wooden peetham draped in pale gold silk, a polished brass kalasham crowned with fresh mango leaves and a coconut, small brass diya lamps glowing softly, and a glimpse of misty sea under a glowing pastel sunrise sky in peach, rose and lavender. The LOWER HALF stays soft and uncluttered: smooth ivory marble floor with a delicate rangoli of petals and a few scattered champa (frangipani) blossoms, gently out of focus. Dreamy, luxurious, photorealistic with a soft painterly glow, warm golden light, gentle haze, pastel lavender-peach palette with ivory and gold accents, high detail, elegant Indian wedding invitation art, no people.
```

Tip: attach the existing `assets/mandap-landscape.jpg` (or `mandap-portrait.jpg`) as a style reference so the
lighting and palette match the Wedding page.
