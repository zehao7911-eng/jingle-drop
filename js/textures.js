import * as THREE from '../vendor/three.module.min.js';

// Storybook Miniature-Diorama Painterly PBR Texture & Normal Map Generator
// Inspired by Tiny Glade + Painterly 3D + Luminous Layered Environments:
// - Warm/cool painterly value harmony (no harsh neon or plastic gloss)
// - Handcrafted European fan-cobblestone lane with organic snowdrift margins
// - Soft contact AO shadow discs for tabletop miniature grounding
// - Recessed glowing hearth windows with drapes & indoor Christmas tree silhouettes
// - Ornate gilt filigree sleigh panels, embroidered reindeer blankets & painted shop signs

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

  cCtx.fillStyle = '#dde5f5';
  cCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d4d4d4';
  rCtx.fillRect(0, 0, size, size);

  // Broad painterly wind-carved snow pillow strokes (soft warm cream + periwinkle shadow troughs)
  for (let i = 0; i < 85; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 34 + rand() * 82;
    const ry = 16 + rand() * 34;
    const bright = rand() > 0.45;
    cCtx.save();
    cCtx.scale(1, ry / rx);
    const g = cCtx.createRadialGradient(x, y * (rx / ry), 2, x, y * (rx / ry), rx);
    g.addColorStop(0, bright ? 'rgba(255, 250, 244, 0.46)' : 'rgba(156, 175, 218, 0.30)');
    g.addColorStop(1, 'rgba(220, 229, 245, 0)');
    cCtx.fillStyle = g;
    cCtx.beginPath();
    cCtx.arc(x, y * (rx / ry), rx, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.restore();

    hCtx.save();
    hCtx.scale(1, ry / rx);
    const hg = hCtx.createRadialGradient(x, y * (rx / ry), 2, x, y * (rx / ry), rx);
    hg.addColorStop(0, bright ? 'rgba(218, 218, 218, 0.45)' : 'rgba(62, 62, 62, 0.38)');
    hg.addColorStop(1, 'rgba(128, 128, 128, 0)');
    hCtx.fillStyle = hg;
    hCtx.beginPath();
    hCtx.arc(x, y * (rx / ry), rx, 0, Math.PI * 2);
    hCtx.fill();
    hCtx.restore();
  }

  // Delicate frost-crystal glints (refined micro-sparkle catching warm amber lanterns!)
  for (let i = 0; i < 1100; i++) {
    const x = Math.floor(rand() * size);
    const y = Math.floor(rand() * size);
    const glint = rand() > 0.84;
    cCtx.fillStyle = glint ? 'rgba(255, 252, 245, 0.88)' : 'rgba(168, 186, 224, 0.28)';
    cCtx.fillRect(x, y, glint ? 2 : 1, glint ? 2 : 1);
    if (glint) {
      rCtx.fillStyle = '#383838';
      rCtx.fillRect(x, y, 2, 2);
      hCtx.fillStyle = '#e8e8e8';
      hCtx.fillRect(x, y, 2, 2);
    }
  }

  const nC = heightToNormalCanvas(hC, 1.5);
  return {
    map: finalizeTexture(colC, { repeatX: 20, repeatY: 32, srgb: true }),
    normalMap: finalizeTexture(nC, { repeatX: 20, repeatY: 32, srgb: false }),
    roughnessMap: finalizeTexture(rC, { repeatX: 20, repeatY: 32, srgb: false })
  };
}

