import {
  BoxGeometry,
  BufferAttribute,
  Color,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  MathUtils,
  Matrix4,
  Quaternion,
  Shape,
  Vector3,
  type BufferGeometry,
  type InstancedMesh,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PALETTE } from "./layout";
import { mulberry32 } from "./noise";

const UP = new Vector3(0, 1, 0);

export function merge(parts: BufferGeometry[]) {
  const g = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  if (!g) throw new Error("Could not merge geometry");
  return g;
}

export function box(w: number, h: number, d: number, x = 0, y = 0, z = 0) {
  return new BoxGeometry(w, h, d).translate(x, y, z);
}

// Matrix for a unit box or cylinder stretched from a to b.
export function barMatrix(a: Vector3, b: Vector3, thickness: number) {
  const dir = new Vector3().subVectors(b, a);
  const len = dir.length();
  const q = new Quaternion().setFromUnitVectors(UP, dir.normalize());
  return new Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new Vector3(thickness, len, thickness));
}

export function placeMatrix(x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, rotY = 0) {
  const q = new Quaternion().setFromAxisAngle(UP, rotY);
  return new Matrix4().compose(new Vector3(x, y, z), q, new Vector3(sx, sy, sz));
}

export function applyInstances(mesh: InstancedMesh, matrices: Matrix4[], colors?: Color[]) {
  matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
  mesh.instanceMatrix.needsUpdate = true;
  if (colors) {
    colors.forEach((c, i) => mesh.setColorAt(i, c));
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  mesh.computeBoundingSphere();
}

// Gable roof: a triangle extruded along x.
export function roofGeometry(width: number, height: number, length: number) {
  const s = new Shape();
  s.moveTo(-width / 2, 0);
  s.lineTo(width / 2, 0);
  s.lineTo(0, height);
  s.closePath();
  const g = new ExtrudeGeometry(s, { depth: length, bevelEnabled: false });
  g.translate(0, 0, -length / 2);
  g.rotateY(Math.PI / 2);
  return g;
}

// Small runabout hull: a box pinched into a V and a pointed, raised bow (+z). Vertex colours paint the stripes.
export function hullGeometry() {
  const g = new BoxGeometry(2.2, 0.9, 5.2, 4, 2, 12);
  const p = g.attributes.position as BufferAttribute;
  const colors = new Float32Array(p.count * 3);
  const top = new Color(PALETTE.boat), band = new Color(PALETTE.boatTrim), bottom = new Color(PALETTE.boatBottom);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i);
    const z = p.getZ(i);
    const bow = MathUtils.smoothstep(z, 0.3, 2.6);
    x *= 1 - bow * 0.92;
    if (y < 0) {
      x *= 0.5;
      y += bow * 0.4;
    } else y += bow * 0.28;
    p.setXYZ(i, x, y, z);
    (y > 0.3 ? top : y > -0.1 ? band : bottom).toArray(colors, i * 3);
  }
  g.setAttribute("color", new BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

// Shipping container with corrugated ribs on its long sides.
export function containerGeometry(len = 6, h = 2.6, w = 2.4) {
  const parts: BufferGeometry[] = [new BoxGeometry(len, h, w)];
  for (let x = -len / 2 + 0.3; x <= len / 2 - 0.3; x += 0.42) {
    for (const s of [-1, 1]) parts.push(box(0.1, h * 0.86, 0.08, x, 0, s * (w / 2 + 0.03)));
  }
  return merge(parts);
}

// Leaning palm: a curved trunk and a crown of drooping fronds.
export function palmGeometries() {
  const trunk: BufferGeometry[] = [];
  const segs = 5;
  for (let i = 0; i < segs; i++) {
    trunk.push(new CylinderGeometry(0.15 - i * 0.012, 0.2 - i * 0.012, 1.1, 6).rotateZ(-0.07 * i).translate(i * i * 0.04, i + 0.5, 0));
  }
  const top = new Vector3(segs * segs * 0.04, segs, 0);
  const rng = mulberry32(3);
  const fronds: BufferGeometry[] = [];
  for (let k = 0; k < 7; k++) {
    fronds.push(
      new ConeGeometry(0.34, 2.8, 4)
        .scale(1, 1, 0.25)
        .translate(0, 1.4, 0)
        .rotateZ(-(1.75 + rng() * 0.35))
        .rotateY((k * Math.PI * 2) / 7 + rng() * 0.3)
        .translate(top.x, top.y, top.z),
    );
  }
  return { trunk: merge(trunk), fronds: merge(fronds) };
}

// Open cone with its tip at the origin, pointing along +z.
export function coneBeamGeometry(length: number, radius: number) {
  const g = new ConeGeometry(radius, length, 24, 1, true);
  g.translate(0, -length / 2, 0);
  g.rotateX(-Math.PI / 2);
  return g;
}
