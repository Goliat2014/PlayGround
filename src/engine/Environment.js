import * as THREE from 'three';
import { clamp, lerp, smoothstep, hash2, makeRng } from './noise.js';

const SKY_VERT = /* glsl */`
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
  }
`;

const SKY_FRAG = /* glsl */`
  precision highp float;
  varying vec3 vDir;
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uCloudColor;
  uniform float uTime;
  uniform float uNight;
  uniform float uCloud;
  uniform float uStorm;

  float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float hash31(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i), b = hash21(i + vec2(1.0, 0.0)), c = hash21(i + vec2(0.0, 1.0)), d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  float fbm(vec2 p){
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; }
    return s;
  }
  void main() {
    vec3 dir = normalize(vDir);
    float h = max(dir.y, 0.0);
    vec3 sky = mix(uHorizon, uZenith, pow(h, 0.48));
    // warm horizon band around the sun
    float sunAmount = max(dot(dir, uSunDir), 0.0);
    sky += uSunColor * pow(sunAmount, 8.0) * 0.22;
    sky += uSunColor * pow(sunAmount, 64.0) * 0.35;

    // sun disc + halo
    float sunDisc = smoothstep(0.99935, 0.99975, dot(dir, uSunDir));
    float sunHalo = pow(max(dot(dir, uSunDir), 0.0), 220.0) * 0.85;
    vec3 below = vec3(0.0);
    sky += uSunColor * (sunDisc * 3.2 + sunHalo) * smoothstep(-0.06, 0.04, uSunDir.y);

    // moon opposite the sun
    vec3 moonDir = normalize(vec3(-uSunDir.x, abs(uSunDir.y) * 0.55 + 0.28, -uSunDir.z));
    float md = dot(dir, moonDir);
    float moonDisc = smoothstep(0.9990, 0.99955, md);
    float moonHalo = pow(max(md, 0.0), 180.0) * 0.35;
    float moonShade = 0.72 + 0.28 * smoothstep(-0.2, 0.3, dot(dir, normalize(moonDir + vec3(0.06, 0.04, 0.03))));
    sky += vec3(0.82, 0.9, 1.0) * (moonDisc * moonShade * 1.5 + moonHalo) * uNight;

    // stars
    if (uNight > 0.02 && dir.y > 0.02) {
      vec3 sp = floor(dir * 190.0);
      float rnd = hash31(sp);
      float star = step(0.9965, rnd) * (0.4 + 0.6 * hash31(sp + 7.0));
      float twinkle = 0.65 + 0.35 * sin(uTime * (1.5 + rnd * 4.0) + rnd * 50.0);
      sky += vec3(0.85, 0.92, 1.0) * star * twinkle * uNight * smoothstep(0.02, 0.25, dir.y) * 2.2;
    }

    // layered clouds
    if (dir.y > -0.02) {
      vec2 uv = dir.xz / (dir.y + 0.16);
      uv = uv * 0.9 + vec2(uTime * 0.009, uTime * 0.004);
      float n = fbm(uv * 1.25);
      float n2 = fbm(uv * 2.8 + vec2(3.1, -1.7) + uTime * 0.006);
      float cover = smoothstep(0.62 - uCloud * 0.5, 0.82 - uCloud * 0.35, n * 0.72 + n2 * 0.28);
      cover *= smoothstep(-0.02, 0.16, dir.y);
      float lit = smoothstep(0.3, 0.8, n2 + 0.22 * sunAmount);
      vec3 cloudDark = mix(uHorizon, uZenith, 0.35) * 0.62;
      vec3 cloud = mix(cloudDark, uCloudColor, lit * 0.85 + 0.1);
      cloud += uSunColor * pow(sunAmount, 5.0) * 0.35;
      sky = mix(sky, cloud, cover * 0.9);
    }

    // below horizon: sea haze
    if (dir.y < 0.0) {
      sky = mix(uHorizon, uHorizon * 0.6, smoothstep(0.0, -0.3, dir.y));
    }
    sky += vec3(0.5, 0.55, 0.65) * uStorm * 0.05;
    gl_FragColor = vec4(sky, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const OCEAN_VERT = /* glsl */`
  uniform float uTime;
  uniform float uStorm;
  uniform vec3 uIslands[20];
  varying vec3 vWorldPos;
  varying vec3 vNormalW;
  varying float vWaveH;

  float wave(vec2 p, vec2 dir, float freq, float amp, float speed) {
    return sin(dot(p, dir) * freq + uTime * speed) * amp;
  }
  float waveSum(vec2 p) {
    float amp = 1.0 + uStorm * 0.85;
    float h = 0.0;
    h += wave(p, normalize(vec2(0.8, 0.6)), 0.11, 0.34 * amp, 0.9);
    h += wave(p, normalize(vec2(-0.4, 0.9)), 0.17, 0.20 * amp, 1.2);
    h += wave(p, normalize(vec2(0.95, -0.3)), 0.29, 0.11 * amp, 1.7);
    h += wave(p, normalize(vec2(-0.7, -0.7)), 0.47, 0.055 * amp, 2.2);
    h += wave(p, normalize(vec2(0.2, 0.98)), 0.83, 0.028 * amp, 2.9);
    return h;
  }
  vec2 waveDeriv(vec2 p) {
    vec2 d = vec2(0.0);
    float amp = 1.0 + uStorm * 0.85;
    vec2 dirs[5];
    dirs[0] = normalize(vec2(0.8, 0.6)); dirs[1] = normalize(vec2(-0.4, 0.9));
    dirs[2] = normalize(vec2(0.95, -0.3)); dirs[3] = normalize(vec2(-0.7, -0.7)); dirs[4] = normalize(vec2(0.2, 0.98));
    float fr[5]; fr[0]=0.11; fr[1]=0.17; fr[2]=0.29; fr[3]=0.47; fr[4]=0.83;
    float am[5]; am[0]=0.34; am[1]=0.20; am[2]=0.11; am[3]=0.055; am[4]=0.028;
    float sp[5]; sp[0]=0.9; sp[1]=1.2; sp[2]=1.7; sp[3]=2.2; sp[4]=2.9;
    for (int i = 0; i < 5; i++) {
      d += dirs[i] * fr[i] * am[i] * amp * cos(dot(p, dirs[i]) * fr[i] + uTime * sp[i]);
    }
    // soften waves close to shores
    float shore = 1.0;
    for (int i = 0; i < 20; i++) {
      vec3 isl = uIslands[i];
      if (isl.z > 0.0) {
        float edge = length(p - isl.xy) - isl.z * 0.80;
        shore = min(shore, smoothstep(-6.0, 26.0, edge));
      }
    }
    return d * (0.35 + 0.65 * shore);
  }
  float shoreMask(vec2 p) {
    float shore = 1.0;
    for (int i = 0; i < 20; i++) {
      vec3 isl = uIslands[i];
      if (isl.z > 0.0) {
        float edge = length(p - isl.xy) - isl.z * 0.80;
        shore = min(shore, smoothstep(-6.0, 26.0, edge));
      }
    }
    return shore;
  }
  void main() {
    vec4 wpos = modelMatrix * vec4(position, 1.0);
    float shore = shoreMask(wpos.xz);
    float h = waveSum(wpos.xz) * (0.3 + 0.7 * shore);
    wpos.y += h;
    vWaveH = h;
    vec2 d = waveDeriv(wpos.xz);
    vNormalW = normalize(vec3(-d.x, 1.0, -d.y));
    vWorldPos = wpos.xyz;
    gl_Position = projectionMatrix * viewMatrix * wpos;
  }