// ---------------------------------------------------------------------------
// 2. Handcrafted Storybook European Cobblestone Village Lane (ZERO Racing Stripes!)
//    Warm weathered alpine flagstones + frosty mortar + organic snowdrift margins!
// ---------------------------------------------------------------------------
function createRoadTextures() {
  const size = 512;
  const colC = makeCanvas(size, size);
  const hC = makeCanvas(size, size);
  const maskC = makeCanvas(size, size);
  const cCtx = colC.getContext('2d');
  const hCtx = hC.getContext('2d');
  const mCtx = maskC.getContext('2d');
  const rand = mulberry32(219);

  // Soft frost-filled mortar bed between cobblestones
  cCtx.fillStyle = '#404d66';
  cCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#242424';
  hCtx.fillRect(0, 0, size, size);
  mCtx.fillStyle = '#303030';
  mCtx.fillRect(0, 0, size, size);

  const drawRoundedStone = (ctx, x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();
  };

  // Irregular handcrafted alpine village cobblestones (warm slate, weathered sandstone & rose-granite!)
  const stonePalette = [
    [96, 102, 118],
    [114, 110, 116],
    [86, 94, 112],
    [122, 114, 112],
    [102, 108, 122],
    [92, 98, 108]
  ];

  const rows = 14;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    let x = -(rand() * 18);
    while (x < size + 24) {
      const sw = 38 + rand() * 34;
      const sh = rowH - 5 - rand() * 2.5;
      const sx = x + 3;
      const sy = y + 2.5 + (rand() - 0.5) * 2;
      const pal = stonePalette[Math.floor(rand() * stonePalette.length)];
      const jitter = Math.floor((rand() - 0.5) * 18);
      const rad = 7 + rand() * 4;

      // Soft warm/cool weathered stone body
      cCtx.fillStyle = `rgb(${pal[0] + jitter}, ${pal[1] + jitter}, ${pal[2] + jitter})`;
      drawRoundedStone(cCtx, sx, sy, sw - 6, sh, rad);

      // Subtle moonlit frost lip along top curve
      cCtx.fillStyle = 'rgba(232, 240, 255, 0.22)';
      drawRoundedStone(cCtx, sx + 2, sy + 1.5, sw - 10, sh * 0.36, rad * 0.6);

      // Soft recessed stone shadow on bottom
      cCtx.fillStyle = 'rgba(20, 26, 44, 0.26)';
      drawRoundedStone(cCtx, sx + 2, sy + sh * 0.72, sw - 10, sh * 0.26, rad * 0.5);

      const hVal = 165 + Math.floor(rand() * 55);
      hCtx.fillStyle = `rgb(${hVal}, ${hVal}, ${hVal})`;
      drawRoundedStone(hCtx, sx + 1, sy + 1, sw - 8, sh - 2, rad);

      // Tasteful damp-frost stone sheen (some stones glossier than others!)
      const refl = rand() > 0.35 ? 175 + Math.floor(rand() * 50) : 95 + Math.floor(rand() * 40);
      mCtx.fillStyle = `rgb(${refl}, ${refl}, ${refl})`;
      drawRoundedStone(mCtx, sx + 1, sy + 1, sw - 8, sh - 2, rad);

      x += sw;
    }
  }

  // Subtle central frosty damp glaze along the worn sleigh & carriage tracks
  const sheen = mCtx.createLinearGradient(size * 0.14, 0, size * 0.86, 0);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.42)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  mCtx.fillStyle = sheen;
  mCtx.fillRect(0, 0, size, size);

  // Soft snow dusting drifting naturally into outer mortar cracks
  const drawSnowShoulder = (isLeft) => {
    const edgeW = 108;
    const grad = isLeft
      ? cCtx.createLinearGradient(0, 0, edgeW, 0)
      : cCtx.createLinearGradient(size, 0, size - edgeW, 0);
    grad.addColorStop(0, 'rgba(226, 234, 248, 1.0)');
    grad.addColorStop(0.54, 'rgba(222, 232, 248, 0.94)');
    grad.addColorStop(0.82, 'rgba(215, 228, 246, 0.36)');
    grad.addColorStop(1, 'rgba(215, 228, 246, 0)');
    cCtx.fillStyle = grad;
    cCtx.fillRect(isLeft ? 0 : size - edgeW, 0, edgeW, size);

    // Organic puffy snowdrift scallops encroaching onto the lane edges (seamless tile vertically!)
    for (let i = 0; i < 16; i++) {
      const cy = (i / 16) * size;
      const cx = isLeft ? 54 + Math.sin(i * 1.9) * 20 : size - 54 - Math.cos(i * 1.9) * 20;
      const r = 24 + (i % 3) * 10;
      const g = cCtx.createRadialGradient(cx, cy, 4, cx, cy, r);
      g.addColorStop(0, 'rgba(232, 238, 250, 0.92)');
      g.addColorStop(1, 'rgba(232, 238, 250, 0)');
      cCtx.fillStyle = g;
      cCtx.beginPath();
      cCtx.arc(cx, cy, r, 0, Math.PI * 2);
      cCtx.fill();

      // Suppress mirror reflection where snowdrifts cover the stones
      const mg = mCtx.createRadialGradient(cx, cy, 4, cx, cy, r * 1.15);
      mg.addColorStop(0, 'rgba(10, 10, 10, 0.95)');
      mg.addColorStop(1, 'rgba(10, 10, 10, 0)');
      mCtx.fillStyle = mg;
      mCtx.beginPath();
      mCtx.arc(cx, cy, r * 1.15, 0, Math.PI * 2);
      mCtx.fill();
    }
  };

  drawSnowShoulder(true);
  drawSnowShoulder(false);
  mCtx.fillStyle = '#0a0a0a';
  mCtx.fillRect(0, 0, 56, size);
  mCtx.fillRect(size - 56, 0, 56, size);

  const nC = heightToNormalCanvas(hC, 2.5);
  return {
    map: finalizeTexture(colC, { repeatX: 1, repeatY: 28, srgb: true }),
    normalMap: finalizeTexture(nC, { repeatX: 1, repeatY: 28, srgb: false }),
    reflMask: finalizeTexture(maskC, { repeatX: 1, repeatY: 28, srgb: false })
  };
}

