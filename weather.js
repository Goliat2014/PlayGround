import { THREE, scene, camera, sun, hemi } from './core.js';

// ---------------------------------------------------------------------- weather
const PHASES = {
  clear: { label: 'Sonnig', icon: '☀️', wet: 0, cloud: 0.1, fog: 0.00011, wave: 0.62, wind: 0.15, rain: 0, snow: 0, duration: 55 },
  partly: { label: 'Leicht bewölkt', icon: '⛅', wet: 0, cloud: 0.38, fog: 0.00013, wave: 0.72, wind: 0.3, rain: 0, snow: 0, duration: 46 },
  cloudy: { label: 'Bewölkt', icon: '☁️', wet: 0.06, cloud: 0.72, fog: 0.00018, wave: 0.82, wind: 0.42, rain: 0, snow: 0, duration: 38 },
  rain: { label: 'Regen', icon: '🌧️', wet: 0.78, cloud: 0.92, fog: 0.00029, wave: 0.98, wind: 0.55, rain: 0.9, snow: 0, duration: 36 },
  storm: { label: 'Sturm', icon: '⛈️', wet: 1, cloud: 1, fog: 0.0004, wave: 1.36, wind: 0.95, rain: 1, snow: 0, duration: 30 },
  fog: { label: 'Dichter Nebel', icon: '🌫️', wet: 0.14, cloud: 0.58, fog: 0.00072, wave: 0.5, wind: 0.06, rain: 0, snow: 0, duration: 32 }
};
const SEQUENCE = ['clear', 'partly', 'clear', 'cloudy', 'rain', 'clear', 'partly', 'storm', 'cloudy', 'clear', 'partly', 'fog', 'clear'];

const SNOW_PHASE = { label: 'Schneetreiben', icon: '🌨️', wet: 0.35, cloud: 0.78, fog: 0.00027, wave: 0.88, wind: 0.48, rain: 0, snow: 0.95 };
const SNOWSTORM_PHASE = { label: 'Schneesturm', icon: '🌨️', wet: 1, cloud: 1, fog: 0.00046, wave: 1.32, wind: 0.95, rain: 0, snow: 1 };

export const weatherState = {
  type: 'clear', rawType: 'clear', label: 'Sonnig', icon: '☀️',
  timeHours: 8.5, flash: 0, snowy: false, wet: 0, cloud: 0.1, wind: 0.15
};

let seqIndex = 0;
let phaseTimer = PHASES.clear.duration;
let flashCooldown = 6;
let flashValue = 0;
const DAY_SECONDS = 660; // a full day/night cycle takes eleven minutes

const current = { wet: 0, cloud: 0.1, fog: 0.00011, wave: 0.62, wind: 0.15, rain: 0, snow: 0 };

const smooth = THREE.MathUtils.smoothstep;
const clamp = THREE.MathUtils.clamp;

// ---------------------------------------------------------------------- sky dome
const skyUniforms = {
  uTop: { value: new THREE.Color(0x2f7fc4) },
  uHorizon: { value: new THREE.Color(0xbfe4f2) },
  uGround: { value: new THREE.Color(0x123a4a) },
  uSunColor: { value: new THREE.Color(0xffe5a8) },
  uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.3) },
  uMoonDir: { value: new THREE.Vector3(-0.4, -0.8, -0.3) },
  uNight: { value: 0 },
  uFlash: { value: 0 },
  uOvercast: { value: 0.1 },
  uTime: { value: 0 }
};

