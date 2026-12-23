import * as THREE from '../vendor/three.module.min.js';

// Procedural PBR Texture Studio & Twilight Aurora PMREM Environment Generator
// Produces paired Albedo + Bump + Roughness textures so ZERO surfaces look like flat untextured primitives.

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTexture(canvas, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Deterministic pseudo-random helper for clean consistent textures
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

// ---------------------------------------------------------------------------
// 1. Sparkling Snow Surface (Albedo + Bump + Sparkle Roughness)
// ---------------------------------------------------------------------------
function createSnowTextures() {
  const size = 256;
  const colC = makeCanvas(size, size);
  const bumpC = makeCanvas(size, size);
  const roughC = makeCanvas(size, size);
  const cCtx = colC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  const rand = mulberry32(101);

  cCtx.fillStyle = '#e5effc';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#c8c8c8';
  rCtx.fillRect(0, 0, size, size);

  // Soft wind-blown snow drifts
  for (let i = 0; i < 42; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 28 + rand() * 58;
    const ry = 10 + rand() * 22;
    const bright = rand() > 0.45;
    const g = cCtx.createRadialGradient(x, y, 2, x, y, rx);
    g.addColorStop(0, bright ? 'rgba(255,255,255,0.42)' : 'rgba(182,206,240,0.28)');
    g.addColorStop(1, 'rgba(229,239,252,0)');
    cCtx.save();
    cCtx.scale(1, ry / rx);
    cCtx.fillStyle = g;
    cCtx.beginPath();
    cCtx.arc(x, y * (rx / ry), rx, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.restore();

    const bg = bCtx.createRadialGradient(x, y, 2, x, y, rx);
    bg.addColorStop(0, bright ? 'rgba(220,220,220,0.45)' : 'rgba(60,60,60,0.35)');
    bg.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = bg;
    bCtx.beginPath();
    bCtx.arc(x, y, rx * 0.8, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Crisp frost crystal glints (low roughness sparkles!)
  for (let i = 0; i < 420; i++) {
    const x = Math.floor(rand() * size);
    const y = Math.floor(rand() * size);
    const isGlint = rand() > 0.72;
    cCtx.fillStyle = isGlint ? 'rgba(255,255,255,0.9)' : 'rgba(196,218,246,0.45)';
    cCtx.fillRect(x, y, isGlint ? 2 : 1, isGlint ? 2 : 1);
    if (isGlint) {
      rCtx.fillStyle = '#222222';
      rCtx.fillRect(x, y, 2, 2);
      bCtx.fillStyle = '#e8e8e8';
      bCtx.fillRect(x, y, 2, 2);
    }
  }

  return {
    map: finalizeTexture(colC, { repeatX: 28, repeatY: 44, srgb: true }),
    bumpMap: finalizeTexture(bumpC, { repeatX: 28, repeatY: 44, srgb: false }),
    roughnessMap: finalizeTexture(roughC, { repeatX: 28, repeatY: 44, srgb: false })
  };
}

// ---------------------------------------------------------------------------
// 2. Frosted Cobblestone Road with Wet Icy Specular Patches & Snow Curbs
// ---------------------------------------------------------------------------
function createRoadTextures() {
  const w = 256;
  const h = 256;
  const colC = makeCanvas(w, h);
  const bumpC = makeCanvas(w, h);
  const roughC = makeCanvas(w, h);
  const cCtx = colC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  const rand = mulberry32(202);

  // Frosty mortar base
  cCtx.fillStyle = '#3b4b69';
  cCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#323232';
  bCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#b8b8b8';
  rCtx.fillRect(0, 0, w, h);

  // Hand-laid cobblestone pavers with warm/cool variation
  const rows = 12;
  const rowH = h / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 7;
    const colW = w / cols;
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const tone = 72 + Math.floor(rand() * 34);
      const warmShift = rand() > 0.72 ? 10 : 0;
      cCtx.fillStyle = `rgb(${tone + warmShift}, ${tone + 14}, ${tone + 36})`;
      cCtx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);

      // Subtle snow highlight along top edge of each stone
      cCtx.fillStyle = 'rgba(225, 240, 255, 0.28)';
      cCtx.fillRect(x + 2, y + 2, colW - 4, 3);

      bCtx.fillStyle = `rgb(${165 + Math.floor(rand() * 55)}, ${165 + Math.floor(rand() * 55)}, ${165 + Math.floor(rand() * 55)})`;
      bCtx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);

      // Glossy icy stones reflect lanterns & aurora!
      const gloss = rand() > 0.4 ? 52 : 125;
      rCtx.fillStyle = `rgb(${gloss}, ${gloss}, ${gloss})`;
      rCtx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
    }
  }

  // Glossy frozen glaze strip down center (catches sleigh lantern & aurora reflection!)
  const glaze = cCtx.createLinearGradient(w * 0.25, 0, w * 0.75, 0);
  glaze.addColorStop(0, 'rgba(130, 195, 255, 0)');
  glaze.addColorStop(0.5, 'rgba(165, 220, 255, 0.22)');
  glaze.addColorStop(1, 'rgba(130, 195, 255, 0)');
  cCtx.fillStyle = glaze;
  cCtx.fillRect(0, 0, w, h);

  const rGlaze = rCtx.createLinearGradient(w * 0.2, 0, w * 0.8, 0);
  rGlaze.addColorStop(0, 'rgba(24,24,24,0)');
  rGlaze.addColorStop(0.5, 'rgba(24,24,24,0.72)');
  rGlaze.addColorStop(1, 'rgba(24,24,24,0)');
  rCtx.fillStyle = rGlaze;
  rCtx.fillRect(0, 0, w, h);

  // Festive red-and-white curb trim + snow-drifted road shoulders
  const snowL = cCtx.createLinearGradient(0, 0, 44, 0);
  snowL.addColorStop(0, 'rgba(244, 249, 255, 0.98)');
  snowL.addColorStop(0.65, 'rgba(232, 243, 255, 0.82)');
  snowL.addColorStop(1, 'rgba(232, 243, 255, 0)');
  cCtx.fillStyle = snowL;
  cCtx.fillRect(0, 0, 44, h);

  const snowR = cCtx.createLinearGradient(w, 0, w - 44, 0);
  snowR.addColorStop(0, 'rgba(244, 249, 255, 0.98)');
  snowR.addColorStop(0.65, 'rgba(232, 243, 255, 0.82)');
  snowR.addColorStop(1, 'rgba(232, 243, 255, 0)');
  cCtx.fillStyle = snowR;
  cCtx.fillRect(w - 44, 0, 44, h);

  // Subtle festive crimson/white curb ticks inside the shoulder
  for (let i = 0; i < 8; i++) {
    cCtx.fillStyle = i % 2 === 0 ? 'rgba(218, 44, 58, 0.85)' : 'rgba(255, 250, 244, 0.92)';
    cCtx.fillRect(24, i * 32, 9, 32);
    cCtx.fillRect(w - 33, i * 32, 9, 32);
  }

  return {
    map: finalizeTexture(colC, { repeatX: 1, repeatY: 32, srgb: true }),
    bumpMap: finalizeTexture(bumpC, { repeatX: 1, repeatY: 32, srgb: false }),
    roughnessMap: finalizeTexture(roughC, { repeatX: 1, repeatY: 32, srgb: false })
  };
}

