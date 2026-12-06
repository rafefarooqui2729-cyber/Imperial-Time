import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  Group,
  Mesh,
  Vector3,
  type InterleavedBufferAttribute,
  type Object3D,
} from "three";

/**
 * Real-time hands for the bundled chronograph.
 *
 * The GLB ships a single static 10:10 pose: the hour and minute hands are flat
 * polished-steel plates baked into the "Applied hour indices" mesh (they share
 * that mesh's material), their lume strips are baked into the "Hands" mesh, and
 * the centre seconds hand is the white + red geometry of the "Hands" mesh.
 * There are no animation clips, skins or hand nodes.
 *
 * `installWatchClock` detaches those pieces into pivot groups without touching
 * the cached source geometry or any material, so the bezel, dial, case, strap,
 * reflections and rest pose all stay exactly as authored. Only the extracted
 * hands rotate.
 */

type Attribute = BufferAttribute | InterleavedBufferAttribute;

type Component = {
  vertices: number[];
  /** Triangle corner indices (original vertex indices, flattened). */
  triangles: number[];
  min: Vector3;
  max: Vector3;
};

type Hand = { pivot: Group; rest: number };

export type WatchClock = {
  hour: Object3D[];
  minute: Object3D[];
  second: Object3D[];
  /** Clockwise angle of each hand in the source 10:10 pose (radians). */
  rest: { hour: number; minute: number; second: number };
  /** Hand geometries created by the split; disposed with the model. */
  geometries: BufferGeometry[];
};

const TAU = Math.PI * 2;
/** Quantisation used to treat duplicated (split-normal) vertices as one. */
const POSITION_KEY = 1e5;
/** A flat hand plate is thinner than this, in mesh-local units. */
const PLATE_THICKNESS = 0.01;
/** Two stacked hands are separated by more than this in Z. */
const HAND_GAP = 0.004;
/** A hand plate reaches at least this far from the dial centre. */
const MIN_PLATE_REACH = 0.15;
/** Lume strip and plate directions must agree within this tolerance. */
const ANGLE_TOLERANCE = (20 * Math.PI) / 180;

function materialNames(mesh: Mesh): string[] {
  const material = mesh.material as { name?: string } | { name?: string }[];
  return (Array.isArray(material) ? material : [material]).map((item) => item?.name ?? "");
}

function findMesh(root: Object3D, name: string): Mesh | null {
  let match: Mesh | null = null;
  root.traverse((object) => {
    if (match || !(object as Mesh).isMesh) return;
    if (materialNames(object as Mesh).includes(name)) match = object as Mesh;
  });
  return match;
}

/**
 * Splits a geometry into connected pieces. Index connectivity alone would
 * break hard-edged faces apart, so identical positions are unioned as well.
 */
