// World runtime: sky, ocean, lighting, island streaming, ground/collision queries and ambient life.
import * as THREE from 'three';
import { ISLANDS, ISLAND_BY_ID, BIOMES, WORLD_HALF } from './data/islands.js';
import { buildIsland } from './core/island.js';
import { animateHumanoid } from './core/humanoid.js';
import { animateCreature } from './core/beasts.js';
import { obbLocal, resolveCircleOBB, clamp, smoothstep, lerp } from './core/geo.js';
import { GEO } from './core/models.js';

export const FARM_GROW_MS = 28000;
const LOAD_DIST = 760;      // effective distance (to island coastline) to start streaming in
const UNLOAD_DIST = 1010;   // effective distance to drop an island
const BUILD_INTERVAL = 0.16; // seconds between heavy island builds

const _cA = new THREE.Color(), _cB = new THREE.Color(), _cTmp = new THREE.Color(), _cTmp2 = new THREE.Color();
const SUN_DAY = new THREE.Color(0xfff2dc), SUN_DUSK = new THREE.Color(0xffa765), SUN_NIGHT = new THREE.Color(0x8fb3ff);

const SKY_VERT = `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
}`;

const SKY_FRAG = `
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uBottom;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float h = clamp(d.y, -1.0, 1.0);
  vec3 col = mix(uHorizon, uTop, pow(clamp(h, 0.0, 1.0), 0.55));
  col = mix(col, uBottom, smoothstep(0.0, -0.25, h));
  float s = max(dot(d, normalize(uSunDir)), 0.0);
  col += uSunColor * (pow(s, 600.0) * 3.0 + pow(s, 24.0) * 0.35 + pow(s, 4.0) * 0.07);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const OCEAN_VERT = `