// ---------------------------------------------------------------------------
// 3. Moonlit Frosted Village Pond & Skating Rink Ice (Subtle Cracks & Frost Plumes)
// ---------------------------------------------------------------------------
function createIceTextures() {
  const size = 512;
  const colC = makeCanvas(size, size);
  const hC = makeCanvas(size, size);
  const cCtx = colC.getContext('2d');
  const hCtx = hC.getContext('2d');
  const rand = mulberry32(317);

  const grad = cCtx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#3a6694');
  grad.addColorStop(0.5, '#5889b8');
  grad.addColorStop(1, '#315780');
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

  // Graceful ice-skate swirls & crystalline frost lines
  cCtx.strokeStyle = 'rgba(236, 246, 255, 0.52)';
  hCtx.strokeStyle = '#dcdcdc';
  for (let i = 0; i < 18; i++) {
    let x = rand() * size;
    let y = rand() * size;
    cCtx.lineWidth = 1.0 + rand() * 1.2;
    hCtx.lineWidth = 1.8;
    cCtx.beginPath();
    hCtx.beginPath();
    cCtx.moveTo(x, y);
    hCtx.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      x += (rand() - 0.5) * 145;
      y += (rand() - 0.5) * 145;
      cCtx.lineTo(x, y);
      hCtx.lineTo(x, y);
    }
    cCtx.stroke();
    hCtx.stroke();
  }

  const nC = heightToNormalCanvas(hC, 1.8);
  return {
    map: finalizeTexture(colC, { repeatX: 3, repeatY: 3, srgb: true }),
    normalMap: finalizeTexture(nC, { repeatX: 3, repeatY: 3, srgb: false })
  };
}

