import * as THREE from '../vendor/three.module.min.js';

// Studio-Grade Procedural PBR Texture & Tangent-Space Normal Map Generator
// Generates 512x512 paired Albedo + Sobel NormalMap + Roughness/Mask + Emissive Window Art + Alpha-Cutout Pine Fronds.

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

// Convert a grayscale height canvas into a true tangent-space RGB Normal Map (Sobel filter!)
function heightToNormalCanvas(heightCanvas, strength = 2.6) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d');
  const src = srcCtx.getImageData(0, 0, w, h).data;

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
// 1. 256px Sparkling Snow (Albedo + Normal + Sparkle Roughness — fast load!)
// ---------------------------------------------------------------------------
function createSnowTextures() {
  const size = 256;
  const colC = makeCanvas(size, size);
  const hC = makeCanvas(size, size);
  const rC = makeCanvas(size, size);
  const cCtx = colC.getContext('2d');
  const hCtx = hC.getContext('2d');
  const rCtx = rC.getContext('2d');
  const rand = mulberry32(101);

  cCtx.fillStyle = '#dde9fa';
  cCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#c8c8c8';
  rCtx.fillRect(0, 0, size, size);

  // Soft sculpted wind-swept snow ripples
  for (let i = 0; i < 90; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 38 + rand() * 88;
    const ry = 14 + rand() * 28;
    const bright = rand() > 0.44;
    cCtx.save();
    cCtx.scale(1, ry / rx);
    const g = cCtx.createRadialGradient(x, y * (rx / ry), 2, x, y * (rx / ry), rx);
    g.addColorStop(0, bright ? 'rgba(255,255,255,0.42)' : 'rgba(155,186,232,0.28)');
    g.addColorStop(1, 'rgba(220,235,252,0)');
    cCtx.fillStyle = g;
    cCtx.beginPath();
    cCtx.arc(x, y * (rx / ry), rx, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.restore();

    hCtx.save();
    hCtx.scale(1, ry / rx);
    const hg = hCtx.createRadialGradient(x, y * (rx / ry), 2, x, y * (rx / ry), rx);
    hg.addColorStop(0, bright ? 'rgba(225,225,225,0.42)' : 'rgba(55,55,55,0.34)');
    hg.addColorStop(1, 'rgba(128,128,128,0)');
    hCtx.fillStyle = hg;
    hCtx.beginPath();
    hCtx.arc(x, y * (rx / ry), rx, 0, Math.PI * 2);
    hCtx.fill();
    hCtx.restore();
  }

  // Micro crystalline snow glints (tiny glossy sparkles catching warm lanterns!)
  for (let i = 0; i < 1600; i++) {
    const x = Math.floor(rand() * size);
    const y = Math.floor(rand() * size);
    const glint = rand() > 0.78;
    cCtx.fillStyle = glint ? 'rgba(255,255,255,0.94)' : 'rgba(175,204,242,0.35)';
    cCtx.fillRect(x, y, glint ? 2 : 1, glint ? 2 : 1);
    if (glint) {
      rCtx.fillStyle = '#181818';
      rCtx.fillRect(x, y, 2, 2);
      hCtx.fillStyle = '#f0f0f0';
      hCtx.fillRect(x, y, 2, 2);
    }
  }

  const nC = heightToNormalCanvas(hC, 1.8);
  return {
    map: finalizeTexture(colC, { repeatX: 22, repeatY: 36, srgb: true }),
    normalMap: finalizeTexture(nC, { repeatX: 22, repeatY: 36, srgb: false }),
    roughnessMap: finalizeTexture(rC, { repeatX: 22, repeatY: 36, srgb: false })
  };
}

// ---------------------------------------------------------------------------
// 2. 512px Wet & Frosted European Cobblestone Road + Reflectivity Mask
// ---------------------------------------------------------------------------
function createRoadTextures() {
  const size = 512;
  const colC = makeCanvas(size, size);
  const hC = makeCanvas(size, size);
  const maskC = makeCanvas(size, size); // White = high mirror reflection (wet ice glaze), Dark = snowy matte
  const cCtx = colC.getContext('2d');
  const hCtx = hC.getContext('2d');
  const mCtx = maskC.getContext('2d');
  const rand = mulberry32(204);

  // Dark deep mortar bed
  cCtx.fillStyle = '#253149';
  cCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#1e1e1e';
  hCtx.fillRect(0, 0, size, size);
  mCtx.fillStyle = '#606060';
  mCtx.fillRect(0, 0, size, size);

  const rows = 16;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 9;
    const colW = size / cols;
    const off = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + off;
      const base = 54 + Math.floor(rand() * 34);
      const warm = rand() > 0.65 ? 10 : 0;
      const cw = colW - 5;
      const ch = rowH - 5;

      // Beveled stone body
      cCtx.fillStyle = `rgb(${base + warm}, ${base + 11}, ${base + 30})`;
      cCtx.fillRect(x + 2.5, y + 2.5, cw, ch);
      // Frosty top-edge rim highlight
      cCtx.fillStyle = 'rgba(220, 238, 255, 0.25)';
      cCtx.fillRect(x + 2.5, y + 2.5, cw, 3.5);
      // Darker bottom shadow
      cCtx.fillStyle = 'rgba(10, 18, 36, 0.35)';
      cCtx.fillRect(x + 2.5, y + 2.5 + ch - 3.5, cw, 3.5);

      const hVal = 175 + Math.floor(rand() * 55);
      hCtx.fillStyle = `rgb(${hVal},${hVal},${hVal})`;
      hCtx.fillRect(x + 3, y + 3, cw - 1, ch - 1);

      const refl = rand() > 0.35 ? 215 : 140;
      mCtx.fillStyle = `rgb(${refl},${refl},${refl})`;
      mCtx.fillRect(x + 3, y + 3, cw - 1, ch - 1);
    }
  }

  // Glossy frozen-puddle sheen down road center (boosts upside-down lantern & arch reflections!)
  const puddle = mCtx.createLinearGradient(size * 0.16, 0, size * 0.84, 0);
  puddle.addColorStop(0, 'rgba(255,255,255,0)');
  puddle.addColorStop(0.5, 'rgba(255,255,255,0.62)');
  puddle.addColorStop(1, 'rgba(255,255,255,0)');
  mCtx.fillStyle = puddle;
  mCtx.fillRect(0, 0, size, size);

  // Sculpted snow-drifted road shoulders (matte snow on edges, crisp curb stones inside!)
  const snowEdgeW = 84;
  const gradL = cCtx.createLinearGradient(0, 0, snowEdgeW, 0);
  gradL.addColorStop(0, 'rgba(240, 247, 255, 1)');
  gradL.addColorStop(0.68, 'rgba(226, 239, 255, 0.9)');
  gradL.addColorStop(1, 'rgba(226, 239, 255, 0)');
  cCtx.fillStyle = gradL;
  cCtx.fillRect(0, 0, snowEdgeW, size);

  const gradR = cCtx.createLinearGradient(size, 0, size - snowEdgeW, 0);
  gradR.addColorStop(0, 'rgba(240, 247, 255, 1)');
  gradR.addColorStop(0.68, 'rgba(226, 239, 255, 0.9)');
  gradR.addColorStop(1, 'rgba(226, 239, 255, 0)');
  cCtx.fillStyle = gradR;
  cCtx.fillRect(size - snowEdgeW, 0, snowEdgeW, size);

  // Zero mirror reflection on the snowy shoulders
  mCtx.fillStyle = '#0a0a0a';
  mCtx.fillRect(0, 0, 56, size);
  mCtx.fillRect(size - 56, 0, 56, size);

  // Refined carved stone curb blocks with warm holiday crimson/ivory accents
  for (let i = 0; i < 8; i++) {
    cCtx.fillStyle = i % 2 === 0 ? '#a92836' : '#e9eef6';
    cCtx.fillRect(54, i * 64 + 2, 16, 60);
    cCtx.fillRect(size - 70, i * 64 + 2, 16, 60);
    hCtx.fillStyle = '#f2f2f2';
    hCtx.fillRect(54, i * 64 + 2, 16, 60);
    hCtx.fillRect(size - 70, i * 64 + 2, 16, 60);
  }

  const nC = heightToNormalCanvas(hC, 3.2);
  return {
    map: finalizeTexture(colC, { repeatX: 1, repeatY: 32, srgb: true }),
    normalMap: finalizeTexture(nC, { repeatX: 1, repeatY: 32, srgb: false }),
    reflMask: finalizeTexture(maskC, { repeatX: 1, repeatY: 32, srgb: false })
  };
}

