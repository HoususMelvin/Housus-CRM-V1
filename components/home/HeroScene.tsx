"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { filterProperties, properties, type Property, type PropertyFilters } from "@/data/properties";
import { PriceRange } from "@/components/ui/PriceRange";
import { cn } from "@/lib/utils";
// Skins for the real Pavilion Damansara Heights model: tower and office faces cut out of photos of the
// developer's sales-gallery scale model (Website/Inspo/pavillion-damansara-heights/property-gallery) and flattened.
import residentialFace from "../../../3D-renders/pavilion-damansara-heights/residential-face.jpg";
import officeFace from "../../../3D-renders/pavilion-damansara-heights/office-face.jpg";
// The real neighbourhood within 1 km of Pavilion Damansara Heights, from OpenStreetMap
// (made by 3D-renders/pavilion-damansara-heights/convert_surroundings.py). All numbers are metres east / north of the model.
import surroundings from "@/data/surroundings.json";

const AROUND = surroundings as unknown as {
  b: number[][]; // buildings: [height, 1 if house, x, north, x, north, ...]
  r: number[][]; // roads and rail: [width, height above ground, 1 if rail, x, north, ...]
  g: number[][]; // green areas and water: [0 wood | 1 grass | 2 water, x, north, ...]
  t: number[]; // trees: x, north, crown radius, repeated
  p: [string, number, number, number][]; // named places: [name, x, north, height]
};

/*
  Live 3D hero background: a stylised Kuala Lumpur in daylight, seen from above.
  Every development is a lit bronze building. Each filter moves the camera closer:
    no filter      -> high eagle view slowly circling the whole city (does not follow the mouse)
    + area         -> flies to that district
    + price / beds -> tightens on the developments that still match; the rest go dark
  Buildings are generated in code (placeholder) until the real property renders arrive.
  Pin positions reuse Property.mapPosition (percent), scaled into world units.
*/

const SCALE = 1.2;
const toWorld = (p: Property) => new THREE.Vector3((p.mapPosition.x - 50) * SCALE, 0, (p.mapPosition.y - 50) * SCALE);

/*
  Pavilion Damansara Heights is modelled on the real development instead of a generic tower.
  Tower positions were measured in metres from a satellite image centred on 3.1471348, 101.6629307;
  heights and the low office blocks were estimated from press photos (Website/Inspo/pavillion-damansara-heights).
  1 world unit = 13 m, the same scale the twin towers landmark is drawn at.
*/
const PDH = "imperial-residences";
const M = 1 / 13;
const PDH_TOP = 256 * M;
/** Half width (east-west) and half length (north-south) of the ground the real model covers, in world units. */
const PDH_CLEAR = { x: 8.5, z: 16.5 };

const isVilla = (p: Property) => /villa/i.test(p.name);
const towerHeight = (p: Property) => Math.min(30, 12 + (p.priceTo / 1_000_000) * 2.4);
/** Height of the top of a development's model, in world units. */
const modelTop = (p: Property) => (p.slug === PDH ? PDH_TOP : isVilla(p) ? 3.4 : towerHeight(p) + 4);

/** Camera distance of the view on page load. No filter combination may zoom out further than this. */
const MAX_DIST = 165;

function computeView(f: PropertyFilters) {
  const matches = filterProperties(properties, f);
  const level =
    (f.area !== "all" ? 1 : 0) + (f.price !== "any" ? 1 : 0) + (f.bedrooms !== 0 ? 1 : 0);
  const matchSet = new Set(matches.map((p) => p.slug));
  if (level === 0) return { target: new THREE.Vector3(4, 0, -4), dist: MAX_DIST, polar: 0.98, matchSet, level, district: false };

  const pool = matches.length ? matches : properties.filter((p) => f.area === "all" || p.area === f.area);
  const pts = pool.map(toWorld);
  const centre = pts.reduce((a, b) => a.add(b), new THREE.Vector3()).divideScalar(pts.length);
  const spread = Math.max(0, ...pts.map((p) => p.distanceTo(centre)));
  const i = Math.min(level, 4);
  const tallest = Math.max(...pool.map(modelTop));
  // When only Pavilion Damansara Heights is left, the generic city is swapped for its real 1 km neighbourhood,
  // and the camera starts further back so the surroundings are in view.
  const district = pool.every((p) => p.slug === PDH);
  return {
    target: centre.setY(tallest * (district ? 0.3 : 0.45)),
    // Each extra filter moves the camera closer and looks down more steeply, like an eagle circling in.
    dist: district
      ? [MAX_DIST, 140, 105, 88, 76][i]
      : Math.min(MAX_DIST, Math.max([MAX_DIST, 105, 88, 76, 68][i], spread * 2.4 + tallest * 2.2)),
    polar: [0.98, 0.86, 0.8, 0.75, 0.72][i],
    matchSet,
    level,
    district,
  };
}

function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Daytime facade: light wall with blue-grey glass windows. Used as a colour map. */
function facadeTexture(rand: () => number) {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, 64, 128);
  for (let x = 0; x < 4; x++)
    for (let y = 0; y < 8; y++) {
      const shade = 120 + rand() * 50;
      g.fillStyle = `rgb(${shade | 0},${(shade + 12) | 0},${(shade + 28) | 0})`;
      g.fillRect(x * 16 + 3, y * 16 + 3.5, 10, 8);
    }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Blue sky with clouds above a pale horizon, used only as the reflection seen in the real model's glass. */
