import * as THREE from "three";

type Layer = "rear" | "front";

type Motif = {
  object: THREE.Object3D;
  layer: Layer;
  phase: number;
  drift: THREE.Vector3;
  depthSwing: number;
  switchable: boolean;
};

export type CityRig = {
  rearRoot: THREE.Group;
  frontRoot: THREE.Group;
  motifs: Motif[];
  positions: THREE.Vector3[];
  rotations: THREE.Vector3[];
  scales: number[];
};

const TAU = Math.PI * 2;

function standard(
  color: THREE.ColorRepresentation,
  options: Partial<THREE.MeshStandardMaterialParameters> = {},
) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.42,
    metalness: 0.28,
    ...options,
  });
}

function physical(
  color: THREE.ColorRepresentation,
  options: Partial<THREE.MeshPhysicalMaterialParameters> = {},
) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.18,
    metalness: 0.08,
    clearcoat: 0.8,
    clearcoatRoughness: 0.15,
    ...options,
  });
}

function tube(
  points: THREE.Vector3[],
  color: THREE.ColorRepresentation,
  radius = 0.018,
  opacity = 1,
) {
  const curve = new THREE.CatmullRomCurve3(points);
  return new THREE.Mesh(
    new THREE.TubeGeometry(curve, 64, radius, 7, false),
    standard(color, {
      transparent: opacity < 1,
      opacity,
      side: THREE.DoubleSide,
    }),
  );
}

function orbitalLine(
  color: THREE.ColorRepresentation,
  radius: number,
  tiltX: number,
  tiltY: number,
) {
  const orbit = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.007, 4, 160),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.28,
    }),
  );
  orbit.rotation.set(tiltX, tiltY, 0.15);
  return orbit;
}

function makePoints(
  count: number,
  color: THREE.ColorRepresentation,
  radius: number,
  spread: THREE.Vector3,
  seedOffset = 0,
) {
  const positions = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1) {
    const seed = index + 1 + seedOffset;
    positions[index * 3] = Math.sin(seed * 12.9898) * spread.x;
    positions[index * 3 + 1] = Math.cos(seed * 4.1414) * spread.y;
    positions[index * 3 + 2] = Math.sin(seed * 7.77) * spread.z;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  return new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      color,
      size: radius,
      transparent: true,
      opacity: 0.72,
      sizeAttenuation: true,
      depthWrite: false,
    }),
  );
}

function makePetals(color: THREE.ColorRepresentation) {
  const group = new THREE.Group();
  const geometry = new THREE.SphereGeometry(0.036, 7, 5);
  const material = physical(color, {
    roughness: 0.58,
    metalness: 0,
    sheen: 0.7,
    sheenColor: new THREE.Color(color),
  });
  for (let index = 0; index < 34; index += 1) {
    const petal = new THREE.Mesh(geometry, material);
    const angle = index * 2.39;
    const distance = 0.45 + (index % 8) * 0.14;
    petal.position.set(
      Math.cos(angle) * distance,
      Math.sin(angle * 1.4) * 0.9,
      Math.sin(angle) * 0.8,
    );
    petal.scale.set(1.5, 0.34, 0.75);
    petal.rotation.set(angle, angle * 0.4, angle * 0.7);
    group.add(petal);
  }
  return group;
}

function makeToriiFragments() {
  const group = new THREE.Group();
  const lacquer = standard("#b6233f", {
    roughness: 0.22,
    metalness: 0.12,
    emissive: "#31040d",
  });
  const beam = new THREE.BoxGeometry(1.12, 0.075, 0.075);
  const post = new THREE.BoxGeometry(0.07, 0.82, 0.07);
  for (let index = 0; index < 3; index += 1) {
    const fragment = new THREE.Group();
    const top = new THREE.Mesh(beam, lacquer);
    const lower = new THREE.Mesh(beam, lacquer);
    lower.scale.x = 0.84;
    lower.position.y = -0.13;
    const left = new THREE.Mesh(post, lacquer);
    const right = new THREE.Mesh(post, lacquer);
    left.position.set(-0.36, -0.44, 0);
    right.position.set(0.36, -0.44, 0);
    fragment.add(top, lower, left, right);
    fragment.position.set((index - 1) * 0.58, (index % 2) * 0.25, -index * 0.2);
    fragment.scale.setScalar(0.5 + index * 0.12);
    fragment.rotation.y = (index - 1) * 0.35;
    group.add(fragment);
  }
  return group;
}