function componentsOf(geometry: BufferGeometry): Component[] {
  const position = geometry.getAttribute("position");
  const index = geometry.getIndex();
  const count = position.count;

  const parent = new Int32Array(count);
  for (let i = 0; i < count; i += 1) parent[i] = i;

  const find = (vertex: number) => {
    let root = vertex;
    while (parent[root] !== root) root = parent[root];
    while (parent[vertex] !== root) {
      const next = parent[vertex];
      parent[vertex] = root;
      vertex = next;
    }
    return root;
  };

  const union = (a: number, b: number) => {
    const rootA = find(a);
    const rootB = find(b);
    if (rootA !== rootB) parent[rootA] = rootB;
  };

  const triangleCount = index ? index.count : count;
  const vertexAt = (i: number) => (index ? index.getX(i) : i);

  for (let i = 0; i < triangleCount; i += 3) {
    const a = vertexAt(i);
    const b = vertexAt(i + 1);
    const c = vertexAt(i + 2);
    union(a, b);
    union(b, c);
  }

  const byPosition = new Map<string, number>();
  for (let i = 0; i < count; i += 1) {
    const key = `${Math.round(position.getComponent(i, 0) * POSITION_KEY)},${Math.round(
      position.getComponent(i, 1) * POSITION_KEY,
    )},${Math.round(position.getComponent(i, 2) * POSITION_KEY)}`;
    const first = byPosition.get(key);
    if (first === undefined) byPosition.set(key, i);
    else union(first, i);
  }

  const groups = new Map<number, Component>();
  for (let i = 0; i < count; i += 1) {
    const root = find(i);
    let component = groups.get(root);
    if (!component) {
      component = {
        vertices: [],
        triangles: [],
        min: new Vector3(Infinity, Infinity, Infinity),
        max: new Vector3(-Infinity, -Infinity, -Infinity),
      };
      groups.set(root, component);
    }
    component.vertices.push(i);
    const x = position.getComponent(i, 0);
    const y = position.getComponent(i, 1);
    const z = position.getComponent(i, 2);
    component.min.set(Math.min(component.min.x, x), Math.min(component.min.y, y), Math.min(component.min.z, z));
    component.max.set(Math.max(component.max.x, x), Math.max(component.max.y, y), Math.max(component.max.z, z));
  }

  for (let i = 0; i < triangleCount; i += 3) {
    const a = vertexAt(i);
    groups.get(find(a))?.triangles.push(a, vertexAt(i + 1), vertexAt(i + 2));
  }

  return [...groups.values()].filter((component) => component.triangles.length > 0);
}

/** Clockwise angle from 12 o'clock (0 = up, + toward 3 o'clock). */
function dialAngle(x: number, y: number): number {
  return Math.atan2(x, y);
}

function centroidAngle(component: Component, pivot: Vector3): number {
  return dialAngle(
    (component.min.x + component.max.x) / 2 - pivot.x,
    (component.min.y + component.max.y) / 2 - pivot.y,
  );
}

/** Direction and reach of the point of a piece farthest from its pivot. */
function farthestPoint(component: Component, position: Attribute, pivot: Vector3) {
  let best = -1;
  let angle = 0;
  for (const vertex of component.vertices) {
    const x = position.getComponent(vertex, 0) - pivot.x;
    const y = position.getComponent(vertex, 1) - pivot.y;
    const distance = x * x + y * y;
    if (distance > best) {
      best = distance;
      angle = dialAngle(x, y);
    }
  }
  return { angle, reach: Math.sqrt(best) };
}

function isThin(component: Component) {
  return component.max.z - component.min.z <= PLATE_THICKNESS;
}

function layer(component: Component) {
  return (component.min.z + component.max.z) / 2;
}

function angularDistance(a: number, b: number) {
  let delta = (a - b) % TAU;
  if (delta > Math.PI) delta -= TAU;
  if (delta < -Math.PI) delta += TAU;
  return Math.abs(delta);
}

/**
 * Copies the selected triangles into a compact geometry, preserving every
 * attribute (position, normal, uv) so shading and reflections are unchanged.
 */
function buildSubset(geometry: BufferGeometry, components: Component[]): BufferGeometry {
  const remap = new Map<number, number>();
  const sources: number[] = [];
  const indices: number[] = [];

  for (const component of components) {
    for (const vertex of component.triangles) {
      let mapped = remap.get(vertex);
      if (mapped === undefined) {
        mapped = sources.length;
        remap.set(vertex, mapped);
        sources.push(vertex);
      }
      indices.push(mapped);
    }
  }

  const subset = new BufferGeometry();
  for (const [name, attribute] of Object.entries(geometry.attributes)) {
    const itemSize = attribute.itemSize;
    const values = new Float32Array(sources.length * itemSize);
    for (let i = 0; i < sources.length; i += 1) {
      for (let component = 0; component < itemSize; component += 1) {
        values[i * itemSize + component] = attribute.getComponent(sources[i], component);
      }
    }
    subset.setAttribute(name, new BufferAttribute(values, itemSize, false));
  }
  subset.setIndex(indices);
  subset.computeBoundingSphere();
  return subset;
}