// ---------------------------------------------------------------------------
// 3. 512px Cracked Mirror Glacial Ice (Frozen Lake & Grand Plaza Ice Rink!)
// ---------------------------------------------------------------------------
function createIceTextures() {
  const size = 512;
  const colC = makeCanvas(size, size);
  const hC = makeCanvas(size, size);
  const cCtx = colC.getContext('2d');
  const hCtx = hC.getContext('2d');
  const rand = mulberry32(309);

  const grad = cCtx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#3a8ec4');
  grad.addColorStop(0.5, '#64bbe8');
  grad.addColorStop(1, '#2f7bb0');
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, size, size);

  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);

  // Deep translucent frost plumes trapped inside the ice
  for (let i = 0; i < 36; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 24 + rand() * 75;
    const g = cCtx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(218, 246, 255, 0.34)');
    g.addColorStop(1, 'rgba(218, 246, 255, 0)');
    cCtx.fillStyle = g;
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();
  }

  // Fine skate-blade arcs & crisp crystalline fracture veins
  cCtx.strokeStyle = 'rgba(235, 252, 255, 0.72)';
  hCtx.strokeStyle = '#ffffff';
  for (let i = 0; i < 22; i++) {
    let x = rand() * size;
    let y = rand() * size;
    cCtx.lineWidth = 1.2 + rand() * 1.4;
    hCtx.lineWidth = 2.2;
    cCtx.beginPath();
    hCtx.beginPath();
    cCtx.moveTo(x, y);
    hCtx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rand() - 0.5) * 140;
      y += (rand() - 0.5) * 140;
      cCtx.lineTo(x, y);
      hCtx.lineTo(x, y);
    }
    cCtx.stroke();
    hCtx.stroke();
  }

  const nC = heightToNormalCanvas(hC, 2.2);
  return {
    map: finalizeTexture(colC, { repeatX: 3, repeatY: 3, srgb: true }),
    normalMap: finalizeTexture(nC, { repeatX: 3, repeatY: 3, srgb: false })
  };
}

