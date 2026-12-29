// Renders SVG files to PNG with Chromium (sharp, exact), for tools/make_diary_textures.py.
// Usage: node tools/rasterize.js in.svg out.png width height [in2.svg out2.png width height ...]
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const args = process.argv.slice(2);
  const b = await chromium.launch();
  for (let i = 0; i + 3 < args.length; i += 4) {
    const [src, out, w, h] = [args[i], args[i + 1], +args[i + 2], +args[i + 3]];
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const svg = fs.readFileSync(src, 'utf8');
    await p.setContent(`<!doctype html><html><body style="margin:0;background:transparent">${svg}</body></html>`);
    await p.screenshot({ path: out, omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
    await p.close();
  }
  await b.close();
})();
