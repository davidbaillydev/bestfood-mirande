import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ImprovedNoise } from "three/examples/jsm/math/ImprovedNoise.js";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LABELS } from "./labels";

const perlin = new ImprovedNoise();
const fbm = (x: number, y: number, z: number) =>
  perlin.noise(x, y, z) + perlin.noise(x * 2.3, y * 2.3, z * 2.3) * 0.5 + perlin.noise(x * 4.7, y * 4.7, z * 4.7) * 0.25;

function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function ramp(stops: [number, string][], t: number) {
  if (t <= stops[0][0]) return new THREE.Color(stops[0][1]);
  for (let i = 1; i < stops.length; i++) {
    const [at, hex] = stops[i];
    if (t <= at) {
      const [prev, from] = stops[i - 1];
      return new THREE.Color(from).lerp(new THREE.Color(hex), (t - prev) / (at - prev));
    }
  }
  return new THREE.Color(stops[stops.length - 1][1]);
}

function paint(geometry: THREE.BufferGeometry, color: (v: THREE.Vector3) => THREE.Color) {
  const position = geometry.attributes.position;
  const colors = new Float32Array(position.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    color(v.fromBufferAttribute(position, i)).toArray(colors, i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
}

function weld(source: THREE.BufferGeometry) {
  source.deleteAttribute("uv");
  source.deleteAttribute("normal");
  const geometry = mergeVertices(source, 1e-4);
  geometry.computeVertexNormals();
  return geometry;
}

/** Solid of revolution from a bottom-to-top half profile, with organic bumps. */
function lathe(profile: [number, number][], bumps: [number, number][], segments = 112) {
  const points = new THREE.SplineCurve(profile.map(([x, y]) => new THREE.Vector2(x, y)))
    .getPoints(56)
    .map((p) => new THREE.Vector2(Math.max(p.x, 0.001), p.y));
  const geometry = weld(new THREE.LatheGeometry(points, segments));
  const position = geometry.attributes.position;
  const normal = geometry.attributes.normal;
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    n.fromBufferAttribute(normal, i);
    const offset = bumps.reduce((sum, [amp, freq]) => sum + fbm(v.x * freq + 3.1, v.y * freq, v.z * freq) * amp, 0);
    v.addScaledVector(n, offset);
    position.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

const mesh = (geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[]) => {
  const m = new THREE.Mesh(geometry, material);
  m.castShadow = m.receiveShadow = true;
  return m;
};

const glossy = (params: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(params);

function topBun(random: () => number) {
  const geometry = lathe(
    [[0, 0], [0.6, 0], [1.05, 0.02], [1.2, 0.1], [1.23, 0.22], [1.18, 0.4], [1.03, 0.6], [0.8, 0.76], [0.5, 0.86], [0, 0.9]],
    [[0.022, 2.2], [0.006, 9]],
  );
  paint(geometry, (v) => {
    if (v.y < 0.035) return ramp([[0, "#f4d79e"], [1, "#e9bd74"]], fbm(v.x * 6, 0, v.z * 6) + 0.3);
    const toast = fbm(v.x * 2.4, v.y * 2.4, v.z * 2.4) * 0.09;
    return ramp([[0.04, "#e8ad5c"], [0.24, "#cf8430"], [0.55, "#b0601b"], [0.92, "#8c4413"]], v.y + toast);
  });
  const bun = mesh(geometry, glossy({ vertexColors: true, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.28 }));

  const weights = new Float32Array(geometry.attributes.position.count);
  for (let i = 0; i < weights.length; i++) weights[i] = smooth(0.42, 0.62, geometry.attributes.position.getY(i));
  geometry.setAttribute("weight", new THREE.BufferAttribute(weights, 1));
  const sampler = new MeshSurfaceSampler(bun).setWeightAttribute("weight").build();

  const seeds = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 10, 8),
    new THREE.MeshStandardMaterial({ color: "#eed39a", roughness: 0.55 }),
    130,
  );
  const placed: THREE.Vector3[] = [];
  const dummy = new THREE.Object3D();
  const position = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  for (let tries = 0; placed.length < seeds.count && tries < 6000; tries++) {
    sampler.sample(position, normal);
    if (placed.some((p) => p.distanceTo(position) < 0.11)) continue;
    dummy.position.copy(position).addScaledVector(normal, 0.006);
    dummy.quaternion.setFromUnitVectors(up, normal);
    dummy.rotateY(random() * Math.PI);
    dummy.scale.set(0.044, 0.013, 0.025);
    dummy.updateMatrix();
    seeds.setMatrixAt(placed.length, dummy.matrix);
    placed.push(position.clone());
  }
  seeds.count = placed.length;
  return new THREE.Group().add(bun, seeds);
}

function bottomBun() {
  const geometry = lathe(
    [[0, 0], [0.7, 0], [1.08, 0.03], [1.19, 0.13], [1.18, 0.23], [1.08, 0.3], [0.7, 0.32], [0, 0.32]],
    [[0.02, 2.4], [0.006, 9]],
  );
  paint(geometry, (v) => {
    const radius = Math.hypot(v.x, v.z);
    if (v.y > 0.28) {
      const crumb = ramp([[0, "#f3d69b"], [1, "#e4b466"]], fbm(v.x * 7, 0, v.z * 7) + 0.35);
      return crumb.lerp(new THREE.Color("#c27d2e"), smooth(0.86, 1.08, radius));
    }
    return ramp([[0, "#a9601f"], [0.12, "#cf8a37"], [0.28, "#d99a48"]], v.y);
  });
  return new THREE.Group().add(mesh(geometry, glossy({ vertexColors: true, roughness: 0.5, clearcoat: 0.25 })));
}

function patty(seed: number) {
  const geometry = lathe(
    [[0, 0], [0.7, 0], [1.04, 0.01], [1.16, 0.07], [1.19, 0.13], [1.15, 0.2], [1.02, 0.245], [0.7, 0.25], [0, 0.25]],
    [[0.05, 4.4], [0.022, 11 + seed]],
    128,
  );
  paint(geometry, (v) => {
    const grain = fbm(v.x * 8 + seed, v.y * 8, v.z * 8);
    const color = ramp([[-0.45, "#1f0c05"], [0, "#4a2311"], [0.45, "#7c3f1c"]], grain);
    const grill = v.y > 0.16 && Math.abs(Math.sin((v.x + v.z * 0.45 + seed) * 6.2)) < 0.24;
    return grill ? color.lerp(new THREE.Color("#140704"), 0.75) : color;
  });
  return mesh(geometry, glossy({ vertexColors: true, roughness: 0.52, clearcoat: 0.35, clearcoatRoughness: 0.35 }));
}

function cheese(turn: number) {
  const geometry = new THREE.BoxGeometry(2.14, 0.045, 2.14, 56, 1, 56);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    let x = position.getX(i);
    let y = position.getY(i);
    let z = position.getZ(i);
    const radius = Math.hypot(x, z);
    if (radius > 1.1) {
      const hang = radius - 1.1;
      y -= hang * hang * 1.5 + hang * 0.42;
      const pull = (1.1 + hang * 0.55) / radius;
      x *= pull;
      z *= pull;
    }
    position.setXYZ(i, x, y + fbm(x * 2, turn, z * 2) * 0.014, z);
  }
  geometry.computeVertexNormals();
  const slice = mesh(geometry, glossy({ color: "#f79200", roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.25 }));
  slice.rotation.y = turn;
  return slice;
}

function pattyWithCheese(seed: number, turn: number) {
  const slice = cheese(turn);
  slice.position.y = 0.268;
  return new THREE.Group().add(patty(seed), slice);
}

function lettuce() {
  const source = new THREE.RingGeometry(0.02, 1.32, 180, 22);
  source.rotateX(-Math.PI / 2);
  const geometry = weld(source);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const angle = Math.atan2(z, x);
    const edge = Math.pow(Math.hypot(x, z) / 1.32, 3);
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const y = edge * (Math.sin(angle * 11 + fbm(c * 2, s * 2, 0) * 3) * 0.1 + Math.sin(angle * 23) * 0.04) + fbm(x * 3, 1, z * 3) * 0.045;
    const wobble = 1 + edge * fbm(c * 3, s * 3, 2) * 0.13;
    position.setXYZ(i, x * wobble, y, z * wobble);
  }
  geometry.computeVertexNormals();
  paint(geometry, (v) => {
    const radius = Math.hypot(v.x, v.z);
    const base = ramp([[0, "#346b12"], [0.75, "#468a18"], [1.15, "#67ad27"], [1.34, "#97cf42"]], radius);
    const vein = Math.abs(Math.sin(Math.atan2(v.z, v.x) * 17 + radius * 5)) < 0.09;
    return vein ? base.lerp(new THREE.Color("#c6e685"), 0.35) : base;
  });
  const material = glossy({ vertexColors: true, roughness: 0.48, clearcoat: 0.3, side: THREE.DoubleSide });
  return new THREE.Group().add(mesh(geometry, material));
}