`;

const OCEAN_FRAG = /* glsl */`
  uniform float uTime;
  uniform float uStorm;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uDeepColor;
  uniform vec3 uShallowColor;
  uniform vec3 uFogColor;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform float uNight;
  uniform vec3 uIslands[20];
  varying vec3 vWorldPos;
  varying vec3 vNormalW;
  varying float vWaveH;

  float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.07+vec2(5.2,1.3); a*=0.5; } return s; }

  void main() {
    vec3 N = normalize(vNormalW);
    // fine ripples in the fragment shader
    vec2 p = vWorldPos.xz;
    float rip = 0.11 + uStorm * 0.09;
    vec2 rd = vec2(0.0);
    rd += vec2(cos(p.x * 2.3 + p.y * 1.1 + uTime * 2.4), cos(p.y * 2.7 - p.x * 0.9 + uTime * 2.0)) * rip;
    rd += vec2(cos(p.x * 5.1 - p.y * 3.7 + uTime * 3.3), cos(p.y * 4.3 + p.x * 2.2 - uTime * 2.8)) * rip * 0.45;
    N = normalize(N + vec3(-rd.x, 0.0, -rd.y));
    vec3 V = normalize(cameraPosition - vWorldPos);
    float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);

    // shoreline distance from the 20 island discs
    float edgeMin = 9999.0;
    for (int i = 0; i < 20; i++) {
      vec3 isl = uIslands[i];
      if (isl.z > 0.0) {
        edgeMin = min(edgeMin, length(p - isl.xy) - isl.z * 0.80);
      }
    }
    float shallow = 1.0 - smoothstep(-4.0, 46.0, edgeMin);
    float foamBand = (1.0 - smoothstep(0.0, 7.5 + uStorm * 4.0, edgeMin)) * step(-20.0, edgeMin);

    // water body colours
    vec3 water = mix(uDeepColor, uShallowColor, clamp(shallow * 0.85 + 0.08 + vWaveH * 0.22, 0.0, 1.0));
    water = mix(water, water * vec3(0.62, 0.8, 0.86), smoothstep(0.25, 0.9, vWaveH) * 0.25);
    // sky reflection
    vec3 R = reflect(-V, N);
    vec3 skyRef = mix(uHorizon, uZenith, pow(max(R.y, 0.0), 0.5));
    vec3 col = mix(water, skyRef, clamp(fres * 0.85, 0.0, 0.8));

    // sun/moon glitter path
    vec3 L = normalize(uSunDir);
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 180.0) * 2.6 + pow(max(dot(N, H), 0.0), 28.0) * 0.28;
    float glitter = smoothstep(0.55, 0.9, noise(p * 3.1 + uTime * 0.6)) * pow(max(dot(N, H), 0.0), 34.0);
    col += uSunColor * (spec + glitter * 1.4) * smoothstep(-0.08, 0.1, L.y);

    // foam on wave crests and shoreline
    float foamNoise = fbm(p * 0.55 + vec2(uTime * 0.22, -uTime * 0.16));
    float crest = smoothstep(0.60, 0.9, vWaveH * (0.9 + uStorm * 0.5) + foamNoise * 0.3) * (0.25 + uStorm * 0.4);
    float breakers = smoothstep(0.35, 0.8, sin(edgeMin * 1.15 - uTime * 1.7 + foamNoise * 5.0) * 0.5 + 0.5) * foamBand;
    float foam = clamp(crest + breakers * (0.55 + foamNoise * 0.65), 0.0, 1.0);
    vec3 foamCol = mix(vec3(0.86, 0.94, 0.96), uSunColor, 0.25) * (0.72 + 0.28 * max(dot(N, L), 0.0));
    col = mix(col, foamCol, foam * 0.82);

    // depth / fog
    float dist = length(cameraPosition - vWorldPos);
    float fog = smoothstep(uFogNear, uFogFar, dist);
    col = mix(col, uFogColor, fog);
    col += vec3(0.04, 0.05, 0.07) * uStorm;

    float alpha = mix(0.955, 0.74, shallow);
    alpha = mix(alpha, 1.0, foam);
    alpha = mix(alpha, 1.0, fog);
    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function color(hex) { return new THREE.Color(hex); }

