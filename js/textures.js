import * as THREE from '../vendor/three.module.min.js';

// V8 Heirloom Storybook Miniature-Diorama PBR Texture & Normal-Map Library
// Crafted for Tiny Glade × Painterly 3D × Luminous Layered Environments:
// - Illustrated cratered Winter Moon
// - Brushed boreal spruce-needle conifer albedo + normal
// - Tactile shearling fur & painterly dappled reindeer coat albedo + normal
// - Embossed Baroque gold-leaf sleigh filigree + diamond-tufted emerald velvet
// - Heirloom Victorian striped crimson-ivory-gold hot-air balloon canvas
// - Organic weathered European fan-cobblestones (zero flat brick rows!)
// - Deep candlelit hearth windows, contact AO discs & musical-note VFX sprites

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTexture(canvas, { repeatX = 1, repeatY = 1, srgb = true, clamp = false } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function heightToNormalCanvas(heightCanvas, strength = 2.4) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const src = heightCanvas.getContext('2d').getImageData(0, 0, w, h).data;

  const outCanvas = makeCanvas(w, h);
  const outCtx = outCanvas.getContext('2d');
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x, y) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1.0 / Math.hypot(dx, dy, dz);

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  return outCanvas;
}

// ---------------------------------------------------------------------------
// 1. Velvety Painterly Snow (Warm Porcelain Highlights + Soft Lavender-Blue Drifts)
// ---------------------------------------------------------------------------
function createSnowTextures() {
  const size = 256;
  const colC = makeCanvas(size, size);
  const hC = makeCanvas(size, size);
  const rC = makeCanvas(size, size);
  const cCtx = colC.getContext('2d');
  const hCtx = hC.getContext('2d');
  const rCtx = rC.getContext('2d');
  const rand = mulberry32(107);

  cCtx.fillStyle = '#e2e8f6';
  cCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d6d6d6';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 95; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 32 + rand() * 82;
    const ry = 16 + rand() * 34;
    const bright = rand() > 0.44;
    cCtx.save();
    cCtx.scale(1, ry / rx);
    const g = cCtx.createRadialGradient(x, y * (rx / ry), 2, x, y * (rx / ry), rx);
    g.addColorStop(0, bright ? 'rgba(255, 251, 244, 0.48)' : 'rgba(148, 166, 212, 0.30)');
    g.addColorStop(1, 'rgba(224, 232, 246, 0)');
    cCtx.fillStyle = g;
    cCtx.beginPath();
    cCtx.arc(x, y * (rx / ry), rx, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.restore();

    hCtx.save();
    hCtx.scale(1, ry / rx);
    const hg = hCtx.createRadialGradient(x, y * (rx / ry), 2, x, y * (rx / ry), rx);
    hg.addColorStop(0, bright ? 'rgba(222, 222, 222, 0.46)' : 'rgba(58, 58, 58, 0.38)');
    hg.addColorStop(1, 'rgba(128, 128, 128, 0)');
    hCtx.fillStyle = hg;
    hCtx.beginPath();
    hCtx.arc(x, y * (rx / ry), rx, 0, Math.PI * 2);
    hCtx.fill();
    hCtx.restore();
  }

  for (let i = 0; i < 1200; i++) {
    const x = Math.floor(rand() * size);
    const y = Math.floor(rand() * size);
    const glint = rand() > 0.82;
    cCtx.fillStyle = glint ? 'rgba(255, 253, 245, 0.92)' : 'rgba(164, 182, 222, 0.28)';
    cCtx.fillRect(x, y, glint ? 2 : 1, glint ? 2 : 1);
    if (glint) {
      rCtx.fillStyle = '#242424';
      rCtx.fillRect(x, y, 2, 2);
      hCtx.fillStyle = '#efefef';
      hCtx.fillRect(x, y, 2, 2);
    }
  }

  const nC = heightToNormalCanvas(hC, 1.55);
  return {
    map: finalizeTexture(colC, { repeatX: 20, repeatY: 32, srgb: true }),
    normalMap: finalizeTexture(nC, { repeatX: 20, repeatY: 32, srgb: false }),
    roughnessMap: finalizeTexture(rC, { repeatX: 20, repeatY: 32, srgb: false })
  };
}