// ---------------------------------------------------------------------------
// 4. Painterly Handcrafted Cottage Walls (Limewash Plaster + Timber, Warm Cedar Logs, Riverstone)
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
    // Tiny Glade-style organic rounded alpine riverstone masonry!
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
        const warm = rand() > 0.6 ? 10 : 0;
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
    // Painterly Hand-Troweled Storybook Limewash Plaster + Aged Walnut Half-Timbering!
    for (let i = 0; i < 65; i++) {
      const px = rand() * size;
      const py = rand() * size;
      const pr = 18 + rand() * 46;
      const g = ctx.createRadialGradient(px, py, 2, px, py, pr);
      g.addColorStop(0, rand() > 0.45 ? 'rgba(255, 248, 232, 0.14)' : 'rgba(92, 68, 50, 0.10)');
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

      ctx.strokeStyle = 'rgba(248, 218, 178, 0.15)';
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

  // Soft baked eave AO at top + gentle snow-frost settling at base
  const topAO = ctx.createLinearGradient(0, 0, 0, 56);
  topAO.addColorStop(0, 'rgba(18, 22, 42, 0.42)');
  topAO.addColorStop(1, 'rgba(18, 22, 42, 0)');
  ctx.fillStyle = topAO;
  ctx.fillRect(0, 0, size, 56);

  const botFrost = ctx.createLinearGradient(0, size - 40, 0, size);
  botFrost.addColorStop(0, 'rgba(220, 232, 248, 0)');
  botFrost.addColorStop(1, 'rgba(220, 232, 248, 0.38)');
  ctx.fillStyle = botFrost;
  ctx.fillRect(0, size - 40, size, 40);

  const nC = heightToNormalCanvas(hC, 2.3);
  return {
    map: finalizeTexture(colC, { repeatX: 1, repeatY: 1, srgb: true }),
    normalMap: finalizeTexture(nC, { repeatX: 1, repeatY: 1, srgb: false })
  };
}

// ---------------------------------------------------------------------------
// 5. Handcrafted Scalloped Storybook Roof Shingles + Frost-Dusted Rim
// ---------------------------------------------------------------------------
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

      // Delicate bottom shadow line under each scalloped tile
      ctx.strokeStyle = 'rgba(12, 16, 30, 0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Occasional subtle frost edging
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
// 6. Illustrated Warm Hearth Window Art (Cozy Candlelight + Curtains + Indoor Tree!)
// ---------------------------------------------------------------------------
function createWindowTextures() {
  const buildWin = (lit) => {
    const size = 256;
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');

    if (lit) {
      // Rich layered fireplace honey-amber interior glow
      const g = ctx.createRadialGradient(128, 178, 16, 128, 128, 165);
      g.addColorStop(0, '#fff7d4');
      g.addColorStop(0.42, '#ffbe55');
      g.addColorStop(0.82, '#d86d20');
      g.addColorStop(1, '#7a2f12');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);

      // Draped cozy velvet curtains on both sides
      ctx.fillStyle = 'rgba(110, 24, 30, 0.62)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(62, 0);
      ctx.quadraticCurveTo(38, 118, 22, 256);
      ctx.lineTo(0, 256);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(256, 0);
      ctx.lineTo(194, 0);
      ctx.quadraticCurveTo(218, 118, 234, 256);
      ctx.lineTo(256, 256);
      ctx.closePath();
      ctx.fill();

      // Indoor Christmas tree silhouette with warm candlelight sparkles!
      ctx.fillStyle = 'rgba(26, 62, 40, 0.5)';
      ctx.beginPath();
      ctx.moveTo(128, 58);
      ctx.lineTo(182, 210);
      ctx.lineTo(74, 210);
      ctx.closePath();
      ctx.fill();

      const dots = [[128, 62], [114, 112], [144, 128], [104, 164], [150, 172], [126, 146], [122, 190]];
      ctx.fillStyle = '#fff9d8';
      dots.forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.arc(dx, dy, 5.5, 0, Math.PI * 2);
        ctx.fill();
      });
    } else {
      // Soft sleeping twilight glass with a hint of cozy ember warmth deep inside
      const g = ctx.createLinearGradient(0, 0, 256, 256);
      g.addColorStop(0, '#36507a');
      g.addColorStop(0.55, '#1e3052');
      g.addColorStop(1, '#142038');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);

      // Subtle moonlit diagonal frost reflection across leaded panes
      ctx.strokeStyle = 'rgba(196, 222, 255, 0.25)';
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(32, 224);
      ctx.lineTo(164, 28);
      ctx.stroke();

      // Faint candle ember hint near bottom sill
      const ember = ctx.createRadialGradient(128, 220, 6, 128, 220, 88);
      ember.addColorStop(0, 'rgba(255, 176, 86, 0.28)');
      ember.addColorStop(1, 'rgba(255, 176, 86, 0)');
      ctx.fillStyle = ember;
      ctx.fillRect(0, 0, size, size);
    }

    // Subtle frosted pane edges
    ctx.strokeStyle = lit ? 'rgba(255, 240, 200, 0.28)' : 'rgba(202, 224, 252, 0.34)';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, size - 14, size - 14);

    return finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
  };

  return {
    sleeping: buildWin(false),
    lit: buildWin(true)
  };
}