export class Environment {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
    this.hour = 16.2;
    this.weather = 'clear';
    this.weatherTarget = { cloud: 0.22, storm: 0, fog: 500, rain: 0 };
    this.weatherCurrent = { cloud: 0.22, storm: 0, fog: 500, rain: 0 };
    this.weatherT = 1;
    this.lightning = 0;
    this.lightningTimer = 5;
    this.rng = makeRng(90210);
    this.sunDir = new THREE.Vector3(0, 1, 0);
    this._islandUniform = Array.from({ length: 20 }, () => new THREE.Vector3(0, 0, 0));

    // --- Sky dome
    this.skyUniforms = {
      uZenith: { value: color('#1b6fc4') }, uHorizon: { value: color('#9bd3ec') },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunColor: { value: color('#fff1cf') },
      uCloudColor: { value: color('#ffffff') }, uTime: { value: 0 }, uNight: { value: 0 },
      uCloud: { value: 0.22 }, uStorm: { value: 0 }
    };
    this.sky = new THREE.Mesh(
      new THREE.SphereGeometry(3200, 40, 24),
      new THREE.ShaderMaterial({ vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, uniforms: this.skyUniforms, side: THREE.BackSide, depthWrite: false, fog: false })
    );
    this.sky.renderOrder = -10;
    this.sky.frustumCulled = false;
    scene.add(this.sky);

