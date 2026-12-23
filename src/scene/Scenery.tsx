import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import {
  BufferAttribute,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  type BufferGeometry,
  type InstancedMesh,
  type Matrix4,
} from "three";
import { applyInstances, merge, palmGeometries, placeMatrix } from "./geometry";
import { BUOYS, ISLETS, PALETTE } from "./layout";
import { uTime, useDispose } from "./materials";
import { fbm, mulberry32 } from "./noise";
import { waveHeight } from "./sim";

// All islets merged into one rocky mesh whose waterline matches each islet's radius.
function isletGeometry() {
  const parts: BufferGeometry[] = ISLETS.map((c, i) => {
    const h = c.r * 0.55;
    const g = new CylinderGeometry(c.r * 0.42, c.r * 1.05, h, 14, 4);
    const p = g.attributes.position as BufferAttribute;
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), y = p.getY(k), z = p.getZ(k);
      const n = 0.82 + fbm(x * 0.4 + i * 7, z * 0.4 + y * 0.3) * 0.4;
      p.setXYZ(k, x * n, y + (y > h / 2 - 0.01 ? fbm(x * 0.5, z * 0.5) * 1.2 : 0), z * n);
    }
    g.translate(c.x, h / 2 - 0.8, c.z);
    return g;
  });
  const g = merge(parts);
  g.computeVertexNormals();
  return g;
}

