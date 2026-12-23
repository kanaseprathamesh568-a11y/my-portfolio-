import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import {
  Color,
  CylinderGeometry,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  Vector3,
  type InstancedMesh,
  type Matrix4,
} from "three";
import { applyInstances, box, placeMatrix, roofGeometry } from "./geometry";
import { HARBOR, PALETTE } from "./layout";
import { uTime, useDispose } from "./materials";
import { mulberry32 } from "./noise";
import { waveHeight } from "./sim";

const LANTERNS = 12;

// Stilt house on a wooden platform, with a jetty, string lights and paper lanterns floating nearby.
export function HarborHouse({ reduced }: { reduced: boolean }) {
  const res = useMemo(
    () => ({
      deck: box(14, 0.35, 10, 0, HARBOR.deckY, 0),
      walls: box(7, 3.2, 5.5, -2, HARBOR.deckY + 1.75, -1.2),
      roof: roofGeometry(6.6, 2.1, 8.2).translate(-2, HARBOR.deckY + 3.35, -1.2),
      door: box(1, 1.9, 0.1, 0.2, HARBOR.deckY + 1.1, 1.58),
      pane: new PlaneGeometry(0.9, 0.8),
      unit: box(1, 1, 1),
      pile: new CylinderGeometry(0.18, 0.22, 1, 8),
      bulb: new SphereGeometry(0.11, 8, 6),
      lantern: box(0.45, 0.55, 0.45),
      wood: new MeshStandardMaterial({ color: PALETTE.wood, roughness: 0.85 }),
      woodDark: new MeshStandardMaterial({ color: PALETTE.woodDark, roughness: 0.9 }),
      walls_: new MeshStandardMaterial({ color: PALETTE.walls, roughness: 0.8 }),
      roofMat: new MeshStandardMaterial({ color: PALETTE.roof, roughness: 0.6 }),
      window: new MeshStandardMaterial({ color: PALETTE.lantern, emissive: PALETTE.lantern, emissiveIntensity: 3.2 }),
      glow: new MeshStandardMaterial({ color: PALETTE.lantern, emissive: PALETTE.warm, emissiveIntensity: 5 }),
    }),
    [],
  );
  useDispose(...Object.values(res));

  const layout = useMemo(() => {
    const piles: Matrix4[] = [], planks: Matrix4[] = [], tones: Color[] = [], bulbs: Matrix4[] = [];
    const rng = mulberry32(9);
    const wood = new Color(PALETTE.wood);
    for (let x = -6.5; x <= 6.5; x += 3.25) for (let z = -4.5; z <= 4.5; z += 3) piles.push(placeMatrix(x, (HARBOR.deckY - 3) / 2, z, 1, HARBOR.deckY + 3, 1));
    for (let z = 5.4; z < 21; z += 0.38) {
      planks.push(placeMatrix(HARBOR.jettyX, HARBOR.jettyY, z, 2.2, 0.12, 0.3));
      tones.push(wood.clone().multiplyScalar(0.75 + rng() * 0.4));
    }
    for (let z = 6; z < 21; z += 2.5) for (const s of [-1, 1]) piles.push(placeMatrix(HARBOR.jettyX + s * 1.1, (HARBOR.jettyY - 3) / 2, z, 0.8, HARBOR.jettyY + 3, 0.8));
    // String lights sagging from the house corner to the end of the jetty.
    const a = new Vector3(1.5, HARBOR.deckY + 3.4, 1.6), b = new Vector3(HARBOR.jettyX, HARBOR.jettyY + 2.4, 20.5);
    for (let i = 0; i <= 18; i++) {
      const t = i / 18, p = a.clone().lerp(b, t);
      p.y -= Math.sin(t * Math.PI) * 1.4;
      bulbs.push(placeMatrix(p.x, p.y, p.z));
    }
    const poles = [placeMatrix(HARBOR.jettyX + 1.1, HARBOR.jettyY + 1.2, 20.5, 0.6, 2.4, 0.6)];
    const lanterns = Array.from({ length: LANTERNS }, () => ({ cx: 10 + rng() * 14, cz: 6 + rng() * 22, r: 1 + rng() * 3, s: 0.1 + rng() * 0.25, p: rng() * 6 }));
    return { piles, planks, tones, bulbs, poles, lanterns };
  }, []);

  const pileRef = useRef<InstancedMesh>(null!);
  const plankRef = useRef<InstancedMesh>(null!);
  const bulbRef = useRef<InstancedMesh>(null!);
  const poleRef = useRef<InstancedMesh>(null!);
  const lanternRef = useRef<InstancedMesh>(null!);
  useLayoutEffect(() => {
    applyInstances(pileRef.current, layout.piles);
    applyInstances(plankRef.current, layout.planks, layout.tones);
    applyInstances(bulbRef.current, layout.bulbs);
    applyInstances(poleRef.current, layout.poles);
  }, [layout]);

  // Paper lanterns drift in slow circles and ride the swell.
  const tmp = useMemo(() => ({ m: [] as Matrix4[] }), []);
  useFrame(() => {
    const t = uTime.value;
    tmp.m = layout.lanterns.map((l) => {
      const a = l.p + (reduced ? 0 : t * l.s);
      const x = l.cx + Math.cos(a) * l.r, z = l.cz + Math.sin(a) * l.r;
      return placeMatrix(x, waveHeight(x, z, t) + 0.22, z, 1, 1, 1, a);
    });
    applyInstances(lanternRef.current, tmp.m);
  });

  return (
    <group>
      <mesh geometry={res.deck} material={res.wood} castShadow receiveShadow />
      <mesh geometry={res.walls} material={res.walls_} castShadow receiveShadow />
      <mesh geometry={res.roof} material={res.roofMat} castShadow />
      <mesh geometry={res.door} material={res.woodDark} />
      {[-4.3, -2.6, 0.9].map((x, i) => (
        <mesh key={i} geometry={res.pane} material={res.window} position={[x === 0.9 ? x : x, HARBOR.deckY + 2, 1.56]} visible={x !== 0.9} />
      ))}
      <mesh geometry={res.pane} material={res.window} position={[1.52, HARBOR.deckY + 2, -1.2]} rotation-y={Math.PI / 2} />
      <instancedMesh ref={pileRef} args={[res.pile, res.woodDark, layout.piles.length]} castShadow />
      <instancedMesh ref={plankRef} args={[res.unit, res.wood, layout.planks.length]} castShadow receiveShadow />
      <instancedMesh ref={poleRef} args={[res.unit, res.woodDark, layout.poles.length]} castShadow />
      <instancedMesh ref={bulbRef} args={[res.bulb, res.glow, layout.bulbs.length]} />
      <instancedMesh ref={lanternRef} args={[res.lantern, res.glow, LANTERNS]} frustumCulled={false} />
      <pointLight color={PALETTE.warm} intensity={45} distance={26} decay={2} position={[1, HARBOR.deckY + 3.5, 4]} />
      <pointLight color={PALETTE.warm} intensity={25} distance={18} decay={2} position={[HARBOR.jettyX, 3, 16]} />
    </group>
  );
}