// ---------------------------------------------------------------------------
// 2. Organic Handcrafted European River-Cobblestone Lane (ZERO Flat Brick Rows!)
//    Uses organic rounded varied fieldstones + warm weathered sandstone & slate tones
// ---------------------------------------------------------------------------
function createRoadTextures() {
  const size = 512;
  const colC = makeCanvas(size, size);
  const hC = makeCanvas(size, size);
  const maskC = makeCanvas(size, size);
  const cCtx = colC.getContext('2d');
  const hCtx = hC.getContext('2d');
  const mCtx = maskC.getContext('2d');
  const rand = mulberry32(283);

  // Soft snow-frosted mortar crevices between rounded cobblestones
  cCtx.fillStyle = '#4e5972';
  cCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#202020';
  hCtx.fillRect(0, 0, size, size);
  mCtx.fillStyle = '#242424';
  mCtx.fillRect(0, 0, size, size);

  // Warm & cool painterly European granite/sandstone cobbles (Tiny Glade earthy palette!)
  const stonePalette = [
    [116, 114, 122],
    [130, 120, 116],
    [98, 106, 124],
    [138, 124, 114],
    [108, 112, 126],
    [122, 118, 124],
    [94, 102, 116]
  ];

  // Organic jittered hexagonal-offset rounded stone grid (looks hand-laid, never rigid horizontal stripes!)
  const rows = 13;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const baseY = r * rowH;
    const archCurve = (u) => Math.sin(u * Math.PI) * 10; // Classic European fan-cobble arch!
    let x = -22 + (r % 2) * 20;
    while (x < size + 26) {
      const sw = 36 + rand() * 30;
      const sh = rowH - 5 - rand() * 4;
      const u = THREE.MathUtils.clamp((x + sw * 0.5) / size, 0, 1);
      const cx = x + sw * 0.5;
      const cy = baseY + rowH * 0.5 + archCurve(u) + (rand() - 0.5) * 4;
      const rot = (rand() - 0.5) * 0.16 + (u - 0.5) * -0.18;

      const pal = stonePalette[Math.floor(rand() * stonePalette.length)];
      const jitter = Math.floor((rand() - 0.5) * 20);
      const cr = THREE.MathUtils.clamp(pal[0] + jitter, 35, 225);
      const cg = THREE.MathUtils.clamp(pal[1] + jitter, 35, 225);
      const cb = THREE.MathUtils.clamp(pal[2] + jitter, 35, 235);

      const drawCobble = (ctx, fillStyle, inset = 0) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.fillStyle = fillStyle;
        ctx.beginPath();
        ctx.roundRect(-(sw - 7) * 0.5 + inset, -sh * 0.5 + inset, sw - 7 - inset * 2, sh - inset * 2, 11);
        ctx.fill();
        ctx.restore();
      };

      // Tile vertically seamlessly near top/bottom seams
      const offsets = cy > size - 24 ? [0, -size] : cy < 24 ? [0, size] : [0];
      for (const dy of offsets) {
        const oy = cy + dy;
        cCtx.save();
        cCtx.translate(0, dy);
        drawCobble(cCtx, `rgb(${cr}, ${cg}, ${cb})`, 0);
        // Subtle sunlit frost bevel top & warm stone patina
        drawCobble(cCtx, 'rgba(246, 242, 236, 0.16)', 2.5);
        // Subtle mossy/shadowed lower stone rim
        cCtx.translate(cx, cy);
        cCtx.rotate(rot);
        cCtx.fillStyle = 'rgba(22, 26, 44, 0.24)';
        cCtx.fillRect(-(sw - 14) * 0.5, sh * 0.22, sw - 14, sh * 0.22);
        cCtx.restore();

        hCtx.save();
        hCtx.translate(0, dy);
        const hv = 168 + Math.floor(rand() * 58);
        drawCobble(hCtx, `rgb(${hv}, ${hv}, ${hv})`, 1);
        hCtx.restore();

        mCtx.save();
        mCtx.translate(0, dy);
        const refl = rand() > 0.32 ? 175 + Math.floor(rand() * 55) : 95 + Math.floor(rand() * 45);
        drawCobble(mCtx, `rgb(${refl}, ${refl}, ${refl})`, 1);
        mCtx.restore();
        void oy;
      }
      x += sw;
    }
  }

  // Subtle snow-frosted mortar glaze & gentle center sheen
  const sheen = mCtx.createLinearGradient(size * 0.15, 0, size * 0.85, 0);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.40)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  mCtx.fillStyle = sheen;
  mCtx.fillRect(0, 0, size, size);

  const nC = heightToNormalCanvas(hC, 2.7);
  return {
    map: finalizeTexture(colC, { repeatX: 1, repeatY: 26, srgb: true }),
    normalMap: finalizeTexture(nC, { repeatX: 1, repeatY: 26, srgb: false }),
    reflMask: finalizeTexture(maskC, { repeatX: 1, repeatY: 26, srgb: false })
  };
}

// ---------------------------------------------------------------------------
// 3. Hand-Painted Boreal Pine Needle & Conifer Bough Texture (Kills Flat Plastic Trees!)
// ---------------------------------------------------------------------------
function createPineNeedlePack() {
  const size = 256;
  const colC = makeCanvas(size, size);
  const hC = makeCanvas(size, size);
  const ctx = colC.getContext('2d');
  const hCtx = hC.getContext('2d');
  const rand = mulberry32(419);

  // Neutral white-tinted painterly needle base (multiplied cleanly by archetype vertex colors!)
  ctx.fillStyle = '#c8d6d0';
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#686868';
  hCtx.fillRect(0, 0, size, size);

  // Dense radiating brushstroke evergreen needle tufts & frost-tipped sprigs
  for (let i = 0; i < 620; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 10 + rand() * 18;
    const ang = Math.PI * 0.5 + (rand() - 0.5) * 1.15;
    const ex = x + Math.cos(ang) * len;
    const ey = y + Math.sin(ang) * len;

    const shade = rand();
    if (shade > 0.82) {
      // Delicate frost-kissed needle tip
      ctx.strokeStyle = 'rgba(246, 250, 255, 0.65)';
      hCtx.strokeStyle = 'rgba(230, 230, 230, 0.75)';
    } else if (shade > 0.42) {
      ctx.strokeStyle = 'rgba(195, 220, 208, 0.58)';
      hCtx.strokeStyle = 'rgba(175, 175, 175, 0.6)';
    } else {
      ctx.strokeStyle = 'rgba(115, 140, 134, 0.52)';
      hCtx.strokeStyle = 'rgba(72, 72, 72, 0.58)';
    }
    ctx.lineWidth = 2.0 + rand() * 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    hCtx.lineWidth = 2.2;
    hCtx.beginPath();
    hCtx.moveTo(x, y);
    hCtx.lineTo(ex, ey);
    hCtx.stroke();
  }

  const nC = heightToNormalCanvas(hC, 2.2);
  return {
    map: finalizeTexture(colC, { repeatX: 3, repeatY: 2, srgb: true }),
    normalMap: finalizeTexture(nC, { repeatX: 3, repeatY: 2, srgb: false })
  };
}