export function Scenery({ reduced }: { reduced: boolean }) {
  const res = useMemo(() => {
    const palm = palmGeometries();
    return {
      islets: isletGeometry(),
      trunk: palm.trunk,
      fronds: palm.fronds,
      rock: new DodecahedronGeometry(1, 0),
      hill: new ConeGeometry(1, 1, 7),
      buoy: new CylinderGeometry(0.55, 0.7, 1.6, 12).translate(0, 0.4, 0),
      buoyTop: new ConeGeometry(0.4, 0.8, 12).translate(0, 1.6, 0),
      lamp: new SphereGeometry(0.16, 8, 6),
      rockMat: new MeshStandardMaterial({ color: PALETTE.rock, roughness: 1, flatShading: true }),
      trunkMat: new MeshStandardMaterial({ color: PALETTE.trunk, roughness: 0.9, flatShading: true }),
      leafMat: new MeshStandardMaterial({ color: "#ffffff", roughness: 0.8, flatShading: true }),
      hillMat: new MeshStandardMaterial({ color: PALETTE.hills, roughness: 1, flatShading: true }),
      buoyMat: new MeshStandardMaterial({ color: "#ffffff", roughness: 0.6 }),
      redLamp: new MeshBasicMaterial({ color: new Color(PALETTE.red) }),
      greenLamp: new MeshBasicMaterial({ color: new Color(PALETTE.green) }),
    };
  }, []);
  useDispose(...Object.values(res));

  const layout = useMemo(() => {
    const rng = mulberry32(17);
    const palms: Matrix4[] = [], leafTints: Color[] = [], rocks: Matrix4[] = [], hills: Matrix4[] = [];
    const leaf = new Color(PALETTE.palm);
    for (const c of ISLETS) {
      const top = c.r * 0.55 - 0.8;
      const n = c.r > 6 ? 3 : 1;
      for (let i = 0; i < n; i++) {
        const a = rng() * Math.PI * 2, d = rng() * c.r * 0.25, s = 0.8 + rng() * 0.45;
        palms.push(placeMatrix(c.x + Math.cos(a) * d, top + 0.3, c.z + Math.sin(a) * d, s, s, s, rng() * Math.PI * 2));
        leafTints.push(leaf.clone().multiplyScalar(0.8 + rng() * 0.4));
      }
      for (let i = 0; i < 5; i++) {
        const a = rng() * Math.PI * 2, s = 0.6 + rng() * 1.2;
        rocks.push(placeMatrix(c.x + Math.cos(a) * c.r, -0.3, c.z + Math.sin(a) * c.r, s, s * 0.7, s, a));
      }
    }
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + rng() * 0.2, d = 225 + rng() * 35, h = 18 + rng() * 30, w = 30 + rng() * 30;
      hills.push(placeMatrix(Math.cos(a) * d, h / 2 - 2, Math.sin(a) * d, w, h, w * 0.8, a));
    }
    return { palms, leafTints, rocks, hills };
  }, []);

  const islet = useRef<InstancedMesh>(null!);
  const trunk = useRef<InstancedMesh>(null!);
  const fronds = useRef<InstancedMesh>(null!);
  const rocks = useRef<InstancedMesh>(null!);
  const hills = useRef<InstancedMesh>(null!);
  const buoys = useRef<InstancedMesh>(null!);
  const tops = useRef<InstancedMesh>(null!);
  const reds = useRef<InstancedMesh>(null!);
  const greens = useRef<InstancedMesh>(null!);
  const redBuoys = useMemo(() => BUOYS.filter((b) => b.red), []);
  const greenBuoys = useMemo(() => BUOYS.filter((b) => !b.red), []);
  const buoyTints = useMemo(() => BUOYS.map((b) => new Color(b.red ? PALETTE.red : PALETTE.green).multiplyScalar(0.8)), []);

  useLayoutEffect(() => {
    applyInstances(islet.current, [placeMatrix(0, 0, 0)]);
    applyInstances(trunk.current, layout.palms);
    applyInstances(fronds.current, layout.palms, layout.leafTints);
    applyInstances(rocks.current, layout.rocks);
    applyInstances(hills.current, layout.hills);
  }, [layout]);

  // Buoys bob on the swell; red and green lights blink out of step.
  const red = useMemo(() => new Color(PALETTE.red), []);
  const green = useMemo(() => new Color(PALETTE.green), []);
  useFrame(() => {
    const t = uTime.value;
    const bob = (b: { x: number; z: number }, dy = 0) => placeMatrix(b.x, waveHeight(b.x, b.z, t) + dy, b.z);
    applyInstances(buoys.current, BUOYS.map((b) => bob(b)), buoyTints);
    applyInstances(tops.current, BUOYS.map((b) => bob(b)), buoyTints);
    applyInstances(reds.current, redBuoys.map((b) => bob(b, 2.15)));
    applyInstances(greens.current, greenBuoys.map((b) => bob(b, 2.15)));
    const on = (k: number) => (reduced || Math.sin(t * 2 + k) > 0.3 ? 7 : 0.5);
    res.redLamp.color.copy(red).multiplyScalar(on(0));
    res.greenLamp.color.copy(green).multiplyScalar(on(Math.PI));
  });

  return (
    <group>
      <instancedMesh ref={islet} args={[res.islets, res.rockMat, 1]} castShadow receiveShadow />
      <instancedMesh ref={trunk} args={[res.trunk, res.trunkMat, layout.palms.length]} castShadow />
      <instancedMesh ref={fronds} args={[res.fronds, res.leafMat, layout.palms.length]} castShadow />
      <instancedMesh ref={rocks} args={[res.rock, res.rockMat, layout.rocks.length]} castShadow receiveShadow />
      <instancedMesh ref={hills} args={[res.hill, res.hillMat, layout.hills.length]} />
      <instancedMesh ref={buoys} args={[res.buoy, res.buoyMat, BUOYS.length]} castShadow frustumCulled={false} />
      <instancedMesh ref={tops} args={[res.buoyTop, res.buoyMat, BUOYS.length]} frustumCulled={false} />
      <instancedMesh ref={reds} args={[res.lamp, res.redLamp, redBuoys.length]} frustumCulled={false} />
      <instancedMesh ref={greens} args={[res.lamp, res.greenLamp, greenBuoys.length]} frustumCulled={false} />
    </group>
  );
}
