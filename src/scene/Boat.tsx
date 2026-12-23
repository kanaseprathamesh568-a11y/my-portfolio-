import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import {
  CylinderGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  SphereGeometry,
  type Group,
  type SpotLight,
} from "three";
import type { ZoneId } from "../data/portfolio";
import { box, coneBeamGeometry, hullGeometry } from "./geometry";
import { PALETTE } from "./layout";
import { createBeamMaterial, uTime, useDispose } from "./materials";
import { sim, stepBoat } from "./sim";

const hdr = (hex: string, k: number) => new MeshBasicMaterial({ color: hex }).color.multiplyScalar(k);

export function Boat({ onZone }: { onZone(z: ZoneId): void }) {
  const group = useRef<Group>(null!);
  const spot = useRef<SpotLight>(null!);
  const res = useMemo(
    () => ({
      hull: hullGeometry(),
      hullMat: new MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.1, flatShading: true }),
      console: box(0.95, 0.7, 0.8, 0, 0.75, 0.3),
      seat: box(1.1, 0.3, 0.7, 0, 0.6, -0.9),
      motor: box(0.45, 0.95, 0.55, 0, 0.55, -2.75),
      dark: new MeshStandardMaterial({ color: "#1a1f29", roughness: 0.5, metalness: 0.4 }),
      cream: new MeshStandardMaterial({ color: PALETTE.walls, roughness: 0.7 }),
      glass: new PlaneGeometry(1.0, 0.5),
      glassMat: new MeshStandardMaterial({ color: "#9fd8ff", emissive: "#2a6d8f", emissiveIntensity: 0.6, transparent: true, opacity: 0.55, roughness: 0.1 }),
      mast: new CylinderGeometry(0.03, 0.03, 1.1, 6).translate(0, 0.55, 0),
      bulb: new SphereGeometry(0.09, 10, 8),
      red: new MeshBasicMaterial({ color: hdr(PALETTE.red, 5) }),
      green: new MeshBasicMaterial({ color: hdr(PALETTE.green, 5) }),
      white: new MeshBasicMaterial({ color: hdr("#ffffff", 5) }),
      beam: coneBeamGeometry(22, 5),
      beamMat: createBeamMaterial("#fff1d6", 0.16),
      target: new Object3D(),
    }),
    [],
  );
  useDispose(res.hull, res.hullMat, res.console, res.seat, res.motor, res.dark, res.cream, res.glass, res.glassMat, res.mast, res.bulb, res.red, res.green, res.white, res.beam, res.beamMat);

  useLayoutEffect(() => {
    res.target.position.set(0, -1.2, 14);
    spot.current.target = res.target;
  }, [res.target]);

  useFrame((_, dt) => {
    const entered = stepBoat(dt, uTime.value);
    if (entered) onZone(entered);
    const g = group.current;
    g.position.set(sim.x, sim.y + 0.12, sim.z);
    g.rotation.set(sim.pitch, sim.heading, sim.roll, "YXZ");
  });

  return (
    <group ref={group}>
      <mesh geometry={res.hull} material={res.hullMat} castShadow receiveShadow />
      <mesh geometry={res.console} material={res.cream} castShadow />
      <mesh geometry={res.glass} material={res.glassMat} position={[0, 1.3, 0.62]} rotation-x={-0.45} />
      <mesh geometry={res.seat} material={res.dark} castShadow />
      <mesh geometry={res.motor} material={res.dark} castShadow />
      <mesh geometry={res.mast} material={res.dark} position={[0, 0.5, -2.2]} />
      <mesh geometry={res.bulb} material={res.white} position={[0, 1.65, -2.2]} />
      <mesh geometry={res.bulb} material={res.red} position={[0.62, 0.62, 1.9]} />
      <mesh geometry={res.bulb} material={res.green} position={[-0.62, 0.62, 1.9]} />
      <mesh geometry={res.beam} material={res.beamMat} position={[0, 0.85, 2.35]} rotation-x={0.06} />
      <primitive object={res.target} />
      <spotLight ref={spot} color="#fff1d6" intensity={70} distance={50} angle={0.45} penumbra={0.5} decay={1.5} position={[0, 0.9, 2.3]} />
    </group>
  );
}