// ---------------------------------------------------------------------------
// 4. 256px Rich Architectural Walls (Tudor Timber-Plaster, Gingerbread Logs, Aged Brick)
// ---------------------------------------------------------------------------
function createWallPack(baseHex, style = 'timber') {
  const size = 256;
  const colC = makeCanvas(size, size);
  const hC = makeCanvas(size, size);
  const ctx = colC.getContext('2d');
  const hCtx = hC.getContext('2d');
  const rand = mulberry32((baseHex & 0xffff) + style.length * 37);

  ctx.fillStyle = `#${baseHex.toString(16).padStart(6, '0')}`;
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);

  if (style === 'logs') {
    const logH = 36;
    for (let y = 0; y < size; y += logH) {
      const grad = ctx.createLinearGradient(0, y, 0, y + logH);
      grad.addColorStop(0, 'rgba(255,230,195,0.22)');
      grad.addColorStop(0.5, 'rgba(0,0,0,0)');
      grad.addColorStop(0.86, 'rgba(28,12,4,0.38)');
      grad.addColorStop(1, 'rgba(16,6,2,0.72)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, y, size, logH);

      // Wood grain fibers
      for (let g = 0; g < 14; g++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(50,22,8,0.16)' : 'rgba(255,224,185,0.08)';
        ctx.fillRect(rand() * size, y + 4 + rand() * (logH - 10), 40 + rand() * 110, 2);
      }

      const hGrad = hCtx.createLinearGradient(0, y, 0, y + logH);
      hGrad.addColorStop(0, '#3a3a3a');
      hGrad.addColorStop(0.45, '#e0e0e0');
      hGrad.addColorStop(1, '#252525');
      hCtx.fillStyle = hGrad;
      hCtx.fillRect(0, y, size, logH);
    }
  } else if (style === 'brick') {
    const bh = 28;
    const bw = 64;
    ctx.fillStyle = '#c8ccd6';
    ctx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#282828';
    hCtx.fillRect(0, 0, size, size);

    const r0 = (baseHex >> 16) & 255;
    const g0 = (baseHex >> 8) & 255;
    const b0 = baseHex & 255;
    for (let row = 0; row < Math.ceil(size / bh); row++) {
      const off = (row % 2) * (bw * 0.5);
      for (let col = -1; col <= Math.ceil(size / bw); col++) {
        const bx = col * bw + off;
        const by = row * bh;
        const shift = Math.floor((rand() - 0.5) * 34);
        ctx.fillStyle = `rgb(${THREE.MathUtils.clamp(r0 + shift, 20, 250)}, ${THREE.MathUtils.clamp(g0 + shift * 0.7, 20, 250)}, ${THREE.MathUtils.clamp(b0 + shift * 0.6, 20, 250)})`;
        ctx.fillRect(bx + 3, by + 3, bw - 6, bh - 6);
        // Subtle weathered edge
        ctx.fillStyle = 'rgba(255,240,225,0.14)';
        ctx.fillRect(bx + 3, by + 3, bw - 6, 4);

        const hv = 175 + Math.floor(rand() * 50);
        hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
        hCtx.fillRect(bx + 3, by + 3, bw - 6, bh - 6);
      }
    }
  } else {
    // Storybook European Tudor Plaster with sculpted dark oak beams & diagonal braces!
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,250,240,0.08)' : 'rgba(55,40,30,0.08)';
      ctx.fillRect(rand() * size, rand() * size, 5, 5);
      hCtx.fillStyle = rand() > 0.5 ? '#969696' : '#6c6c6c';
      hCtx.fillRect(rand() * size, rand() * size, 4, 4);
    }

    const drawBeam = (x1, y1, x2, y2, w) => {
      ctx.strokeStyle = '#472816';
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255,220,175,0.16)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x1, y1 - w * 0.35);
      ctx.lineTo(x2, y2 - w * 0.35);
      ctx.stroke();

      hCtx.strokeStyle = '#e8e8e8';
      hCtx.lineWidth = w;
      hCtx.beginPath();
      hCtx.moveTo(x1, y1);
      hCtx.lineTo(x2, y2);
      hCtx.stroke();
    };

    drawBeam(0, 12, size, 12, 24);
    drawBeam(0, size - 12, size, size - 12, 24);
    drawBeam(0, size * 0.5, size, size * 0.5, 22);
    drawBeam(12, 0, 12, size, 24);
    drawBeam(size - 12, 0, size - 12, size, 24);
    drawBeam(size * 0.5, 0, size * 0.5, size, 20);
    // Classic alpine diagonal timber braces in upper corners
    drawBeam(12, size * 0.5, size * 0.28, 12, 16);
    drawBeam(size - 12, size * 0.5, size * 0.72, 12, 16);
  }

  // Baked ambient occlusion under eaves & frosty snow drift at foundation
  const topAO = ctx.createLinearGradient(0, 0, 0, 54);
  topAO.addColorStop(0, 'rgba(10, 16, 32, 0.45)');
  topAO.addColorStop(1, 'rgba(10, 16, 32, 0)');
  ctx.fillStyle = topAO;
  ctx.fillRect(0, 0, size, 54);

  const botFrost = ctx.createLinearGradient(0, size - 48, 0, size);
  botFrost.addColorStop(0, 'rgba(225, 238, 255, 0)');
  botFrost.addColorStop(1, 'rgba(225, 238, 255, 0.52)');
  ctx.fillStyle = botFrost;
  ctx.fillRect(0, size - 48, size, 48);

  const nC = heightToNormalCanvas(hC, 2.8);
  return {
    map: finalizeTexture(colC, { repeatX: 1, repeatY: 1, srgb: true }),
    normalMap: finalizeTexture(nC, { repeatX: 1, repeatY: 1, srgb: false })
  };
}