function makeLanterns(color: THREE.ColorRepresentation) {
  const group = new THREE.Group();
  for (let index = 0; index < 3; index += 1) {
    const lantern = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.12, 0.22, 6, 12),
      physical(color, {
        roughness: 0.46,
        metalness: 0,
        emissive: new THREE.Color(color).multiplyScalar(0.25),
        transparent: true,
        opacity: 0.82,
      }),
    );
    const rimMaterial = standard("#8b674f", { metalness: 0.78, roughness: 0.2 });
    const upperRim = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.012, 6, 24), rimMaterial);
    const lowerRim = upperRim.clone();
    upperRim.rotation.x = Math.PI / 2;
    lowerRim.rotation.x = Math.PI / 2;
    upperRim.position.y = 0.2;
    lowerRim.position.y = -0.2;
    lantern.add(body, upperRim, lowerRim);
    lantern.position.set((index - 1) * 0.46, Math.sin(index) * 0.34, index * 0.18);
    group.add(lantern);
  }
  return group;
}

function makeNeedles() {
  const group = new THREE.Group();
  const material = standard("#e8edf4", { metalness: 0.96, roughness: 0.08 });
  for (let index = 0; index < 12; index += 1) {
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.75, 5), material);
    const angle = (index / 12) * TAU;
    needle.position.set(Math.cos(angle) * 0.72, Math.sin(angle * 2) * 0.5, Math.sin(angle) * 0.5);
    needle.rotation.set(angle, angle * 0.6, Math.PI / 2 + angle);
    group.add(needle);
  }
  return group;
}

function makeBubbles() {
  const group = new THREE.Group();
  const material = physical("#f8dca8", {
    transparent: true,
    opacity: 0.36,
    transmission: 0.56,
    thickness: 0.22,
    roughness: 0.08,
    metalness: 0,
  });
  for (let index = 0; index < 10; index += 1) {
    const bubble = new THREE.Mesh(new THREE.IcosahedronGeometry(0.08 + (index % 4) * 0.035, 2), material);
    const angle = index * 1.78;
    bubble.position.set(Math.cos(angle) * 0.9, Math.sin(angle * 1.3) * 0.72, Math.sin(angle) * 0.65);
    group.add(bubble);
  }
  return group;
}

function makeCairoLantern() {
  const group = new THREE.Group();
  const brass = standard("#d5a552", {
    roughness: 0.2,
    metalness: 0.86,
    emissive: "#3b1f08",
  });
  const glass = physical("#ffb955", {
    transmission: 0.46,
    transparent: true,
    opacity: 0.6,
    emissive: "#6e2d08",
    metalness: 0,
  });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.54, 8, 1, true), glass);
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.2, 8), brass);
  const bottom = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.08, 8), brass);
  top.position.y = 0.36;
  bottom.position.y = -0.31;
  group.add(body, top, bottom);
  for (let index = 0; index < 8; index += 1) {
    const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.56, 5), brass);
    const angle = (index / 8) * TAU;
    brace.position.set(Math.cos(angle) * 0.2, 0, Math.sin(angle) * 0.2);
    group.add(brace);
  }
  return group;
}

function makeMinarets() {
  const group = new THREE.Group();
  const brass = standard("#b7833e", { metalness: 0.75, roughness: 0.24 });
  for (let index = 0; index < 4; index += 1) {
    const form = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.075, 0.72, 9), brass);
    const balcony = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.035, 12), brass);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 9), brass);
    balcony.position.y = 0.18;
    crown.position.y = 0.49;
    form.add(stem, balcony, crown);
    form.position.set((index - 1.5) * 0.35, Math.sin(index) * 0.2, (index % 2) * 0.35);
    form.rotation.z = (index - 1.5) * 0.08;
    group.add(form);
  }
  return group;
}