    // --- Ocean
    this.oceanUniforms = {
      uTime: { value: 0 }, uStorm: { value: 0 }, uSunDir: { value: new THREE.Vector3(0, 1, 0) },
      uSunColor: { value: color('#fff1cf') }, uZenith: { value: color('#1b6fc4') }, uHorizon: { value: color('#9bd3ec') },
      uDeepColor: { value: color('#04405c') }, uShallowColor: { value: color('#1db7b0') },
      uFogColor: { value: color('#9bd3ec') }, uFogNear: { value: 220 }, uFogFar: { value: 1150 },
      uNight: { value: 0 }, uIslands: { value: this._islandUniform }
    };
    const oceanMat = new THREE.ShaderMaterial({
      vertexShader: OCEAN_VERT, fragmentShader: OCEAN_FRAG, uniforms: this.oceanUniforms,
      transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false
    });
    this.ocean = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1500, 190, 190), oceanMat);
    this.ocean.rotation.x = -Math.PI / 2;
    this.ocean.frustumCulled = false;
    this.ocean.renderOrder = 2;
    scene.add(this.ocean);

    // Far ocean: big, flat, same material (shares uniform objects automatically via same material? clone uniforms references)
    const farU = { ...this.oceanUniforms };
    this.farOcean = new THREE.Mesh(
      new THREE.PlaneGeometry(16000, 16000, 1, 1),
      new THREE.ShaderMaterial({ vertexShader: OCEAN_VERT, fragmentShader: OCEAN_FRAG, uniforms: farU, transparent: false, depthWrite: true, side: THREE.DoubleSide, fog: false })
    );
    // The far plane should not displace, so we keep it lower and opaque.
    this.farOcean.rotation.x = -Math.PI / 2;
    this.farOcean.position.y = -1.1;
    this.farOcean.renderOrder = -1;
    this.farOcean.frustumCulled = false;
    scene.add(this.farOcean);

    // --- Lights
    this.hemi = new THREE.HemisphereLight(0xbfe4ff, 0x4b5a3a, 1.0);
    scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff2d0, 3.0);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 260;
    const sc = 62;
    this.sun.shadow.camera.left = -sc; this.sun.shadow.camera.right = sc;
    this.sun.shadow.camera.top = sc; this.sun.shadow.camera.bottom = -sc;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.035;
    scene.add(this.sun);
    scene.add(this.sun.target);
    this.ambient = new THREE.AmbientLight(0x9fb8d8, 0.28);
    scene.add(this.ambient);
    this.scene.fog = new THREE.Fog(0x9bd3ec, 140, 980);

    // --- Rain
    this._makeRain(scene);
    this._makeWeatherFlash(scene);
    this.setHour(this.hour);
    this.update(0, new THREE.Vector3(0, 0, 0));
  }

  _makeRain(scene) {
    const count = 1300;
    const pos = new Float32Array(count * 6);
    this.rainDrops = [];
    for (let i = 0; i < count; i++) {
      this.rainDrops.push({ x: (this.rng() - 0.5) * 80, y: this.rng() * 42, z: (this.rng() - 0.5) * 80, s: 24 + this.rng() * 14 });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.0, depthWrite: false }));
    this.rain.frustumCulled = false;
    this.rain.renderOrder = 5;
    scene.add(this.rain);
  }

  _makeWeatherFlash(scene) {
    // sheet lightning sprites in the distance
    this.flashGroup = new THREE.Group();
    this.flashMat = new THREE.MeshBasicMaterial({ color: 0xcfe4ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    for (let i = 0; i < 2; i++) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(42, 300, 5, 1, true), this.flashMat);
      m.position.set((i ? 1 : -1) * 380, 110, -520 + i * 190);
      this.flashGroup.add(m);
    }
    scene.add(this.flashGroup);
  }

  setWeather(name) {
    this.weather = name;
    const presets = {
      clear: { cloud: 0.2, storm: 0, fog: 560, rain: 0 },
      cloudy: { cloud: 0.58, storm: 0.12, fog: 430, rain: 0 },
      fog: { cloud: 0.45, storm: 0, fog: 150, rain: 0 },
      rain: { cloud: 0.76, storm: 0.38, fog: 300, rain: 0.75 },
      storm: { cloud: 0.95, storm: 1.0, fog: 190, rain: 1.0 }
    };
    this.weatherTarget = presets[name] || presets.clear;
    this.weatherT = 0;
  }

  setHour(h) {
    this.hour = ((h % 24) + 24) % 24;
    this._applyColors();
  }

  _applyColors() {
    const h = this.hour;
    const ang = ((h - 6) / 24) * Math.PI * 2;
    const elev = Math.sin(ang);
    const dir = new THREE.Vector3(Math.cos(ang) * 0.82, elev, 0.32 + Math.cos(ang) * 0.12).normalize();
    this.sunDir.copy(dir);

    const day = smoothstep(-0.08, 0.24, elev);
    const golden = clamp(1 - Math.abs(elev + 0.02) / 0.34, 0, 1);
    const night = 1 - smoothstep(-0.16, 0.06, elev);

    // Colour palette interpolation in linear-ish RGB
    const nightZ = color('#050a1b'), nightH = color('#0f2138');
    const dayZ = color('#1666bd'), dayH = color('#a5d7ee');
    const duskZ = color('#263a79'), duskH = color('#ff9b5c');

    let zen = nightZ.clone().lerp(dayZ, day);
    let hor = nightH.clone().lerp(dayH, day);
    zen.lerp(duskZ, golden * 0.72 * (1 - night * 0.55));
    hor.lerp(duskH, golden * 0.86 * (1 - night * 0.55));

    // weather greys the sky
    const w = this.weatherCurrent;
    const greyZ = color('#3a4657'), greyH = color('#8995a1');
    const g = clamp(w.storm * 0.72 + w.cloud * 0.16, 0, 0.85) * (0.25 + 0.75 * day);
    zen.lerp(greyZ, g);
    hor.lerp(greyH, g);

    this._zen = zen; this._hor = hor; this._night = night; this._golden = golden; this._day = day;

    const sunCol = color('#fff4dc').lerp(color('#ff8e4f'), golden * 0.82).lerp(color('#7f9bd6'), night * 0.5);
    w && (this._sunCol = sunCol);

    this.skyUniforms.uZenith.value.copy(zen);
    this.skyUniforms.uHorizon.value.copy(hor);
    this.skyUniforms.uSunDir.value.copy(dir);
    this.skyUniforms.uSunColor.value.copy(sunCol);
    this.skyUniforms.uNight.value = night;
    this.skyUniforms.uCloud.value = w.cloud;
    this.skyUniforms.uStorm.value = w.storm;
    this.skyUniforms.uCloudColor.value.set(0xffffff).lerp(color('#ffc893'), golden * 0.75).lerp(color('#8292a8'), clamp(w.storm * 0.7 + night * 0.45, 0, 0.9));

    this.oceanUniforms.uSunDir.value.copy(dir);
    this.oceanUniforms.uSunColor.value.copy(sunCol);
    this.oceanUniforms.uZenith.value.copy(zen);
    this.oceanUniforms.uHorizon.value.copy(hor);
    this.oceanUniforms.uDeepColor.value.copy(color('#043a57').lerp(color('#020d1c'), night * 0.7).lerp(color('#16303f'), w.storm * 0.45));
    this.oceanUniforms.uShallowColor.value.copy(color('#1cb9b4').lerp(color('#164e6e'), night * 0.72).lerp(color('#37707b'), w.storm * 0.35));
    this.oceanUniforms.uFogColor.value.copy(hor);
    this.oceanUniforms.uFogNear.value = Math.min(w.fog * 0.22, 160);
    this.oceanUniforms.uFogFar.value = w.fog * 1.7 + 360;
    this.oceanUniforms.uNight.value = night;

    // lights
    const sunUp = elev > -0.03;
    const lightDir = sunUp ? dir.clone() : new THREE.Vector3(-dir.x, Math.max(0.25, -dir.y), -dir.z).normalize();
    const sunPower = smoothstep(-0.03, 0.2, elev);
    const intensity = (0.12 + sunPower * 3.25) * (1 - w.storm * 0.55) * (sunUp ? 1 : 0.45);
    this.sun.position.copy(lightDir).multiplyScalar(110).add(this.sun.target.position);
    this.sun.intensity = intensity;
    this.sun.color.copy(sunUp ? sunCol : color('#9db8ff'));
    this.hemi.intensity = (0.28 + day * 0.95) * (1 - w.storm * 0.35) + night * 0.08;
    this.hemi.color.copy(hor.clone().lerp(color('#ffffff'), 0.3));
    this.hemi.groundColor.copy(color('#253626').lerp(color('#141c2d'), night));
    this.ambient.intensity = 0.2 + day * 0.15 + night * 0.06;
    this.ambient.color.copy(color('#93b4df').lerp(color('#4963a8'), night));

    // fog
    const fogCol = hor.clone().lerp(color('#6d7682'), w.storm * 0.35 + night * 0.15);
    this.scene.fog.color.copy(fogCol);
    this.scene.fog.near = Math.min(w.fog * 0.2, 150);
    this.scene.fog.far = w.fog * 1.65 + 380;

    this.skyUniforms.uCloudColor.value.lerp(color('#b8c2cf'), w.storm * 0.45);
  }

  update(dt, focus, islands = []) {
    const t = performance.now() / 1000;
    // weather easing
    this.weatherT = Math.min(1, this.weatherT + dt * 0.35);
    const k = this.weatherT * this.weatherT * (3 - 2 * this.weatherT);
    for (const key of ['cloud', 'storm', 'fog', 'rain']) {
      this.weatherCurrent[key] = lerp(this.weatherCurrent[key], this.weatherTarget[key], dt * 0.5 * (0.25 + k));
    }
    if (this.weatherT >= 1) {
      // snap tiny differences
      for (const key of ['cloud', 'storm', 'fog', 'rain']) this.weatherCurrent[key] = lerp(this.weatherCurrent[key], this.weatherTarget[key], dt * 0.8);
    }
    this._applyColors();

    this.skyUniforms.uTime.value = t;
    this.oceanUniforms.uTime.value = t;
    this.oceanUniforms.uStorm.value = this.weatherCurrent.storm;
    this.sky.position.copy(focus);

    // ocean follows focus (snap to 4 m to reduce vertex swimming)
    this.ocean.position.set(Math.round(focus.x / 4) * 4, 0, Math.round(focus.z / 4) * 4);
    this.farOcean.position.set(focus.x, -0.9, focus.z);

    // only nearby islands need to be sent to the wave shader (up to 20)
    this._islandUniform.length = 0;
    for (let i = 0; i < 20; i++) {
      const isl = islands[i];
      if (isl) this._islandUniform.push(new THREE.Vector3(isl.x, isl.z, isl.r));
      else this._islandUniform.push(new THREE.Vector3(0, 0, 0));
    }

    // shadow frustum follows focus
    const up = this.sunDir.y > 0.12;
    const ld = up ? this.sunDir : new THREE.Vector3(-this.sunDir.x, Math.max(0.3, -this.sunDir.y), -this.sunDir.z).normalize();
    this.sun.target.position.set(focus.x, Math.max(0, focus.y - 4), focus.z);
    this.sun.position.copy(this.sun.target.position).addScaledVector(ld, 105);
    this.sun.target.updateMatrixWorld();

    // rain particles
    const rainAmt = this.weatherCurrent.rain;
    this.rain.material.opacity = rainAmt * 0.42;
    if (rainAmt > 0.02) {
      const arr = this.rain.geometry.attributes.position.array;
      const cx = focus.x, cy = Math.max(focus.y, 2), cz = focus.z;
      for (let i = 0; i < this.rainDrops.length; i++) {
        const d = this.rainDrops[i];
        d.y -= d.s * dt;
        if (d.y < 0) { d.y += 42; d.x = (this.rng() - 0.5) * 80; d.z = (this.rng() - 0.5) * 80; }
        const wx = cx + d.x + (42 - d.y) * 0.14 * (1 + this.weatherCurrent.storm);
        const wy = cy - 6 + d.y;
        const wz = cz + d.z;
        const o = i * 6;
        arr[o] = wx; arr[o + 1] = wy; arr[o + 2] = wz;
        arr[o + 3] = wx - 0.12; arr[o + 4] = wy - 1.0; arr[o + 5] = wz;
      }
      this.rain.geometry.attributes.position.needsUpdate = true;
    }

    // lightning during storms
    const storm = this.weatherCurrent.storm;
    if (storm > 0.55) {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = 3.5 + this.rng() * 7;
        this.lightning = 1;
        this.flashGroup.position.set(focus.x, 0, focus.z);
        this.flashGroup.rotation.y = this.rng() * Math.PI * 2;
      }
    }
    if (this.lightning > 0) {
      this.lightning = Math.max(0, this.lightning - dt * 3.8);
      const f = this.lightning * (0.5 + 0.5 * Math.sin(this.lightning * 42));
      this.flashMat.opacity = f * 0.75;
      this.hemi.intensity += f * 2.2;
      this.flashGroup.visible = true;
    } else this.flashGroup.visible = false;
  }

  get isNight() { return this._night > 0.55; }
  get clockLabel() { return `${String(Math.floor(this.hour)).padStart(2, '0')}:${String(Math.floor((this.hour % 1) * 60)).padStart(2, '0')}`; }
}