// ---------------------------------------------------------------------------
// 5. 256px Layered Alpine Roof Shingles + Normal Map
// ---------------------------------------------------------------------------
function createShinglePack(hexColor) {
  const size = 256;
  const colC = makeCanvas(size, size);
  const hC = makeCanvas(size, size);
  const ctx = colC.getContext('2d');
  const hCtx = hC.getContext('2d');
  const rand = mulberry32(hexColor & 0xffff);

  ctx.fillStyle = `#${hexColor.toString(16).padStart(6, '0')}`;
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#404040';
  hCtx.fillRect(0, 0, size, size);

  const rows = 14;
  const rh = size / rows;
  const cw = 48;
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= Math.ceil(size / cw); c++) {
      const x = c * cw + off;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.18)';
      ctx.fillRect(x + 2, y + 1, cw - 4, rh - 3);
      // Frost dusting on bottom lip of shingles
      if (rand() > 0.55) {
        ctx.fillStyle = 'rgba(232,245,255,0.28)';
        ctx.fillRect(x + 3, y + rh - 8, cw - 6, 4);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.fillRect(x, y + rh - 3, cw, 3);

      const gH = hCtx.createLinearGradient(0, y, 0, y + rh);
      gH.addColorStop(0, '#5a5a5a');
      gH.addColorStop(0.85, '#ececec');
      gH.addColorStop(1, '#181818');
      hCtx.fillStyle = gH;
      hCtx.fillRect(x + 2, y, cw - 4, rh);
    }
  }

  const nC = heightToNormalCanvas(hC, 3.0);
  return {
    map: finalizeTexture(colC, { repeatX: 2, repeatY: 2, srgb: true }),
    normalMap: finalizeTexture(nC, { repeatX: 2, repeatY: 2, srgb: false })
  };
}