function makeFacets(color: THREE.ColorRepresentation, count: number) {
  const group = new THREE.Group();
  const material = physical(color, { roughness: 0.3, metalness: 0.16 });
  for (let index = 0; index < count; index += 1) {
    const geometry = index % 2
      ? new THREE.TetrahedronGeometry(0.14 + (index % 3) * 0.035)
      : new THREE.OctahedronGeometry(0.13 + (index % 4) * 0.025);
    const facet = new THREE.Mesh(geometry, material);
    const angle = index * 2.1;
    facet.position.set(Math.cos(angle) * 0.95, Math.sin(angle * 1.2) * 0.66, Math.sin(angle) * 0.58);
    facet.rotation.set(angle, angle * 0.7, angle * 0.4);
    group.add(facet);
  }
  return group;
}

function makeLattice() {
  const group = new THREE.Group();
  const material = standard("#685c57", { metalness: 0.88, roughness: 0.25 });
  for (let index = 0; index < 9; index += 1) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1.8, 5), material);
    bar.position.x = (index - 4) * 0.16;
    bar.rotation.z = index % 2 ? 0.52 : -0.52;
    group.add(bar);
  }
  return group;
}

function makeCathedralLines() {
  const vertices: number[] = [];
  for (let index = 0; index < 6; index += 1) {
    const x = (index - 2.5) * 0.24;
    vertices.push(x, -0.58, 0, x, 0.36 + Math.abs(index - 2.5) * -0.05, 0);
    vertices.push(x, 0.12, 0, x + 0.12, 0.32, 0);
  }
  vertices.push(-0.72, -0.58, 0, 0, 0.74, 0, 0, 0.74, 0, 0.72, -0.58, 0);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  return new THREE.LineSegments(
    geometry,
    new THREE.LineBasicMaterial({ color: "#b58d70", transparent: true, opacity: 0.72 }),
  );
}

function makeLeaves(color: THREE.ColorRepresentation) {
  const group = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.08);
  shape.quadraticCurveTo(0.08, 0.02, 0, -0.1);
  shape.quadraticCurveTo(-0.08, 0.02, 0, 0.08);
  const geometry = new THREE.ShapeGeometry(shape);
  const material = standard(color, { side: THREE.DoubleSide, roughness: 0.68, metalness: 0 });
  for (let index = 0; index < 24; index += 1) {
    const leaf = new THREE.Mesh(geometry, material);
    const angle = index * 2.27;
    leaf.position.set(Math.cos(angle) * (0.52 + (index % 5) * 0.13), Math.sin(angle * 1.33) * 0.82, Math.sin(angle) * 0.68);
    leaf.rotation.set(angle, angle * 0.72, angle * 0.36);
    group.add(leaf);
  }
  return group;
}

function makeGlassPyramid() {
  const group = new THREE.Group();
  const pyramid = new THREE.Mesh(
    new THREE.ConeGeometry(0.52, 0.7, 4, 1, true),
    physical("#a7d0d4", {
      transparent: true,
      opacity: 0.28,
      transmission: 0.48,
      metalness: 0,
      roughness: 0.05,
      side: THREE.DoubleSide,
    }),
  );
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(pyramid.geometry),
    new THREE.LineBasicMaterial({ color: "#dfc2a4", transparent: true, opacity: 0.65 }),
  );
  group.add(pyramid, edges);
  return group;
}

function makeDecoFan() {
  const group = new THREE.Group();
  const material = standard("#d7b079", { metalness: 0.86, roughness: 0.2 });
  for (let index = 0; index < 13; index += 1) {
    const ray = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.88, 5), material);
    const angle = -1.2 + (index / 12) * 2.4;
    ray.position.set(Math.sin(angle) * 0.42, Math.cos(angle) * 0.42, 0);
    ray.rotation.z = -angle;
    group.add(ray);
  }
  return group;
}

