/* The opening: a maroon leather diary on an old wooden table. Its gold ring and the couple's monogram trace
   themselves onto the cover; a tap starts the music and opens the cover; the first page is the landing, written
   in ink; the camera settles straight above it and the page becomes the website.
   Drawn live with three.js. main.js decides whether it runs (window.inviteGate.wantDiary) and falls back to the
   wax seal if anything here fails. Textures: tools/make_diary_textures.py. */
import * as THREE from './vendor/three.module.min.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

const gate = window.inviteGate;
if (gate && gate.wantDiary) start().catch((e) => { console.warn('diary:', e); gate.useSeal(); });

async function start() {
  const G = window.gsap;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = document.getElementById('diaryStage'), canvas = document.getElementById('diary');
  const tapBtn = document.getElementById('diaryTap');

  // ---------- Renderer ----------
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { gate.useSeal(); return; }
  let pr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(pr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const size = () => [canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight];
  // phones: the canvas runs on (--ov) above and below the visible page, under the status bar and Safari's toolbar,
  // which iOS draws the page behind. The shot is framed on the middle (the screen); the strips continue it.
  const core = () => { const [w, h] = size(), o = Math.min(parseFloat(getComputedStyle(stage).getPropertyValue('--ov')) || 0, h / 4); return [w, h - 2 * o, o]; };
  renderer.setSize(...size(), false);

  // ---------- Assets ----------
  const D = 'assets/diary/';
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const loader = new THREE.TextureLoader();
  const tex = (url, srgb, wrap) => new Promise((res, rej) => loader.load(url, (t) => {
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = Math.min(8, maxAniso); res(t);
  }, undefined, rej));
  const img = (url) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
  const [plateT, leatherC, leatherN, leatherR, foilT, endT, leafT, contactT, paperImg, monoImg, detailT] = await Promise.all([
    tex(D + 'plate.webp', true), tex(D + 'leather_c.webp', true, true), tex(D + 'leather_n.webp', false, true), tex(D + 'leather_r.webp', false, true),
    tex(D + 'cover_foil.webp'), tex(D + 'endpaper.webp', true, true), tex(D + 'leafshadow.webp', false, true),
    tex(D + 'contact.webp'), img('assets/paint/paper.jpg'), img('assets/monogram.svg'), tex(D + 'cover_detail.webp')
  ]);
  if (gate.dead) return;                                     // main.js already fell back to the seal

  // ---------- Scene ----------
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a0e0a);
  // what the gold and the leather reflect: a dim, warm room with one bright window to the upper left
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new THREE.Scene();
  room.add(new THREE.Mesh(new THREE.BoxGeometry(80, 40, 80), new THREE.MeshBasicMaterial({ color: 0x24160f, side: THREE.BackSide })));
  const panel = (w, h, c, k, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
  panel(26, 16, 0xfff0dc, 7.5, -30, 16, -22);        // the window
  panel(18, 9, 0xffe2c2, 1.3, 30, 8, 22);            // light bouncing off a wall
  panel(40, 40, 0x5a3a26, 0.6, 0, 19.5, 0);          // the ceiling, faintly warm
  scene.environment = pmrem.fromScene(room, 0.02).texture;
  scene.environmentIntensity = 0.9;
  const camera = new THREE.PerspectiveCamera(36, 1, 1, 400);

  // the table: the photograph, lit by the same light as the diary so their shadows agree
  // the photograph is 35 units wide; its far end runs on past the photo's top edge (see tools/make_diary_textures.py),
  // so the near edge stays where the photo's own bottom edge was and the props keep their places
  const PLATE_W = 35, PLATE_H = 35 * plateT.image.height / plateT.image.width, NEAR = 4.4 + 35 / 0.5625 / 2;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(PLATE_W, PLATE_H), new THREE.MeshLambertMaterial({ map: plateT }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(-2.45, 0, NEAR - PLATE_H / 2); ground.receiveShadow = true;
  scene.add(ground);

  // morning sun from the upper left, through leaves (a light cookie), and soft skylight
  const sun = new THREE.SpotLight(0xffe2bd, 4.4, 0, 0.5, 0.65, 0);
  sun.position.set(-30, 66, -24); sun.target.position.set(0, 0, 2);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.04;
  sun.shadow.camera.near = 40; sun.shadow.camera.far = 140;
  sun.map = leafT;
  scene.add(sun, sun.target);
  const sky = new THREE.HemisphereLight(0xffeedd, 0x2e1a10, 0.5);
  scene.add(sky);

  // ---------- The diary ----------
  const CW = 15.2, CH = 21.3, CT = 0.44;                     // cover boards, padded
  const PW = 14.8, PH = 20.7, PT = 1.5;                      // the page block
  const book = new THREE.Group(); book.rotation.y = -0.12; scene.add(book);
  const leather = (rx, ry) => {
    const m = new THREE.MeshPhysicalMaterial({ map: leatherC, normalMap: leatherN, roughnessMap: leatherR, roughness: 1, metalness: 0,
      normalScale: new THREE.Vector2(0.6, 0.6), clearcoat: 0.32, clearcoatRoughness: 0.3, sheen: 0.25, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xb35a5a) });
    return m;
  };
  leatherC.repeat.set(2.6, 3.65); leatherN.repeat.set(2.6, 3.65); leatherR.repeat.set(2.6, 3.65);
  const plainLeather = leather();
  // the cover's outer face: leather, with the gold foil laid where (and when) cover_foil.webp says
  const coverMat = leather();
  const foilU = { uFoil: { value: foilT }, uDetail: { value: detailT }, uProg: { value: reduce ? 1.2 : 0 }, uGlow: { value: 2.4 }, uGold: { value: new THREE.Color(1.0, 0.77, 0.40) }, uThread: { value: new THREE.Color(0.62, 0.45, 0.22) } };
  coverMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, foilU);
    sh.vertexShader = 'varying vec2 vFoilUv;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vFoilUv = uv;');
    sh.fragmentShader = `uniform sampler2D uFoil; uniform sampler2D uDetail; uniform float uProg; uniform float uGlow; uniform vec3 uGold; uniform vec3 uThread;
      varying vec2 vFoilUv; float fVis; float fBlind; float fMask; float fT; float fStitch; float fWear;
      float coverH(vec2 uv) { vec3 d = texture2D(uDetail, uv).rgb; return -1.0 * d.b + 0.55 * d.r; }    // pressed foil, raised thread
      vec3 coverBump(vec3 surf_pos, vec3 surf_norm, float faceDirection) {
        vec2 dx = dFdx(vFoilUv), dy = dFdy(vFoilUv); float h0 = coverH(vFoilUv);
        vec2 dH = 0.9 * vec2(coverH(vFoilUv + dx) - h0, coverH(vFoilUv + dy) - h0);
        vec3 sx = normalize(dFdx(surf_pos)), sy = normalize(dFdy(surf_pos));
        vec3 r1 = cross(sy, surf_norm), r2 = cross(surf_norm, sx); float det = dot(sx, r1) * faceDirection;
        return normalize(abs(det) * surf_norm - sign(det) * (dH.x * r1 + dH.y * r2));
      }\n` + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 fo = texture2D(uFoil, vFoilUv).rgb; fMask = fo.r; fT = fo.g;
        fVis = fMask * (1.0 - smoothstep(uProg - 0.012, uProg, fT));
        fBlind = fMask * (1.0 - fVis);
        vec3 dt = texture2D(uDetail, vFoilUv).rgb; fStitch = dt.r; fWear = dt.g;
        float macro = textureLod(roughnessMap, vFoilUv * vec2(1.3, 1.8) + vec2(0.37, 0.11), 6.5).g;   // the hide's own tone, broad and gentle
        diffuseColor.rgb *= 0.90 + 0.22 * macro;
        diffuseColor.rgb *= (1.0 - 0.10 * fBlind) * (1.0 - 0.30 * fWear);
        diffuseColor.rgb = mix(diffuseColor.rgb, uThread, fStitch * 0.92);
        diffuseColor.rgb = mix(diffuseColor.rgb, uGold, fVis);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.40, fBlind * 0.7) - 0.14 * fWear;
        roughnessFactor = mix(roughnessFactor, 0.6, fStitch);
        roughnessFactor = mix(roughnessFactor, 0.24, fVis);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor, 1.0, fVis);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(mix(normal, nonPerturbedNormal, max(fVis * 0.85, fStitch * 0.7)));
        normal = coverBump(-vViewPosition, normal, faceDirection);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.indirectSpecular *= 1.0 + 1.8 * fVis;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float band = fMask * smoothstep(uProg - 0.05, uProg - 0.003, fT) * (1.0 - smoothstep(uProg - 0.003, uProg + 0.008, fT));
        totalEmissiveRadiance += vec3(1.0, 0.80, 0.52) * band * uGlow;`);
  };
  endT.repeat.set(3, 4.2);
  const endMat = new THREE.MeshStandardMaterial({ map: endT, roughness: 0.82, metalness: 0 });
  const coverGeo = new RoundedBoxGeometry(CW, CT, CH, 3, 0.2);
  const backBoard = new THREE.Mesh(coverGeo, plainLeather);
  backBoard.position.set(0, CT / 2, 0); backBoard.castShadow = backBoard.receiveShadow = true; book.add(backBoard);
  // page edges: a hundred and fifty leaves seen edge-on
  const ec = document.createElement('canvas'); ec.width = 8; ec.height = 512;
  const ex = ec.getContext('2d'); ex.fillStyle = '#efe6d6'; ex.fillRect(0, 0, 8, 512);
  for (let y = 0; y < 512; y += 3.3) { ex.fillStyle = `rgba(120,100,80,${0.10 + Math.random() * 0.14})`; ex.fillRect(0, y, 8, 1); }
  const edgeT = new THREE.CanvasTexture(ec); edgeT.colorSpace = THREE.SRGBColorSpace; edgeT.wrapS = THREE.RepeatWrapping;
  const edgeMat = new THREE.MeshStandardMaterial({ map: edgeT, color: 0xe2b860, metalness: 0.85, roughness: 0.36 });   // gilt page edges
  // the first page: the landing, laid out from the page itself, written in ink when the cover opens
  const page = buildPage();
  const pageU = { uBg: { value: page.bg }, uInk: { value: page.ink }, uInkT: { value: page.time }, uInkP: { value: 0 }, uFlat: { value: 0 } };
  const pageMat = new THREE.MeshStandardMaterial({ map: page.bg, roughness: 0.92, metalness: 0 });
  pageMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, pageU);
    sh.fragmentShader = 'uniform sampler2D uInk; uniform sampler2D uInkT; uniform float uInkP; uniform float uFlat; vec3 pageFlat;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec4 ink = texture2D(uInk, vMapUv);
        float it = texture2D(uInkT, vMapUv).r;
        float iv = ink.a * (1.0 - smoothstep(uInkP - 0.035, uInkP, it));
        diffuseColor.rgb = mix(diffuseColor.rgb, ink.rgb, iv);
        pageFlat = diffuseColor.rgb;`)
      .replace('#include <colorspace_fragment>', `#include <colorspace_fragment>
        gl_FragColor.rgb = mix(gl_FragColor.rgb, sRGBTransferOETF(vec4(pageFlat, 1.0)).rgb, uFlat);`);
  };
  const block = new THREE.Mesh(new THREE.BoxGeometry(PW, PT, PH), [edgeMat, edgeMat, pageMat, edgeMat, edgeMat, edgeMat]);
  const pageCx = -CW / 2 + 0.06 + PW / 2;
  block.position.set(pageCx, CT + PT / 2, 0); block.castShadow = block.receiveShadow = true; book.add(block);
  // a satin ribbon bookmark, trailing out from the foot of the pages onto the table
  const rib = new THREE.PlaneGeometry(0.62, 6.2, 1, 40);
  { const p = rib.attributes.position; for (let i = 0; i < p.count; i++) {
      const s = (p.getY(i) + 3.1) / 6.2, x = p.getX(i);                     // s: 0 inside the pages .. 1 at its end
      const y = (CT + PT * 0.55) * (1 - THREE.MathUtils.smoothstep(s, 0.08, 0.42)) + 0.04 + Math.sin(s * 9) * 0.015;
      p.setXYZ(i, x + Math.sin(s * 3.2) * 0.45, y, PH / 2 - 0.6 + s * 6.2); } rib.computeVertexNormals(); }
  const ribbon = new THREE.Mesh(rib, new THREE.MeshPhysicalMaterial({ color: 0xb8893e, roughness: 0.42, metalness: 0.15, sheen: 1, sheenColor: new THREE.Color(0xffdca0), sheenRoughness: 0.35, side: THREE.DoubleSide }));
  ribbon.position.x = pageCx + 3.6; ribbon.castShadow = ribbon.receiveShadow = true; book.add(ribbon);
  // the spine, rounded
  const sr = (2 * CT + PT) / 2;
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(sr, sr, CH, 28), plainLeather);
  spine.rotation.x = Math.PI / 2; spine.scale.set(0.55, 1, 1); spine.position.set(-CW / 2 - 0.05, sr, 0); spine.castShadow = true; book.add(spine);   // slim, so it stays out of the page's frame
  // the front cover, hinged at the spine
  const hinge = new THREE.Group(); hinge.position.set(-CW / 2, CT + PT, 0); book.add(hinge);
  const cover = new THREE.Mesh(coverGeo, [plainLeather, plainLeather, coverMat, endMat, plainLeather, plainLeather]);
  cover.position.set(CW / 2, CT / 2, 0); cover.castShadow = cover.receiveShadow = true; hinge.add(cover);
  // a point of light that rides the ring as it is traced
  const gc = document.createElement('canvas'); gc.width = gc.height = 128;
  const gx = gc.getContext('2d'); const gg = gx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gg.addColorStop(0, 'rgba(255,248,230,1)'); gg.addColorStop(0.18, 'rgba(255,220,160,.55)'); gg.addColorStop(1, 'rgba(255,200,120,0)');
  gx.fillStyle = gg; gx.fillRect(0, 0, 128, 128);
  const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gc), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
  glint.scale.set(1.0, 1.0, 1); cover.add(glint);
  const ringAt = (a) => {   // a point on the ring, in the cover's own space (a: 0..1 clockwise from the top)
    const cx = (640 / 1280 - 0.5) * CW, cz = (812 / 1792 - 0.5) * CH, r = 300 / 1280 * CW;
    return new THREE.Vector3(cx + Math.sin(a * Math.PI * 2) * r, CT / 2 + 0.05, cz - Math.cos(a * Math.PI * 2) * r);
  };

  // the soft shadow right under the book
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(CW * 1.32, CH * 1.22), new THREE.MeshBasicMaterial({ map: contactT, transparent: true, opacity: 0.75, depthWrite: false }));
  contact.rotation.x = -Math.PI / 2; contact.position.y = 0.02; book.add(contact);

  // ---------- Camera ----------
  const tmpM = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
  const pose = (eye, target, upv) => { tmpM.lookAt(eye, target, upv); return { p: eye.clone(), q: new THREE.Quaternion().setFromRotationMatrix(tmpM) }; };
  const vfov = () => (camera.aspect < 1 ? 36 : 28);
  function obliquePose(back = 1, elev = 60) {        // the diary seen from above at an angle, filling most of the width
    const hf = Math.atan(Math.tan(THREE.MathUtils.degToRad(vfov() / 2)) * camera.aspect);
    const fill = camera.aspect < 1 ? 0.70 : 0.40;
    const dist = CW / (2 * fill * Math.tan(hf)) * back;
    const e = THREE.MathUtils.degToRad(elev), az = THREE.MathUtils.degToRad(5);
    const target = new THREE.Vector3(-0.4, 1.2, 1.2);
    const eye = new THREE.Vector3(target.x + Math.sin(az) * Math.cos(e) * dist, target.y + Math.sin(e) * dist, target.z + Math.cos(az) * Math.cos(e) * dist);
    return pose(eye, target, up);
  }
  function pagePose() {                               // straight above the first page, the page's height filling the whole canvas
    const topY = CT + PT, [, ch] = core(), [, fh] = size();
    const target = book.localToWorld(new THREE.Vector3(pageCx, topY, 0));
    const h = (PH / 2) / (Math.tan(THREE.MathUtils.degToRad(vfov() / 2)) * fh / ch);
    const eye = target.clone().add(new THREE.Vector3(0, h, 0));
    const head = new THREE.Vector3(0, 0, -1).applyQuaternion(book.quaternion);
    return pose(eye, target, head);
  }
  const setCam = (P) => { camera.position.copy(P.p); camera.quaternion.copy(P.q); };
  function fit() {
    const [w, h] = size(), [, ch, o] = core(); renderer.setSize(w, h, false);
    camera.aspect = w / ch; camera.fov = vfov();              // the shot, framed on the screen...
    if (o > 0) camera.setViewOffset(w, ch, 0, -o, w, h); else camera.clearViewOffset();   // ...and continued into the strips
    camera.updateProjectionMatrix();
  }
  fit();
  let base = obliquePose(), state = 'arrive', t0 = performance.now(), drive = null;
  setCam(reduce ? base : obliquePose(1.14, 66));

  // ---------- The loop ----------
  // everything that moves follows GSAP's clock, so motion is steady (and a paused clock freezes it exactly)
  const clock = () => G.globalTimeline.time();
  const testing = /[?&]diarytest\b/.test(location.search);
  let running = true, idleT0 = 0, probe = [], probed = null, lastNow = performance.now();
  const probeDone = new Promise((r) => { probed = r; });
  function loop(now) {
    if (!running) return;
    const t = clock();
    if (probe) {                                      // behind the veil: how fast does this phone draw the scene?
      probe.push(now - lastNow);
      if (probe.length === 28) {
        const ms = probe.slice(8).sort((a, b) => a - b)[10];
        if (ms > 30 && pr > 1 && !testing) { pr = Math.max(1, pr * (ms > 45 ? 0.6 : 0.75)); renderer.setPixelRatio(pr); fit(); }
        probe = null; probed();
      }
    }
    lastNow = now;
    // the light drifts a little, as if a branch moves outside the window: the leaf shadows wander over the diary
    sun.position.x = -30 + Math.sin(t * 0.21) * 2.2; sun.position.z = -24 + Math.cos(t * 0.17) * 1.6;
    if (state === 'idle' && !reduce) {               // a slow breath in the camera, easing in from stillness
      const u = t - idleT0, k = Math.min(1, u / 2.5), w = k * k * (3 - 2 * k);
      camera.position.set(base.p.x + Math.sin(u * 0.4) * 0.35 * w, base.p.y + Math.sin(u * 0.31) * 0.25 * w, base.p.z);
    }
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  addEventListener('resize', () => { fit(); if (state === 'idle' || state === 'arrive') { base = obliquePose(); if (state === 'idle') setCam(base); } });

  // first frames drawn (and the quality settled): the gate's colours follow the top of the picture (no line under the island)
  await Promise.race([probeDone, new Promise((r) => setTimeout(r, 2500))]);
  if (probe) { probe = null; if (!testing) { pr = 1; renderer.setPixelRatio(pr); fit(); } }
  try {
    const gl = renderer.getContext(); const px = new Uint8Array(4);
    renderer.render(scene, camera); gl.readPixels(Math.floor(gl.drawingBufferWidth / 2), gl.drawingBufferHeight - 3, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gate.setTheme(`#${[px[0], px[1], px[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`);
  } catch (e) { /* keep the default */ }
  gate.ready();
  // (?diarytest: the arrival waits to be started, so a review can step through it frame by frame)
  if (testing) window.__diary = { go: arrive, state: () => state, snap: () => { renderer.render(scene, camera); return canvas.toDataURL('image/jpeg', 0.9); } };
  else arrive();

  // ---------- Arrival: the camera settles; the gold traces itself ----------
  function arrive() {
  if (reduce) { state = 'idle'; showTap(); }
  else {
    const from = obliquePose(1.14, 66), to = base;
    const camT = { k: 0 };
    const tl = G.timeline(); window.__diary = Object.assign(window.__diary || {}, { arrive: tl, state: () => state });
    tl.to(camT, { k: 1, duration: 4.6, ease: 'power2.out', onUpdate: () => { camera.position.lerpVectors(from.p, to.p, camT.k); camera.quaternion.slerpQuaternions(from.q, to.q, camT.k); } }, 0)
      .to(foilU.uProg, { value: 0.29, duration: 1.5, ease: 'sine.inOut', onUpdate: () => {
        const a = (foilU.uProg.value - 0.02) / 0.27;
        glint.material.opacity = a > 0 && a < 1 ? 0.7 * Math.sin(Math.PI * a) ** 0.35 : 0; if (a > 0 && a < 1) glint.position.copy(ringAt(a));
      } }, 0.7)
      .to(glint.material, { opacity: 0, duration: 0.3 }, 2.2)
      .to(foilU.uProg, { value: 0.71, duration: 1.4, ease: 'power1.inOut' }, 2.2)
      .to(foilU.uProg, { value: 1.04, duration: 1.0, ease: 'power1.inOut' }, 3.4)
      .to(foilU.uGlow, { value: 0, duration: 0.6 }, 4.3)
      .to(scene.environmentRotation, { y: 0.55, duration: 3.0, ease: 'sine.inOut' }, 3.4)   // the room's light drifts: the laid gold catches it
      .add(() => { state = 'idle'; idleT0 = clock(); base = obliquePose(); showTap(); }, 4.7);
  }
  }
  function showTap() { tapBtn.hidden = false; requestAnimationFrame(() => tapBtn.classList.add('show')); stage.addEventListener('click', open); }   // a tap anywhere opens it

  // ---------- The tap: the cover opens, the page is written, the camera settles above it ----------
  async function open() {
    if (state !== 'idle') return;
    state = 'open';
    gate.begin();
    // the prompt fades from wherever its breath is (a CSS transition would not start from a running animation: it would vanish)
    const op = getComputedStyle(tapBtn).opacity;
    tapBtn.style.transition = 'none'; tapBtn.style.animation = 'none'; tapBtn.style.opacity = op;
    G.to(tapBtn, { opacity: 0, y: -6, duration: 0.7, ease: 'sine.out', onComplete: () => { tapBtn.hidden = true; } });
    try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 400))]); } catch (e) { /* draw with what we have */ }
    const fresh = buildPage();                       // the landing's words exactly where the landing has them now
    pageMat.map.dispose(); pageU.uInk.value.dispose(); pageU.uInkT.value.dispose();
    pageMat.map = fresh.bg; pageU.uInk.value = fresh.ink; pageU.uInkT.value = fresh.time;
    if (reduce) { pageU.uInkP.value = 1.1; pageU.uFlat.value = 1; setCam(pagePose()); hinge.rotation.z = Math.PI * 0.99; return handoff(0.2); }
    const start = { p: camera.position.clone(), q: camera.quaternion.clone() }, end = pagePose();
    const k = { v: 0 };
    const tl = G.timeline(); window.__diary = Object.assign(window.__diary || {}, { open: tl });
    tl.to(hinge.rotation, { z: 0.05, duration: 0.35, ease: 'power2.out' }, 0)
      .to(hinge.rotation, { z: Math.PI * 0.985, duration: 1.9, ease: 'power2.inOut' }, 0.35)
      .to(k, { v: 1, duration: 2.7, ease: 'power2.inOut', onUpdate: () => { camera.position.lerpVectors(start.p, end.p, k.v); camera.quaternion.slerpQuaternions(start.q, end.q, k.v); } }, 0.75)
      .to(pageU.uInkP, { value: 1.06, duration: 2.1, ease: 'none' }, 1.45)
      .to('.diary-vignette, .diary-grain', { opacity: 0, duration: 0.7, ease: 'sine.inOut' }, 2.9)   // the page, clean, as the website shows it
      .to(pageU.uFlat, { value: 1, duration: 1.4, ease: 'sine.inOut' }, 2.3)   // the lamp-lit paper eases into the website's own colour as the camera settles
      .add(() => handoff(0), 3.8);
  }
  function handoff(delay) {
    state = 'handoff';
    gate.reveal({ wordsShown: true });               // the landing, beneath: its words exactly where the page has them
    G.to(stage.parentElement, { opacity: 0, duration: 0.4, delay, ease: 'sine.inOut', onComplete: () => {
      running = false; gate.done();
      renderer.dispose(); pmrem.dispose();
    } });
  }

  // ---------- The first page: the landing's own words, where the landing shows them ----------
  function buildPage() {
    const [vw, vh, o] = core(), fh = vh + 2 * o;             // the page fills the whole canvas: the screen, and the strips under the bars
    const TH = Math.min(2048, Math.round(fh * Math.min(window.devicePixelRatio || 1, 2.6))), TW = Math.round(TH * PW / PH);
    const s = TH / fh;                                         // canvas pixels per CSS pixel, when the page fills the canvas
    const X = (x) => TW / 2 + (x - vw / 2) * s, Y = (y) => (y + o) * s;
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
    // the paper and the landing's morning haze, exactly as the page draws them
    const [bgC, bg] = mk(TW, TH);
    bg.fillStyle = '#F8F3E9'; bg.fillRect(0, 0, TW, TH);
    const walk = document.getElementById('walk').getBoundingClientRect();
    const pat = bg.createPattern(paperImg, 'repeat');
    if (pat.setTransform) pat.setTransform(new DOMMatrix([s, 0, 0, s, X(walk.left), Y(walk.top)]));
    bg.fillStyle = pat; bg.fillRect(0, 0, TW, TH);
    const skyEl = document.querySelector('.hero .sky');
    if (skyEl) {
      const r = skyEl.getBoundingClientRect();
      const lg = bg.createLinearGradient(0, Y(r.top), 0, Y(r.top + r.height));
      lg.addColorStop(0, '#E6DCD2'); lg.addColorStop(0.28, '#ECE5DE'); lg.addColorStop(0.48, '#F0ECE9'); lg.addColorStop(0.72, 'rgba(240,236,233,0)');
      bg.fillStyle = lg; bg.fillRect(0, 0, TW, TH);
      bg.save(); bg.translate(X(r.left + r.width / 2), Y(r.top + r.height * 0.08)); bg.scale(0.70 * r.width * s, 0.45 * r.height * s);
      const rg = bg.createRadialGradient(0, 0, 0, 0, 0, 1); rg.addColorStop(0, 'rgba(255,236,214,.7)'); rg.addColorStop(0.7, 'rgba(255,236,214,0)');
      bg.fillStyle = rg; bg.fillRect(-2, -2, 4, 4); bg.restore();
    }
    // the words, letter by letter where the landing places them, and when each is written
    const [inkC, ink] = mk(TW, TH), [tC, tm] = mk(Math.round(TW / 4), Math.round(TH / 4));
    tm.fillStyle = '#fff'; tm.fillRect(0, 0, tC.width, tC.height);
    const when = (el, a, b) => {                              // this element is written from a to b, left to right
      const r = el.getBoundingClientRect(); if (!r.width) return;
      const g = tm.createLinearGradient(X(r.left) / 4, 0, X(r.right) / 4, 0);
      const v = (t) => `rgb(${Math.round(t * 255)},${Math.round(t * 255)},${Math.round(t * 255)})`;
      g.addColorStop(0, v(a)); g.addColorStop(1, v(b)); tm.fillStyle = g;
      tm.fillRect(X(r.left) / 4 - 3, Y(r.top) / 4 - 3, (r.width * s) / 4 + 6, (r.height * s) / 4 + 6);
    };
    const letters = (el) => {
      const cs = getComputedStyle(el), up = cs.textTransform === 'uppercase';
      ink.font = `${cs.fontStyle} ${cs.fontWeight} ${parseFloat(cs.fontSize) * s}px ${cs.fontFamily}`;
      ink.fillStyle = cs.color; ink.textBaseline = 'alphabetic';
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const range = document.createRange();
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const pcs = getComputedStyle(n.parentElement);
        ink.font = `${pcs.fontStyle} ${pcs.fontWeight} ${parseFloat(pcs.fontSize) * s}px ${pcs.fontFamily}`; ink.fillStyle = pcs.color;
        const upper = up || pcs.textTransform === 'uppercase' || getComputedStyle(n.parentElement.parentElement).textTransform === 'uppercase';
        for (let i = 0; i < n.length; i++) {
          range.setStart(n, i); range.setEnd(n, i + 1);
          const r = range.getBoundingClientRect(); const ch = n.data[i]; if (!r.width || !ch.trim()) continue;
          const c = upper ? ch.toUpperCase() : ch, m = ink.measureText(c);
          ink.fillText(c, X(r.left), Y(r.top) + (m.fontBoundingBoxAscent || parseFloat(pcs.fontSize) * s * 0.8));
        }
      }
    };
    const words = document.querySelector('.hero-words');
    const monoEl = words.querySelector('.mono'), orn = words.querySelector('.orn');
    if (monoEl) {                                              // the gold monogram, its gradient laid through the mark
      const r = monoEl.getBoundingClientRect(), w = Math.round(r.width * s), h = Math.round(r.height * s);
      const [mc, mx] = mk(w, h);
      const lg = mx.createLinearGradient(0, h, w, 0);
      [['#8C5E1F', 0], ['#C9973F', 0.3], ['#FBE6A8', 0.46], ['#D9AE58', 0.54], ['#A8752A', 0.72], ['#7A4F18', 1]].forEach(([c, o]) => lg.addColorStop(o, c));
      mx.fillStyle = lg; mx.fillRect(0, 0, w, h); mx.globalCompositeOperation = 'destination-in';
      const k = Math.min(w / 1270, h / 1210); mx.drawImage(monoImg, (w - 1270 * k) / 2, (h - 1210 * k) / 2, 1270 * k, 1210 * k);
      ink.drawImage(mc, X(r.left), Y(r.top)); when(monoEl, 0.0, 0.16);
    }
    if (orn) {
      [...orn.children].forEach((c) => {
        const r = c.getBoundingClientRect(), cs = getComputedStyle(c); if (!r.width) return;
        ink.fillStyle = cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' ? cs.backgroundColor : '#B8862F';
        if (c.tagName === 'B') { ink.save(); ink.translate(X(r.left + r.width / 2), Y(r.top + r.height / 2)); ink.rotate(Math.PI / 4); ink.fillRect(-r.width * s / 2.8, -r.width * s / 2.8, r.width * s / 1.4, r.width * s / 1.4); ink.restore(); }
        else ink.fillRect(X(r.left), Y(r.top), r.width * s, Math.max(1, r.height * s));
      });
      when(orn, 0.10, 0.22);
    }
    const order = [['.dear', 0.18, 0.42], ['.inv', 0.36, 0.52], ['.nm[data-f="groom"]', 0.48, 0.66], ['.amp', 0.63, 0.70], ['.nm[data-f="bride"]', 0.68, 0.86], ['.date', 0.84, 1.0]];
    order.forEach(([sel, a, b]) => {
      const el = words.querySelector(sel); if (!el) return;
      letters(el); when(el, a, b);
      if (sel === '.date') {                                   // its fine gold rules above and below
        const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
        ink.fillStyle = cs.borderTopColor; ink.fillRect(X(r.left), Y(r.top), r.width * s, Math.max(1, parseFloat(cs.borderTopWidth) * s));
        ink.fillRect(X(r.left), Y(r.bottom) - Math.max(1, parseFloat(cs.borderBottomWidth) * s), r.width * s, Math.max(1, parseFloat(cs.borderBottomWidth) * s));
      }
    });
    const T = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, maxAniso); return t; };
    return { bg: T(bgC, true), ink: T(inkC, true), time: T(tC, false) };
  }
}