// ---------------------------------------------------------------------------
// 4. Tactile Winter Shearling Fur + Painterly Reindeer Coat + Tufted Velvet!
// ---------------------------------------------------------------------------
function createShearlingFurPack() {
  const size = 128;
  const colC = makeCanvas(size, size);
  const hC = makeCanvas(size, size);
  const ctx = colC.getContext('2d');
  const hCtx = hC.getContext('2d');
  const rand = mulberry32(512);

  ctx.fillStyle = '#ede6dc';
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#707070';
  hCtx.fillRect(0, 0, size, size);

  // Fluffy plush shearling wool curls
  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 3.5 + rand() * 7;
    const g = ctx.createRadialGradient(x, y, 0.5, x, y, r);
    g.addColorStop(0, 'rgba(255, 252, 246, 0.72)');
    g.addColorStop(1, 'rgba(210, 200, 188, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const hg = hCtx.createRadialGradient(x, y, 0.5, x, y, r);
    hg.addColorStop(0, 'rgba(235, 235, 235, 0.75)');
    hg.addColorStop(1, 'rgba(90, 90, 90, 0)');
    hCtx.fillStyle = hg;
    hCtx.beginPath();
    hCtx.arc(x, y, r, 0, Math.PI * 2);
    hCtx.fill();
  }

  const nC = heightToNormalCanvas(hC, 2.4);
  return {
    map: finalizeTexture(colC, { repeatX: 3, repeatY: 2, srgb: true }),
    normalMap: finalizeTexture(nC, { repeatX: 3, repeatY: 2, srgb: false })
  };
}

function createReindeerFurPack() {
  const size = 128;
  const colC = makeCanvas(size, size);
  const hC = makeCanvas(size, size);
  const ctx = colC.getContext('2d');
  const hCtx = hC.getContext('2d');
  const rand = mulberry32(577);

  // Warm painterly chestnut-to-caramel fur base
  const bg = ctx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, '#965e38');
  bg.addColorStop(0.55, '#7e4d2c');
  bg.addColorStop(1, '#b88d65');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);

  // Fine directional painted winter fur strokes
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 7 + rand() * 12;
    ctx.strokeStyle = rand() > 0.45 ? 'rgba(222, 178, 134, 0.24)' : 'rgba(54, 28, 14, 0.22)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 4, y + len);
    ctx.stroke();

    hCtx.strokeStyle = rand() > 0.5 ? '#c0c0c0' : '#4a4a4a';
    hCtx.lineWidth = 1.6;
    hCtx.beginPath();
    hCtx.moveTo(x, y);
    hCtx.lineTo(x + (rand() - 0.5) * 4, y + len);
    hCtx.stroke();
  }

  // Subtle dappled fawn spots along back
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = 'rgba(242, 214, 178, 0.16)';
    ctx.beginPath();
    ctx.ellipse(rand() * size, 12 + rand() * 52, 4 + rand() * 4, 2.5 + rand() * 2, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const nC = heightToNormalCanvas(hC, 1.8);
  return {
    map: finalizeTexture(colC, { repeatX: 2, repeatY: 2, srgb: true }),
    normalMap: finalizeTexture(nC, { repeatX: 2, repeatY: 2, srgb: false })
  };
}