function tomatoFace(random: () => number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const disc = (r: number, fill: string | CanvasGradient) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.fill();
  };
  disc(256, "#a8140c");
  disc(232, "#e23b2b");
  const core = ctx.createRadialGradient(256, 256, 10, 256, 256, 110);
  core.addColorStop(0, "#f7a58a");
  core.addColorStop(1, "rgba(230,70,50,0)");
  disc(110, core);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + 0.3;
    ctx.save();
    ctx.translate(256 + Math.cos(a) * 138, 256 + Math.sin(a) * 138);
    ctx.rotate(a);
    ctx.fillStyle = "#b3180f";
    ctx.beginPath();
    ctx.ellipse(0, 0, 46, 66, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f4d27d";
    for (let s = 0; s < 9; s++) {
      ctx.beginPath();
      ctx.ellipse((random() - 0.5) * 56, (random() - 0.5) * 90, 9, 6, random() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function tomatoes(random: () => number) {
  const skin = glossy({ color: "#b8150c", roughness: 0.28, clearcoat: 0.7 });
  const face = glossy({ map: tomatoFace(random), roughness: 0.3, clearcoat: 0.6 });
  const geometry = new THREE.CylinderGeometry(0.62, 0.62, 0.1, 64);
  const group = new THREE.Group();
  for (const [x, y, z, turn] of [[-0.55, 0, 0.2, 0.4], [0.56, 0.012, -0.12, 2.1], [0.02, -0.02, -0.55, 4]]) {
    const slice = mesh(geometry, [skin, face, face]);
    slice.position.set(x, y, z);
    slice.rotation.y = turn;
    group.add(slice);
  }
  return group;
}

function onions() {
  const outer = glossy({ color: "#a8508f", roughness: 0.3, clearcoat: 0.6 });
  const inner = glossy({ color: "#f1dcec", roughness: 0.35, clearcoat: 0.5 });
  const big = new THREE.TorusGeometry(0.36, 0.036, 10, 72);
  const small = new THREE.TorusGeometry(0.29, 0.028, 10, 72);
  const group = new THREE.Group();
  for (const [x, y, z, tilt] of [[-0.55, 0, 0.3, 0.05], [0.45, 0.025, 0.38, -0.06], [0.2, 0.01, -0.48, 0.08]]) {
    const ring = new THREE.Group().add(mesh(big, outer), mesh(small, inner));
    ring.rotation.set(Math.PI / 2 + tilt, tilt, 0);
    ring.position.set(x, y, z);
    group.add(ring);
  }
  return group;
}

function sauce() {
  const geometry = lathe(
    [[0, 0], [0.7, 0], [1.0, 0.012], [1.07, 0.032], [0.99, 0.055], [0.6, 0.062], [0, 0.062]],
    [],
    128,
  );
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const angle = Math.atan2(z, x);
    const radius = Math.hypot(x, z);
    const spread = 1 + smooth(0.6, 1, radius) * fbm(Math.cos(angle) * 2.6, Math.sin(angle) * 2.6, 5) * 0.2;
    position.setXYZ(i, x * spread, position.getY(i), z * spread);
  }
  geometry.computeVertexNormals();
  return new THREE.Group().add(mesh(geometry, glossy({ color: "#f6e2b4", roughness: 0.18, clearcoat: 0.9 })));
}

function radialTexture(stops: [number, string][]) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, color] of stops) gradient.addColorStop(at, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

export function createBurger(canvas: HTMLCanvasElement, calm: boolean) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 768 ? 1.75 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = environment;
  scene.environmentIntensity = 0.5;

  const key = new THREE.DirectionalLight("#fff0d8", 2.6);
  key.position.set(3.5, 6, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 18 });
  key.shadow.radius = 5;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.025;
  const rim = new THREE.DirectionalLight("#ff7a1a", 2.4);
  rim.position.set(-5, 2, -4);
  const fill = new THREE.DirectionalLight("#ff3b2f", 0.5);
  fill.position.set(-4, -1, 3);
  scene.add(key, rim, fill, new THREE.HemisphereLight("#ffe9c4", "#2a0806", 0.35));

  const random = seeded(11);
  const layers: [THREE.Group, number][] = [
    [bottomBun(), 0],
    [sauce(), 0.31],
    [lettuce(), 0.41],
    [tomatoes(random), 0.49],
    [pattyWithCheese(0, 0.15), 0.545],
    [pattyWithCheese(1, 0.95), 0.825],
    [pattyWithCheese(2, 0.5), 1.105],
    [onions(), 1.42],
    [topBun(random), 1.45],
  ];
  const height = 2.36;
  const burger = new THREE.Group();
  for (const [group] of layers) burger.add(group);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(4, 4),
    new THREE.MeshBasicMaterial({
      map: radialTexture([[0, "rgba(0,0,0,.75)"], [0.45, "rgba(0,0,0,.45)"], [1, "rgba(0,0,0,0)"]]),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  burger.add(shadow);
  scene.add(burger);

  const embers = new Float32Array(110 * 3);
  for (let i = 0; i < 110; i++) embers.set([(random() - 0.5) * 12, (random() - 0.5) * 9, (random() - 0.5) * 7 - 1.5], i * 3);
  const emberGeometry = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(embers, 3));
  const sparks = new THREE.Points(
    emberGeometry,
    new THREE.PointsMaterial({
      size: 0.09,
      map: radialTexture([[0, "rgba(255,220,150,1)"], [0.35, "rgba(255,130,30,.8)"], [1, "rgba(255,80,0,0)"]]),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  scene.add(sparks);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  let width = 1;
  let viewHeight = 1;
  // Space taken by the header and by the copy under the burger (portrait layout).
  let insets = [72, 0, 0];
  let target = 0;
  let open = 0;
  let yaw = -0.5;
  let velocity = 0;
  let pointerX = 0;
  const point = new THREE.Vector3();

  return {
    resize(w: number, h: number) {
      width = w;
      viewHeight = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
    setOpen(value: number) {
      target = value;
    },
    setInsets(top: number, closed: number, opened: number) {
      insets = [top, closed, opened];
    },
    drag(dx: number) {
      velocity = dx * 0.01;
      yaw += velocity;
    },
    pointer(x: number) {
      pointerX = x;
    },
    render(dt: number) {
      open += (target - open) * (calm ? 1 : 1 - Math.exp(-dt * 9));
      if (!calm) {
        yaw += dt * 0.22 + velocity;
        velocity *= 0.92;
        for (let i = 1; i < embers.length; i += 3) embers[i] = embers[i] > 4.5 ? -4.5 : embers[i] + dt * (0.18 + (i % 7) * 0.05);
        emberGeometry.attributes.position.needsUpdate = true;
      }

      const aspect = camera.aspect;
      const wide = aspect > 1.15 && (width >= 880 || viewHeight < 520);
      const short = viewHeight < 520;
      const tan = Math.tan((camera.fov * Math.PI) / 360);
      // Distance and vertical aim so a burger of `size` units sits centred above the copy.
      const fit = (size: number, bottom: number, byWidth: number) => {
        const room = Math.max(viewHeight - insets[0] - bottom, viewHeight * 0.3);
        const distance = Math.max(byWidth, (size * viewHeight) / room / (2 * tan));
        const lift = -(viewHeight / 2 - insets[0] - room / 2) * ((2 * distance * tan) / viewHeight);
        return [distance, lift];
      };
      const [near, nearLift] = wide ? [short ? 8.6 : 8.4, 0] : fit(3.1, insets[1], 6.2 / aspect);
      const [far, farLift] = wide ? [short ? 14 : 12.4, 0] : fit(6.2, insets[2], 7.6 / aspect);
      const distance = near + (far - near) * open;
      const lift = nearLift + (farLift - nearLift) * open;
      // Burger sits right of the copy when wide; on portrait it makes room for the labels.
      const shift = wide ? 1.6 - 0.45 * open : -0.55 * open * smooth(1.2, 0.8, aspect);
      camera.position.set(0, lift + distance * 0.22, distance);
      camera.lookAt(0, lift, 0);

      const gap = 0.4;
      layers.forEach(([group, base], i) => {
        group.position.y = base - height / 2 + (i - 4) * gap * open;
        group.rotation.set(Math.sin(i * 2.3) * 0.07 * open, (i - 4) * 0.22 * open, Math.cos(i * 1.7) * 0.05 * open);
      });
      shadow.position.y = layers[0][0].position.y - 0.04;
      shadow.material.opacity = 1 - open * 0.55;
      burger.position.x = shift;
      burger.position.y = calm ? 0 : Math.sin(performance.now() / 900) * 0.05 * (1 - open);
      burger.rotation.y = yaw + pointerX * 0.35;

      renderer.render(scene, camera);

      const visibility = smooth(0.55, 0.95, open);
      return LABELS.map(([index, , radius, offset]) => {
        point.set(shift + radius + 0.12, layers[index][0].position.y + offset, 0).project(camera);
        return { x: ((point.x + 1) / 2) * width, y: ((1 - point.y) / 2) * viewHeight, opacity: visibility };
      });
    },
    dispose() {
      scene.traverse((object) => {
        const m = object as THREE.Mesh;
        m.geometry?.dispose();
        for (const material of [m.material].flat().filter(Boolean)) {
          (material as THREE.MeshStandardMaterial).map?.dispose();
          material.dispose();
        }
      });
      environment.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