// ---------------------------------------------------------------------------
// 7. Antique Astronomical Golden Clockface (VIP Clocktower Manor)
// ---------------------------------------------------------------------------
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
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();

  // Inner midnight celestial ring
  ctx.strokeStyle = '#273a64';
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.arc(128, 128, 62, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#3b2210';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(128, 128, 116, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#2a1608';
    ctx.lineWidth = i % 3 === 0 ? 8 : 4;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 84, 128 + Math.sin(a) * 84);
    ctx.lineTo(128 + Math.cos(a) * 108, 128 + Math.sin(a) * 108);
    ctx.stroke();
  }

  // Ornate hands near Christmas Midnight (11:55)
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
  ctx.lineTo(128, 42);
  ctx.stroke();

  ctx.fillStyle = '#a82230';
  ctx.beginPath();
  ctx.arc(128, 128, 10, 0, Math.PI * 2);
  ctx.fill();

  return finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
}

// ---------------------------------------------------------------------------
// 8. Ornate Baroque Gold-Filigree Sleigh Panel + Embroidered Reindeer Blanket + Shop Signs!
// ---------------------------------------------------------------------------
function createSleighFiligreeTexture() {
  const w = 256;
  const h = 128;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // Deep royal crimson lacquer base with subtle painterly velvet sheen
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#aa1e2e');
  g.addColorStop(0.45, '#8c1524');
  g.addColorStop(1, '#580b16');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Ornate antique gold double border & baroque scrollwork curves
  ctx.strokeStyle = '#f2c96b';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 12, w - 20, h - 24);
  ctx.strokeStyle = 'rgba(255, 224, 138, 0.65)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 20, w - 36, h - 40);

  // Flowing golden baroque flourishes
  ctx.strokeStyle = '#f6d27a';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(32, h * 0.5);
  ctx.bezierCurveTo(68, 24, 108, h - 24, 128, h * 0.5);
  ctx.bezierCurveTo(148, 24, 188, h - 24, w - 32, h * 0.5);
  ctx.stroke();

  // Golden snowflake medallion in center
  ctx.save();
  ctx.translate(w * 0.5, h * 0.5);
  ctx.strokeStyle = '#ffe496';
  ctx.lineWidth = 2.6;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 24, Math.sin(a) * 24);
    ctx.stroke();
  }
  ctx.fillStyle = '#fff0b8';
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  return finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
}

function createSaddleBlanketTexture() {
  const size = 128;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#991b2b';
  ctx.fillRect(0, 0, size, size);

  // Deep forest-emerald inner border & gold Nordic zigzag trim
  ctx.fillStyle = '#184d38';
  ctx.fillRect(0, size - 26, size, 16);
  ctx.fillStyle = '#f2c866';
  ctx.fillRect(0, size - 10, size, 10);
  ctx.fillRect(0, size - 30, size, 4);

  // Delicate ivory-gold Nordic snowflakes
  ctx.strokeStyle = '#ffe9b2';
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
  ctx.beginPath();
  ctx.arc(w * 0.5, 34, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fff3d4';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, w * 0.5, 68);

  return finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
}

// ---------------------------------------------------------------------------
// 9. Soft Tabletop Diorama Contact Ambient Occlusion Disc (Tiny Glade Grounding!)
// ---------------------------------------------------------------------------
function createContactAOTexture() {
  const size = 128;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 12, 64, 64, 62);
  g.addColorStop(0, 'rgba(18, 28, 58, 0.62)');
  g.addColorStop(0.55, 'rgba(22, 34, 68, 0.34)');
  g.addColorStop(1, 'rgba(22, 34, 68, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
}

// ---------------------------------------------------------------------------
// 10. Patterned Gift Wraps + Soft Candlelight / Sparkle / Bokeh Sprites
// ---------------------------------------------------------------------------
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
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 8, 0);
      ctx.lineTo(i + 8 - size, size);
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
  ctx.moveTo(64, 10);
  ctx.lineTo(69, 58);
  ctx.lineTo(118, 64);
  ctx.lineTo(69, 70);
  ctx.lineTo(64, 118);
  ctx.lineTo(59, 70);
  ctx.lineTo(10, 64);
  ctx.lineTo(59, 58);
  ctx.closePath();
  ctx.fill();

  return finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
}

