import { Html } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Color,
  CylinderGeometry,
  MathUtils,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  type BufferGeometry,
  type Group,
} from "three";
import { projects, type Project, type Skill } from "../data/portfolio";
import { box, containerGeometry } from "./geometry";
import { BARGE, PALETTE } from "./layout";
import { createEnergyMaterial, uTime, useDispose } from "./materials";
import { waveHeight } from "./sim";

const C_H = 2.6;
// Bottom row: my own projects. Top row: team builds.
const SLOTS: [number, number][] = [
  [-10.5, BARGE.deckY + C_H / 2],
  [-3.5, BARGE.deckY + C_H / 2],
  [3.5, BARGE.deckY + C_H / 2],
  [10.5, BARGE.deckY + C_H / 2],
  [-7, BARGE.deckY + C_H * 1.5 + 0.02],
  [0, BARGE.deckY + C_H * 1.5 + 0.02],
  [7, BARGE.deckY + C_H * 1.5 + 0.02],
];

interface ContainerProps {
  project: Project;
  index: number;
  geo: BufferGeometry;
  strip: BufferGeometry;
  selected: boolean;
  lit: boolean;
  dim: boolean;
  showLabel: boolean;
  onSelect(id: string): void;
}

function Container({ project, index, geo, strip, selected, lit, dim, showLabel, onSelect }: ContainerProps) {
  const g = useRef<Group>(null!);
  const [hover, setHover] = useState(false);
  const [x, y] = SLOTS[index];
  const mats = useMemo(
    () => ({
      body: new MeshStandardMaterial({ color: new Color(project.color).multiplyScalar(0.55), roughness: 0.6, metalness: 0.35 }),
      glow: createEnergyMaterial(project.color, index * 1.3),
    }),
    [project.color, index],
  );
  useDispose(mats.body, mats.glow);
  useEffect(() => () => void (document.body.style.cursor = ""), []);

  useFrame((_, dt) => {
    g.current.position.y = MathUtils.damp(g.current.position.y, y + (selected ? 0.35 : hover ? 0.2 : 0), 6, dt);
    const boost = dim ? 0.25 : selected || hover ? 2.4 : lit ? 2.1 : 1;
    mats.glow.uniforms.uBoost.value = MathUtils.damp(mats.glow.uniforms.uBoost.value, boost, 5, dt);
  });

  return (
    <group
      ref={g}
      position={[x, y, 0]}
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
        onSelect(project.id);
      }}
    >
      <mesh geometry={geo} material={mats.body} castShadow receiveShadow />
      <mesh geometry={strip} material={mats.glow} position={[0, 0.95, 1.26]} />
      <mesh geometry={strip} material={mats.glow} position={[0, -0.95, 1.26]} />
      <Html position={[0, 1.75, 1.2]} center zIndexRange={[20, 0]} className={`tag${showLabel || hover ? " show" : ""}`}>
        <span style={{ background: project.color }} aria-hidden="true" />
        {project.name}
      </Html>
    </group>
  );
}

interface BargeProps {
  selected: string | null;
  skill: Skill | null;
  showLabels: boolean;
  onSelect(id: string): void;
}

// Flat cargo barge riding the swell; each shipping container is one project.
export function CargoBarge({ selected, skill, showLabels, onSelect }: BargeProps) {
  const root = useRef<Group>(null!);
  const res = useMemo(
    () => ({
      hull: box(BARGE.len, 3, BARGE.width, 0, -0.1, 0),
      stripe: box(BARGE.len + 0.1, 0.3, BARGE.width + 0.1, 0, 0.9, 0),
      container: containerGeometry(6, C_H, 2.4),
      strip: new PlaneGeometry(5.4, 0.22),
      post: box(0.6, 12, 0.6, 15, BARGE.deckY + 6, -4),
      boom: box(14, 0.45, 0.45, 9, BARGE.deckY + 11.5, -4),
      pole: new CylinderGeometry(0.08, 0.1, 6, 6).translate(0, BARGE.deckY + 3, 0),
      head: new SphereGeometry(0.35, 12, 8),
      hullMat: new MeshStandardMaterial({ color: PALETTE.hull, roughness: 0.7, metalness: 0.3 }),
      stripeMat: new MeshStandardMaterial({ color: PALETTE.stripe, roughness: 0.6 }),
      steel: new MeshStandardMaterial({ color: PALETTE.steel, roughness: 0.5, metalness: 0.5 }),
      lamp: new MeshStandardMaterial({ color: PALETTE.lantern, emissive: PALETTE.lantern, emissiveIntensity: 6 }),
    }),
    [],
  );
  useDispose(...Object.values(res));

  useFrame(() => {
    const t = uTime.value;
    const r = root.current;
    r.position.y = waveHeight(BARGE.x, BARGE.z, t) * 0.5;
    r.rotation.x = (waveHeight(BARGE.x, BARGE.z + 5, t) - waveHeight(BARGE.x, BARGE.z - 5, t)) * 0.04;
    r.rotation.z = (waveHeight(BARGE.x - 15, BARGE.z, t) - waveHeight(BARGE.x + 15, BARGE.z, t)) * 0.02;
  });

  return (
    <group ref={root} position={[BARGE.x, 0, BARGE.z]}>
      <mesh geometry={res.hull} material={res.hullMat} castShadow receiveShadow />
      <mesh geometry={res.stripe} material={res.stripeMat} />
      <mesh geometry={res.post} material={res.steel} castShadow />
      <mesh geometry={res.boom} material={res.steel} castShadow />
      {[
        [-16, 5.4],
        [16, 5.4],
      ].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh geometry={res.pole} material={res.steel} />
          <mesh geometry={res.head} material={res.lamp} position-y={BARGE.deckY + 6.1} />
        </group>
      ))}
      <pointLight color={PALETTE.lantern} intensity={110} distance={45} decay={2} position={[0, 10, 6]} />
      {projects.map((p, i) => (
        <Container
          key={p.id}
          project={p}
          index={i}
          geo={res.container}
          strip={res.strip}
          selected={selected === p.id}
          lit={!!skill && p.skills.includes(skill)}
          dim={!!skill && !p.skills.includes(skill)}
          showLabel={showLabels && !selected}
          onSelect={onSelect}
        />
      ))}
    </group>
  );
}