function createVelvetQuiltPack() {
  const size = 128;
  const colC = makeCanvas(size, size);
  const hC = makeCanvas(size, size);
  const ctx = colC.getContext('2d');
  const hCtx = hC.getContext('2d');

  ctx.fillStyle = '#18503a';
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#c8c8c8';
  hCtx.fillRect(0, 0, size, size);

  const step = 32;
  ctx.strokeStyle = 'rgba(8, 28, 20, 0.65)';
  ctx.lineWidth = 3;
  hCtx.strokeStyle = '#303030';
  hCtx.lineWidth = 4;
  for (let i = -size; i <= size * 2; i += step) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + size, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i + size, 0); ctx.lineTo(i, size); ctx.stroke();
    hCtx.beginPath(); hCtx.moveTo(i, 0); hCtx.lineTo(i + size, size); hCtx.stroke();
    hCtx.beginPath(); hCtx.moveTo(i + size, 0); hCtx.lineTo(i, size); hCtx.stroke();
  }
  // Tiny antique brass tuft buttons at diamond intersections!
  ctx.fillStyle = '#e8c468';
  for (let y = 0; y <= size; y += step) {
    for (let x = 0; x <= size; x += step) {
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const nC = heightToNormalCanvas(hC, 2.2);
  return {
    map: finalizeTexture(colC, { repeatX: 2, repeatY: 2, srgb: true }),
    normalMap: finalizeTexture(nC, { repeatX: 2, repeatY: 2, srgb: false })
  };
}

// ---------------------------------------------------------------------------
// 5. Illustrated Luminous Full Winter Moon (Cratered Silver-Cream Art — NOT a Flat White Disc!)
// ---------------------------------------------------------------------------
function createMoonTexture() {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rand = mulberry32(701);

  const g = ctx.createRadialGradient(112, 108, 12, 128, 128, 126);
  g.addColorStop(0, '#fffbf0');
  g.addColorStop(0.62, '#fae9c8');
  g.addColorStop(0.92, '#dec8a4');
  g.addColorStop(1, '#c8b294');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Soft painterly lunar maria & delicate crater shadows
  for (let i = 0; i < 24; i++) {
    const x = 32 + rand() * 192;
    const y = 32 + rand() * 192;
    const r = 10 + rand() * 34;
    const cg = ctx.createRadialGradient(x, y, 2, x, y, r);
    cg.addColorStop(0, 'rgba(155, 148, 168, 0.24)');
    cg.addColorStop(0.75, 'rgba(175, 166, 184, 0.12)');
    cg.addColorStop(1, 'rgba(175, 166, 184, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
}

// ---------------------------------------------------------------------------
// 6. Heirloom Victorian Striped Crimson, Cream & Gold-Star Balloon Canvas!
// ---------------------------------------------------------------------------
function createBalloonCanvasTexture() {
  const w = 256;
  const h = 128;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  const stripes = 8;
  const sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    const isCrimson = i % 2 === 0;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    if (isCrimson) {
      g.addColorStop(0, '#781220');
      g.addColorStop(0.45, '#b62436');
      g.addColorStop(1, '#68101c');
    } else {
      g.addColorStop(0, '#d6c4a4');
      g.addColorStop(0.45, '#f8eed8');
      g.addColorStop(1, '#cab694');
    }
    ctx.fillStyle = g;
    ctx.fillRect(i * sw, 0, sw, h);

    // Delicate gilded seam piping between balloon gores
    ctx.fillStyle = '#e8c166';
    ctx.fillRect(i * sw - 1.5, 0, 3, h);

    // Tiny vintage holiday star emblem centered on each panel
    ctx.fillStyle = isCrimson ? '#ffe088' : '#a82032';
    ctx.beginPath();
    ctx.arc(i * sw + sw * 0.5, h * 0.52, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ornamental gold scalloped band along equator
  ctx.fillStyle = '#f0ca6e';
  ctx.fillRect(0, h * 0.64, w, 6);
  ctx.fillStyle = '#1d523e';
  ctx.fillRect(0, h * 0.70, w, 10);

  return finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true });
}

// ---------------------------------------------------------------------------
// 7. Moonlit Frosted Village Pond & Skating Rink Ice (With Etched Golden-Frost Patterns!)
// ---------------------------------------------------------------------------
function createIceTextures() {
  const size = 512;
  const colC = makeCanvas(size, size);
  const hC = makeCanvas(size, size);
  const cCtx = colC.getContext('2d');
  const hCtx = hC.getContext('2d');
  const rand = mulberry32(317);

  const grad = cCtx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#36608e');
  grad.addColorStop(0.5, '#5482b4');
  grad.addColorStop(1, '#2c507a');
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, size, size);

  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 34; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 28 + rand() * 78;
    const g = cCtx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(222, 238, 255, 0.28)');
    g.addColorStop(1, 'rgba(222, 238, 255, 0)');
    cCtx.fillStyle = g;
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();
  }

  // Graceful ice-skate curved swirls & delicate crystalline frost veins
  cCtx.strokeStyle = 'rgba(236, 246, 255, 0.48)';
  hCtx.strokeStyle = '#dcdcdc';
  for (let i = 0; i < 16; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rad = 28 + rand() * 68;
    const a0 = rand() * Math.PI * 2;
    cCtx.lineWidth = 1.2 + rand() * 1.1;
    hCtx.lineWidth = 1.8;
    cCtx.beginPath();
    cCtx.arc(cx, cy, rad, a0, a0 + 1.4 + rand() * 1.4);
    cCtx.stroke();
    hCtx.beginPath();
    hCtx.arc(cx, cy, rad, a0, a0 + 1.4 + rand() * 1.4);
    hCtx.stroke();
  }

  const nC = heightToNormalCanvas(hC, 1.7);
  return {
    map: finalizeTexture(colC, { repeatX: 3, repeatY: 3, srgb: true }),
    normalMap: finalizeTexture(nC, { repeatX: 3, repeatY: 3, srgb: false })
  };
}

