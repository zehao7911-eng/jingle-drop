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

  // Handcrafted Damp Frosty Cobblestone Lane (tasteful velvety reflection, zero harsh flicker!)
  createReflectiveRoadMaterial({ map, normalMap, reflMask }) {
    return new THREE.ShaderMaterial({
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

        void main() {
          vec2 tiledUv = vec2(vUv.x, vUv.y * 28.0);
          vec3 albedo = texture2D(tDiffuse, tiledUv).rgb;
          vec3 nTex = texture2D(tNormal, tiledUv).rgb * 2.0 - 1.0;
          float mask = texture2D(tMask, tiledUv).r;

          // Soft painterly moonlit shading + subtle lavender ambient fill
          vec3 N = normalize(vec3(nTex.x * 0.36, 1.0, nTex.y * 0.36));
          vec3 L = normalize(vec3(0.45, 0.82, 0.35));
          float diff = max(dot(N, L), 0.0);
          vec3 litBase = albedo * (vec3(0.44, 0.48, 0.62) + vec3(0.68, 0.68, 0.72) * diff);

          // Restrained Fresnel mirror sheen showing warm village lights softly on damp stones
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float fresnel = pow(1.0 - max(dot(N, viewDir), 0.0), 2.5);
          vec2 reflCoord = vReflUv.xy / max(vReflUv.w, 0.001);
          reflCoord += nTex.xy * 0.009;
          vec3 reflCol = texture2D(tReflect, clamp(reflCoord, 0.002, 0.998)).rgb;

          float reflFactor = clamp((0.22 + fresnel * 0.65) * mask * uReflectStrength, 0.0, 0.64);
          vec3 col = mix(litBase, reflCol * 1.08, reflFactor);

          // Delicate frost-crystal specular kiss
          vec3 H = normalize(L + viewDir);
          float spec = pow(max(dot(N, H), 0.0), 28.0) * mask;
          col += vec3(0.85, 0.90, 1.0) * spec * 0.22;

          // Seamless horizon mist match
          float fogDist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * fogDist * fogDist);
          col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

          gl_FragColor = vec4(col, 1.0);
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