// ---------------------------------------------------------------------------
// 3. Cracked Translucent Glacial Ice Texture (Frozen Canal & Skating Pond!)
// ---------------------------------------------------------------------------
function createIceTextures() {
  const size = 256;
  const colC = makeCanvas(size, size);
  const bumpC = makeCanvas(size, size);
  const cCtx = colC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  const rand = mulberry32(303);

  const grad = cCtx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#5ec2f2');
  grad.addColorStop(0.5, '#8ee0ff');
  grad.addColorStop(1, '#4ca6df');
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  // Soft frozen clouds under the ice
  for (let i = 0; i < 18; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 44;
    const g = cCtx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(220, 248, 255, 0.35)');
    g.addColorStop(1, 'rgba(220, 248, 255, 0)');
    cCtx.fillStyle = g;
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();
  }

  // Crisp glowing glacial fracture lines
  cCtx.strokeStyle = 'rgba(235, 252, 255, 0.72)';
  cCtx.lineWidth = 1.6;
  bCtx.strokeStyle = '#ffffff';
  bCtx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    let x = rand() * size;
    let y = rand() * size;
    cCtx.beginPath();
    bCtx.beginPath();
    cCtx.moveTo(x, y);
    bCtx.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      x += (rand() - 0.5) * 90;
      y += (rand() - 0.5) * 90;
      cCtx.lineTo(x, y);
      bCtx.lineTo(x, y);
    }
    cCtx.stroke();
    bCtx.stroke();
  }

  return {
    map: finalizeTexture(colC, { repeatX: 4, repeatY: 16, srgb: true }),
    bumpMap: finalizeTexture(bumpC, { repeatX: 4, repeatY: 16, srgb: false })
  };
}

