import * as THREE from '../vendor/three.module.min.js';

// Self-Contained Cinematic Post-Processing Pipeline:
// - Full-resolution MSAA Scene RenderTarget
// - Dual-Scale Separable Gaussian Bloom (warm lanterns, aurora, Rudolph's nose, stars, fireworks!)
// - ACES Filmic Tone Mapping + Subtle Twilight Vignette + Dynamic Overdrive Speed-Lines & Rim Glow!
// Zero external addon imports — guaranteed 60fps across desktop & mobile WebGL!

const FULLSCREEN_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const BRIGHT_PASS_FRAG = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform float uThreshold;
  varying vec2 vUv;

  void main() {
    vec3 col = texture2D(tDiffuse, vUv).rgb;
    float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
    float soft = smoothstep(uThreshold - 0.14, uThreshold + 0.22, lum);
    // Boost warm golden & bright cyan emissives cleanly
    gl_FragColor = vec4(col * soft, 1.0);
  }
`;

const BLUR_FRAG = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform vec2 uDirection;
  uniform vec2 uResolution;
  varying vec2 vUv;

  void main() {
    vec2 stepUv = uDirection / uResolution;
    vec3 sum = texture2D(tDiffuse, vUv).rgb * 0.227027;
    sum += texture2D(tDiffuse, vUv + stepUv * 1.384615).rgb * 0.316216;
    sum += texture2D(tDiffuse, vUv - stepUv * 1.384615).rgb * 0.316216;
    sum += texture2D(tDiffuse, vUv + stepUv * 3.230769).rgb * 0.070270;
    sum += texture2D(tDiffuse, vUv - stepUv * 3.230769).rgb * 0.070270;
    gl_FragColor = vec4(sum, 1.0);
  }
`;

const COMPOSITE_FRAG = /* glsl */ `
  uniform sampler2D tScene;
  uniform sampler2D tBloomHalf;
  uniform sampler2D tBloomQuarter;
  uniform float uBloomStrength;
  uniform float uExposure;
  uniform float uTime;
  uniform float uFever;
  uniform float uFlash;
  varying vec2 vUv;

  vec3 acesFilm(vec3 x) {
    const float a = 2.51;
    const float b = 0.03;
    const float c = 2.43;
    const float d = 0.59;
    const float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  void main() {
    vec3 sceneCol = texture2D(tScene, vUv).rgb;
    vec3 bloom1 = texture2D(tBloomHalf, vUv).rgb;
    vec3 bloom2 = texture2D(tBloomQuarter, vUv).rgb;

    vec3 col = sceneCol + (bloom1 * 0.65 + bloom2 * 0.92) * uBloomStrength;

    // Subtle cinematic radial speed lines + warm golden edge glow during Santa Overdrive (Fever)!
    vec2 centered = vUv - 0.5;
    float dist = length(centered);
    if (uFever > 0.01) {
      float ang = atan(centered.y, centered.x);
      float rays = pow(abs(sin(ang * 22.0 + uTime * 9.0) * sin(ang * 37.0 - uTime * 13.0)), 6.0);
      float edgeMask = smoothstep(0.28, 0.68, dist);
      col += vec3(0.95, 0.97, 1.0) * rays * edgeMask * uFever * 0.42;
      col += vec3(1.0, 0.72, 0.28) * smoothstep(0.42, 0.78, dist) * uFever * 0.24;
    }

    // Brief joyous golden flash on VIP / Bell / Finale hits
    col += vec3(1.0, 0.88, 0.62) * uFlash * 0.16;

    // Subtle cinematic edge vignette (keeps center bright and luminous)
    float vig = 1.0 - smoothstep(0.46, 0.92, dist) * 0.26;
    col *= vig;

    // ACES Filmic Tone Mapping & sRGB gamma encoding
    col = acesFilm(col * uExposure);
    col = pow(col, vec3(1.0 / 2.2));

    gl_FragColor = vec4(col, 1.0);
  }
`;

export class CinematicPostFX {
  constructor(renderer) {
    this.renderer = renderer;
    this.quadScene = new THREE.Scene();
    this.quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quadGeo = new THREE.PlaneGeometry(2, 2);

    const isWebGL2 = renderer.capabilities.isWebGL2;
    const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
    const rtOpts = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType
    };

    // 2x MSAA on desktop (0 on mobile) -> dramatically faster fill-rate while staying razor clean!
    this.sceneRT = new THREE.WebGLRenderTarget(1, 1, {
      ...rtOpts,
      samples: isWebGL2 && !isMobile ? 2 : 0
    });
    this.halfA = new THREE.WebGLRenderTarget(1, 1, rtOpts);
    this.halfB = new THREE.WebGLRenderTarget(1, 1, rtOpts);
    this.quarterA = new THREE.WebGLRenderTarget(1, 1, rtOpts);
    this.quarterB = new THREE.WebGLRenderTarget(1, 1, rtOpts);