/** Clockwise rest angle of a hand, taken from its farthest vertex. */
function restAngle(geometry: BufferGeometry): number {
  const position = geometry.getAttribute("position");
  let best = -1;
  let angle = 0;
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getComponent(i, 0);
    const y = position.getComponent(i, 1);
    const distance = x * x + y * y;
    if (distance > best) {
      best = distance;
      angle = dialAngle(x, y);
    }
  }
  return angle;
}

export function installWatchClock(root: Object3D): WatchClock | null {
  const dial = findMesh(root, "Printed dial");
  const steel = findMesh(root, "Polished 316L stainless steel");
  const lume = findMesh(root, "Luminous paint");
  const white = findMesh(root, "White lacquer");
  const red = findMesh(root, "Red lacquer");
  if (!dial || !steel || !lume || !white || !red) return null;
  if (!steel.parent || !lume.parent || !white.parent || !red.parent) return null;

  root.updateMatrixWorld(true);
  // The dial is a centred disc, so its bounding-box centre is the hand pivot.
  const pivotWorld = new Box3().setFromObject(dial).getCenter(new Vector3());
  const steelPivot = steel.worldToLocal(pivotWorld.clone());
  const lumePivot = lume.worldToLocal(pivotWorld.clone());
  const whitePivot = white.worldToLocal(pivotWorld.clone());
  const redPivot = red.worldToLocal(pivotWorld.clone());

  const steelPosition = steel.geometry.getAttribute("position");
  const steelComponents = componentsOf(steel.geometry);
  const lumeComponents = componentsOf(lume.geometry);
  const whiteComponents = componentsOf(white.geometry);
  const redComponents = componentsOf(red.geometry);

  // The two lume strips are inset in the two flat plates, so their directions
  // tell the hour hand (-55° at 10:10) apart from the minute hand (+58°).
  const lumeStrips = lumeComponents
    .map((component) => ({ component, angle: centroidAngle(component, lumePivot) }))
    .filter((strip) => Math.abs(strip.angle) > 0.2 && Math.abs(strip.angle) < Math.PI / 2);
  const hourStrip = lumeStrips.filter((strip) => strip.angle < 0).sort((a, b) => a.angle - b.angle)[0];
  const minuteStrip = lumeStrips.filter((strip) => strip.angle > 0).sort((a, b) => b.angle - a.angle)[0];
  if (!hourStrip || !minuteStrip) return null;

  const plates = steelComponents
    .filter(isThin)
    .map((component) => ({ component, ...farthestPoint(component, steelPosition, steelPivot) }))
    .filter((candidate) => candidate.reach >= MIN_PLATE_REACH);

  const plateFor = (strip: { angle: number }) =>
    plates
      .filter((candidate) => angularDistance(candidate.angle, strip.angle) < ANGLE_TOLERANCE)
      .sort((a, b) => b.reach - a.reach)[0]?.component ?? null;

  const hourPlate = plateFor(hourStrip);
  const minutePlate = plateFor(minuteStrip);
  if (!hourPlate || !minutePlate || hourPlate === minutePlate) return null;

  // Each hand is a stack of thin pieces on one Z layer: the plate, its tail and
  // its hub. Collect the whole layer so nothing is left behind on the dial.
  const hourLayer = layer(hourPlate);
  const minuteLayer = layer(minutePlate);
  const hourParts = steelComponents.filter(
    (component) => isThin(component) && Math.abs(layer(component) - hourLayer) < HAND_GAP,
  );
  const minuteParts = steelComponents.filter(
    (component) => isThin(component) && Math.abs(layer(component) - minuteLayer) < HAND_GAP,
  );
  if (hourParts.some((component) => minuteParts.includes(component))) return null;

  // Centre seconds = white needle, counterweight and hub (the pieces above the
  // subdial plane) plus the whole red tip primitive. Subdial hands stay put.
  const secondParts = whiteComponents.filter((component) => component.max.z > -0.01);
  if (secondParts.length === 0) return null;
  const whitePosition = white.geometry.getAttribute("position");
  const secondReach = Math.max(
    ...secondParts.map((component) => farthestPoint(component, whitePosition, whitePivot).reach),
  );
  if (secondReach < 0.5 || redComponents.length === 0) return null;

  const geometries: BufferGeometry[] = [];
  const attach = (source: Mesh, parts: Component[], pivot: Vector3): Hand => {
    const geometry = buildSubset(source.geometry, parts);
    geometry.translate(-pivot.x, -pivot.y, 0);
    geometries.push(geometry);

    // The pivot group sits at the dial centre inside a holder that repeats the
    // source node transform, so the hand stays exactly where the plate was.
    const pivotGroup = new Group();
    pivotGroup.position.set(pivot.x, pivot.y, 0);
    const holder = new Group();
    holder.position.copy(source.position);
    holder.quaternion.copy(source.quaternion);
    holder.scale.copy(source.scale);
    holder.add(pivotGroup);
    source.parent?.add(holder);
    pivotGroup.updateMatrixWorld(true);

    const mesh = new Mesh(geometry, source.material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = "Clock hand";
    pivotGroup.add(mesh);

    return { pivot: pivotGroup, rest: restAngle(geometry) };
  };

  // Nothing is mutated until every piece has been identified and built.
  const hourSteel = attach(steel, hourParts, steelPivot);
  const hourLume = attach(lume, [hourStrip.component], lumePivot);
  const minuteSteel = attach(steel, minuteParts, steelPivot);
  const minuteLume = attach(lume, [minuteStrip.component], lumePivot);
  const secondWhite = attach(white, secondParts, whitePivot);
  const secondRed = attach(red, redComponents, redPivot);

  // Remove the extracted triangles from the source meshes. Their geometry is
  // shared with the cached scene, so each mesh receives new geometry instead.
  const strip = (source: Mesh, components: Component[], parts: Component[]) => {
    const remainder = components.filter((component) => !parts.includes(component));
    if (remainder.length === 0) {
      source.removeFromParent();
      return;
    }
    const geometry = buildSubset(source.geometry, remainder);
    geometries.push(geometry);
    source.geometry = geometry;
  };

  strip(steel, steelComponents, [...hourParts, ...minuteParts]);
  strip(lume, lumeComponents, [hourStrip.component, minuteStrip.component]);
  strip(white, whiteComponents, secondParts);
  strip(red, redComponents, redComponents);

  const clock: WatchClock = {
    hour: [hourSteel.pivot, hourLume.pivot],
    minute: [minuteSteel.pivot, minuteLume.pivot],
    second: [secondWhite.pivot, secondRed.pivot],
    rest: { hour: hourSteel.rest, minute: minuteSteel.rest, second: secondWhite.rest },
    geometries,
  };

  // Start in the correct pose before the first painted frame.
  setWatchClockTime(clock, new Date());
  return clock;
}

/** Rotates each hand to the wall-clock time of the visitor's device. */
export function setWatchClockTime(clock: WatchClock, date: Date) {
  const seconds = date.getSeconds() + date.getMilliseconds() / 1000;
  const minutes = date.getMinutes() + seconds / 60;
  const hours = (date.getHours() % 12) + minutes / 60;

  rotate(clock.hour, clock.rest.hour - (hours / 12) * TAU);
  rotate(clock.minute, clock.rest.minute - (minutes / 60) * TAU);
  rotate(clock.second, clock.rest.second - (seconds / 60) * TAU);
}

function rotate(hands: Object3D[], rotation: number) {
  for (const hand of hands) hand.rotation.z = rotation;
}

export function disposeWatchClock(clock: WatchClock) {
  for (const geometry of clock.geometries) geometry.dispose();
  clock.geometries.length = 0;
}