function makeArchitecturalLights() {
  const group = new THREE.Group();
  const geometry = new THREE.BoxGeometry(0.035, 0.22, 0.035);
  const material = standard("#ffd7a6", {
    emissive: "#cf6545",
    emissiveIntensity: 1.4,
    roughness: 0.28,
  });
  for (let index = 0; index < 26; index += 1) {
    const light = new THREE.Mesh(geometry, material);
    const angle = index * 2.2;
    light.position.set(Math.cos(angle) * (0.5 + (index % 6) * 0.1), Math.sin(angle * 1.2) * 0.76, Math.sin(angle) * 0.5);
    light.rotation.z = angle;
    group.add(light);
  }
  return group;
}

function makeClock() {
  const group = new THREE.Group();
  const metal = standard("#c9c5b7", { metalness: 0.9, roughness: 0.18 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.026, 8, 48), metal);
  const hour = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.22, 0.025), metal);
  const minute = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.3, 0.02), metal);
  hour.position.y = 0.1;
  hour.rotation.z = -0.8;
  minute.position.y = 0.14;
  minute.rotation.z = 0.44;
  group.add(ring, hour, minute);
  return group;
}

function makeGeometricSnow() {
  const group = new THREE.Group();
  const material = physical("#edf7ff", { roughness: 0.35, metalness: 0.05 });
  for (let index = 0; index < 30; index += 1) {
    const flake = new THREE.Mesh(new THREE.TetrahedronGeometry(0.028 + (index % 3) * 0.012), material);
    const angle = index * 2.52;
    flake.position.set(Math.cos(angle) * 1.05, Math.sin(angle * 1.34) * 0.86, Math.sin(angle) * 0.74);
    flake.rotation.set(angle, angle * 0.4, angle * 0.72);
    group.add(flake);
  }
  return group;
}

function makeAurora() {
  const group = new THREE.Group();
  const colors = ["#57e0ca", "#70a5ff", "#b47dff"];
  colors.forEach((color, index) => {
    const ribbon = tube(
      [
        new THREE.Vector3(-1.4, 0.1 + index * 0.12, -0.5),
        new THREE.Vector3(-0.72, 0.58 - index * 0.08, 0.15),
        new THREE.Vector3(0, 0.28 + index * 0.18, 0.5),
        new THREE.Vector3(0.72, 0.74 - index * 0.08, 0.04),
        new THREE.Vector3(1.42, 0.2 + index * 0.1, -0.46),
      ],
      color,
      0.035 + index * 0.009,
      0.42,
    );
    ribbon.scale.y = 1.2;
    group.add(ribbon);
  });
  return group;
}

function makePrisms() {
  const group = new THREE.Group();
  const material = physical("#bfe9f0", {
    transparent: true,
    opacity: 0.52,
    transmission: 0.34,
    roughness: 0.12,
    metalness: 0.08,
  });
  for (let index = 0; index < 11; index += 1) {
    const prism = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.46 + (index % 4) * 0.12, 5), material);
    const angle = index * 2.05;
    prism.position.set(Math.cos(angle) * 0.96, Math.sin(angle * 1.2) * 0.55, Math.sin(angle) * 0.65);
    prism.rotation.set(angle * 0.3, angle, angle * 0.2);
    group.add(prism);
  }
  return group;
}

function makePebbles() {
  const group = new THREE.Group();
  const material = standard("#18262e", { roughness: 0.82, metalness: 0.03 });
  for (let index = 0; index < 16; index += 1) {
    const pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.07 + (index % 4) * 0.018, 0), material);
    const angle = index * 2.33;
    pebble.position.set(Math.cos(angle) * 0.82, -0.46 + Math.sin(angle) * 0.26, Math.sin(angle) * 0.55);
    pebble.scale.y = 0.5;
    pebble.rotation.set(angle, angle * 0.2, angle * 0.5);
    group.add(pebble);
  }
  return group;
}

function createRig(
  rearScene: THREE.Scene,
  frontScene: THREE.Scene,
  positions: number[][],
  rotations: number[][],
  scales: number[],
) {
  const rig: CityRig = {
    rearRoot: new THREE.Group(),
    frontRoot: new THREE.Group(),
    motifs: [],
    positions: positions.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    rotations: rotations.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    scales,
  };
  rearScene.add(rig.rearRoot);
  frontScene.add(rig.frontRoot);
  return rig;
}