// ---------------------------------------------------------------------------
// 6. Glowing Illustrated Cottage Window Texture (Sleeping Blue vs. Warm Hearth Interior!)
// ---------------------------------------------------------------------------
function createWindowTextures() {
  const buildWin = (lit) => {
    const size = 256;
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');

    if (lit) {
      // Rich warm golden hearth interior gradient!
      const g = ctx.createRadialGradient(128, 175, 16, 128, 128, 155);
      g.addColorStop(0, '#fff9d6');
      g.addColorStop(0.45, '#ffc857');
      g.addColorStop(0.85, '#e87d1e');
      g.addColorStop(1, '#993d0c');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);

      // Subtle cozy warm drapes on left & right interior edges
      ctx.fillStyle = 'rgba(130, 26, 30, 0.52)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(54, 0);
      ctx.quadraticCurveTo(36, 120, 18, 256);
      ctx.lineTo(0, 256);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(256, 0);
      ctx.lineTo(202, 0);
      ctx.quadraticCurveTo(220, 120, 238, 256);
      ctx.lineTo(256, 256);
      ctx.closePath();
      ctx.fill();

      // Tiny silhouette of an indoor lit Christmas tree in the warm window!
      ctx.fillStyle = 'rgba(28, 72, 42, 0.45)';
      ctx.beginPath();
      ctx.moveTo(128, 66);
      ctx.lineTo(176, 198);
      ctx.lineTo(80, 198);
      ctx.closePath();
      ctx.fill();

      // Tiny sparkling tree bulbs inside the window
      const dots = [[128, 68], [116, 118], [142, 134], [108, 166], [148, 170], [126, 150]];
      ctx.fillStyle = '#fffce0';
      dots.forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.arc(dx, dy, 5, 0, Math.PI * 2);
        ctx.fill();
      });
    } else {
      // Cool moonlit frosted twilight glass before Santa arrives!
      const g = ctx.createLinearGradient(0, 0, 256, 256);
      g.addColorStop(0, '#3a5d8f');
      g.addColorStop(0.5, '#1e365c');
      g.addColorStop(1, '#12213d');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);

      // Subtle frosty pane diagonal reflection glint
      ctx.strokeStyle = 'rgba(185, 224, 255, 0.32)';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(35, 220);
      ctx.lineTo(160, 30);
      ctx.stroke();
    }

    // Frosty condensation in corners
    ctx.strokeStyle = lit ? 'rgba(255,245,215,0.28)' : 'rgba(205,232,255,0.42)';
    ctx.lineWidth = 16;
    ctx.strokeRect(8, 8, size - 16, size - 16);

    return finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
  };

  return {
    sleeping: buildWin(false),
    lit: buildWin(true)
  };
}