function skyTexture(rand: () => number) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#4f86c6");
  grad.addColorStop(0.42, "#cfe0ee");
  grad.addColorStop(0.5, "#eef2f4");
  grad.addColorStop(0.52, "#b5ada0");
  grad.addColorStop(1, "#8d877c");
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 16; i++) {
    const x = rand() * 512;
    const y = 30 + rand() * 80;
    const r = 18 + rand() * 34;
    const cloud = g.createRadialGradient(x, y, 0, x, y, r);
    cloud.addColorStop(0, "rgba(255,255,255,0.8)");
    cloud.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = cloud;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Canvas texture of window grids; used as an emissive map so windows glow at dusk. */
function windowTexture(rand: () => number, lit = 0.35) {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, 64, 128);
  const cols = 4;
  const rows = 8;
  for (let x = 0; x < cols; x++)
    for (let y = 0; y < rows; y++) {
      if (rand() > lit) continue;
      g.fillStyle = `rgb(255,${(195 + rand() * 60) | 0},${(120 + rand() * 70) | 0})`;
      g.fillRect(x * 16 + 3.5, y * 16 + 4, 9, 7);
    }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function HeroScene({ filters }: { filters: PropertyFilters }) {
  const mount = useRef<HTMLDivElement>(null);
  const labels = useRef<(HTMLAnchorElement | null)[]>([]);
  const view = useRef(computeView(filters));
  const [ready, setReady] = useState(false);
  const placeLabels = useRef<(HTMLSpanElement | null)[]>([]);
  const { matchSet, level, district: inDistrict } = useMemo(() => computeView(filters), [filters]);

  useEffect(() => {
    view.current = computeView(filters);
  }, [filters]);

  useEffect(() => {
    const el = mount.current;
    if (!el) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      return; // no WebGL: the photo underneath stays visible
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.innerWidth < 768;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    el.appendChild(renderer.domElement);

    const disposables: { dispose(): void }[] = [];
    const track = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xdfe7ee, 110, 260);
    const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 600);

    // Lights: bright late-morning sun + soft sky fill
    scene.add(new THREE.HemisphereLight(0xe4eeff, 0xb9ae9e, 1.1));
    const sun = new THREE.DirectionalLight(0xfff3df, 2.6);
    sun.position.set(60, 110, -45);
    sun.castShadow = true;
    sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -105, right: 90, top: 90, bottom: -90, near: 1, far: 300 });
    sun.shadow.bias = -0.0005;
    scene.add(sun);
    const fill = new THREE.DirectionalLight(0xcfe0ff, 0.5);
    fill.position.set(-60, 40, 60);
    scene.add(fill);

    const ground = new THREE.Mesh(
      track(new THREE.PlaneGeometry(600, 600)),
      track(new THREE.MeshStandardMaterial({ color: 0xbdb8ae, roughness: 1 })),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
    // Everything that belongs to the generic placeholder city, so it can be hidden while a real neighbourhood is shown.
    const city = new THREE.Group();
    scene.add(city);

    // ---- Generated city ----
    const rand = seeded(11);
    const devPts = properties.map(toWorld);
    const downtown = new THREE.Vector3(14, 0, -16);
    // Landmark so the city reads as Kuala Lumpur: simplified Petronas Twin Towers (not a listing, never filtered).
    const twinTowers = new THREE.Vector3(0, 0, -8); // near the centre so the camera orbit keeps them in view
    const classes = [
      { max: 5, repeat: 1, items: [] as number[][] },
      { max: 12, repeat: 3, items: [] as number[][] },
      { max: Infinity, repeat: 6, items: [] as number[][] },
    ];
    const plates: number[][] = [];
    const trees: number[][] = [];
    const BLOCK = 10;
    const size = BLOCK - 2.4; // 2.4 = road width
    const span = small ? 56 : 72;

    for (let gx = -span; gx < span; gx += BLOCK)
      for (let gz = -span; gz < span; gz += BLOCK) {
        const cx = gx + BLOCK / 2;
        const cz = gz + BLOCK / 2;
        if (Math.hypot(cx, cz) > span) continue;
        plates.push([cx, cz]);
        if (rand() < 0.12) {
          const n = 6 + Math.floor(rand() * 6);
          for (let i = 0; i < n; i++)
            trees.push([cx + (rand() - 0.5) * size * 0.85, cz + (rand() - 0.5) * size * 0.85, 0.6 + rand() * 0.6]);
          continue;
        }
        const lots = rand() < 0.5 ? 2 : 3;
        const lot = size / lots;
        for (let i = 0; i < lots; i++)
          for (let j = 0; j < lots; j++) {
            const x = cx - size / 2 + lot * (i + 0.5);
            const z = cz - size / 2 + lot * (j + 0.5);
            if (Math.hypot(twinTowers.x - x, twinTowers.z - z) < 8) continue;
            // Keep the ground under the real Pavilion Damansara Heights model empty.
            if (devPts.some((d, k) => properties[k].slug === PDH && Math.abs(d.x - x) < PDH_CLEAR.x && Math.abs(d.z - z) < PDH_CLEAR.z))
              continue;
            if (devPts.some((d) => Math.hypot(d.x - x, d.z - z) < 5)) {
              if (rand() < 0.6) trees.push([x, z, 0.7]);
              continue;
            }
            const d = Math.hypot(x - downtown.x, z - downtown.z);
            let h = 1.2 + rand() * (2.5 + 24 * Math.exp(-d / 24));
            if (rand() < 0.06) h *= 1.7;
            const w = lot * (0.55 + rand() * 0.3);
            const dd = lot * (0.55 + rand() * 0.3);
            classes.find((c) => h < c.max)!.items.push([x, z, w, h, dd]);
          }
      }

    const box = track(new THREE.BoxGeometry(1, 1, 1));
    box.translate(0, 0.5, 0); // origin at the base so scale.y = height
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();

    const topMat = track(new THREE.MeshStandardMaterial({ color: 0xdcd8d0, roughness: 0.9 }));
    for (const c of classes) {
      if (!c.items.length) continue;
      const tex = track(facadeTexture(rand));
      tex.repeat.set(1, c.repeat);
      const side = track(new THREE.MeshStandardMaterial({ color: 0xf1eee8, roughness: 0.8, map: tex }));
      const mesh = new THREE.InstancedMesh(box, [side, side, topMat, topMat, side, side], c.items.length);
      c.items.forEach(([x, z, w, h, d], i) => mesh.setMatrixAt(i, m4.compose(pos.set(x, 0, z), q, scl.set(w, h, d))));
      mesh.castShadow = mesh.receiveShadow = true;
      city.add(mesh);
    }

    const plateMesh = new THREE.InstancedMesh(
      box,
      track(new THREE.MeshStandardMaterial({ color: 0xd3cec4, roughness: 1 })),
      plates.length,
    );
    plates.forEach(([x, z], i) => plateMesh.setMatrixAt(i, m4.compose(pos.set(x, 0, z), q, scl.set(size, 0.2, size))));
    plateMesh.receiveShadow = true;
    city.add(plateMesh);

    const treeGeo = track(new THREE.IcosahedronGeometry(1, 0));
    const treeMesh = new THREE.InstancedMesh(
      treeGeo,
      track(new THREE.MeshStandardMaterial({ color: 0x6f8f5a, roughness: 0.9, flatShading: true })),
      trees.length,
    );
    trees.forEach(([x, z, s], i) => treeMesh.setMatrixAt(i, m4.compose(pos.set(x, s + 0.3, z), q, scl.set(s, s, s))));
    treeMesh.castShadow = true;
    city.add(treeMesh);

    // ---- Developments: bronze buildings with a light beam and ground ring ----
    const roofMat = track(new THREE.MeshStandardMaterial({ color: 0xe9dcc8, roughness: 0.6 }));
    const poolMat = track(
      new THREE.MeshStandardMaterial({ color: 0x4fb3e6, emissive: 0x2a8fd0, emissiveIntensity: 0.8, roughness: 0.1 }),
    );
    const beamGeo = track(new THREE.CylinderGeometry(0.14, 0.14, 26, 8, 1, true));
    const ringGeo = track(new THREE.RingGeometry(2.8, 3.2, 48));

    const skyTex = skyTexture(rand);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = track(pmrem.fromEquirectangular(skyTex)).texture;
    skyTex.dispose();
    pmrem.dispose();
    const drum = track(new THREE.CylinderGeometry(1, 1, 1, 48));
    drum.translate(0, 0.5, 0);
    const bronze = new THREE.Color(0xd29a5c);
    const grey = new THREE.Color(0xd9d5cd);

    const devs = properties.map((p, i) => {
      const g = new THREE.Group();
      g.position.copy(devPts[i]);
      const real = p.slug === PDH;
      /** Loads a photo of a building face. It repeats upwards as a mirror image so the joins between repeats do not show. */
      const photo = (src: string) => {
        const t = track(new THREE.TextureLoader().load(src));
        t.colorSpace = THREE.SRGBColorSpace;
        t.wrapT = THREE.MirroredRepeatWrapping;
        t.anisotropy = 8;
        return t;
      };
      const litWindows = real ? null : track(windowTexture(rand, 0.6));
      const towerGlass = real
        ? photo(typeof residentialFace === "string" ? residentialFace : residentialFace.src)
        : null;
      const mat = track(
        new THREE.MeshStandardMaterial({
          color: real ? 0xffffff : 0xd29a5c,
          map: towerGlass,
          roughness: real ? 0.4 : 0.35,
          metalness: real ? 0.25 : 0.35,
          envMap: real ? env : null,
          emissive: real ? 0xffffff : 0xffb45e,
          emissiveMap: real ? towerGlass : litWindows, // the photo's lit windows glow on the real model
          emissiveIntensity: 0.3,
        }),
      );
      // Materials that fade to a dull colour when this development does not match the filters.
      const tints: { m: THREE.MeshStandardMaterial; lit: THREE.Color; dim: THREE.Color; glow?: number }[] = [
        real ? { m: mat, lit: new THREE.Color(0xffffff), dim: new THREE.Color(0x8f8c88) } : { m: mat, lit: bronze, dim: grey },
      ];
      const tinted = (color: number, dimTo: number, opts: THREE.MeshStandardMaterialParameters = {}) => {
        const m = track(new THREE.MeshStandardMaterial({ color, ...opts }));
        tints.push({ m, lit: new THREE.Color(color), dim: new THREE.Color(dimTo), glow: opts.emissiveMap ? opts.emissiveIntensity : undefined });
        return m;
      };
      let anchorZ = 0; // where the beam and name tag sit, along the group's north-south axis
      let ringScale = 1;
      const add = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material = mat) => {
        const mesh = new THREE.Mesh(box, m);
        mesh.scale.set(w, h, d);
        mesh.position.set(x, y, z);
        mesh.castShadow = mesh.receiveShadow = true;
        g.add(mesh);
      };
      let top: number;
      if (real) {
        // All sizes below are in metres. x = east, y = up, north = metres north of the middle residential tower.
        g.position.y = 0.21; // sits on a paved pad just above the generic city blocks
        const N0 = 53.5;
        const boxes = new Map<THREE.Material, number[][]>();
        const ibox = (m: THREE.Material, w: number, h: number, d: number, x: number, y: number, north: number) => {
          let list = boxes.get(m);
          if (!list) boxes.set(m, (list = []));
          list.push([w, h, d, x, y, north]);
        };
        const treeList: number[][] = [];
        /**
          A building volume wearing a photo skin. The photo spans the full width of every wall and repeats upwards
          every `tileH` metres. `wing` is for the residential towers, whose wide face is two wings with a gap between:
          each wing shows its own half of the photo, so the two halves line up as one face (-1 = south wing, 1 = north wing).
        */
        const skin = (m: THREE.Material, w: number, h: number, d: number, x: number, y: number, north: number, tileH: number, wing = 0) => {
          const geo = track(new THREE.BoxGeometry(w * M, h * M, d * M));
          geo.translate(0, (h * M) / 2, 0);
          const uv = geo.attributes.uv as THREE.BufferAttribute;
          for (let k = 0; k < uv.count; k++) {
            const face = k >> 2; // 0 east, 1 west, 2 top, 3 bottom, 4 south, 5 north
            if (face === 2 || face === 3) {
              uv.setXY(k, 0.5, 0.02);
              continue;
            }
            let u = uv.getX(k);
            if (wing) u = face < 2 ? ((face === 0 ? wing < 0 : wing > 0) ? 0 : 0.54) + u * 0.46 : u * 0.46;
            uv.setXY(k, u, (uv.getY(k) * h) / tileH);
          }
          const mesh = new THREE.Mesh(geo, m);
          mesh.position.set(x * M, y * M, -(north + N0) * M);
          mesh.castShadow = mesh.receiveShadow = true;
          g.add(mesh);
        };

        const officePhoto = photo(typeof officeFace === "string" ? officeFace : officeFace.src);
        const officeGlass = tinted(0xffffff, 0xa9a7a3, {
          map: officePhoto,
          emissive: 0xffffff,
          emissiveMap: officePhoto,
          emissiveIntensity: 0.3,
          envMap: env,
          metalness: 0.3,
          roughness: 0.3,
        });
        const stone = tinted(0xe2d8c8, 0xcfcbc3, { roughness: 0.85 });
        const pave = tinted(0xcdc6ba, 0xc6c2ba, { roughness: 0.95 });
        const trim = tinted(0x9a6f45, 0xa9a59d, { envMap: env, metalness: 0.5, roughness: 0.4 });
        const copper = tinted(0xc9743a, 0xb0aca4, { envMap: env, metalness: 0.3, roughness: 0.45 });
        const gold = tinted(0xc9a15a, 0xbdb8ae, { envMap: env, metalness: 0.45, roughness: 0.4 });
        const goldDark = tinted(0x9c7a3a, 0xa8a49c, { envMap: env, metalness: 0.45, roughness: 0.4 });
        const silver = tinted(0xd9dde2, 0xc9c9c9, { envMap: env, metalness: 0.6, roughness: 0.3 });
        const dark = tinted(0x2a2624, 0x77736e, { roughness: 0.5 });
        const grass = tinted(0x7fa05f, 0xa5a89c, { roughness: 1 });
        const leaves = tinted(0x5f8a4e, 0x9aa090, { roughness: 0.9, flatShading: true });
        const water = tinted(0x3fb0e0, 0x9fb4bd, { emissive: 0x1f7fc0, emissiveIntensity: 0.5, roughness: 0.1 });
        const timber = tinted(0xb08a5e, 0xb3ada3, { roughness: 0.8 });
        const concrete = tinted(0xcfcac2, 0xc8c4bc, { roughness: 0.9 });
        const asphalt = tinted(0x55585c, 0x8d8c89, { roughness: 0.95 });
        const paint = tinted(0xf4f4f2, 0xdddbd6, { roughness: 0.6 });
        const trainBlue = tinted(0x2a5db0, 0x8f97a3, { roughness: 0.4 });
        const plant = tinted(0x9ea3a8, 0xb0afac, { roughness: 0.7 });
        const screen = tinted(0x10151c, 0x6f7378, { emissive: 0x7fb8ff, emissiveIntensity: 0.9 });

        // ---- Ground: paved pad, the road under the MRT line, the drop-off road on the west side ----
        ibox(pave, 152, 2.7, 404, 10, -2.7, -N0);
        ibox(asphalt, 24, 0.15, 404, 72, 0, -N0);
        ibox(asphalt, 13, 0.15, 290, -46, 0, -15);
        for (let n = -250; n <= 140; n += 12) {
          ibox(paint, 0.35, 0.05, 5, 66, 0.15, n);
          ibox(paint, 0.35, 0.05, 5, 78, 0.15, n);
          if (n > -160 && n < 125) ibox(paint, 0.3, 0.05, 4, -46, 0.15, n);
        }
        for (let n = -150; n <= 120; n += 13) treeList.push([-36, 4, n, 3]);
        for (let n = -235; n <= 125; n += 15) treeList.push([57.5, 3.5, n, 2.4]);

        // ---- Podium: stone base with a glass shopfront, a canopy, bronze fins, gold feature panels and a roof garden ----
        ibox(stone, 80, 22, 357, 14, 0, -N0);
        ibox(dark, 80.6, 5.5, 351, 14, 0, -N0);
        ibox(trim, 85, 0.5, 362, 14, 5.8, -N0);
        ibox(trim, 81.6, 0.9, 358.6, 14, 21.3, -N0);
        let bay = 0;
        for (let n = -228; n <= 122; n += 6, bay++) {
          for (const x of [-26.3, 54.3]) {
            ibox(trim, 0.7, 14.5, 0.7, x, 6.5, n);
            if (bay % 5 === 2) ibox(gold, 0.5, 11, 11, x, 8.5, n + 3);
            else if (bay % 5 === 0) ibox(dark, 0.4, 9, 4.6, x, 9.5, n + 3);
          }
        }
        for (let x = -22; x <= 50; x += 6) {
          ibox(trim, 0.7, 14.5, 0.7, x, 6.5, 125.3);
          ibox(trim, 0.7, 14.5, 0.7, x, 6.5, -232.3);
        }
        ibox(screen, 0.5, 10, 18, 54.5, 9, -150); // large LED screen facing the road
        // Covered drop-off on the west side, opposite the middle tower
        ibox(trim, 16, 0.7, 34, -36, 9, 0);
        for (const n of [-14, 0, 14]) ibox(silver, 0.8, 9, 0.8, -42.5, 0, n);
        // Roof garden between the towers
        ibox(grass, 11, 0.4, 350, -20.5, 22, -N0);
        ibox(grass, 30, 0.4, 28, 0, 22, 42);
        ibox(grass, 30, 0.4, 44, 0, 22, -50);
        ibox(timber, 16, 0.5, 30, -4, 22, -50);
        ibox(water, 9, 0.6, 24, -4, 22, -50);
        ibox(timber, 14, 0.5, 20, -4, 22, 42);
        ibox(water, 7, 0.6, 15, -4, 22, 42);
        ibox(timber, 8, 3, 5, 9, 22, -62); // pool pavilion
        ibox(trim, 10, 0.4, 7, 9, 25, -62);
        for (let n = -225; n <= 118; n += 9) treeList.push([-21 + (rand() - 0.5) * 3, 24.6, n + rand() * 3, 2 + rand() * 0.8]);
        for (const [x, n] of [[10, 34], [11, 50], [-12, 31], [-12, 53], [10, -36], [11, -46], [-12, -34], [-13, -66], [9, -70], [12, 56]])
          treeList.push([x, 24.6, n, 2.2]);

        // ---- Three residential towers ----
        for (const [north, height] of [[84, 215], [0, 228], [-100, 205]]) {
          const th = height - 22;
          for (const wing of [-14, 14]) {
            skin(mat, 30, th, 24, 0, 22, north + wing, 105, wing);
            // bronze fins on the outer corners only; the floors, bays and lit windows now come from the photo
            for (const x of [-15.2, 15.2]) for (const o of [-12, 12]) ibox(trim, 0.7, th + 3, 0.7, x, 22, north + wing + o);
          }
          ibox(trim, 24, th + 2, 4.4, 0, 22, north); // recessed bronze core between the two wings
          // Crown: dark plant floor, copper box with an overhanging lid, copper pavilions, rooftop pool, lift core, crane
          ibox(dark, 27, 5, 48, 0, height, north);
          ibox(copper, 21, 8, 32, 0, height + 5, north);
          ibox(copper, 23, 0.8, 34, 0, height + 13, north);
          for (const end of [-20, 20]) ibox(copper, 16, 4, 6, 0, height + 5, north + end);
          ibox(timber, 9, 0.3, 20, -4, height + 13.8, north);
          ibox(water, 5, 0.4, 15, -4, height + 13.9, north);
          ibox(dark, 6, 4.5, 8, 6, height + 13.8, north + 9);
          ibox(dark, 2.2, 2.2, 3, 6, height + 13.8, north - 9);
          ibox(dark, 0.5, 0.5, 11, 6, height + 16, north - 12);
          ibox(trim, 0.35, 10, 0.35, 6, height + 18.3, north + 9);
        }

        // ---- Low glass office blocks along the east side ----
        const office = (north: number, w: number, d: number, top: number, x: number) => {
          ibox(dark, w - 2, 4, d - 2, x, 22, north); // recessed floor so the glass box looks like it floats
          skin(officeGlass, w, top - 26, d, x, 26, north, top - 26); // one whole photo per wall
          for (const sx of [-1, 1]) for (const sn of [-1, 1]) ibox(silver, 0.9, top - 24.5, 0.9, x + (sx * w) / 2, 26, north + (sn * d) / 2);
          ibox(silver, w + 0.7, 1.3, d + 0.7, x, top, north); // parapet
          ibox(concrete, w - 2, 0.4, d - 2, x, top + 1.3, north);
          ibox(plant, w * 0.32, 3.2, d * 0.4, x - w * 0.16, top + 1.5, north - d * 0.12);
          ibox(plant, w * 0.2, 2.4, d * 0.2, x + w * 0.24, top + 1.5, north + d * 0.22);
          ibox(dark, w * 0.16, 2.8, d * 0.16, x + w * 0.22, top + 1.5, north - d * 0.26);
        };
        // Heights measured against the residential towers in the scale-model photos
        for (const north of [-118, -90, -62, -22, 6, 52]) office(north, 26, 25, 76, 38);
        office(98, 30, 32, 88, 36);
        for (const north of [-104, -76, -8]) ibox(dark, 9, 9, 3.2, 38, 38, north); // glass link bridges between neighbours

        // ---- Two taller corporate towers at the south end, each with a stepped top ----
        for (const [north, w, body, step] of [[-178, 30, 135, 14], [-214, 32, 100, 10]]) {
          skin(officeGlass, w, body - 22, 30, 20, 22, north, 50);
          for (const sx of [-1, 1]) for (const sn of [-1, 1]) ibox(silver, 0.9, body - 21, 0.9, 20 + (sx * w) / 2, 22, north + sn * 15);
          ibox(dark, w + 0.7, 1.2, 30.7, 20, body, north);
          skin(officeGlass, w - 8, step, 22, 20, body + 1.2, north, 50);
          ibox(dark, w - 7.3, 1, 22.7, 20, body + 1.2 + step, north);
          ibox(plant, 8, 3, 9, 18, body + 2.2 + step, north);
          ibox(trim, 0.35, 12, 0.35, 24, body + 2.2 + step, north);
        }

        // ---- Shopping mall: rounded gold front with bands, fins, a glass skylight and an entrance ----
        const round = (m: THREE.Material, r: number, h: number, y: number) => {
          const mesh = new THREE.Mesh(drum, m);
          mesh.scale.set(r * M, h * M, r * M);
          mesh.position.set(-30 * M, y * M, -(-205 + N0) * M);
          mesh.castShadow = mesh.receiveShadow = true;
          g.add(mesh);
        };
        round(gold, 30, 28, 0);
        round(dark, 30.4, 5.5, 0);
        for (const y of [6, 11.5, 17, 22.5]) round(goldDark, 30.9, 0.9, y);
        round(goldDark, 31.4, 1.2, 28);
        round(officeGlass, 15, 3, 29.2);
        for (let a = 0; a < 40; a++) {
          const ang = (a / 40) * Math.PI * 2;
          ibox(goldDark, 0.8, 21.5, 0.8, -30 + Math.cos(ang) * 30.8, 6.5, -205 + Math.sin(ang) * 30.8);
        }
        ibox(dark, 7, 10, 18, -63, 0, -205);
        ibox(trim, 12, 0.7, 24, -66, 10, -205);

        // ---- Elevated MRT line with a train, along the east side ----
        ibox(concrete, 9, 1.4, 404, 72, 11, -N0);
        for (const x of [67.5, 76.5]) ibox(concrete, 0.5, 1.3, 404, x, 12.4, -N0);
        for (let n = -240; n <= 135; n += 30) {
          ibox(concrete, 2.4, 10, 2.4, 72, 0, n);
          ibox(concrete, 8.5, 1.3, 2.8, 72, 9.8, n);
        }
        for (const n of [-34, -12, 10, 32]) {
          ibox(paint, 3.1, 3.7, 20.5, 70, 12.5, n);
          ibox(trainBlue, 3.2, 1, 19, 70, 14.2, n);
          ibox(dark, 3.25, 0.25, 20.5, 70, 12.5, n);
        }

        // Every repeated part above is drawn as one instanced mesh per material.
        boxes.forEach((list, m) => {
          const mesh = new THREE.InstancedMesh(box, m, list.length);
          list.forEach(([w, h, d, x, y, north], k) =>
            mesh.setMatrixAt(k, m4.compose(pos.set(x * M, y * M, -(north + N0) * M), q, scl.set(w * M, h * M, d * M))),
          );
          mesh.castShadow = mesh.receiveShadow = true;
          g.add(mesh);
        });
        const treeCrowns = new THREE.InstancedMesh(treeGeo, leaves, treeList.length);
        treeList.forEach(([x, y, north, r], k) =>
          treeCrowns.setMatrixAt(k, m4.compose(pos.set(x * M, y * M, -(north + N0) * M), q, scl.set(r * M, r * M, r * M))),
        );
        treeCrowns.castShadow = true;
        g.add(treeCrowns);

        g.rotation.y = 0.1; // the real row of towers drifts about 6 degrees east as it runs south
        anchorZ = -N0 * M;
        ringScale = 5.5;
        top = PDH_TOP;
      } else if (isVilla(p)) {
        add(5, 1.6, 3.4, 0, 0, 0);
        add(3.6, 1.4, 3, 0.6, 1.6, 0);
        add(4.4, 0.2, 3.8, 0.5, 3, 0, roofMat);
        add(3, 0.08, 1.4, -0.6, 0, 2.8, poolMat);
        top = 3.4;
      } else {
        const h = towerHeight(p);
        add(6, 2.6, 6, 0, 0, 0);
        add(3.4, h, 3.4, 0, 2.6, 0);
        add(2.6, 1.4, 2.6, 0, 2.6 + h, 0, roofMat);
        add(2.4, 0.1, 1.1, 0, 2.6, 2.4, poolMat);
        top = h + 4;
      }
      const beamMat = track(
        new THREE.MeshBasicMaterial({ color: 0xc98a45, transparent: true, opacity: 0, depthWrite: false }),
      );
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(0, top + 13, anchorZ); // short beam rising from the roof
      g.add(beam);
      const ringMat = track(
        new THREE.MeshBasicMaterial({
          color: 0xc98a45,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.3;
      g.add(ring);
      (real ? scene : city).add(g);
      const tag = new THREE.Vector3(0, top + 1.5, anchorZ).applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y).add(devPts[i]);
      return { mat, tints, beamMat, ringMat, ring, ringScale, top: tag, glow: 1, beam: 0 };
    });

    // ---- Petronas-style twin towers: stacked, tapering 16-sided tiers, pinnacle, spire and skybridge ----
    {
      const steelTex = track(facadeTexture(rand));
      steelTex.repeat.set(6, 14);
      const steel = track(new THREE.MeshStandardMaterial({ color: 0xf2f4f7, metalness: 0.15, roughness: 0.45, map: steelTex }));
      const steelPlain = track(new THREE.MeshStandardMaterial({ color: 0xf7f8fa, metalness: 0.2, roughness: 0.35 }));
      const tiers: [number, number, number][] = [
        // [bottom radius, top radius, height]
        [2.4, 2.3, 19],
        [2.1, 2.0, 4.5],
        [1.8, 1.7, 3.5],
        [1.45, 1.35, 3],
        [1.1, 1.0, 2.2],
        [0.85, 0.12, 3], // pinnacle
      ];
      const piece = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
        const mesh = new THREE.Mesh(track(geo), mat);
        mesh.position.set(x, y, z);
        mesh.castShadow = mesh.receiveShadow = true;
        city.add(mesh);
        return mesh;
      };
      for (const side of [-1, 1]) {
        const x = twinTowers.x + side * 3.6;
        let y = 0;
        tiers.forEach(([rb, rt, h], i) => {
          const geo = new THREE.CylinderGeometry(rt, rb, h, 16);
          geo.translate(0, h / 2, 0);
          piece(geo, i === tiers.length - 1 ? steelPlain : steel, x, y, twinTowers.z);
          y += h;
          // thin ring at each setback, like the real towers' banding
          if (i < tiers.length - 1) piece(new THREE.CylinderGeometry(rt + 0.12, rt + 0.12, 0.25, 16), steelPlain, x, y, twinTowers.z);
        });
        piece(new THREE.CylinderGeometry(0.05, 0.09, 5, 6).translate(0, 2.5, 0), steelPlain, x, y, twinTowers.z); // spire
      }
      // Skybridge between the towers, with its V-shaped supports
      piece(new THREE.BoxGeometry(4.6, 0.8, 1.0), steelPlain, twinTowers.x, 12.5, twinTowers.z);
      for (const side of [-1, 1]) {
        const leg = piece(new THREE.BoxGeometry(0.2, 4.6, 0.28), steelPlain, twinTowers.x + side * 1.2, 10.4, twinTowers.z);
        leg.rotation.z = side * -0.62;
      }
    }

    // ---- Real neighbourhood within 1 km of Pavilion Damansara Heights (hidden until that development is selected) ----
    const pdhAt = devPts[properties.findIndex((p) => p.slug === PDH)];
    const district = new THREE.Group();
    district.position.set(pdhAt.x, 0, pdhAt.z);
    district.visible = false;
    scene.add(district);
    const placePts = AROUND.p.map(([, x, n, h]) => new THREE.Vector3(pdhAt.x + x * M, (h + 12) * M, pdhAt.z - n * M));
    {
      const col = new THREE.Color();
      /** Collects triangles (positions in metres, a colour per corner, optional texture coordinates) for one merged mesh. */
      const batch = () => ({ pos: [] as number[], rgb: [] as number[], uv: [] as number[] });
      const put = (b: ReturnType<typeof batch>, x: number, y: number, n: number, c: THREE.Color, u = 0, v = 0) => {
        b.pos.push(x * M, y * M, -n * M);
        b.rgb.push(c.r, c.g, c.b);
        b.uv.push(u, v);
      };
      const finish = (b: ReturnType<typeof batch>, mat: THREE.Material, shadows: boolean) => {
        const geo = track(new THREE.BufferGeometry());
        geo.setAttribute("position", new THREE.Float32BufferAttribute(b.pos, 3));
        geo.setAttribute("color", new THREE.Float32BufferAttribute(b.rgb, 3));
        geo.setAttribute("uv", new THREE.Float32BufferAttribute(b.uv, 2));
        geo.computeVertexNormals();
        const mesh = new THREE.Mesh(geo, mat);
        mesh.castShadow = shadows;
        mesh.receiveShadow = true;
        district.add(mesh);
      };
      const pick = (list: number[]) => col.set(list[Math.floor(rand() * list.length)]).clone();

      const land = new THREE.Mesh(
        track(new THREE.CircleGeometry(1000 * M, 72)),
        track(new THREE.MeshStandardMaterial({ color: 0xc9ccb6, roughness: 1 })),
      );
      land.rotation.x = -Math.PI / 2;
      land.position.y = 0.01;
      land.receiveShadow = true;
      district.add(land);

      // Buildings: houses get painted walls and a pitched tiled roof; larger buildings get windows and a flat roof.
      const houses = batch();
      const blocks = batch();
      const roofGrey = new THREE.Color(0x9a9c9e);
      for (const b of AROUND.b) {
        const h = b[0];
        const pts: THREE.Vector2[] = [];
        for (let k = 2; k < b.length; k += 2) pts.push(new THREE.Vector2(b[k], b[k + 1]));
        const n = pts.length;
        if (b[1]) {
          const wall = pick([0xf1ebdf, 0xe8e0d2, 0xf5f1e8, 0xe2d9c8]);
          const roof = pick([0xb5573a, 0xa8452f, 0xc46a45, 0x8a4e38, 0x7b7f86, 0xb9a48a]);
          const eave = h - 1.5;
          const cx = pts.reduce((a, p) => a + p.x, 0) / n;
          const cn = pts.reduce((a, p) => a + p.y, 0) / n;
          for (let k = 0; k < n; k++) {
            const a = pts[k];
            const c = pts[(k + 1) % n];
            put(houses, a.x, 0, a.y, wall); put(houses, c.x, 0, c.y, wall); put(houses, c.x, eave, c.y, wall);
            put(houses, a.x, 0, a.y, wall); put(houses, c.x, eave, c.y, wall); put(houses, a.x, eave, a.y, wall);
            put(houses, a.x, eave, a.y, roof); put(houses, c.x, eave, c.y, roof); put(houses, cx, eave + 2.6, cn, roof);
          }
        } else {
          const tone = pick([0xffffff, 0xf3ede2, 0xe6ebf0, 0xdfe4ea, 0xefe6d8]);
          let run = 0;
          for (let k = 0; k < n; k++) {
            const a = pts[k];
            const c = pts[(k + 1) % n];
            const u0 = run / 14;
            run += a.distanceTo(c);
            const u1 = run / 14;
            const v1 = h / 28;
            put(blocks, a.x, 0, a.y, tone, u0, 0); put(blocks, c.x, 0, c.y, tone, u1, 0); put(blocks, c.x, h, c.y, tone, u1, v1);
            put(blocks, a.x, 0, a.y, tone, u0, 0); put(blocks, c.x, h, c.y, tone, u1, v1); put(blocks, a.x, h, a.y, tone, u0, v1);
          }
          for (const t of THREE.ShapeUtils.triangulateShape(pts, []))
            for (const k of t) put(blocks, pts[k].x, h, pts[k].y, roofGrey, 0.01, 0.01);
        }
      }
      finish(houses, track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })), true);
      finish(
        blocks,
        track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide, map: track(facadeTexture(rand)) })),
        true,
      );

      // Roads and the MRT line, drawn as flat strips along their real routes; raised sections stand on pillars.
      const roads = batch();
      const tarmac = new THREE.Color(0x5d6064);
      const deck = new THREE.Color(0xbdb9b0);
      const pillars: number[][] = [];
      for (const r of AROUND.r) {
        const [width, up, rail] = r;
        const c = rail ? deck : tarmac;
        const y = up + (rail ? 0.4 : 0.3);
        let sincePillar = 20;
        for (let k = 3; k + 3 < r.length; k += 2) {
          let ax = r[k], an = r[k + 1], bx = r[k + 2], bn = r[k + 3];
          const len = Math.hypot(bx - ax, bn - an);
          if (len < 0.01) continue;
          const dx = (bx - ax) / len;
          const dn = (bn - an) / len;
          if (up) {
            for (sincePillar += len; sincePillar >= 35; sincePillar -= 35) pillars.push([bx - dx * (sincePillar - 35), bn - dn * (sincePillar - 35), up]);
          }
          // lengthen each piece slightly so the bends between pieces leave no gaps
          ax -= dx * width * 0.25; an -= dn * width * 0.25; bx += dx * width * 0.25; bn += dn * width * 0.25;
          const px = (-dn * width) / 2;
          const pn = (dx * width) / 2;
          put(roads, ax + px, y, an + pn, c); put(roads, ax - px, y, an - pn, c); put(roads, bx - px, y, bn - pn, c);
          put(roads, ax + px, y, an + pn, c); put(roads, bx - px, y, bn - pn, c); put(roads, bx + px, y, bn + pn, c);
        }
      }
      finish(roads, track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })), false);
      const pillarMesh = new THREE.InstancedMesh(box, track(new THREE.MeshStandardMaterial({ color: 0xc4c0b8, roughness: 0.9 })), pillars.length);
      pillars.forEach(([x, n, up], k) => pillarMesh.setMatrixAt(k, m4.compose(pos.set(x * M, 0, -n * M), q, scl.set(2 * M, up * M, 2 * M))));
      pillarMesh.castShadow = true;
      district.add(pillarMesh);

      // Woods, parks and water
      const greens = batch();
      const tones = [new THREE.Color(0x6f9160), new THREE.Color(0x9bb37c), new THREE.Color(0x6fb4d6)];
      for (const gArea of AROUND.g) {
        const pts: THREE.Vector2[] = [];
        for (let k = 1; k < gArea.length; k += 2) pts.push(new THREE.Vector2(gArea[k], gArea[k + 1]));
        for (const t of THREE.ShapeUtils.triangulateShape(pts, []))
          for (const k of t) put(greens, pts[k].x, 0.2, pts[k].y, tones[gArea[0]]);
      }
      finish(greens, track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })), false);

      // Trees in the woods and parks, and garden trees between the houses
      const count = AROUND.t.length / 3;
      const woods = new THREE.InstancedMesh(
        treeGeo,
        track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true })),
        count,
      );
      for (let k = 0; k < count; k++) {
        const r = AROUND.t[k * 3 + 2];
        woods.setMatrixAt(k, m4.compose(pos.set(AROUND.t[k * 3] * M, (r * 0.8 + 1.5) * M, -AROUND.t[k * 3 + 1] * M), q, scl.set(r * M, r * 1.15 * M, r * M)));
        woods.setColorAt(k, pick([0x5f8a4e, 0x6b9657, 0x547d47, 0x7aa163]));
      }
      woods.castShadow = true;
      district.add(woods);
    }

    // ---- Sizing ----
    let w = 1;
    let h = 1;
    const resize = () => {
      w = el.clientWidth || 1;
      h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.setViewOffset(w, h, 0, h * 0.12, w, h); // push the focus point up, above the search bar
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    // Only render while the hero is on screen and the tab is visible
    let onScreen = true;
    const io = new IntersectionObserver(([e]) => (onScreen = e.isIntersecting));
    io.observe(el);


    // ---- Animation loop ----
    const clock = new THREE.Clock();
    const cur = { target: view.current.target.clone(), dist: view.current.dist, polar: view.current.polar };
    let theta = 0.9;
    const tmp = new THREE.Vector3();
    let raf = 0;
    let first = true;
    let shown = false; // true while the real neighbourhood is on screen instead of the generic city
    let fade = 1;

    const frame = () => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(clock.getDelta(), 0.05);
      if (!onScreen || document.hidden) return;
      const t = clock.elapsedTime;
      const v = view.current;
      const k = reduce ? 1 : 1 - Math.exp(-dt * 1.5);

      // Swapping between the generic city and the real neighbourhood: fade the picture out, swap, fade back in.
      if (v.district !== shown) {
        fade = reduce ? 0 : Math.max(0, fade - dt * 4);
        if (fade === 0) {
          shown = v.district;
          city.visible = !shown;
          district.visible = shown;
          cur.target.copy(v.target);
          cur.dist = v.dist;
          cur.polar = v.polar;
        }
      } else if (fade < 1) fade = reduce ? 1 : Math.min(1, fade + dt * 2.5);
      renderer.domElement.style.opacity = String(fade);

      cur.target.lerp(v.target, k);
      cur.dist += (v.dist - cur.dist) * k;
      cur.polar += (v.polar - cur.polar) * k;
      if (!reduce) theta += dt * 0.035;
      const th = theta;
      const ph = cur.polar;
      camera.position.set(
        cur.target.x + Math.sin(ph) * Math.cos(th) * cur.dist,
        cur.target.y + Math.cos(ph) * cur.dist,
        cur.target.z + Math.sin(ph) * Math.sin(th) * cur.dist,
      );
      camera.lookAt(cur.target);

      const placed: { x: number; y: number; w: number; h: number }[] = [];
      devs.forEach((d, i) => {
        const on = v.level === 0 || v.matchSet.has(properties[i].slug);
        const s = Math.min(1, dt * 3);
        d.glow += ((on ? 1 : 0) - d.glow) * s;
        d.beam += ((v.level > 0 && on ? 1 : v.level === 0 ? 0 : 0) - d.beam) * s;
        for (const c of d.tints) {
          c.m.color.copy(c.dim).lerp(c.lit, d.glow);
          if (c.glow) c.m.emissiveIntensity = c.glow * d.glow;
        }
        d.mat.emissiveIntensity = d.glow * 0.35;
        const pulse = 0.5 + 0.5 * Math.sin(t * 2 + i);
        d.beamMat.opacity = d.beam * (0.55 + 0.2 * pulse);
        d.ringMat.opacity = Math.max(d.beam, v.level === 0 ? 0.8 : 0) * (0.6 + 0.3 * pulse);
        d.ring.scale.setScalar(d.ringScale * (1 + 0.15 * pulse));

        const label = labels.current[i];
        if (label) {
          tmp.copy(d.top).project(camera);
          const x = (tmp.x * 0.5 + 0.5) * w;
          const y = (-tmp.y * 0.5 + 0.5) * h;
          const lw = label.offsetWidth;
          const lh = label.offsetHeight;
          const rect = { x: x - lw / 2, y: y - lh, w: lw, h: lh };
          // Hide a tag if it is behind the camera, would sit over the headline/search area,
          // or overlaps a tag already placed this frame (so tags never pile up).
          const clash =
            tmp.z > 1 ||
            y > h * 0.46 ||
            (on &&
              placed.some(
                (r) => rect.x < r.x + r.w + 6 && rect.x + rect.w + 6 > r.x && rect.y < r.y + r.h + 4 && rect.y + rect.h + 4 > r.y,
              ));
          label.style.visibility = clash ? "hidden" : "visible";
          if (!clash && on && v.level > 0) placed.push(rect);
          label.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
        }
      });

      // Name tags for the well-known places around Pavilion Damansara Heights, placed after the property tags
      placePts.forEach((p, j) => {
        const label = placeLabels.current[j];
        if (!label) return;
        tmp.copy(p).project(camera);
        const x = (tmp.x * 0.5 + 0.5) * w;
        const y = (-tmp.y * 0.5 + 0.5) * h;
        const rect = { x: x - label.offsetWidth / 2, y: y - label.offsetHeight, w: label.offsetWidth, h: label.offsetHeight };
        const clash =
          !shown ||
          fade < 1 ||
          tmp.z > 1 ||
          y > h * 0.46 ||
          placed.some((r) => rect.x < r.x + r.w + 6 && rect.x + rect.w + 6 > r.x && rect.y < r.y + r.h + 4 && rect.y + rect.h + 4 > r.y);
        label.style.visibility = clash ? "hidden" : "visible";
        if (!clash) placed.push(rect);
        label.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
      });

      renderer.render(scene, camera);
      if (first) {
        first = false;
        setReady(true);
      }
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      disposables.forEach((x) => x.dispose());
      scene.traverse((o) => {
        if (o instanceof THREE.InstancedMesh) o.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <>
      <div
        ref={mount}
        aria-hidden
        className={cn("absolute inset-0 transition-opacity duration-1000", ready ? "opacity-100" : "opacity-0")}
        style={{ background: "linear-gradient(to bottom, #8fb3d9 0%, #c3d6e8 40%, #dfe7ee 70%, #dfe7ee 100%)" }}
      />
      {/* Name tags that follow the matching developments; click to open the listing */}
      <div className="pointer-events-none absolute inset-0 z-[2] overflow-hidden">
        {properties.map((p, i) => {
          const show = ready && level > 0 && matchSet.has(p.slug);
          return (
            <a
              key={p.slug}
              ref={(node) => {
                labels.current[i] = node;
              }}
              href={`/properties/${p.slug}`}
              tabIndex={show ? 0 : -1}
              aria-hidden={!show}
              className={cn(
                "absolute left-0 top-0 whitespace-nowrap rounded-full bg-surface/95 px-3.5 py-1.5 text-left text-ink shadow-lg transition-opacity duration-300 hover:bg-surface",
                show ? "pointer-events-auto opacity-100" : "opacity-0",
              )}
            >
              <span className="block text-[13px] font-semibold leading-tight">{p.name}</span>
              <span className="block text-[11px] text-muted">
                {p.area} · <PriceRange from={p.priceFrom} to={p.priceTo} />
              </span>
            </a>
          );
        })}
        {/* Names of well-known places near Pavilion Damansara Heights, shown with its real neighbourhood */}
        {AROUND.p.map(([name], j) => (
          <span
            key={name}
            ref={(node) => {
              placeLabels.current[j] = node;
            }}
            aria-hidden={!inDistrict}
            className={cn(
              "absolute left-0 top-0 whitespace-nowrap rounded-full bg-ink/80 px-2.5 py-1 text-[11px] font-medium text-white shadow transition-opacity duration-300",
              ready && inDistrict ? "opacity-100" : "opacity-0",
            )}
          >
            {name}
          </span>
        ))}
      </div>
    </>
  );
}