function addMotif(
  rig: CityRig,
  object: THREE.Object3D,
  layer: Layer,
  position: [number, number, number],
  drift: [number, number, number],
  phase: number,
  depthSwing = 0,
  switchable = false,
) {
  object.position.set(...position);
  object.userData.basePosition = object.position.clone();
  (layer === "rear" ? rig.rearRoot : rig.frontRoot).add(object);
  rig.motifs.push({
    object,
    layer,
    phase,
    drift: new THREE.Vector3(...drift),
    depthSwing,
    switchable,
  });
}

export function createChoreographies(rearScene: THREE.Scene, frontScene: THREE.Scene) {
  const rigs: CityRig[] = [];

  const tokyo = createRig(
    rearScene,
    frontScene,
    [[-0.15, -0.05, -0.1], [0.12, 0.15, 0], [-0.08, -0.1, 0.12], [0.18, 0.02, 0.16], [0, 0.12, 0]],
    [[0, -0.15, 0], [0.08, 0.15, 0.08], [-0.05, 0.45, -0.06], [0.08, 0.8, 0.08], [0, 1.1, 0]],
    [0.78, 0.96, 1.12, 0.92, 1.04],
  );
  tokyo.rearRoot.add(orbitalLine("#d8ccff", 2.18, 0.82, 0.32));
  tokyo.rearRoot.add(orbitalLine("#ff9fc0", 2.46, 1.24, -0.18));
  addMotif(tokyo, makePetals("#f4a9bd"), "rear", [-1.22, 0.72, -0.74], [0.34, 0.23, 0.15], 0.2, 1.5, true);
  addMotif(tokyo, makeToriiFragments(), "rear", [1.28, -0.35, -0.58], [0.28, 0.16, 0.18], 1.2, 1.18, true);
  addMotif(tokyo, makeLanterns("#ffbd9d"), "front", [-1.42, -0.62, 0.7], [0.2, 0.3, 0.14], 2.3, 1.28, true);
  addMotif(tokyo, tube([new THREE.Vector3(-1.5, -0.2, 0), new THREE.Vector3(-0.6, 0.62, 0.3), new THREE.Vector3(0.42, -0.38, -0.2), new THREE.Vector3(1.52, 0.5, 0.2)], "#a61035", 0.035, 0.82), "front", [0, 0.08, 0.58], [0.14, 0.18, 0.18], 3.4, 1.1, true);
  addMotif(tokyo, makeNeedles(), "front", [1.36, 0.66, 0.82], [0.22, 0.2, 0.18], 4.1, 1.45, true);
  rigs.push(tokyo);

  const cairo = createRig(
    rearScene,
    frontScene,
    [[0.2, 0.08, -0.1], [-0.12, -0.05, 0], [0.1, 0.12, 0.12], [-0.2, -0.08, 0.16], [0, 0.04, 0]],
    [[0.05, 0, 0], [-0.08, 0.35, 0.06], [0.1, 0.65, -0.04], [-0.06, 0.95, 0.08], [0, 1.2, 0]],
    [0.82, 1.02, 1.12, 0.96, 1.06],
  );
  cairo.rearRoot.add(orbitalLine("#e8ad55", 2.3, 0.65, -0.18));
  addMotif(cairo, makeBubbles(), "rear", [-1.3, 0.58, -0.65], [0.24, 0.22, 0.16], 0.3);
  addMotif(cairo, makeCairoLantern(), "front", [1.42, 0.45, 0.7], [0.18, 0.25, 0.12], 1.1);
  addMotif(cairo, makeMinarets(), "rear", [1.22, -0.55, -0.48], [0.2, 0.14, 0.18], 2.2);
  addMotif(cairo, makeFacets("#b88655", 14), "front", [-1.38, -0.48, 0.65], [0.23, 0.16, 0.16], 3.4);
  addMotif(cairo, makePoints(90, "#dba869", 0.025, new THREE.Vector3(1.5, 0.6, 0.82), 8), "rear", [0, -0.92, -0.5], [0.18, 0.12, 0.12], 4.3);
  rigs.push(cairo);

  const paris = createRig(
    rearScene,
    frontScene,
    [[-0.12, -0.08, 0], [0.14, 0.12, 0.08], [-0.08, 0.02, 0.14], [0.12, -0.12, 0.1], [0, 0.08, 0]],
    [[0, -0.2, 0.04], [0.06, 0.15, -0.08], [-0.06, 0.52, 0.06], [0.05, 0.86, -0.04], [0, 1.18, 0]],
    [0.8, 0.94, 1.14, 0.98, 1.06],
  );
  paris.rearRoot.add(orbitalLine("#bfa38d", 2.22, 1.05, 0.14));
  addMotif(paris, makeLattice(), "rear", [-1.35, 0.48, -0.58], [0.18, 0.21, 0.14], 0.4);
  addMotif(paris, makeCathedralLines(), "front", [1.34, 0.5, 0.65], [0.17, 0.24, 0.12], 1.4);
  addMotif(paris, makeFacets("#c5d7d8", 12), "rear", [1.26, -0.58, -0.54], [0.22, 0.16, 0.14], 2.3);
  addMotif(paris, makeLeaves("#b65b2d"), "front", [-1.34, -0.38, 0.68], [0.26, 0.2, 0.16], 3.1);
  addMotif(paris, makeGlassPyramid(), "front", [0.08, -1.12, 0.62], [0.14, 0.12, 0.1], 4.2);
  rigs.push(paris);

  const newYork = createRig(
    rearScene,
    frontScene,
    [[0.16, 0.02, 0], [-0.12, 0.12, 0.08], [0.14, -0.06, 0.16], [-0.16, 0.08, 0.1], [0, 0.02, 0]],
    [[0, -0.18, 0], [0.08, 0.18, 0.04], [-0.04, 0.55, -0.08], [0.06, 0.9, 0.06], [0, 1.24, 0]],
    [0.82, 0.98, 1.12, 0.95, 1.08],
  );
  newYork.rearRoot.add(orbitalLine("#c69a86", 2.32, 0.78, 0.22));
  addMotif(newYork, makeDecoFan(), "rear", [-1.34, 0.55, -0.62], [0.18, 0.2, 0.12], 0.2);
  addMotif(newYork, makeArchitecturalLights(), "front", [1.28, 0.48, 0.68], [0.22, 0.2, 0.16], 1.2);
  addMotif(newYork, makeClock(), "front", [1.38, -0.62, 0.72], [0.18, 0.16, 0.12], 2.2);
  addMotif(newYork, makeLeaves("#a94830"), "rear", [-1.24, -0.5, -0.55], [0.24, 0.18, 0.14], 3.4);
  addMotif(newYork, makeGeometricSnow(), "front", [0.08, 0.22, 0.88], [0.22, 0.24, 0.16], 4.4);
  rigs.push(newYork);

  const ushuaia = createRig(
    rearScene,
    frontScene,
    [[-0.08, 0.08, -0.06], [0.12, -0.08, 0], [-0.12, 0.08, 0.14], [0.14, -0.04, 0.18], [0, 0.1, 0]],
    [[0.04, -0.2, 0], [-0.06, 0.2, 0.06], [0.08, 0.58, -0.05], [-0.05, 0.92, 0.08], [0, 1.26, 0]],
    [0.8, 0.96, 1.13, 0.98, 1.08],
  );
  ushuaia.rearRoot.add(orbitalLine("#5fd8d0", 2.24, 1.16, -0.2));
  ushuaia.rearRoot.add(orbitalLine("#7596f0", 2.5, 0.64, 0.26));
  addMotif(ushuaia, makeAurora(), "rear", [0, 0.92, -0.76], [0.18, 0.2, 0.14], 0.2, 1.48, true);
  addMotif(ushuaia, makePrisms(), "rear", [-1.22, -0.42, -0.64], [0.23, 0.18, 0.16], 1.2, 1.32, true);
  addMotif(ushuaia, makePoints(150, "#e7f8ff", 0.024, new THREE.Vector3(1.5, 1.05, 0.82), 22), "front", [0, 0.05, 0.75], [0.2, 0.26, 0.16], 2.1, 1.42, true);
  addMotif(ushuaia, makePebbles(), "front", [1.22, -0.74, 0.72], [0.2, 0.14, 0.12], 3.2, 1.18, true);
  addMotif(ushuaia, makeFacets("#8fcbd9", 16), "front", [1.26, 0.12, 0.74], [0.22, 0.18, 0.14], 4.1, 1.44, true);
  addMotif(ushuaia, makePoints(90, "#8be1db", 0.018, new THREE.Vector3(1.8, 0.4, 0.72), 42), "rear", [-0.08, -0.16, -0.62], [0.3, 0.16, 0.18], 4.8, 1.36, true);
  rigs.push(ushuaia);

  rigs.forEach((rig, index) => {
    rig.rearRoot.visible = index === 0;
    rig.frontRoot.visible = index === 0;
  });
  return rigs;
}