// ---------------------------------------------------------------------------
// 7. Illuminated Golden Alpine Clockface Texture (for VIP Clocktower Chalets!)
// ---------------------------------------------------------------------------
function createClockfaceTexture() {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');

  const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 122);
  g.addColorStop(0, '#fffbe6');
  g.addColorStop(0.75, '#ffe08a');
  g.addColorStop(1, '#d99626');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#4a2b12';
  ctx.lineWidth = 10;
  ctx.stroke();

  // 12 hour tick marks
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#2d1a0a';
    ctx.lineWidth = i % 3 === 0 ? 8 : 4;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 84, 128 + Math.sin(a) * 84);
    ctx.lineTo(128 + Math.cos(a) * 108, 128 + Math.sin(a) * 108);
    ctx.stroke();
  }

  // Clock hands set near Midnight Christmas Eve (11:55)!
  ctx.strokeStyle = '#1b1008';
  ctx.lineCap = 'round';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(106, 62);
  ctx.stroke();

  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128, 44);
  ctx.stroke();

  ctx.fillStyle = '#c42032';
  ctx.beginPath();
  ctx.arc(128, 128, 10, 0, Math.PI * 2);
  ctx.fill();

  return finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
}

// ---------------------------------------------------------------------------
// 8. Alpha-Cutout Snow-Dusted Pine Bough Frond Texture (Kills the "Cone Tree" Look!)
// ---------------------------------------------------------------------------
function createPineBoughTexture() {
  const w = 256;
  const h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rand = mulberry32(808);
  ctx.clearRect(0, 0, w, h);

  // Draw a lush tapered evergreen bough silhouette with radiating spruce needles + snow tufts!
  // Base at top-center (128, 14), tip spreading down to (128, 246)
  ctx.strokeStyle = '#3a2415';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(128, 12);
  ctx.lineTo(128, 224);
  ctx.stroke();

  const layers = 48;
  for (let i = 0; i < layers; i++) {
    const u = i / (layers - 1);
    const cy = 18 + u * 218;
    const span = Math.sin(Math.pow(u, 0.72) * Math.PI) * 104 + 14;

    [-1, 1].forEach((side) => {
      for (let n = 0; n < 5; n++) {
        const len = span * (0.48 + rand() * 0.56);
        const angle = side * (0.52 + rand() * 0.55);
        const ex = 128 + Math.sin(angle) * len;
        const ey = cy + Math.cos(angle) * len * 0.55;
        const greens = ['#0b3321', '#124a30', '#1b6442', '#267d54'];
        ctx.strokeStyle = greens[Math.floor(rand() * greens.length)];
        ctx.lineWidth = 4.5 + rand() * 3.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(128, cy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
    });
  }

  // Thick cozy snow cushions nestled along the upper-middle needles & tips!
  for (let i = 0; i < 62; i++) {
    const u = 0.14 + rand() * 0.78;
    const cy = 18 + u * 216;
    const maxSpan = Math.sin(Math.pow(u, 0.72) * Math.PI) * 86;
    const sx = 128 + (rand() - 0.5) * maxSpan * 1.45;
    const sr = 7 + rand() * 14;
    ctx.fillStyle = rand() > 0.3 ? 'rgba(242, 250, 255, 0.96)' : 'rgba(210, 232, 252, 0.92)';
    ctx.beginPath();
    ctx.ellipse(sx, cy, sr * 1.15, sr * 0.72, (rand() - 0.5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
}

// ---------------------------------------------------------------------------
// 9. Patterned Festive Gift Wrapping Paper + Soft Glow / Bokeh Sprites
// ---------------------------------------------------------------------------
function createGiftWrapTexture(bgHex, accentHex, patternIdx) {
  const size = 128;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  ctx.fillStyle = `#${bgHex.toString(16).padStart(6, '0')}`;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = `#${accentHex.toString(16).padStart(6, '0')}`;
  ctx.globalAlpha = 0.36;
  if (patternIdx % 3 === 0) {
    for (let i = -size; i < size * 2; i += 22) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 9, 0);
      ctx.lineTo(i + 9 - size, size);
      ctx.lineTo(i - size, size);
      ctx.closePath();
      ctx.fill();
    }
  } else if (patternIdx % 3 === 1) {
    for (let y = 16; y < size; y += 32) {
      for (let x = 16; x < size; x += 32) {
        ctx.beginPath();
        ctx.arc(x + ((y / 32) % 2) * 16, y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    for (let i = 0; i < size; i += 32) {
      ctx.fillRect(i, 0, 8, size);
      ctx.fillRect(0, i, size, 8);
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
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.24, 'rgba(255,244,195,0.82)');
  g.addColorStop(1, 'rgba(255,210,120,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.moveTo(64, 8);
  ctx.lineTo(70, 58);
  ctx.lineTo(120, 64);
  ctx.lineTo(70, 70);
  ctx.lineTo(64, 120);
  ctx.lineTo(58, 70);
  ctx.lineTo(8, 64);
  ctx.lineTo(58, 58);
  ctx.closePath();
  ctx.fill();

  return finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
}

// ---------------------------------------------------------------------------
// 10. Twilight Aurora + Warm Village Bounce PMREM Environment Map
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
          vec3 ground = vec3(0.08, 0.12, 0.22);
          vec3 horizon = vec3(0.22, 0.36, 0.62);
          vec3 zenith = vec3(0.02, 0.05, 0.16);
          vec3 col = mix(ground, horizon, smoothstep(0.35, 0.54, h));
          col = mix(col, zenith, smoothstep(0.54, 0.92, h));
          float aur = exp(-pow((vDir.y - 0.26) * 6.0, 2.0));
          col += vec3(0.14, 0.95, 0.68) * aur * 0.95;
          float warm = exp(-pow((vDir.y + 0.06) * 8.0, 2.0));
          col += vec3(1.25, 0.78, 0.32) * warm * 0.72;
          gl_FragColor = vec4(col, 1.0);
        }
      `
    })
  );
  envScene.add(dome);

  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return envRT.texture;
}

// ---------------------------------------------------------------------------
// Exported Singleton Texture Library
// ---------------------------------------------------------------------------
let cached = null;

export function getTexturePack() {
  if (cached) return cached;

  cached = {
    snow: createSnowTextures(),
    road: createRoadTextures(),
    ice: createIceTextures(),
    pineBough: createPineBoughTexture(),
    windows: createWindowTextures(),
    clockface: createClockfaceTexture(),
    chimneyBrick: createWallPack(0x943b32, 'brick'),
    vipBrick: createWallPack(0xc7954a, 'brick'),
    stoneWall: createWallPack(0x636f8a, 'brick'),
    walls: [
      createWallPack(0x9c5a36, 'logs'),
      createWallPack(0xf0e4cf, 'timber'),
      createWallPack(0xb84f54, 'logs'),
      createWallPack(0x3a6e7c, 'timber'),
      createWallPack(0xd49c5a, 'logs')
    ],
    vipWall: createWallPack(0xfaeed6, 'timber'),
    roofs: [
      createShinglePack(0x8c2030),
      createShinglePack(0x185440),
      createShinglePack(0x432f62),
      createShinglePack(0x9c3d26)
    ],
    vipRoof: createShinglePack(0xad1932),
    giftWraps: [
      createGiftWrapTexture(0xe63946, 0xffd466, 0),
      createGiftWrapTexture(0x2ec27e, 0xfff5d6, 1),
      createGiftWrapTexture(0x3b82f6, 0xe8f3ff, 2),
      createGiftWrapTexture(0xf59e0b, 0xd92638, 0),
      createGiftWrapTexture(0xa855f7, 0xffe484, 1)
    ],
    snowSprite: createRadialGlowSprite(
      'rgba(255,255,255,1)',
      'rgba(232,246,255,0.82)',
      'rgba(220,240,255,0)'
    ),
    bokehSnowSprite: createRadialGlowSprite(
      'rgba(255,255,255,0.72)',
      'rgba(225,244,255,0.45)',
      'rgba(200,232,255,0)'
    ),
    warmGlowSprite: createRadialGlowSprite(
      'rgba(255,245,205,0.95)',
      'rgba(255,176,62,0.44)',
      'rgba(255,130,30,0)'
    ),
    cyanGlowSprite: createRadialGlowSprite(
      'rgba(230,255,255,0.95)',
      'rgba(92,220,255,0.42)',
      'rgba(40,140,255,0)'
    ),
    starSparkSprite: createStarSparkSprite()
  };

  return cached;
}