const skyMaterial = new THREE.ShaderMaterial({
  uniforms: skyUniforms,
  side: THREE.BackSide,
  depthWrite: false,
  fog: false,
  vertexShader: /* glsl */`
    varying vec3 vDir;
    void main() {
      vDir = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */`
    uniform vec3 uTop, uHorizon, uGround, uSunColor, uSunDir, uMoonDir;
    uniform float uNight, uFlash, uOvercast, uTime;
    varying vec3 vDir;

    float hash3(vec3 p) {
      p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
      p *= 17.0;
      return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
    }

    void main() {
      vec3 dir = normalize(vDir);
      float h = dir.y;
      vec3 col = mix(uHorizon, uTop, pow(smoothstep(-0.04, 0.78, h), 0.72));
      col = mix(col, uGround, smoothstep(0.0, -0.22, h));

      vec3 sd = normalize(uSunDir);
      float sunDot = max(dot(dir, sd), 0.0);
      float sunVis = (1.0 - smoothstep(-0.12, 0.08, -sd.y)) * (1.0 - uOvercast * 0.78);
      col += uSunColor * (pow(sunDot, 900.0) * 3.2 + pow(sunDot, 28.0) * 0.42 + pow(sunDot, 5.0) * 0.14) * sunVis;

      vec3 md = normalize(uMoonDir);
      float moonDot = max(dot(dir, md), 0.0);
      col += vec3(0.78, 0.87, 1.0) * smoothstep(0.99935, 0.99978, moonDot) * uNight * (1.0 - uOvercast * 0.6) * 1.1;
      col += vec3(0.25, 0.34, 0.55) * pow(moonDot, 34.0) * uNight * 0.28 * (1.0 - uOvercast * 0.7);

      if (uNight > 0.02 && h > 0.0) {
        vec3 cell = floor(dir * 190.0);
        float rnd = hash3(cell);
        float star = smoothstep(0.9925, 0.9995, rnd);
        float twinkle = 0.62 + 0.38 * sin(uTime * 2.2 + rnd * 90.0);
        col += vec3(0.85, 0.92, 1.0) * star * twinkle * uNight * (1.0 - uOvercast * 0.85) * smoothstep(0.0, 0.22, h);
      }

      col += vec3(0.75, 0.84, 1.0) * uFlash * 0.62;
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `
});

const skyDome = new THREE.Mesh(new THREE.SphereGeometry(42000, 36, 20), skyMaterial);
skyDome.frustumCulled = false;
skyDome.renderOrder = -100;
scene.add(skyDome);

// ------------------------------------------------------------------ rain & snow
const RAIN_COUNT = 620;
const rainPositions = new Float32Array(RAIN_COUNT * 6);
const rainDrops = [];
for (let i = 0; i < RAIN_COUNT; i++) {
  rainDrops.push({
    x: (Math.random() - 0.5) * 46, y: Math.random() * 32, z: (Math.random() - 0.5) * 46,
    len: 0.9 + Math.random() * 1.5, speed: 28 + Math.random() * 22
  });
}
const rainGeo = new THREE.BufferGeometry();
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
const rainMat = new THREE.LineBasicMaterial({ color: 0xbfdcf0, transparent: true, opacity: 0, depthWrite: false, fog: false });
const rainLines = new THREE.LineSegments(rainGeo, rainMat);
rainLines.frustumCulled = false;
rainLines.visible = false;
rainLines.renderOrder = 30;
scene.add(rainLines);

const SNOW_COUNT = 620;
const snowPositions = new Float32Array(SNOW_COUNT * 3);
const snowFlakes = [];
for (let i = 0; i < SNOW_COUNT; i++) {
  snowFlakes.push({
    x: (Math.random() - 0.5) * 50, y: Math.random() * 30, z: (Math.random() - 0.5) * 50,
    speed: 3.2 + Math.random() * 4.2, phase: Math.random() * Math.PI * 2, size: 0.25 + Math.random() * 0.4
  });
}
const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
const snowMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.38, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true, fog: false });
const snowPoints = new THREE.Points(snowGeo, snowMat);
snowPoints.frustumCulled = false;
snowPoints.visible = false;
snowPoints.renderOrder = 30;
scene.add(snowPoints);

// ---------------------------------------------------------------------- helpers
const cDayTop = new THREE.Color(0x2f7fc4);
const cDayHorizon = new THREE.Color(0xbfe4f2);
const cNightTop = new THREE.Color(0x0a1b33);
const cNightHorizon = new THREE.Color(0x213e60);
const cDuskTop = new THREE.Color(0x5b437e);
const cDuskHorizon = new THREE.Color(0xf39a63);
const cGreyTop = new THREE.Color(0x748793);
const cGreyHorizon = new THREE.Color(0xb9c6cb);
const cStormTop = new THREE.Color(0x2e3e4d);
const cStormHorizon = new THREE.Color(0x5c6f7c);
const cSnowTop = new THREE.Color(0x7b95a8);
const cSnowHorizon = new THREE.Color(0xd5e5ec);
const topColor = new THREE.Color();
const horizonColor = new THREE.Color();
const tempColor = new THREE.Color();
const fogColor = new THREE.Color();
const sunColor = new THREE.Color();
const moonColor = new THREE.Color(0x9fb9e6);
const cloudColor = new THREE.Color();
const cloudEmissive = new THREE.Color();
const deepWater = new THREE.Color();
const shallowWater = new THREE.Color();
const groundColor = new THREE.Color();

const rawSunDir = new THREE.Vector3();
const skySunDir = new THREE.Vector3();
const moonDir = new THREE.Vector3();
const lightDir = new THREE.Vector3();

export function getHourString() {
  const h = Math.floor(weatherState.timeHours) % 24;
  const m = Math.floor((weatherState.timeHours % 1) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function blendWeatherColors(daylight, sunHeight, cur, cold) {
  // Base day/night sky.
  topColor.lerpColors(cNightTop, cDayTop, daylight);
  horizonColor.lerpColors(cNightHorizon, cDayHorizon, daylight);

  // Warm sunrise/sunset band.
  const dusk = clamp(1 - Math.abs(sunHeight) / 0.3, 0, 1) * smooth(sunHeight, -0.28, 0.02);
  topColor.lerp(cDuskTop, dusk * 0.55);
  horizonColor.lerp(cDuskHorizon, dusk * 0.8);

  // Overcast / rain / storm.
  const cover = cur.cloud;
  tempColor.lerpColors(cGreyTop, cStormTop, cur.wet);
  tempColor.lerp(cSnowTop, cold * 0.7);
  topColor.lerp(tempColor, cover * 0.82 * (0.35 + daylight * 0.65));
  tempColor.lerpColors(cGreyHorizon, cStormHorizon, cur.wet);
  tempColor.lerp(cSnowHorizon, cold * 0.75);
  horizonColor.lerp(tempColor, cover * 0.85 * (0.42 + daylight * 0.58));

  // Fog takes on the horizon tint, slightly desaturated when wet.
  fogColor.copy(horizonColor).lerp(tempColor, 0.35 + cur.wet * 0.35);
  if (cold > 0.05) fogColor.lerp(cSnowHorizon, cold * 0.4);
  fogColor.lerp(cNightHorizon, (1 - daylight) * 0.45);
}

/** Initialises lighting and builds the sky. Safe to call once after the terrain exists. */
export function initWeather() {
  weatherState.timeHours = 8.5;
  weatherState.rawType = 'clear';
  weatherState.type = 'clear';
  seqIndex = 0;
  phaseTimer = PHASES.clear.duration;
  return updateWeather(0, 0, new THREE.Vector3(), false);
}

/**
 * Advances the day/night cycle, weather transitions and particles.
 * @param {number} dt seconds
 * @param {number} elapsed
 * @param {{x:number,y:number,z:number}} focus player / ship / camera focus
 * @param {boolean} snowy true near Frostkrone and other icy coasts
 * @returns {object} environment description consumed by water, clouds, HUD and sun
 */
export function updateWeather(dt, elapsed, focus, snowy = false) {
  // --- clock & weather schedule
  weatherState.timeHours = (weatherState.timeHours + dt * 24 / DAY_SECONDS) % 24;
  if (dt > 0) {
    phaseTimer -= dt;
    if (phaseTimer <= 0) {
      seqIndex = (seqIndex + 1) % SEQUENCE.length;
      const next = SEQUENCE[seqIndex];
      weatherState.rawType = next;
      phaseTimer = PHASES[next].duration;
    }
  }
  const rawPhase = PHASES[weatherState.rawType] || PHASES.clear;
  let phase = rawPhase;
  let effectiveType = weatherState.rawType;
  if (snowy) {
    if (weatherState.rawType === 'storm' || weatherState.rawType === 'rain') {
      phase = SNOWSTORM_PHASE; effectiveType = 'storm';
    } else if (weatherState.rawType === 'fog') {
      phase = { ...rawPhase, label: 'Nebel & Schnee', icon: '🌨️' };
      effectiveType = 'snow';
    } else {
      phase = SNOW_PHASE; effectiveType = 'snow';
    }
  }
  weatherState.snowy = snowy && (phase.snow > 0);
  weatherState.type = effectiveType;
  weatherState.label = phase.label;
  weatherState.icon = phase.icon;

  const rate = dt > 0 ? Math.min(1, dt * 0.34) : 1;
  for (const key of ['wet', 'cloud', 'fog', 'wave', 'wind', 'rain']) {
    current[key] += ((phase[key] ?? 0) - current[key]) * rate;
  }
  current.snow += ((phase.snow ?? 0) - current.snow) * Math.min(1, dt * 0.45 || 1);
  weatherState.wet = current.wet;
  weatherState.cloud = current.cloud;
  weatherState.wind = current.wind;

  // --- sun, moon and daylight
  const sunAngle = ((weatherState.timeHours - 6) / 12) * Math.PI;
  rawSunDir.set(Math.cos(sunAngle) * 0.76, Math.sin(sunAngle), 0.46).normalize();
  skySunDir.copy(rawSunDir);
  const sunHeight = rawSunDir.y;
  const daylight = smooth(sunHeight, -0.09, 0.2);
  moonDir.set(-rawSunDir.x, Math.max(0.28, -rawSunDir.y), -rawSunDir.z).normalize();

  // Moon catches the night shift; twilight cross-fades smoothly.
  const dayWeight = smooth(sunHeight, -0.02, 0.16);
  if (dayWeight >= 0.02) lightDir.copy(rawSunDir);
  else lightDir.copy(moonDir);
  if (lightDir.y < 0.08) lightDir.y = 0.08;
  lightDir.normalize();

  sunColor.setHex(0xffedc4).lerp(new THREE.Color(0xffb066), clamp(1 - Math.abs(sunHeight) / 0.35, 0, 1) * 0.65);
  const sunIntensity = dayWeight * 2.85 * (1 - current.cloud * 0.62) * (1 - current.wet * 0.22);
  const moonIntensity = (1 - dayWeight) * 1.05 * (1 - current.cloud * 0.35);
  sun.color.copy(sunColor).lerp(moonColor, 1 - dayWeight);
  sun.intensity = Math.max(0.04, sunIntensity + moonIntensity);

  // --- colours
  const cold = clamp(current.snow * 1.2, 0, 1);
  blendWeatherColors(daylight, sunHeight, current, cold);
  skyUniforms.uTop.value.copy(topColor);
  skyUniforms.uHorizon.value.copy(horizonColor);
  skyUniforms.uGround.value.copy(horizonColor).multiplyScalar(0.42);
  skyUniforms.uSunColor.value.copy(sunColor);
  skyUniforms.uSunDir.value.copy(skySunDir);
  skyUniforms.uMoonDir.value.copy(moonDir);
  skyUniforms.uNight.value = 1 - daylight;
  skyUniforms.uOvercast.value = current.cloud;
  skyUniforms.uTime.value = elapsed;

  scene.fog.color.copy(fogColor);
  const fogDensity = current.fog * (1 + cold * 0.2);
  scene.fog.density = fogDensity;
  scene.background.copy(horizonColor);

  // --- hemisphere light & cloud tint
  const night = 1 - daylight;
  hemi.color.copy(horizonColor).lerp(topColor, 0.35);
  groundColor.setHex(0x42604f).lerp(new THREE.Color(0x22384c), night * 0.82);
  if (cold > 0.1) groundColor.lerp(new THREE.Color(0x8aa5b5), cold * 0.45);
  hemi.groundColor.copy(groundColor);
  hemi.intensity = (0.72 + daylight * 1.0) * (1 - current.cloud * 0.18) * (1 - current.wet * 0.16);

  cloudColor.setHex(0xffffff).lerp(new THREE.Color(0x697986), current.cloud * 0.82)
    .lerp(new THREE.Color(0x3f4a54), current.wet * 0.42)
    .lerp(new THREE.Color(0x33425c), night * 0.72);
  cloudColor.lerp(new THREE.Color(0xd9e6ee), cold * 0.4);
  cloudEmissive.setHex(0x506a75).lerp(new THREE.Color(0x1b2630), night * 0.85)
    .lerp(new THREE.Color(0x28323c), current.cloud * 0.5);
  const cloudGlow = 0.16 * (1 - current.cloud * 0.72) * (1 - night * 0.75) + 0.02;

  // --- water palette
  deepWater.setHex(0x084a68).lerp(new THREE.Color(0x041927), night * 0.85)
    .lerp(new THREE.Color(0x263d49), current.cloud * 0.42)
    .lerp(new THREE.Color(0x183b4d), cold * 0.45);
  shallowWater.setHex(0x1a9bb1).lerp(new THREE.Color(0x0b3b53), night * 0.82)
    .lerp(new THREE.Color(0x4e6a75), current.cloud * 0.45)
    .lerp(new THREE.Color(0x4d8ca2), cold * 0.5);

  // --- lightning
  if (dt > 0) {
    if (effectiveType === 'storm' && current.wet > 0.45) {
      flashCooldown -= dt;
      if (flashCooldown <= 0) {
        flashCooldown = 3.5 + Math.random() * 6.5;
        flashValue = 1;
      }
    } else {
      flashCooldown = Math.max(flashCooldown, 2.5);
    }
    flashValue = Math.max(0, flashValue - dt * (flashValue > 0.6 ? 2.2 : 4.6));
  }
  weatherState.flash = flashValue;
  skyUniforms.uFlash.value = flashValue;
  hemi.intensity += flashValue * 0.85;
  sun.intensity += flashValue * 0.6;

  // --- follow camera sky & animate particles
  skyDome.position.set(camera.position.x, camera.position.y, camera.position.z);
  updatePrecipitation(dt, elapsed, focus, current);

  return {
    time: elapsed,
    sunDir: lightDir,
    skySunDir,
    sunColor: sun.color,
    horizonColor,
    fogColor,
    fogDensity,
    deepWater,
    shallowWater,
    waveAmp: current.wave * (snowy ? 1.08 : 1),
    roughness: clamp(current.wet * 0.88 + current.cloud * 0.22, 0, 1),
    wind: current.wind,
    flash: flashValue,
    cloudColor,
    cloudEmissive,
    cloudGlow,
    daylight,
    night,
    cold,
    weather: weatherState
  };
}

function updatePrecipitation(dt, elapsed, focus, cur) {
  const showRain = cur.rain > 0.02;
  rainLines.visible = showRain;
  if (showRain) {
    rainLines.position.set(focus.x, focus.y + 2, focus.z);
    rainMat.opacity = cur.rain * 0.55;
    const windX = cur.wind * 16;
    for (let i = 0; i < RAIN_COUNT; i++) {
      const d = rainDrops[i];
      d.y -= d.speed * dt;
      d.x += windX * dt;
      if (d.y < -2) { d.y += 32; d.x = (Math.random() - 0.5) * 46; d.z = (Math.random() - 0.5) * 46; }
      if (d.x > 24) d.x -= 48;
      const o = i * 6;
      rainPositions[o] = d.x; rainPositions[o + 1] = d.y; rainPositions[o + 2] = d.z;
      rainPositions[o + 3] = d.x - windX * 0.035; rainPositions[o + 4] = d.y + d.len; rainPositions[o + 5] = d.z + 0.25;
    }
    rainGeo.attributes.position.needsUpdate = true;
  }

  const showSnow = cur.snow > 0.02;
  snowPoints.visible = showSnow;
  if (showSnow) {
    snowPoints.position.set(focus.x, focus.y + 1.5, focus.z);
    snowMat.opacity = Math.min(0.95, cur.snow * 0.95);
    snowMat.size = 0.32 + cur.snow * 0.22;
    for (let i = 0; i < SNOW_COUNT; i++) {
      const f = snowFlakes[i];
      f.y -= f.speed * dt;
      f.x += (Math.sin(elapsed * 0.9 + f.phase) * 1.8 + cur.wind * 9) * dt;
      f.z += Math.cos(elapsed * 0.7 + f.phase) * 1.1 * dt;
      if (f.y < -1) { f.y += 30; f.x = (Math.random() - 0.5) * 50; f.z = (Math.random() - 0.5) * 50; }
      if (f.x > 26) f.x -= 52;
      if (f.x < -26) f.x += 52;
      const o = i * 3;
      snowPositions[o] = f.x; snowPositions[o + 1] = f.y; snowPositions[o + 2] = f.z;
    }
    snowGeo.attributes.position.needsUpdate = true;
  }
}

// ------------------------------------------------------------------- debug API
export function setWeather(type) {
  if (type === 'snow') {
    weatherState.rawType = 'clear';
    weatherState.forcedSnow = true;
    return;
  }
  if (!PHASES[type]) return false;
  weatherState.rawType = type;
  weatherState.forcedSnow = false;
  seqIndex = Math.max(0, SEQUENCE.indexOf(type));
  phaseTimer = PHASES[type].duration;
  // Snap most parameters so tests and screenshots see the new weather immediately.
  const phase = PHASES[type];
  for (const key of ['wet', 'cloud', 'fog', 'wave', 'wind', 'rain', 'snow']) {
    if (key in phase) current[key] = phase[key];
  }
  return true;
}

export function setTime(hours) {
  weatherState.timeHours = ((Number(hours) % 24) + 24) % 24;
}

export const WEATHER_TYPES = Object.keys(PHASES);