// ---------------------------------------------------------------------------
// 8. Painterly Handcrafted Cottage Walls & Scalloped Shingles
// ---------------------------------------------------------------------------
function createWallPack(baseHex, style = 'timber') {
  const size = 256;
  const colC = makeCanvas(size, size);
  const hC = makeCanvas(size, size);
  const ctx = colC.getContext('2d');
  const hCtx = hC.getContext('2d');
  const rand = mulberry32((baseHex & 0xffff) + style.length * 41);

  ctx.fillStyle = `#${baseHex.toString(16).padStart(6, '0')}`;
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);

  if (style === 'logs') {
    const logH = 32;
    for (let y = 0; y < size; y += logH) {
      const grad = ctx.createLinearGradient(0, y, 0, y + logH);
      grad.addColorStop(0, 'rgba(255, 232, 198, 0.24)');
      grad.addColorStop(0.45, 'rgba(255, 240, 218, 0.04)');
      grad.addColorStop(0.84, 'rgba(38, 18, 8, 0.36)');
      grad.addColorStop(1, 'rgba(20, 9, 4, 0.68)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, y, size, logH);

      for (let g = 0; g < 16; g++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(54, 26, 10, 0.14)' : 'rgba(255, 228, 190, 0.09)';
        ctx.fillRect(rand() * size, y + 4 + rand() * (logH - 9), 38 + rand() * 96, 2);
      }

      const hGrad = hCtx.createLinearGradient(0, y, 0, y + logH);
      hGrad.addColorStop(0, '#383838');
      hGrad.addColorStop(0.42, '#dedede');
      hGrad.addColorStop(1, '#222222');
      hCtx.fillStyle = hGrad;
      hCtx.fillRect(0, y, size, logH);
    }
  } else if (style === 'stone') {
    ctx.fillStyle = '#4c5464';
    ctx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#262626';
    hCtx.fillRect(0, 0, size, size);

    const r0 = (baseHex >> 16) & 255;
    const g0 = (baseHex >> 8) & 255;
    const b0 = baseHex & 255;
    const rows = 8;
    const rh = size / rows;
    for (let row = 0; row < rows; row++) {
      let x = -(rand() * 20);
      const y = row * rh;
      while (x < size + 24) {
        const sw = 34 + rand() * 34;
        const sh = rh - 5;
        const shift = Math.floor((rand() - 0.5) * 32);
        const warm = rand() > 0.6 ? 12 : 0;
        ctx.fillStyle = `rgb(${THREE.MathUtils.clamp(r0 + shift + warm, 28, 240)}, ${THREE.MathUtils.clamp(g0 + shift, 28, 240)}, ${THREE.MathUtils.clamp(b0 + shift - warm * 0.4, 28, 240)})`;
        ctx.beginPath();
        ctx.roundRect(x + 2.5, y + 2.5, sw - 5, sh, 7);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 248, 236, 0.14)';
        ctx.beginPath();
        ctx.roundRect(x + 4, y + 4, sw - 8, sh * 0.35, 5);
        ctx.fill();

        const hv = 165 + Math.floor(rand() * 58);
        hCtx.fillStyle = `rgb(${hv}, ${hv}, ${hv})`;
        hCtx.beginPath();
        hCtx.roundRect(x + 3, y + 3, sw - 6, sh - 1, 7);
        hCtx.fill();

        x += sw;
      }
    }
  } else if (style === 'brick') {
    const bh = 26;
    const bw = 58;
    ctx.fillStyle = '#c8c4be';
    ctx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#2a2a2a';
    hCtx.fillRect(0, 0, size, size);

    const r0 = (baseHex >> 16) & 255;
    const g0 = (baseHex >> 8) & 255;
    const b0 = baseHex & 255;
    for (let row = 0; row < Math.ceil(size / bh); row++) {
      const off = (row % 2) * (bw * 0.5);
      for (let col = -1; col <= Math.ceil(size / bw); col++) {
        const bx = col * bw + off;
        const by = row * bh;
        const shift = Math.floor((rand() - 0.5) * 30);
        ctx.fillStyle = `rgb(${THREE.MathUtils.clamp(r0 + shift, 25, 245)}, ${THREE.MathUtils.clamp(g0 + shift * 0.75, 25, 245)}, ${THREE.MathUtils.clamp(b0 + shift * 0.65, 25, 245)})`;
        ctx.beginPath();
        ctx.roundRect(bx + 2.5, by + 2.5, bw - 5, bh - 5, 3);
        ctx.fill();

        const hv = 178 + Math.floor(rand() * 48);
        hCtx.fillStyle = `rgb(${hv}, ${hv}, ${hv})`;
        hCtx.fillRect(bx + 3, by + 3, bw - 6, bh - 6);
      }
    }
  } else {
    for (let i = 0; i < 65; i++) {
      const px = rand() * size;
      const py = rand() * size;
      const pr = 18 + rand() * 46;
      const g = ctx.createRadialGradient(px, py, 2, px, py, pr);
      g.addColorStop(0, rand() > 0.45 ? 'rgba(255, 248, 232, 0.16)' : 'rgba(92, 68, 50, 0.11)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 1200; i++) {
      hCtx.fillStyle = rand() > 0.5 ? '#909090' : '#707070';
      hCtx.fillRect(rand() * size, rand() * size, 4, 4);
    }

    const drawBeam = (x1, y1, x2, y2, w) => {
      ctx.strokeStyle = '#3f2517';
      ctx.lineWidth = w;
      ctx.lineCap = 'square';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(248, 218, 178, 0.16)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x1, y1 - w * 0.32);
      ctx.lineTo(x2, y2 - w * 0.32);
      ctx.stroke();

      hCtx.strokeStyle = '#dcdcdc';
      hCtx.lineWidth = w;
      hCtx.beginPath();
      hCtx.moveTo(x1, y1);
      hCtx.lineTo(x2, y2);
      hCtx.stroke();
    };

    drawBeam(0, 11, size, 11, 20);
    drawBeam(0, size - 11, size, size - 11, 20);
    drawBeam(0, size * 0.52, size, size * 0.52, 18);
    drawBeam(11, 0, 11, size, 20);
    drawBeam(size - 11, 0, size - 11, size, 20);
    drawBeam(size * 0.5, 0, size * 0.5, size, 16);
    drawBeam(11, size * 0.52, size * 0.28, 11, 13);
    drawBeam(size - 11, size * 0.52, size * 0.72, 11, 13);
  }

  const topAO = ctx.createLinearGradient(0, 0, 0, 56);
  topAO.addColorStop(0, 'rgba(18, 22, 42, 0.44)');
  topAO.addColorStop(1, 'rgba(18, 22, 42, 0)');
  ctx.fillStyle = topAO;
  ctx.fillRect(0, 0, size, 56);

  const botFrost = ctx.createLinearGradient(0, size - 40, 0, size);
  botFrost.addColorStop(0, 'rgba(220, 232, 248, 0)');
  botFrost.addColorStop(1, 'rgba(220, 232, 248, 0.38)');
  ctx.fillStyle = botFrost;
  ctx.fillRect(0, size - 40, size, 40);

  const nC = heightToNormalCanvas(hC, 2.4);
  return {
    map: finalizeTexture(colC, { repeatX: 1, repeatY: 1, srgb: true }),
    normalMap: finalizeTexture(nC, { repeatX: 1, repeatY: 1, srgb: false })
  };
}