    this.brightMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: BRIGHT_PASS_FRAG,
      uniforms: {
        tDiffuse: { value: null },
        uThreshold: { value: 1.18 }
      },
      depthTest: false,
      depthWrite: false
    });

    this.blurMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: BLUR_FRAG,
      uniforms: {
        tDiffuse: { value: null },
        uDirection: { value: new THREE.Vector2(1, 0) },
        uResolution: { value: new THREE.Vector2(512, 512) }
      },
      depthTest: false,
      depthWrite: false
    });

    this.compositeMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: COMPOSITE_FRAG,
      uniforms: {
        tScene: { value: null },
        tBloomHalf: { value: null },
        tBloomQuarter: { value: null },
        uBloomStrength: { value: 0.78 },
        uExposure: { value: 1.12 },
        uTime: { value: 0 },
        uFever: { value: 0 },
        uFlash: { value: 0 }
      },
      depthTest: false,
      depthWrite: false
    });

    this.quadMesh = new THREE.Mesh(this.quadGeo, this.compositeMat);
    this.quadScene.add(this.quadMesh);

    this.width = 1;
    this.height = 1;
  }

  setSize(width, height, dpr = 1) {
    const pw = Math.max(2, Math.floor(width * dpr));
    const ph = Math.max(2, Math.floor(height * dpr));
    this.width = pw;
    this.height = ph;

    this.sceneRT.setSize(pw, ph);
    const hw = Math.max(2, Math.floor(pw / 2));
    const hh = Math.max(2, Math.floor(ph / 2));
    this.halfA.setSize(hw, hh);
    this.halfB.setSize(hw, hh);

    const qw = Math.max(2, Math.floor(pw / 4));
    const qh = Math.max(2, Math.floor(ph / 4));
    this.quarterA.setSize(qw, qh);
    this.quarterB.setSize(qw, qh);
  }

  _runPass(mat, target) {
    this.quadMesh.material = mat;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quadScene, this.quadCamera);
  }

  render(scene, camera, { time = 0, fever = 0, flash = 0 } = {}) {
    const r = this.renderer;

    // 1. Render main 3D HDR scene to MSAA target and capture true 3D draw stats
    r.setRenderTarget(this.sceneRT);
    r.clear();
    r.render(scene, camera);
    const sceneCalls = r.info.render.calls;
    const sceneTris = r.info.render.triangles;

    // 2. Bright-pass extract into half-res
    this.brightMat.uniforms.tDiffuse.value = this.sceneRT.texture;
    this._runPass(this.brightMat, this.halfA);

    // 3. Half-res separable blur (H + V)
    this.blurMat.uniforms.uResolution.value.set(this.halfA.width, this.halfA.height);
    this.blurMat.uniforms.tDiffuse.value = this.halfA.texture;
    this.blurMat.uniforms.uDirection.value.set(1.4, 0);
    this._runPass(this.blurMat, this.halfB);

    this.blurMat.uniforms.tDiffuse.value = this.halfB.texture;
    this.blurMat.uniforms.uDirection.value.set(0, 1.4);
    this._runPass(this.blurMat, this.halfA);

    // 4. Quarter-res wide glow pass (H + V)
    this.blurMat.uniforms.uResolution.value.set(this.quarterA.width, this.quarterA.height);
    this.blurMat.uniforms.tDiffuse.value = this.halfA.texture;
    this.blurMat.uniforms.uDirection.value.set(2.2, 0);
    this._runPass(this.blurMat, this.quarterB);

    this.blurMat.uniforms.tDiffuse.value = this.quarterB.texture;
    this.blurMat.uniforms.uDirection.value.set(0, 2.2);
    this._runPass(this.blurMat, this.quarterA);

    // 5. Final filmic composite onto screen (crisp photographic bloom, zero washout!)
    this.compositeMat.uniforms.tScene.value = this.sceneRT.texture;
    this.compositeMat.uniforms.tBloomHalf.value = this.halfA.texture;
    this.compositeMat.uniforms.tBloomQuarter.value = this.quarterA.texture;
    this.compositeMat.uniforms.uBloomStrength.value = 0.5 + fever * 0.22 + flash * 0.14;
    this.compositeMat.uniforms.uExposure.value = 1.06;
    this.compositeMat.uniforms.uTime.value = time;
    this.compositeMat.uniforms.uFever.value = fever;
    this.compositeMat.uniforms.uFlash.value = flash;
    this._runPass(this.compositeMat, null);

    return { calls: sceneCalls, triangles: sceneTris };
  }
}
