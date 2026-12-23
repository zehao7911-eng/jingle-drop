import * as THREE from '../vendor/three.module.min.js';

// Real-Time Planar Mirror Reflection Engine for Frozen Cobblestone Roads & Cracked Glacial Ice Lakes!
// Renders a mirrored reflection pass across Y = planeY so lanterns, garland arches, lit cottage windows,
// Santa's 4-reindeer sleigh, the 6-tier Grand Christmas Tree, and sky fireworks literally reflect upside-down in real time!

export class PlanarReflector {
  constructor(planeY = 0.08) {
    this.planeY = planeY;
    this.rt = new THREE.WebGLRenderTarget(512, 512, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType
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
    this._camUp = new THREE.Vector3();
    this._clipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -planeY);
    this.reflectorMeshes = [];
    this.hiddenDuringReflection = [];
    this._frameCounter = 0;
  }

  setSize(width, height) {
    // Crisp 0.36x reflection target — massive GPU savings with identical wet-ice mirror clarity!
    const rw = Math.max(192, Math.floor(width * 0.36));
    const rh = Math.max(192, Math.floor(height * 0.36));
    this.rt.setSize(rw, rh);
  }

  registerMesh(mesh) {
    this.reflectorMeshes.push(mesh);
  }

  registerHidden(obj) {
    this.hiddenDuringReflection.push(obj);
  }

  renderReflection(renderer, scene, camera) {
    // Update reflection pass every 2nd frame (30Hz smooth reflection update -> halves GPU cost!)
    this._frameCounter++;
    if (this._frameCounter > 2 && this._frameCounter % 2 !== 0) {
      return;
    }

    const vCam = this.virtualCamera;
    vCam.fov = camera.fov;
    vCam.aspect = camera.aspect;
    vCam.near = camera.near;
    vCam.far = 260; // Cull far background beyond 260 units in reflection pass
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

  // Custom Reflective Wet/Icy Cobblestone Material (real upside-down reflections + normal ripples + snow shoulders!)
  createReflectiveRoadMaterial({ map, normalMap, reflMask }) {
    return new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: map },
        tNormal: { value: normalMap },
        tMask: { value: reflMask },
        tReflect: { value: this.rt.texture },
        uTexMatrix: { value: this.textureMatrix },
        uFogColor: { value: new THREE.Color(0x081329) },
        uFogDensity: { value: 0.0058 },
        uReflectStrength: { value: 0.62 }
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
          vec2 tiledUv = vec2(vUv.x, vUv.y * 32.0);
          vec3 albedo = texture2D(tDiffuse, tiledUv).rgb;
          vec3 nTex = texture2D(tNormal, tiledUv).rgb * 2.0 - 1.0;
          float mask = texture2D(tMask, tiledUv).r;

          // Subtle moonlight + ambient shading using stone normal
          vec3 N = normalize(vec3(nTex.x * 0.45, 1.0, nTex.y * 0.45));
          vec3 L = normalize(vec3(0.45, 0.82, 0.35));
          float diff = max(dot(N, L), 0.0);
          vec3 litBase = albedo * (0.48 + 0.65 * diff);

          // Fresnel-boosted real-time mirror reflection distorted gently by stone surface normals!
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float fresnel = pow(1.0 - max(dot(N, viewDir), 0.0), 2.4);
          vec2 reflCoord = vReflUv.xy / max(vReflUv.w, 0.001);
          reflCoord += nTex.xy * 0.012;
          vec3 reflCol = texture2D(tReflect, clamp(reflCoord, 0.002, 0.998)).rgb;

          float reflFactor = clamp((0.28 + fresnel * 0.72) * mask * uReflectStrength, 0.0, 0.85);
          vec3 col = mix(litBase, reflCol * 1.15, reflFactor);

          // Crisp moonlight specular glint across frosty stone bevels
          vec3 H = normalize(L + viewDir);
          float spec = pow(max(dot(N, H), 0.0), 36.0) * mask;
          col += vec3(0.75, 0.88, 1.0) * spec * 0.38;

          // Match scene FogExp2 seamlessly
          float fogDist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * fogDist * fogDist);
          col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
  }

  // Custom Cracked Mirror Glacial Ice Material (for Skating Ponds & Grand Tree Square Rink!)
  createReflectiveIceMaterial({ map, normalMap, repeatScale = 3.0 }) {
    return new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: map },
        tNormal: { value: normalMap },
        tReflect: { value: this.rt.texture },
        uTexMatrix: { value: this.textureMatrix },
        uRepeat: { value: repeatScale },
        uFogColor: { value: new THREE.Color(0x081329) },
        uFogDensity: { value: 0.0058 }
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

          vec3 N = normalize(vec3(nTex.x * 0.32, 1.0, nTex.y * 0.32));
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float fresnel = pow(1.0 - max(dot(N, viewDir), 0.0), 2.0);

          vec2 reflCoord = vReflUv.xy / max(vReflUv.w, 0.001);
          reflCoord += nTex.xy * 0.009;
          vec3 reflCol = texture2D(tReflect, clamp(reflCoord, 0.002, 0.998)).rgb;

          // Rich crystalline blue ice tint blended cleanly with crisp real-time reflection!
          float reflMix = clamp(0.42 + fresnel * 0.45, 0.42, 0.88);
          vec3 col = mix(iceCol * 0.68, reflCol * 1.18 + iceCol * 0.14, reflMix);

          // Bright crystalline fracture highlights
          float crackGlow = smoothstep(0.66, 0.94, iceCol.r);
          col += vec3(0.45, 0.85, 1.1) * crackGlow * 0.42;

          float fogDist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * fogDist * fogDist);
          col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
  }
}