// ---------------------------------------------------------------------------
// 4. Cottage Walls (Tudor Plaster / Gingerbread Planks / Warm Brick)
// ---------------------------------------------------------------------------
function createWallTexture(baseHex, style = 'timber') {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rand = mulberry32(baseHex & 0xffff);

  ctx.fillStyle = `#${baseHex.toString(16).padStart(6, '0')}`;
  ctx.fillRect(0, 0, size, size);

  if (style === 'planks') {
    // Cozy warm gingerbread horizontal wood planks
    for (let y = 0; y < size; y += 24) {
      const shade = (rand() - 0.5) * 18;
      ctx.fillStyle = shade > 0 ? `rgba(255,235,205,${shade / 200})` : `rgba(30,15,5,${-shade / 160})`;
      ctx.fillRect(0, y, size, 23);
      ctx.fillStyle = 'rgba(38, 18, 8, 0.45)';
      ctx.fillRect(0, y + 22, size, 2);
      // Subtle wood grain streaks
      for (let g = 0; g < 6; g++) {
        ctx.fillStyle = 'rgba(55, 25, 10, 0.14)';
        ctx.fillRect(rand() * size, y + 3 + rand() * 16, 26 + rand() * 60, 1.5);
      }
    }
  } else if (style === 'brick') {
    const bh = 20;
    const bw = 42;
    for (let row = 0; row < Math.ceil(size / bh); row++) {
      const off = (row % 2) * (bw * 0.5);
      for (let col = -1; col <= Math.ceil(size / bw); col++) {
        const bx = col * bw + off;
        const by = row * bh;
        const d = Math.floor((rand() - 0.5) * 28);
        ctx.fillStyle = d > 0 ? `rgba(255,220,190,${d / 220})` : `rgba(20,10,15,${-d / 180})`;
        ctx.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
      }
      ctx.fillStyle = 'rgba(225, 232, 245, 0.32)';
      ctx.fillRect(0, row * bh, size, 2);
    }
  } else {
    // Alpine stucco plaster + dark timber cross-framing
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(40,30,25,0.08)';
      ctx.fillRect(rand() * size, rand() * size, 4, 4);
    }
    ctx.strokeStyle = 'rgba(72, 42, 24, 0.78)';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, size - 14, size - 14);
    ctx.beginPath();
    ctx.moveTo(0, size * 0.5);
    ctx.lineTo(size, size * 0.5);
    ctx.moveTo(size * 0.5, 0);
    ctx.lineTo(size * 0.5, size);
    ctx.stroke();
  }

  // Snow frost settled at the very bottom foundation edge
  const frost = ctx.createLinearGradient(0, size - 28, 0, size);
  frost.addColorStop(0, 'rgba(235, 245, 255, 0)');
  frost.addColorStop(1, 'rgba(235, 245, 255, 0.52)');
  ctx.fillStyle = frost;
  ctx.fillRect(0, size - 28, size, 28);

  return finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true });
}

// ---------------------------------------------------------------------------
// 5. Roof Shingles + Pine Needles + Festive Gift Wrapping Patterns
// ---------------------------------------------------------------------------
function createShingleTexture(hexColor) {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rand = mulberry32(hexColor & 0xffff);
  ctx.fillStyle = `#${hexColor.toString(16).padStart(6, '0')}`;
  ctx.fillRect(0, 0, size, size);

  for (let row = 0; row < 12; row++) {
    const y = row * 22;
    const off = (row % 2) * 16;
    for (let col = -1; col < 9; col++) {
      const x = col * 32 + off;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.16)';
      ctx.fillRect(x + 1, y + 1, 30, 19);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(x, y + 20, 32, 2);
    }
  }
  return finalizeTexture(c, { repeatX: 2, repeatY: 2, srgb: true });
}