function createShinglePack(hexColor) {
  const size = 256;
  const colC = makeCanvas(size, size);
  const hC = makeCanvas(size, size);
  const ctx = colC.getContext('2d');
  const hCtx = hC.getContext('2d');
  const rand = mulberry32(hexColor & 0xffff);

  const r0 = (hexColor >> 16) & 255;
  const g0 = (hexColor >> 8) & 255;
  const b0 = hexColor & 255;

  ctx.fillStyle = `rgb(${Math.max(10, r0 - 28)}, ${Math.max(10, g0 - 28)}, ${Math.max(10, b0 - 24)})`;
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#383838';
  hCtx.fillRect(0, 0, size, size);

  const rows = 11;
  const rh = size / rows;
  const cw = 36;
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= Math.ceil(size / cw); c++) {
      const x = c * cw + off;
      const shift = Math.floor((rand() - 0.5) * 26);
      ctx.fillStyle = `rgb(${THREE.MathUtils.clamp(r0 + shift, 16, 240)}, ${THREE.MathUtils.clamp(g0 + shift, 16, 240)}, ${THREE.MathUtils.clamp(b0 + shift, 16, 240)})`;
      ctx.beginPath();
      ctx.roundRect(x + 1.5, y + 1, cw - 3, rh + 3, [2, 2, 10, 10]);
      ctx.fill();

      ctx.strokeStyle = 'rgba(12, 16, 30, 0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();

      if (rand() > 0.62) {
        ctx.fillStyle = 'rgba(232, 240, 252, 0.24)';
        ctx.fillRect(x + 4, y + rh - 5, cw - 8, 3);
      }

      const hv = 160 + Math.floor(rand() * 58);
      hCtx.fillStyle = `rgb(${hv}, ${hv}, ${hv})`;
      hCtx.beginPath();
      hCtx.roundRect(x + 2, y + 1, cw - 4, rh + 1, [2, 2, 10, 10]);
      hCtx.fill();
    }
  }

  const nC = heightToNormalCanvas(hC, 2.6);
  return {
    map: finalizeTexture(colC, { repeatX: 2, repeatY: 2, srgb: true }),
    normalMap: finalizeTexture(nC, { repeatX: 2, repeatY: 2, srgb: false })
  };
}

// ---------------------------------------------------------------------------
// 9. Illustrated Warm Hearth Window Art, Astronomical Clockface & Embossed Sleigh Filigree!
// ---------------------------------------------------------------------------
function createWindowTextures() {
  const buildWin = (lit) => {
    const size = 256;
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');

    if (lit) {
      const g = ctx.createRadialGradient(128, 178, 16, 128, 128, 165);
      g.addColorStop(0, '#fff8d8');
      g.addColorStop(0.42, '#ffbe52');
      g.addColorStop(0.82, '#d86d20');
      g.addColorStop(1, '#7a2f12');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);

      ctx.fillStyle = 'rgba(110, 24, 30, 0.62)';
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(62, 0);
      ctx.quadraticCurveTo(38, 118, 22, 256); ctx.lineTo(0, 256); ctx.closePath(); ctx.fill();

      ctx.beginPath();
      ctx.moveTo(256, 0); ctx.lineTo(194, 0);
      ctx.quadraticCurveTo(218, 118, 234, 256); ctx.lineTo(256, 256); ctx.closePath(); ctx.fill();

      ctx.fillStyle = 'rgba(26, 62, 40, 0.5)';
      ctx.beginPath();
      ctx.moveTo(128, 58); ctx.lineTo(182, 210); ctx.lineTo(74, 210); ctx.closePath(); ctx.fill();

      const dots = [[128, 62], [114, 112], [144, 128], [104, 164], [150, 172], [126, 146], [122, 190]];
      ctx.fillStyle = '#fff9d8';
      dots.forEach(([dx, dy]) => {
        ctx.beginPath(); ctx.arc(dx, dy, 5.5, 0, Math.PI * 2); ctx.fill();
      });
    } else {
      // Cozy Christmas Eve candlelit interior (warm hearth ember visible even before gift awakening!)
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#2a3d64');
      g.addColorStop(0.46, '#584452');
      g.addColorStop(0.82, '#a46432');
      g.addColorStop(1, '#cf8438');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);

      // Soft warm candlelight glow pooled near the windowsill
      const ember = ctx.createRadialGradient(128, 198, 10, 128, 198, 125);
      ember.addColorStop(0, 'rgba(255, 224, 148, 0.78)');
      ember.addColorStop(0.55, 'rgba(232, 136, 54, 0.42)');
      ember.addColorStop(1, 'rgba(232, 136, 54, 0)');
      ctx.fillStyle = ember;
      ctx.fillRect(0, 0, size, size);

      // Subtle frosted diagonal glass shimmer
      ctx.strokeStyle = 'rgba(218, 232, 255, 0.18)';
      ctx.lineWidth = 14;
      ctx.beginPath(); ctx.moveTo(32, 224); ctx.lineTo(164, 28); ctx.stroke();
    }

    ctx.strokeStyle = lit ? 'rgba(255, 240, 200, 0.28)' : 'rgba(202, 224, 252, 0.34)';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, size - 14, size - 14);

    return finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
  };

  return { sleeping: buildWin(false), lit: buildWin(true) };
}

function createClockfaceTexture() {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');

  const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 122);
  g.addColorStop(0, '#fff7dc');
  g.addColorStop(0.68, '#f5d27a');
  g.addColorStop(0.92, '#c88c2e');
  g.addColorStop(1, '#6e4214');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(128, 128, 122, 0, Math.PI * 2); ctx.fill();

  ctx.strokeStyle = '#273a64';
  ctx.lineWidth = 16;
  ctx.beginPath(); ctx.arc(128, 128, 62, 0, Math.PI * 2); ctx.stroke();

  ctx.strokeStyle = '#3b2210';
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.arc(128, 128, 116, 0, Math.PI * 2); ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#2a1608';
    ctx.lineWidth = i % 3 === 0 ? 8 : 4;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 84, 128 + Math.sin(a) * 84);
    ctx.lineTo(128 + Math.cos(a) * 108, 128 + Math.sin(a) * 108);
    ctx.stroke();
  }

  ctx.strokeStyle = '#1b1008';
  ctx.lineCap = 'round';
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(106, 62); ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(128, 42); ctx.stroke();
  ctx.fillStyle = '#a82230';
  ctx.beginPath(); ctx.arc(128, 128, 10, 0, Math.PI * 2); ctx.fill();

  return finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
}