// Glowing Golden Musical Eighth-Note Sprite (bursts out of chimneys on PERFECT! rhythm drops!)
function createMusicNoteSprite() {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');

  // Soft warm golden aura behind the note
  const g = ctx.createRadialGradient(64, 68, 4, 64, 64, 56);
  g.addColorStop(0, 'rgba(255, 246, 200, 0.85)');
  g.addColorStop(0.45, 'rgba(255, 206, 98, 0.35)');
  g.addColorStop(1, 'rgba(255, 180, 70, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  // Crisp glowing ♪ musical eighth note silhouette
  ctx.fillStyle = '#fff9df';
  ctx.strokeStyle = '#fff9df';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Oval notehead
  ctx.save();
  ctx.translate(48, 88);
  ctx.rotate(-0.34);
  ctx.beginPath();
  ctx.ellipse(0, 0, 19, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Stem & graceful curved flag
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(62, 84);
  ctx.lineTo(62, 26);
  ctx.quadraticCurveTo(96, 36, 94, 62);
  ctx.stroke();

  return finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
}

// ---------------------------------------------------------------------------
// 11. Painterly Nordic Twilight + Warm Hearth Bounce PMREM Environment Map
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
          vec3 ground = vec3(0.11, 0.12, 0.21);
          vec3 horizon = vec3(0.24, 0.34, 0.54);
          vec3 zenith = vec3(0.03, 0.06, 0.16);
          vec3 col = mix(ground, horizon, smoothstep(0.32, 0.54, h));
          col = mix(col, zenith, smoothstep(0.54, 0.92, h));
          // Soft aurora tint overhead & warm amber village glow below
          float aur = exp(-pow((vDir.y - 0.28) * 6.0, 2.0));
          col += vec3(0.18, 0.72, 0.58) * aur * 0.55;
          float warm = exp(-pow((vDir.y + 0.04) * 7.0, 2.0));
          col += vec3(1.15, 0.72, 0.36) * warm * 0.68;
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
    windows: createWindowTextures(),
    clockface: createClockfaceTexture(),
    sleighFiligree: createSleighFiligreeTexture(),
    saddleBlanket: createSaddleBlanketTexture(),
    contactAO: createContactAOTexture(),
    shopSigns: [
      createShopSignTexture('BAKERY', 0xe59c42),
      createShopSignTexture('TOYSHOP', 0xc93a44),
      createShopSignTexture('COCOA', 0x388864)
    ],
    chimneyBrick: createWallPack(0x93493f, 'brick'),
    vipBrick: createWallPack(0xb88b52, 'brick'),
    stoneWall: createWallPack(0x737d90, 'stone'),
    walls: [
      createWallPack(0xeedfc4, 'timber'), // Warm cream limewash & walnut timber
      createWallPack(0xa86842, 'logs'),   // Honey cedar alpine logs
      createWallPack(0xd8b892, 'timber'), // Spiced ochre storybook plaster
      createWallPack(0x9fb0a4, 'timber'), // Soft Nordic sage plaster
      createWallPack(0xc07268, 'timber')  // Muted alpine terracotta-rose plaster
    ],
    vipWall: createWallPack(0xf4e8d2, 'timber'),
    roofs: [
      createShinglePack(0x8e2d34), // Warm storybook crimson slate
      createShinglePack(0x27584a), // Deep pine-verdigris shingle
      createShinglePack(0x3a4d6b), // Weathered alpine blue-slate
      createShinglePack(0x924732)  // Toasted terracotta shingle
    ],
    vipRoof: createShinglePack(0x2b625c), // Patinated storybook verdigris copper!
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