function interpolateVector(values: THREE.Vector3[], progress: number, target: THREE.Vector3) {
  const scaled = THREE.MathUtils.clamp(progress, 0, 0.999999) * 4;
  const index = Math.floor(scaled);
  return target.copy(values[index]).lerp(values[Math.min(index + 1, 4)], scaled - index);
}

function interpolateScalar(values: number[], progress: number) {
  const scaled = THREE.MathUtils.clamp(progress, 0, 0.999999) * 4;
  const index = Math.floor(scaled);
  return THREE.MathUtils.lerp(values[index], values[Math.min(index + 1, 4)], scaled - index);
}

export function updateChoreographies(
  rigs: CityRig[],
  activeIndex: number,
  cityProgress: number,
  elapsed: number,
  delta: number,
  reducedMotion: boolean,
  worldOffsetY: number,
) {
  const position = new THREE.Vector3();
  const rotation = new THREE.Vector3();
  const animatedTime = reducedMotion ? 0 : elapsed;

  rigs.forEach((rig, index) => {
    const active = index === activeIndex;
    rig.rearRoot.visible = active;
    rig.frontRoot.visible = active;
    if (!active) return;

    interpolateVector(rig.positions, cityProgress, position);
    interpolateVector(rig.rotations, cityProgress, rotation);
    position.y += worldOffsetY;
    const scale = interpolateScalar(rig.scales, cityProgress);

    for (const root of [rig.rearRoot, rig.frontRoot]) {
      root.position.copy(position);
      root.rotation.set(rotation.x, rotation.y, rotation.z);
      root.scale.setScalar(scale);
    }

    rig.motifs.forEach((motif) => {
      const base = motif.object.userData.basePosition as THREE.Vector3;
      const scrollPhase = cityProgress * TAU + motif.phase;
      motif.object.position.set(
        base.x + Math.sin(scrollPhase + animatedTime * 0.22) * motif.drift.x,
        base.y + Math.cos(scrollPhase * 1.2 + animatedTime * 0.18) * motif.drift.y,
        base.z + Math.sin(scrollPhase * 0.9 + animatedTime * 0.16) * motif.drift.z,
      );
      if (motif.depthSwing) {
        motif.object.position.z += Math.sin(scrollPhase - Math.PI * 0.35) * motif.depthSwing;
      }

      const rotationStep = delta * (reducedMotion ? 0 : 0.12);
      motif.object.rotation.x += rotationStep * (0.5 + motif.phase * 0.03);
      motif.object.rotation.y += rotationStep * (0.8 + motif.phase * 0.02);

      if (!motif.switchable) return;
      const worldDepth = position.z + motif.object.position.z * scale;
      if (motif.layer === "rear" && worldDepth > 0.34) {
        rig.rearRoot.remove(motif.object);
        rig.frontRoot.add(motif.object);
        motif.layer = "front";
      } else if (motif.layer === "front" && worldDepth < -0.34) {
        rig.frontRoot.remove(motif.object);
        rig.rearRoot.add(motif.object);
        motif.layer = "rear";
      }
    });
  });
}