// Embossed Baroque Gold-Leaf Sleigh Panel (Paired Albedo + Carved Relief Normal Map!)
function createSleighFiligreePack() {
  const w = 256;
  const h = 128;
  const c = makeCanvas(w, h);
  const hC = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const hCtx = hC.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#ae1f30');
  g.addColorStop(0.45, '#8c1524');
  g.addColorStop(1, '#540a14');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Subtle hand-rubbed lacquer wood grain
  for (let i = 0; i < 42; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 196, 172, 0.04)' : 'rgba(25, 4, 8, 0.08)';
    ctx.fillRect(0, i * 3, w, 1.5);
  }

  hCtx.fillStyle = '#606060';
  hCtx.fillRect(0, 0, w, h);

  const strokeBoth = (fn, col, lw) => {
    ctx.strokeStyle = col; ctx.lineWidth = lw; fn(ctx);
    hCtx.strokeStyle = '#f0f0f0'; hCtx.lineWidth = lw + 1; fn(hCtx);
  };

  strokeBoth((x) => x.strokeRect(10, 12, w - 20, h - 24), '#f4cc6c', 4.5);
  strokeBoth((x) => x.strokeRect(18, 20, w - 36, h - 40), 'rgba(255, 224, 138, 0.72)', 2);
  strokeBoth((x) => {
    x.beginPath();
    x.moveTo(28, h * 0.5);
    x.bezierCurveTo(66, 20, 108, h - 20, 128, h * 0.5);
    x.bezierCurveTo(148, 20, 190, h - 20, w - 28, h * 0.5);
    x.stroke();
  }, '#fae08c', 3.8);

  // Corner fleur-de-lis flourishes
  [[32, 32], [w - 32, 32], [32, h - 32], [w - 32, h - 32]].forEach(([fx, fy]) => {
    ctx.fillStyle = '#fae08c';
    ctx.beginPath(); ctx.arc(fx, fy, 4.5, 0, Math.PI * 2); ctx.fill();
    hCtx.fillStyle = '#ffffff';
    hCtx.beginPath(); hCtx.arc(fx, fy, 5, 0, Math.PI * 2); hCtx.fill();
  });

  const nC = heightToNormalCanvas(hC, 2.8);
  return {
    map: finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true }),
    normalMap: finalizeTexture(nC, { repeatX: 1, repeatY: 1, srgb: false, clamp: true })
  };
}

function createSaddleBlanketTexture() {
  const size = 128;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#9b1c2c';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#184d38';
  ctx.fillRect(0, size - 26, size, 16);
  ctx.fillStyle = '#f4cc6a';
  ctx.fillRect(0, size - 10, size, 10);
  ctx.fillRect(0, size - 30, size, 4);

  ctx.strokeStyle = '#ffebb6';
  ctx.lineWidth = 2.2;
  [[36, 46], [92, 46]].forEach(([sx, sy]) => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.cos(a) * 14, sy + Math.sin(a) * 14);
      ctx.stroke();
    }
  });

  return finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
}