uniform float uTime;
uniform vec2 uCenter;
varying vec3 vWorld;
float waveH(vec2 p, float t) {
  return sin(p.x * 0.032 + t * 1.05) * 0.34 + sin(p.y * 0.044 - t * 0.85) * 0.26 + sin((p.x + p.y) * 0.021 + t * 0.6) * 0.36;
}
void main() {
  vec2 wp = position.xz + uCenter;
  float h = waveH(wp, uTime);
  vWorld = vec3(wp.x, h, wp.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}`;

const OCEAN_FRAG = `
uniform float uTime;
uniform vec3 uDeep;
uniform vec3 uShallow;
uniform vec3 uFoam;
uniform vec3 uFog;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform float uFogNear;
uniform float uFogFar;
varying vec3 vWorld;
float waveH(vec2 p, float t) {
  return sin(p.x * 0.032 + t * 1.05) * 0.34 + sin(p.y * 0.044 - t * 0.85) * 0.26 + sin((p.x + p.y) * 0.021 + t * 0.6) * 0.36;
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec2 p = vWorld.xz;
  float e = 1.6;
  float h0 = waveH(p, uTime);
  float hx = waveH(p + vec2(e, 0.0), uTime);
  float hz = waveH(p + vec2(0.0, e), uTime);
  vec3 n = normalize(vec3(-(hx - h0) / e, 1.0, -(hz - h0) / e));
  vec3 v = normalize(cameraPosition - vWorld);
  float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  vec3 col = mix(uDeep, uShallow, clamp(0.25 + fres * 0.75 + n.x * 0.5, 0.0, 1.0));
  vec3 r = reflect(-normalize(uSunDir), n);
  float spec = pow(max(dot(r, v), 0.0), 120.0);
  col += uSunColor * spec * 1.6;
  float sparkle = smoothstep(0.55, 1.0, sin(p.x * 0.11 + uTime * 1.7) * sin(p.y * 0.13 - uTime * 1.3) * 0.5 + 0.5);
  col += uFoam * sparkle * 0.10;
  float d = length(cameraPosition - vWorld);
  float f = smoothstep(uFogNear, uFogFar, d);
  col = mix(col, uFog, f);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const SHARED_GEOS = new Set(Object.values(GEO));

export class World {
  constructor(scene, state, opts = {}) {
    this.scene = scene;
    this.state = state;
    this.opts = opts;
    this.loaded = new Map();       // id -> island runtime
    this.time = 0;
    this.tod = opts.startHour ?? 9.2; // time of day in hours
    this.daySeconds = 840;
    this._buildTimer = 0;
    this._queue = [];
    this._pointPool = [];
    this._lightTick = 0;
    this._lowPower = !!opts.lowPower;
    this.onIslandLoaded = null;
    this._buildEnvironment();
  }

  // ── Environment ────────────────────────────────────────────────────────────
  _buildEnvironment() {
    const scene = this.scene;
    this.fogColor = new THREE.Color(0xbcd9e6);
    scene.fog = new THREE.Fog(this.fogColor.getHex(), 240, 900);
    scene.background = new THREE.Color(0x0c2338);

    // Sky dome
    this.skyUniforms = {
      uTop: { value: new THREE.Color(0x2f7fc9) }, uHorizon: { value: new THREE.Color(0xbfe6f2) },
      uBottom: { value: new THREE.Color(0x6e9bb5) }, uSunDir: { value: new THREE.Vector3(0.3, 0.8, 0.3) },
      uSunColor: { value: new THREE.Color(0xfff1c9) },
    };
    const skyGeo = new THREE.SphereGeometry(5200, 28, 14);
    this.sky = new THREE.Mesh(skyGeo, new THREE.ShaderMaterial({
      uniforms: this.skyUniforms, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG,
      side: THREE.BackSide, depthWrite: false, fog: false,
    }));
    this.sky.frustumCulled = false; this.sky.renderOrder = -20; this.sky.name = 'sky';
    scene.add(this.sky);

    // Ocean
    const oceanGeo = new THREE.PlaneGeometry(3000, 3000, 72, 72);
    oceanGeo.rotateX(-Math.PI / 2);
    this.oceanUniforms = {
      uTime: { value: 0 }, uCenter: { value: new THREE.Vector2() },
      uDeep: { value: new THREE.Color(0x0b4266) }, uShallow: { value: new THREE.Color(0x2c9ab5) },
      uFoam: { value: new THREE.Color(0xdff4ff) }, uFog: { value: new THREE.Color(0xbcd9e6) },
      uSunDir: { value: new THREE.Vector3(0.3, 0.8, 0.3) }, uSunColor: { value: new THREE.Color(0xfff0cf) },
      uFogNear: { value: 260 }, uFogFar: { value: 900 },
    };
    this.ocean = new THREE.Mesh(oceanGeo, new THREE.ShaderMaterial({
      uniforms: this.oceanUniforms, vertexShader: OCEAN_VERT, fragmentShader: OCEAN_FRAG, fog: false,
    }));
    this.ocean.frustumCulled = false; this.ocean.renderOrder = -5; this.ocean.name = 'ocean';
    scene.add(this.ocean);

    // Lights
    this.hemi = new THREE.HemisphereLight(0xcfe6ff, 0x4b5d47, 1.05);
    scene.add(this.hemi);
    this.ambient = new THREE.AmbientLight(0x9fb6cf, 0.32);
    scene.add(this.ambient);
    this.sun = new THREE.DirectionalLight(0xfff2dc, 2.6);
    this.sun.castShadow = true;
    const sm = this._lowPower ? 1024 : 2048;
    this.sun.shadow.mapSize.set(sm, sm);
    this.sun.shadow.camera.near = 10; this.sun.shadow.camera.far = 300;
    this.sun.shadow.camera.left = -62; this.sun.shadow.camera.right = 62;
    this.sun.shadow.camera.top = 62; this.sun.shadow.camera.bottom = -62;
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.05;
    scene.add(this.sun); scene.add(this.sun.target);

    // Pooled point lights for campfires / lighthouses / braziers
    for (let i = 0; i < (this._lowPower ? 2 : 4); i++) {
      const l = new THREE.PointLight(0xffa050, 0, 24, 2);
      l.position.set(0, -100, 0); l.visible = false; scene.add(l); this._pointPool.push(l);
    }
    this._updateEnvironment(0, new THREE.Vector3(0, 8, 0));
  }

  _updateEnvironment(dt, focus) {
    this.tod = (this.tod + dt * (24 / this.daySeconds)) % 24;
    const ang = ((this.tod - 6) / 24) * Math.PI * 2;
    const sunY = Math.sin(ang), sunX = Math.cos(ang) * 0.62, sunZ = 0.32;
    const sunDir = new THREE.Vector3(sunX, sunY, sunZ).normalize();
    const day = smoothstep(-0.08, 0.24, sunY);
    const dusk = clamp(1 - Math.abs(sunY) / 0.26, 0, 1);

    // Sky colours: night -> day then tinted by dusk
    _cTmp.copy(C_NIGHT_TOP).lerp(C_DAY_TOP, day);
    _cTmp.lerp(C_DUSK_TOP, dusk * 0.7);
    _cTmp2.copy(C_NIGHT_HORIZON).lerp(C_DAY_HORIZON, day);
    _cTmp2.lerp(C_DUSK_HORIZON, dusk * 0.8);
    this.skyUniforms.uTop.value.copy(_cTmp);
    this.skyUniforms.uHorizon.value.copy(_cTmp2);
    this.skyUniforms.uBottom.value.copy(_cTmp2).multiplyScalar(0.55).lerp(_cTmp, 0.2);
    this.skyUniforms.uSunDir.value.copy(sunDir);
    _cA.copy(SUN_NIGHT).lerp(SUN_DAY, day).lerp(SUN_DUSK, dusk * 0.85);
    this.skyUniforms.uSunColor.value.copy(_cA);
    this.sky.position.copy(focus);

    // Fog
    _cTmp.copy(_cTmp2).lerp(C_FOG_DAY, 0.15 * day).multiplyScalar(0.9);
    this.fogColor.copy(_cTmp);
    this.scene.fog.color.copy(this.fogColor);
    this.scene.fog.near = 230; this.scene.fog.far = 880;

    // Ocean
    this.oceanUniforms.uTime.value = this.time;
    this.oceanUniforms.uFog.value.copy(this.fogColor);
    this.oceanUniforms.uSunDir.value.copy(sunDir);
    this.oceanUniforms.uSunColor.value.copy(_cA);
    this.oceanUniforms.uDeep.value.copy(C_OCEAN_DEEP_N).lerp(C_OCEAN_DEEP_D, day);
    this.oceanUniforms.uShallow.value.copy(C_OCEAN_SHALLOW_N).lerp(C_OCEAN_SHALLOW_D, day);
    this.oceanUniforms.uFogNear.value = 230; this.oceanUniforms.uFogFar.value = 880;
    this.ocean.position.set(focus.x, 0, focus.z);
    this.oceanUniforms.uCenter.value.set(focus.x, focus.z);

    // Sun & lights
    this.sun.intensity = 0.18 + day * 2.55;
    this.sun.color.copy(SUN_NIGHT).lerp(SUN_DAY, day).lerp(SUN_DUSK, dusk * 0.75);
    const sd = sunDir.y < 0.16 ? new THREE.Vector3(sunX, 0.22, sunZ).normalize() : sunDir;
    this.sun.position.set(focus.x + sd.x * 130, focus.y + sd.y * 130, focus.z + sd.z * 130);
    this.sun.target.position.set(focus.x, focus.y - 6, focus.z);
    this.sun.target.updateMatrixWorld();
    this.hemi.intensity = 0.34 + day * 0.85;
    this.hemi.color.setHex(0xcfe6ff).lerp(_cTmp2, 0.25);
    this.hemi.groundColor.setHex(0x35453c);
    this.ambient.intensity = 0.16 + day * 0.22;
    this.sun.castShadow = this.state.settings?.shadows !== false;
  }

  setHour(h) { this.tod = h; }

  // ── Streaming ──────────────────────────────────────────────────────────────
  _effDist(meta, x, z) { return Math.hypot(x - meta.x, z - meta.z) - meta.r * 0.72; }

  updateStreaming(dt, x, z, opts = {}) {
    // Unload far islands
    if (!opts.noUnload) {
      for (const [id, isl] of this.loaded) {
        if (isl.meta.id === 'port_aurora' && x === 0 && z === 0) continue;
        if (this._effDist(isl.meta, x, z) > UNLOAD_DIST) this._unload(id);
      }
    }
    // Load nearest missing islands
    this._buildTimer -= dt;
    if (this._buildTimer > 0 && !opts.instant) return null;
    let best = null, bestD = Infinity;
    for (const meta of ISLANDS) {
      if (this.loaded.has(meta.id)) continue;
      const d = this._effDist(meta, x, z);
      if (d <= (opts.radius ?? LOAD_DIST) + meta.r * 0.25 && d < bestD) { best = meta; bestD = d; }
    }
    if (!best) { this._buildTimer = 0.05; return null; }
    this._buildTimer = BUILD_INTERVAL;
    return this._load(best);
  }

  _load(meta) {
    if (this.loaded.has(meta.id)) return this.loaded.get(meta.id);
    let isl;
    try { isl = buildIsland(meta); }
    catch (err) { console.error('Failed to build island', meta.id, err); return null; }
    isl.meta = meta;
    // Remove trees/props colliders that rely on generation state? all good.
    // Apply persistent state
    this._applyPersisted(isl);
    this.scene.add(isl.group);
    this.loaded.set(meta.id, isl);
    if (this.onIslandLoaded) { try { this.onIslandLoaded(isl); } catch (e) { console.warn(e); } }
    return isl;
  }

  _applyPersisted(isl) {
    const st = this.state, id = isl.meta.id;
    for (const ch of isl.chests) {
      if (st.openedChests[ch.id]) {
        ch.opened = true; ch.openedAt = st.openedChests[ch.id] || 1;
        if (ch.lid) ch.lid.rotation.x = -1.2;
        if (ch.glow) ch.glow.visible = false;
      }
    }
    for (const fp of isl.fruitPickups) {
      if (st.takenFruits[fp.id]) { fp.taken = true; fp.group.visible = false; }
    }
    for (const e of isl.enemies) {
      if (e.boss && st.defeatedBosses?.[id]) { e.alive = false; e.group.visible = false; if (e.bar) e.bar.visible = false; e.respawnAt = Infinity; }
    }
    // Dig marker
    const dig = st.digSites?.[id];
    if (dig && !dig.dug) this._makeDigMarker(isl, dig);
  }

  _makeDigMarker(isl, dig) {
    if (isl._digMarker) { isl.dyn.remove(isl._digMarker); }
    const g = new THREE.Group();
    const mound = new THREE.Mesh(new THREE.SphereGeometry(1.05, 10, 6), new THREE.MeshStandardMaterial({ color: 0x60462b, roughness: 1 }));
    mound.scale.set(1, 0.42, 1); mound.position.y = 0.12; mound.receiveShadow = true; g.add(mound);
    const xMat = new THREE.MeshStandardMaterial({ color: 0xd8452e, roughness: 0.6, emissive: 0x501208, emissiveIntensity: 0.6 });
    for (const r of [Math.PI / 4, -Math.PI / 4]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 0.22), xMat); bar.position.y = 0.42; bar.rotation.y = r; bar.rotation.z = 0.0; g.add(bar);
    }
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 9, 6), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.4, depthWrite: false }));
    beam.position.y = 4.6; g.add(beam);
    g.position.set(dig.x, dig.y, dig.z);
    isl.dyn.add(g); isl._digMarker = g;
  }

  refreshDigMarker(islandId) {
    const isl = this.loaded.get(islandId); if (!isl) return;
    const dig = this.state.digSites?.[islandId];
    if (!dig || dig.dug) { if (isl._digMarker) { isl.dyn.remove(isl._digMarker); isl._digMarker = null; } }
    else this._makeDigMarker(isl, dig);
  }

  _unload(id) {
    const isl = this.loaded.get(id); if (!isl) return;
    this.scene.remove(isl.group);
    // Best-effort GPU cleanup for unique geometries (never touch shared GEO primitives)
    isl.group.traverse(o => {
      if (o.isMesh && o.geometry && !SHARED_GEOS.has(o.geometry) && !o.geometry._keep) {
        try { o.geometry.dispose(); } catch {}
      }
    });
    this.loaded.delete(id);
  }

  forceLoadAll() {
    const out = [];
    for (const meta of ISLANDS) { const isl = this._load(meta); if (isl) out.push(isl); }
    return out;
  }

  /** Load an island immediately by id or meta (used for spawn points). */
  loadNow(metaOrId) {
    const meta = typeof metaOrId === 'string' ? ISLAND_BY_ID[metaOrId] : metaOrId;
    if (!meta) return null;
    return this.loaded.get(meta.id) || this._load(meta);
  }

  /** Drop every streamed island (used when starting or loading a voyage). */
  unloadAll() {
    for (const id of [...this.loaded.keys()]) this._unload(id);
    this._buildTimer = 0;
  }

  // ── Queries ────────────────────────────────────────────────────────────────
  groundInfo(x, z) {
    let h = -6, platform = null, islandAt = null;
    for (const isl of this.loaded.values()) {
      const m = isl.meta, dx = x - m.x, dz = z - m.z;
      if (Math.abs(dx) < isl.half + 3 && Math.abs(dz) < isl.half + 3) {
        const th = isl.sampleHeight(dx, dz);
        if (th > h) { h = th; if (th > -1.5) islandAt = isl; }
      }
      const plats = isl.platforms;
      for (let i = 0; i < plats.length; i++) {
        const p = plats[i];
        const rr = Math.max(p.hw, p.hd) + 1;
        if (Math.abs(x - p.x) > rr || Math.abs(z - p.z) > rr) continue;
        const l = obbLocal(x, z, p);
        if (Math.abs(l.x) <= p.hw && Math.abs(l.z) <= p.hd) {
          if (p.y > h) { h = p.y; platform = p; islandAt = isl; }
        }
      }
    }
    return { h, platform, island: islandAt };
  }

  /** Terrain-only height (ignores platforms) for a world position; -6 far at sea. */
  terrainHeight(x, z) {
    let h = -6;
    for (const isl of this.loaded.values()) {
      const m = isl.meta, dx = x - m.x, dz = z - m.z;
      if (Math.abs(dx) < isl.half && Math.abs(dz) < isl.half) { const th = isl.sampleHeight(dx, dz); if (th > h) h = th; }
    }
    return h;
  }

  resolve(x, z, r) {
    let hit = false;
    for (let pass = 0; pass < 2; pass++) {
      for (const isl of this.loaded.values()) {
        const m = isl.meta, dxc = x - m.x, dzc = z - m.z;
        if (dxc * dxc + dzc * dzc > (isl.R * 1.45 + 20) * (isl.R * 1.45 + 20)) continue;
        const cs = isl.colliders;
        for (let i = 0; i < cs.length; i++) {
          const c = cs[i]; if (c.disabled) continue;
          const dx = x - c.x, dz = z - c.z;
          const reach = Math.max(c.hw, c.hd) + r + 0.5;
          if (Math.abs(dx) > reach || Math.abs(dz) > reach) continue;
          const res = resolveCircleOBB(x, z, r, c);
          if (res) { x = res.x; z = res.z; hit = true; }
        }
      }
    }
    return { x, z, hit };
  }

  islandAtWorld(x, z) {
    let best = null, bestD = Infinity;
    for (const isl of this.loaded.values()) {
      const d = Math.hypot(x - isl.meta.x, z - isl.meta.z);
      if (d < isl.R * 1.12 && d < bestD) { best = isl; bestD = d; }
    }
    return best;
  }

  nearestIsland(x, z) {
    let best = null, bestD = Infinity;
    for (const meta of ISLANDS) { const d = Math.hypot(x - meta.x, z - meta.z); if (d < bestD) { bestD = d; best = meta; } }
    return { meta: best, dist: bestD };
  }

  nearestLoadedIsland(x, z) {
    let best = null, bestD = Infinity;
    for (const isl of this.loaded.values()) { const d = Math.hypot(x - isl.meta.x, z - isl.meta.z); if (d < bestD) { bestD = d; best = isl; } }
    return best;
  }

  /** Find a walkable landing spot near (x,z) on any loaded island. */
  findLanding(x, z, minDist = 4, maxDist = 30) {
    let best = null, bestD = Infinity;
    for (const isl of this.loaded.values()) {
      const m = isl.meta, dc = Math.hypot(x - m.x, z - m.z);
      if (dc > isl.R * 1.5 + maxDist) continue;
      for (let ring = 0; ring < 7; ring++) {
        const rad = minDist + ring * ((maxDist - minDist) / 6);
        for (let k = 0; k < 20; k++) {
          const a = (k / 20) * Math.PI * 2 + ring * 0.31;
          const px = x + Math.sin(a) * rad, pz = z + Math.cos(a) * rad;
          const lx = px - m.x, lz = pz - m.z;
          const h = isl.sampleHeight(lx, lz);
          if (h < 0.75 || h > 6.5) continue;
          if (isl.slopeAt(lx, lz) > 1.25) continue;
          // Must be dry land, not inside a collider
          let blocked = false;
          for (const c of isl.colliders) {
            if (c.disabled) continue;
            const dx = px - c.x, dz = pz - c.z, reach = Math.max(c.hw, c.hd) + 1.4;
            if (Math.abs(dx) > reach || Math.abs(dz) > reach) continue;
            const l = obbLocal(px, pz, c);
            if (Math.abs(l.x) <= c.hw + 0.55 && Math.abs(l.z) <= c.hd + 0.55) { blocked = true; break; }
          }
          if (blocked) continue;
          const d = Math.hypot(px - x, pz - z);
          if (d < bestD) { best = { x: px, z: pz, y: h, island: isl }; bestD = d; }
        }
        if (best) return best;
      }
    }
    return best;
  }

  // ── Per-frame update ───────────────────────────────────────────────────────
  update(dt, camera, focus, camPos) {
    this.time += dt;
    this._updateEnvironment(dt, focus);
    this._lightTick -= dt;
    const now = Date.now();
    let li = 0;
    const pool = this._pointPool;
    const lights = [];
    for (const isl of this.loaded.values()) {
      this._updateIsland(isl, dt, now, lights, focus);
    }
    // assign nearest lights to pool
    if (this._lightTick <= 0) {
      this._lightTick = 0.25;
      lights.sort((a, b) => a._d - b._d);
      this._activeLights = lights.slice(0, pool.length);
    }
    const act = this._activeLights || [];
    for (const pl of pool) {
      const def = act[li++];
      if (!def) { pl.visible = false; pl.intensity = 0; continue; }
      pl.visible = true; pl.color.setHex(def.color); pl.distance = def._dist || 24;
      const flick = def.kind === 'lighthouse' ? 1 : 0.85 + Math.sin(this.time * 9 + def.x) * 0.08 + Math.sin(this.time * 23 + def.z) * 0.05;
      pl.intensity = (def.kind === 'lighthouse' ? 26 : 22) * flick;
      pl.position.set(def.x, def.y, def.z);
    }
  }

  _updateIsland(isl, dt, now, outLights, focus) {
    const t = this.time, st = this.state, id = isl.meta.id;
    // Collect nearby lights
    if (outLights) {
      for (const L of isl.lights) {
        const d = Math.hypot(L.x - focus.x, L.z - focus.z);
        if (d < 85) { L._d = d; L._dist = L.kind === 'lighthouse' ? 38 : 22; outLights.push(L); }
      }
    }
    // NPC idle animation
    for (const n of isl.npcs) {
      n.group.rotation.y = n.heading + Math.sin(t * 0.45 + n.phase) * 0.07;
      animateHumanoid(n.group, dt, 0, 0, t + n.phase);
    }
    // Animals wander
    for (const an of isl.animals) {
      if (!an.alive) continue;
      an.wanderCd -= dt;
      if (an.state === 'idle' && an.wanderCd <= 0) {
        // pick a new nearby spot
        const a = Math.random() * Math.PI * 2, r = 3 + Math.random() * 9;
        const tx = an.homeX + Math.sin(a) * r, tz = an.homeZ + Math.cos(a) * r;
        const lx = tx - isl.meta.x, lz = tz - isl.meta.z;
        const h = isl.sampleHeight(lx, lz);
        if (h > 1.4 && isl.slopeAt(lx, lz) < 0.8) { an.wanderTarget = { x: tx, z: tz, y: h }; an.state = 'walk'; }
        an.wanderCd = 2.2 + Math.random() * 4;
      }
      let moving = 0;
      if (an.state === 'walk' && an.wanderTarget) {
        const dx = an.wanderTarget.x - an.x, dz = an.wanderTarget.z - an.z, d = Math.hypot(dx, dz);
        if (d < 0.5) { an.state = 'idle'; }
        else {
          const sp = Math.min(an.speed, d / Math.max(dt, 0.01));
          an.x += (dx / d) * sp * dt; an.z += (dz / d) * sp * dt;
          const ty = Math.atan2(dx, dz); let dy = ty - an.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
          an.yaw += dy * Math.min(1, dt * 6); moving = sp;
          const lx = an.x - isl.meta.x, lz = an.z - isl.meta.z;
          const th = isl.sampleHeight(lx, lz);
          an.y = an.flying ? th + 2.6 + Math.sin(t * 2 + an.phase) * 0.18 : th + 0.02;
        }
      } else if (an.flying) {
        an.y = isl.sampleHeight(an.x - isl.meta.x, an.z - isl.meta.z) + 2.6 + Math.sin(t * 2 + an.phase) * 0.18;
      }
      an.group.position.set(an.x, an.y, an.z); an.group.rotation.y = an.yaw;
      animateCreature(an.group, dt, moving, t + an.phase, 0);
    }
    // Resource nodes respawn
    for (const r of isl.nodes) {
      if (r.uses <= 0 && now >= r.respawnAt) {
        r.uses = r.maxUses; r.mesh.visible = true; if (r.collider) r.collider.disabled = false;
        if (r.mesh.scale) r.mesh.scale.setScalar(r.baseScale || 1);
      }
    }
    // Fishing bobbers
    for (const f of isl.fishing) {
      f.bob.position.y = 0.14 + Math.sin(t * 2.4 + f.phase) * 0.06;
      const s = 1 + Math.sin(t * 1.8 + f.phase) * 0.08; f.ring.scale.set(s, s, 1);
      f.ring2.rotation.z = t * 0.25; f.group.visible = true;
    }
    // Fruit pickups
    for (const fp of isl.fruitPickups) {
      if (fp.taken) continue;
      fp.group.position.y = fp.baseY + Math.sin(t * 1.7 + fp.x * 0.1) * 0.16;
      fp.group.rotation.y = t * 1.1;
    }
    // Chests
    for (const ch of isl.chests) {
      if (ch.opened) {
        if (ch.lid) ch.lid.rotation.x = lerp(ch.lid.rotation.x, -1.2, Math.min(1, dt * 7));
        if (ch.glow) ch.glow.visible = false;
      } else if (ch.glow) {
        ch.glow.visible = true; ch.glow.material.opacity = 0.65 + Math.sin(t * 2.2 + ch.x) * 0.3;
      }
    }
    // Farm plots
    for (const farm of isl.farms) {
      for (const plot of farm.plots) {
        const key = `${id}:${plot.id}`;
        const rec = st.farm[key];
        if (!rec) { plot.furrows.visible = false; plot.crop.visible = false; continue; }
        plot.furrows.visible = true;
        if (rec.state === 'tilled') { plot.crop.visible = false; plot.soil.material.color.setHex(0x5b3f2b); continue; }
        const g = clamp((now - (rec.at || now)) / FARM_GROW_MS, 0, 1);
        const grown = rec.state === 'grown' || g >= 1;
        if (grown && rec.state === 'planted') rec.state = 'grown';
        plot.crop.visible = true;
        const s = 0.3 + 0.8 * g; plot.crop.scale.set(s, 0.45 + 0.65 * g, s);
        plot.crop.rotation.z = Math.sin(t * 1.5 + plot.index) * 0.025 * g;
        plot.soil.material.color.setHex(grown ? 0x4d3622 : 0x5b3f2b);
      }
    }
    // Dig marker bob
    if (isl._digMarker) isl._digMarker.rotation.y = Math.sin(t * 1.2) * 0.08;
  }
}

// Palette constants
const C_DAY_TOP = new THREE.Color(0x2a78c2), C_DUSK_TOP = new THREE.Color(0x39326e), C_NIGHT_TOP = new THREE.Color(0x050c1b);
const C_DAY_HORIZON = new THREE.Color(0xb9e2f1), C_DUSK_HORIZON = new THREE.Color(0xf39a6c), C_NIGHT_HORIZON = new THREE.Color(0x17273d);
const C_FOG_DAY = new THREE.Color(0xc3dfea);
const C_OCEAN_DEEP_D = new THREE.Color(0x0b4266), C_OCEAN_DEEP_N = new THREE.Color(0x031624);
const C_OCEAN_SHALLOW_D = new THREE.Color(0x2c9ab5), C_OCEAN_SHALLOW_N = new THREE.Color(0x0a3247);
