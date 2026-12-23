import { Html } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  BufferAttribute,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DodecahedronGeometry,
  DoubleSide,
  MathUtils,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
  type Group,
  type InstancedMesh,
  type Matrix4,
} from "three";
import { skills, type Skill } from "../data/portfolio";
import { applyInstances, placeMatrix } from "./geometry";
import { ARCH_MID, ARCH_PILLARS, PALETTE } from "./layout";
import { createEnergyMaterial, uTime, useDispose } from "./materials";
import { fbm, mulberry32 } from "./noise";

// A natural rock arch you can sail under, built as a lumpy tube.
function archGeometry() {
  const [a, b] = ARCH_PILLARS;
  const curve = new CatmullRomCurve3([
    new Vector3(a.x, -4, a.z),
    new Vector3(a.x + 1.2, 8, a.z - 1),
    new Vector3(ARCH_MID.x, 15, ARCH_MID.z),
    new Vector3(b.x - 1.2, 8, b.z + 1),
    new Vector3(b.x, -4, b.z),
  ]);
  const g = new TubeGeometry(curve, 90, 3.4, 12, false);
  const pos = g.attributes.position as BufferAttribute, nrm = g.attributes.normal as BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const k = (fbm(x * 0.35 + 9, (y + z) * 0.35) - 0.45) * 2;
    pos.setXYZ(i, x + nrm.getX(i) * k, y + nrm.getY(i) * k, z + nrm.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
}

const ORBIT_R = 6.5;

interface JellyProps {
  name: Skill;
  color: string;
  index: number;
  active: boolean;
  showLabel: boolean;
  bell: BufferGeometry;
  core: BufferGeometry;
  rim: BufferGeometry;
  tentacle: BufferGeometry;
  reduced: boolean;
  onSelect(s: Skill): void;
}

// A glowing jellyfish lantern for one skill.
function Jelly({ name, color, index, active, showLabel, bell, core, rim, tentacle, reduced, onSelect }: JellyProps) {
  const g = useRef<Group>(null!);
  const legs = useRef<Group>(null!);
  const [hover, setHover] = useState(false);
  const mat = useMemo(() => createEnergyMaterial(color, index * 2.1, DoubleSide), [color, index]);
  useDispose(mat);

  useFrame((_, dt) => {
    const t = uTime.value;
    const a = index * ((Math.PI * 2) / 3) + t * 0.18;
    g.current.position.set(ARCH_MID.x + Math.cos(a) * ORBIT_R, 6.5 + Math.sin(t * 1.1 + index * 2) * 0.6, ARCH_MID.z + Math.sin(a) * ORBIT_R);
    const pulse = reduced ? 1 : 1 + Math.sin(t * 2.2 + index) * 0.06;
    const s = MathUtils.damp(g.current.scale.x, (active ? 1.35 : hover ? 1.15 : 1) * pulse, 6, dt);
    g.current.scale.set(s, s * (2 - pulse), s);
    legs.current.rotation.z = Math.sin(t * 1.6 + index) * 0.15;
    legs.current.rotation.x = Math.cos(t * 1.3 + index) * 0.12;
    mat.uniforms.uBoost.value = MathUtils.damp(mat.uniforms.uBoost.value, active ? 2.4 : hover ? 1.8 : 1.15, 5, dt);
  });

  return (
    <group
      ref={g}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHover(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHover(false);
        document.body.style.cursor = "";
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (e.delta > 6) return;
        e.stopPropagation();
        onSelect(name);
      }}
    >
      <mesh geometry={bell} material={mat} scale={[1, 0.8, 1]} />
      <mesh geometry={core} material={mat} position-y={0.25} />
      <mesh geometry={rim} material={mat} rotation-x={Math.PI / 2} />
      <group ref={legs}>
        {Array.from({ length: 6 }, (_, k) => {
          const a = (k / 6) * Math.PI * 2;
          return <mesh key={k} geometry={tentacle} material={mat} position={[Math.cos(a) * 0.75, -1.3, Math.sin(a) * 0.75]} />;
        })}
      </group>
      <Html position={[0, -3.2, 0]} center zIndexRange={[20, 0]} className={`tag${showLabel || hover ? " show" : ""}`}>
        <span style={{ background: color }} aria-hidden="true" />
        {name}
      </Html>
    </group>
  );
}

export function ReefArch({ skill, showLabels, reduced, onSelect }: { skill: Skill | null; showLabels: boolean; reduced: boolean; onSelect(s: Skill): void }) {
  const res = useMemo(
    () => ({
      arch: archGeometry(),
      rock: new DodecahedronGeometry(1, 0),
      rockMat: new MeshStandardMaterial({ color: PALETTE.rock, roughness: 1, flatShading: true }),
      anemone: new SphereGeometry(0.3, 10, 8),
      anemoneMat: new MeshStandardMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 2.6 }),
      bell: new SphereGeometry(1.2, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
      core: new SphereGeometry(0.42, 16, 12),
      rim: new TorusGeometry(1.18, 0.05, 6, 40),
      tentacle: new CylinderGeometry(0.035, 0.01, 2.6, 5),
    }),
    [],
  );
  useDispose(...Object.values(res));

  const layout = useMemo(() => {
    const rng = mulberry32(21);
    const rocks: Matrix4[] = [], glows: Matrix4[] = [], tints: Color[] = [];
    const cyan = new Color(PALETTE.glow), pink = new Color("#ff5fc8");
    for (const p of ARCH_PILLARS) {
      for (let i = 0; i < 7; i++) {
        const a = rng() * Math.PI * 2, d = p.r + rng() * 2.5, s = 0.8 + rng() * 1.6;
        rocks.push(placeMatrix(p.x + Math.cos(a) * d, -0.4, p.z + Math.sin(a) * d, s, s * 0.7, s, a));
      }
      for (let i = 0; i < 16; i++) {
        const a = rng() * Math.PI * 2, d = p.r + 0.6 + rng() * 2;
        glows.push(placeMatrix(p.x + Math.cos(a) * d, 0.15 + rng() * 0.4, p.z + Math.sin(a) * d, 0.6 + rng()));
        tints.push((rng() < 0.6 ? cyan : pink).clone());
      }
    }
    return { rocks, glows, tints };
  }, []);
  const rockRef = useRef<InstancedMesh>(null!);
  const glowRef = useRef<InstancedMesh>(null!);
  useLayoutEffect(() => {
    applyInstances(rockRef.current, layout.rocks);
    applyInstances(glowRef.current, layout.glows, layout.tints);
  }, [layout]);

  return (
    <group>
      <mesh geometry={res.arch} material={res.rockMat} castShadow receiveShadow />
      <instancedMesh ref={rockRef} args={[res.rock, res.rockMat, layout.rocks.length]} castShadow receiveShadow />
      <instancedMesh ref={glowRef} args={[res.anemone, res.anemoneMat, layout.glows.length]} />
      <pointLight color={PALETTE.glow} intensity={40} distance={28} decay={2} position={[ARCH_MID.x, 6, ARCH_MID.z]} />
      {skills.map((s, i) => (
        <Jelly
          key={s.name}
          name={s.name}
          color={s.color}
          index={i}
          active={skill === s.name}
          showLabel={showLabels}
          bell={res.bell}
          core={res.core}
          rim={res.rim}
          tentacle={res.tentacle}
          reduced={reduced}
          onSelect={onSelect}
        />
      ))}
    </group>
  );
}