function createShopSignTexture(label, accentHex) {
  const w = 128;
  const h = 96;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#2d1c12';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#e8c166';
  ctx.lineWidth = 5;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  ctx.fillStyle = `#${accentHex.toString(16).padStart(6, '0')}`;
  ctx.beginPath(); ctx.arc(w * 0.5, 34, 16, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#fff3d4';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, w * 0.5, 68);

  return finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
}

function createContactAOTexture() {
  const size = 128;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 12, 64, 64, 62);
  g.addColorStop(0, 'rgba(18, 28, 58, 0.65)');
  g.addColorStop(0.55, 'rgba(22, 34, 68, 0.36)');
  g.addColorStop(1, 'rgba(22, 34, 68, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
}

function createGiftWrapTexture(bgHex, accentHex, patternIdx) {
  const size = 128;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  ctx.fillStyle = `#${bgHex.toString(16).padStart(6, '0')}`;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = `#${accentHex.toString(16).padStart(6, '0')}`;
  ctx.globalAlpha = 0.34;
  if (patternIdx % 3 === 0) {
    for (let i = -size; i < size * 2; i += 22) {
      ctx.beginPath();
      ctx.moveTo(i, 0); ctx.lineTo(i + 8, 0);
      ctx.lineTo(i + 8 - size, size); ctx.lineTo(i - size, size);
      ctx.closePath(); ctx.fill();
    }
  } else if (patternIdx % 3 === 1) {
    for (let y = 16; y < size; y += 32) {
      for (let x = 16; x < size; x += 32) {
        ctx.beginPath(); ctx.arc(x + ((y / 32) % 2) * 16, y, 5, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else {
    for (let i = 0; i < size; i += 32) {
      ctx.fillRect(i, 0, 7, size);
      ctx.fillRect(0, i, size, 7);
    }
  }
  ctx.globalAlpha = 1;
  return finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true });
}

function createRadialGlowSprite(innerColor, midColor, outerColor) {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.32, midColor);
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
}

function createStarSparkSprite() {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 1, 64, 64, 58);
  g.addColorStop(0, 'rgba(255,252,240,1)');
  g.addColorStop(0.24, 'rgba(255,232,170,0.78)');
  g.addColorStop(1, 'rgba(255,195,110,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = 'rgba(255,252,240,0.92)';
  ctx.beginPath();
  ctx.moveTo(64, 10); ctx.lineTo(69, 58); ctx.lineTo(118, 64); ctx.lineTo(69, 70);
  ctx.lineTo(64, 118); ctx.lineTo(59, 70); ctx.lineTo(10, 64); ctx.lineTo(59, 58);
  ctx.closePath(); ctx.fill();

  return finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
}

function createMusicNoteSprite() {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');

  const g = ctx.createRadialGradient(64, 68, 4, 64, 64, 56);
  g.addColorStop(0, 'rgba(255, 246, 200, 0.85)');
  g.addColorStop(0.45, 'rgba(255, 206, 98, 0.35)');
  g.addColorStop(1, 'rgba(255, 180, 70, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = '#fff9df';
  ctx.strokeStyle = '#fff9df';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.save();
  ctx.translate(48, 88);
  ctx.rotate(-0.34);
  ctx.beginPath(); ctx.ellipse(0, 0, 19, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(62, 84);
  ctx.lineTo(62, 26);
  ctx.quadraticCurveTo(96, 36, 94, 62);
  ctx.stroke();

  return finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
}

// ---------------------------------------------------------------------------
// 10. Painterly Nordic Twilight + Warm Hearth Bounce PMREM Environment Map
// ---------------------------------------------------------------------------
export function createTwilightEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(50, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 ground = vec3(0.11, 0.12, 0.22);
          vec3 horizon = vec3(0.24, 0.34, 0.56);
          vec3 zenith = vec3(0.03, 0.06, 0.16);
          vec3 col = mix(ground, horizon, smoothstep(0.32, 0.54, h));
          col = mix(col, zenith, smoothstep(0.54, 0.92, h));
          float aur = exp(-pow((vDir.y - 0.28) * 6.0, 2.0));
          col += vec3(0.16, 0.78, 0.62) * aur * 0.62;
          float warm = exp(-pow((vDir.y + 0.04) * 7.0, 2.0));
          col += vec3(1.22, 0.74, 0.34) * warm * 0.76;
          gl_FragColor = vec4(col, 1.0);
        }
      `
    })
  );
  envScene.add(dome);

  const envRT = pmrem.fromScene(envScene, 0.045);
  pmrem.dispose();
  return envRT.texture;
}

// ---------------------------------------------------------------------------
// Exported Singleton Texture Pack
// ---------------------------------------------------------------------------
let cached = null;

export function getTexturePack() {
  if (cached) return cached;

  cached = {
    snow: createSnowTextures(),
    road: createRoadTextures(),
    ice: createIceTextures(),
    moonMap: createMoonTexture(),
    pineNeedle: createPineNeedlePack(),
    shearlingFur: createShearlingFurPack(),
    reindeerFur: createReindeerFurPack(),
    velvetQuilt: createVelvetQuiltPack(),
    balloonCanvas: createBalloonCanvasTexture(),
    windows: createWindowTextures(),
    clockface: createClockfaceTexture(),
    sleighFiligree: createSleighFiligreePack(),
    saddleBlanket: createSaddleBlanketTexture(),
    contactAO: createContactAOTexture(),
    shopSigns: [
      createShopSignTexture('BAKERY', 0xe59c42),
      createShopSignTexture('TOYSHOP', 0xc93a44),
      createShopSignTexture('COCOA', 0x388864)
    ],
    chimneyBrick: createWallPack(0x964a3e, 'brick'),
    vipBrick: createWallPack(0xb88b52, 'brick'),
    stoneWall: createWallPack(0x737d90, 'stone'),
    walls: [
      createWallPack(0xeedfc4, 'timber'),
      createWallPack(0xa86842, 'logs'),
      createWallPack(0xd8b892, 'timber'),
      createWallPack(0x9fb0a4, 'timber'),
      createWallPack(0xc07268, 'timber')
    ],
    vipWall: createWallPack(0xf4e8d2, 'timber'),
    roofs: [
      createShinglePack(0x8e2d34),
      createShinglePack(0x27584a),
      createShinglePack(0x3a4d6b),
      createShinglePack(0x924732)
    ],
    vipRoof: createShinglePack(0x2b625c),
    giftWraps: [
      createGiftWrapTexture(0xc92c3e, 0xf6cf6b, 0),
      createGiftWrapTexture(0x227c56, 0xf7ecd2, 1),
      createGiftWrapTexture(0x2f5f9e, 0xdfeeff, 2),
      createGiftWrapTexture(0xd98a2b, 0x9c1e2c, 0),
      createGiftWrapTexture(0x7a3f8f, 0xfae199, 1)
    ],
    snowSprite: createRadialGlowSprite(
      'rgba(255,253,248,0.95)',
      'rgba(232,240,255,0.72)',
      'rgba(220,234,255,0)'
    ),
    bokehSnowSprite: createRadialGlowSprite(
      'rgba(255,252,245,0.62)',
      'rgba(224,238,255,0.36)',
      'rgba(200,224,255,0)'
    ),
    warmGlowSprite: createRadialGlowSprite(
      'rgba(255,244,210,0.92)',
      'rgba(255,176,78,0.40)',
      'rgba(255,130,38,0)'
    ),
    cyanGlowSprite: createRadialGlowSprite(
      'rgba(230,248,255,0.88)',
      'rgba(116,204,255,0.34)',
      'rgba(50,130,220,0)'
    ),
    starSparkSprite: createStarSparkSprite(),
    musicNoteSprite: createMusicNoteSprite()
  };

  return cached;
}
