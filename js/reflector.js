import * as THREE from '../vendor/three.module.min.js';

// Real-Time Planar Mirror Reflection Engine for Damp Storybook Cobblestones & Moonlit Ice Ponds!
// Throttled cleanly at 30Hz (0.36x target, shadowMap autoUpdate suspended during reflection pass)
// with restrained, painterly Fresnel sheen so lanterns, arches, lit windows & sleigh reflect organically.

export class PlanarReflector {
  constructor(planeY = 0.08, { isMobile = false, useHalfFloat = false } = {}) {
    this.planeY = planeY;
    this.isMobile = isMobile;
    this.updateStride = isMobile ? 3 : 2; // 20Hz on mobile, 30Hz on desktop!
    this.rt = new THREE.WebGLRenderTarget(256, 256, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: useHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType
    });

    this.virtualCamera = new THREE.PerspectiveCamera();
    this.textureMatrix = new THREE.Matrix4();
    this._biasMatrix = new THREE.Matrix4().set(
      0.5, 0.0, 0.0, 0.5,
      0.0, 0.5, 0.0, 0.5,
      0.0, 0.0, 0.5, 0.5,
      0.0, 0.0, 0.0, 1.0
    );
    this._lookAtPos = new THREE.Vector3();
    this._camDir = new THREE.Vector3();
    this._clipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -planeY);
    this.reflectorMeshes = [];
    this.hiddenDuringReflection = [];
    this._frameCounter = 0;
  }

  setSize(width, height) {
    const scale = this.isMobile ? 0.26 : 0.36;
    const minDim = this.isMobile ? 128 : 192;
    const rw = Math.max(minDim, Math.floor(width * scale));
    const rh = Math.max(minDim, Math.floor(height * scale));
    this.rt.setSize(rw, rh);
  }

  registerMesh(mesh) {
    this.reflectorMeshes.push(mesh);
  }

  registerHidden(obj) {
    this.hiddenDuringReflection.push(obj);
  }

  renderReflection(renderer, scene, camera) {
    this._frameCounter++;
    if (this._frameCounter > 2 && this._frameCounter % this.updateStride !== 0) {
      return;
    }

    const vCam = this.virtualCamera;
    vCam.fov = camera.fov;
    vCam.aspect = camera.aspect;
    vCam.near = camera.near;
    vCam.far = 250;
    vCam.updateProjectionMatrix();

    vCam.position.copy(camera.position);
    vCam.position.y = 2 * this.planeY - camera.position.y;

    camera.getWorldDirection(this._camDir);
    this._camDir.y = -this._camDir.y;
    this._lookAtPos.copy(vCam.position).add(this._camDir);

    vCam.up.set(0, 1, 0);
    vCam.lookAt(this._lookAtPos);
    vCam.updateMatrixWorld(true);
    vCam.matrixWorldInverse.copy(vCam.matrixWorld).invert();

    this.textureMatrix.copy(this._biasMatrix);
    this.textureMatrix.multiply(vCam.projectionMatrix);
    this.textureMatrix.multiply(vCam.matrixWorldInverse);

    for (const m of this.reflectorMeshes) m.visible = false;
    const prevHidden = [];
    for (let i = 0; i < this.hiddenDuringReflection.length; i++) {
      const obj = this.hiddenDuringReflection[i];
      prevHidden[i] = obj.visible;
      obj.visible = false;
    }

    const prevClip = renderer.clippingPlanes;
    const prevShadow = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    renderer.clippingPlanes = [this._clipPlane];
    renderer.setRenderTarget(this.rt);
    renderer.clear();
    renderer.render(scene, vCam);
    renderer.clippingPlanes = prevClip;
    renderer.shadowMap.autoUpdate = prevShadow;

    for (const m of this.reflectorMeshes) m.visible = true;
    for (let i = 0; i < this.hiddenDuringReflection.length; i++) {
      this.hiddenDuringReflection[i].visible = prevHidden[i];
    }
  }

  // Handcrafted Damp Frosty Cobblestone Lane (organic alpha-feathered snowdrifts, zero bright seam!)
  createReflectiveRoadMaterial({ map, normalMap, reflMask }) {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      uniforms: {
        tDiffuse: { value: map },
        tNormal: { value: normalMap },
        tMask: { value: reflMask },
        tReflect: { value: this.rt.texture },
        uTexMatrix: { value: this.textureMatrix },
        uFogColor: { value: new THREE.Color(0x121d38) },
        uFogDensity: { value: 0.0052 },
        uReflectStrength: { value: 0.44 }
      },
      vertexShader: /* glsl */ `
        uniform mat4 uTexMatrix;
        varying vec2 vUv;
        varying vec4 vReflUv;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vReflUv = uTexMatrix * wp;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse;
        uniform sampler2D tNormal;
        uniform sampler2D tMask;
        uniform sampler2D tReflect;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        uniform float uReflectStrength;

        varying vec2 vUv;
        varying vec4 vReflUv;
        varying vec3 vWorldPos;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float valueNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        void main() {
          vec2 tiledUv = vec2(vUv.x, vUv.y * 26.0);
          vec3 albedo = texture2D(tDiffuse, tiledUv).rgb;
          vec3 nTex = texture2D(tNormal, tiledUv).rgb * 2.0 - 1.0;
          float mask = texture2D(tMask, tiledUv).r;

          // World-space organic snowdrifts encroaching naturally onto irregular cobblestone margins!
          float wNoise1 = valueNoise(vWorldPos.xz * 0.26);
          float wNoise2 = valueNoise(vWorldPos.xz * 0.68 + 7.3);
          float driftNoise = wNoise1 * 0.66 + wNoise2 * 0.34;

          // Alpha-feather the road edges directly into the real lit snow terrain (ZERO neon-white strip!)
          float edgeDist = min(vUv.x, 1.0 - vUv.x);
          float fadeStart = 0.045 + driftNoise * 0.11;
          float roadAlpha = smoothstep(fadeStart, fadeStart + 0.10, edgeDist);
          if (roadAlpha < 0.01) discard;

          // Delicate patchy frost & wind-blown snow dustings nestled into cobblestone mortar crevices
          float edgeFrost = (1.0 - smoothstep(fadeStart + 0.02, fadeStart + 0.18, edgeDist)) * 0.62;
          float patchDust = smoothstep(0.64, 0.88, driftNoise) * (1.0 - mask * 0.68) * 0.42;
          float snowCover = clamp(edgeFrost + patchDust, 0.0, 0.85);

          // Painterly twilight shading on river cobblestones
          vec3 N = normalize(vec3(nTex.x * 0.40, 1.0, nTex.y * 0.40));
          vec3 L = normalize(vec3(0.45, 0.82, 0.35));
          float diff = max(dot(N, L), 0.0);
          vec3 stoneLit = albedo * (vec3(0.36, 0.40, 0.56) + vec3(0.62, 0.60, 0.66) * diff);

          // Soft Fresnel mirror reflections across exposed damp cobblestones
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float fresnel = pow(1.0 - max(dot(N, viewDir), 0.0), 2.4);
          vec2 reflCoord = vReflUv.xy / max(vReflUv.w, 0.001);
          reflCoord += nTex.xy * 0.008;
          vec3 reflCol = texture2D(tReflect, clamp(reflCoord, 0.002, 0.998)).rgb;

          float reflFactor = clamp((0.24 + fresnel * 0.62) * mask * uReflectStrength * (1.0 - snowCover), 0.0, 0.62);
          vec3 stoneFinal = mix(stoneLit, reflCol * 1.12, reflFactor);

          // Crystalline moonlight glint on wet stone bevels
          vec3 H = normalize(L + viewDir);
          float spec = pow(max(dot(N, H), 0.0), 30.0) * mask * (1.0 - snowCover);
          stoneFinal += vec3(0.92, 0.92, 1.0) * spec * 0.22;

          // Linear-calibrated twilight snow dusting matching the surrounding shadowed valley terrain!
          vec3 snowCol = mix(vec3(0.24, 0.29, 0.44), vec3(0.42, 0.47, 0.62), 0.35 + 0.65 * driftNoise);
          float sparkle = step(0.982, hash21(floor(vWorldPos.xz * 7.5 + viewDir.xz * 3.0))) * snowCover;
          snowCol += vec3(0.38, 0.36, 0.32) * sparkle;

          vec3 col = mix(stoneFinal, snowCol, snowCover);

          // Match scene twilight mist seamlessly
          float fogDist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * fogDist * fogDist);
          col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

          gl_FragColor = vec4(col, roadAlpha);
        }
      `
    });
  }

  // Moonlit Frosted Village Pond & Skating Rink Mirror Ice
  createReflectiveIceMaterial({ map, normalMap, repeatScale = 3.0 }) {
    return new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: map },
        tNormal: { value: normalMap },
        tReflect: { value: this.rt.texture },
        uTexMatrix: { value: this.textureMatrix },
        uRepeat: { value: repeatScale },
        uFogColor: { value: new THREE.Color(0x121d38) },
        uFogDensity: { value: 0.0052 }
      },
      vertexShader: /* glsl */ `
        uniform mat4 uTexMatrix;
        varying vec2 vUv;
        varying vec4 vReflUv;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vReflUv = uTexMatrix * wp;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse;
        uniform sampler2D tNormal;
        uniform sampler2D tReflect;
        uniform float uRepeat;
        uniform vec3 uFogColor;
        uniform float uFogDensity;

        varying vec2 vUv;
        varying vec4 vReflUv;
        varying vec3 vWorldPos;

        void main() {
          vec2 tiledUv = vUv * uRepeat;
          vec3 iceCol = texture2D(tDiffuse, tiledUv).rgb;
          vec3 nTex = texture2D(tNormal, tiledUv).rgb * 2.0 - 1.0;

          vec3 N = normalize(vec3(nTex.x * 0.25, 1.0, nTex.y * 0.25));
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float fresnel = pow(1.0 - max(dot(N, viewDir), 0.0), 2.1);

          vec2 reflCoord = vReflUv.xy / max(vReflUv.w, 0.001);
          reflCoord += nTex.xy * 0.007;
          vec3 reflCol = texture2D(tReflect, clamp(reflCoord, 0.002, 0.998)).rgb;

          float reflMix = clamp(0.42 + fresnel * 0.44, 0.42, 0.84);
          vec3 col = mix(iceCol * 0.62, reflCol * 1.12 + iceCol * 0.14, reflMix);

          float crackGlow = smoothstep(0.66, 0.94, iceCol.r);
          col += vec3(0.55, 0.82, 1.0) * crackGlow * 0.28;

          float fogDist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * fogDist * fogDist);
          col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
  }
}