function createPineFoliageTexture() {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rand = mulberry32(707);

  ctx.fillStyle = '#124e33';
  ctx.fillRect(0, 0, size, size);

  // Layered pine needle clusters with frosted blue-green tips
  for (let i = 0; i < 900; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 8 + rand() * 14;
    const colors = ['#0d3b26', '#1b6b45', '#248256', '#3ca372', '#d7ecff'];
    const pick = rand() > 0.87 ? 4 : Math.floor(rand() * 4);
    ctx.strokeStyle = colors[pick];
    ctx.lineWidth = pick === 4 ? 1.8 : 2.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 10, y + len);
    ctx.stroke();
  }

  // Thick frosted snow band near top & bottom fringe
  const topSnow = ctx.createLinearGradient(0, 0, 0, 58);
  topSnow.addColorStop(0, 'rgba(244, 250, 255, 0.96)');
  topSnow.addColorStop(0.55, 'rgba(232, 245, 255, 0.72)');
  topSnow.addColorStop(1, 'rgba(232, 245, 255, 0)');
  ctx.fillStyle = topSnow;
  ctx.fillRect(0, 0, size, 58);

  return finalizeTexture(c, { repeatX: 2, repeatY: 1, srgb: true });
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
    // Festive diagonal candy stripes
    for (let i = -size; i < size * 2; i += 24) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 10, 0);
      ctx.lineTo(i + 10 - size, size);
      ctx.lineTo(i - size, size);
      ctx.closePath();
      ctx.fill();
    }
  } else if (patternIdx % 3 === 1) {
    // Snowflakes / festive dots
    for (let y = 16; y < size; y += 32) {
      for (let x = 16; x < size; x += 32) {
        ctx.beginPath();
        ctx.arc(x + ((y / 32) % 2) * 16, y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // Classic holiday tartan plaid
    for (let i = 0; i < size; i += 32) {
      ctx.fillRect(i, 0, 8, size);
      ctx.fillRect(0, i, size, 8);
    }
  }
  ctx.globalAlpha = 1;
  return finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true });
}

// ---------------------------------------------------------------------------
// 6. Soft Glow, Bokeh Snowflake & Starburst Sprites (Zero Hard Squares!)
// ---------------------------------------------------------------------------
function createRadialGlowSprite(innerColor, midColor, outerColor) {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.32, midColor);
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true });
}

function createStarSparkSprite() {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 1, 64, 64, 58);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,244,195,0.85)');
  g.addColorStop(1, 'rgba(255,210,120,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  // Crisp 4-point star flare cross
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

  return finalizeTexture(c, { repeatX: 1, repeatY: 1, srgb: true });
}

// ---------------------------------------------------------------------------
// 7. Procedural Twilight Aurora Environment Map (for Metallic Gold & Glossy Ice!)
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
          vec3 ground = vec3(0.12, 0.16, 0.28);
          vec3 horizon = vec3(0.26, 0.42, 0.68);
          vec3 zenith = vec3(0.04, 0.08, 0.22);
          vec3 col = mix(ground, horizon, smoothstep(0.35, 0.54, h));
          col = mix(col, zenith, smoothstep(0.54, 0.92, h));
          // Aurora reflection ribbon
          float aur = exp(-pow((vDir.y - 0.28) * 6.0, 2.0));
          col += vec3(0.18, 0.95, 0.72) * aur * 0.9;
          // Warm festive village bounce below horizon
          float warm = exp(-pow((vDir.y + 0.08) * 8.0, 2.0));
          col += vec3(1.1, 0.72, 0.32) * warm * 0.55;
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
    pineMap: createPineFoliageTexture(),
    chimneyBrick: createWallTexture(0x8c3b34, 'brick'),
    vipBrick: createWallTexture(0xc2934e, 'brick'),
    walls: [
      createWallTexture(0x9a5a38, 'planks'),
      createWallTexture(0xece0cc, 'timber'),
      createWallTexture(0xb45558, 'planks'),
      createWallTexture(0x3a6f7c, 'timber'),
      createWallTexture(0xcf9a5b, 'planks')
    ],
    vipWall: createWallTexture(0xf7ead2, 'timber'),
    roofs: [
      createShingleTexture(0x8e2230),
      createShingleTexture(0x1b5642),
      createShingleTexture(0x453162),
      createShingleTexture(0x9e3e28)
    ],
    vipRoof: createShingleTexture(0xab1b34),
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
      'rgba(255,186,78,0.42)',
      'rgba(255,140,40,0)'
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
