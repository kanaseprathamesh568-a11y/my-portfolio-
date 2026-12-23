import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { DirectionalLight } from "three";
import { zones, type Skill, type ZoneId } from "../data/portfolio";
import { Boat } from "./Boat";
import { CargoBarge } from "./CargoBarge";
import { ChaseCamera } from "./ChaseCamera";
import { Effects } from "./Effects";
import { HarborHouse } from "./HarborHouse";
import { MOON_DIR, PALETTE } from "./layout";
import { uTime } from "./materials";
import { PlaceTag } from "./PlaceTag";
import { ReefArch } from "./ReefArch";
import { Scenery } from "./Scenery";
import { sim } from "./sim";
import { Sky } from "./Sky";
import { Wake } from "./Wake";
import { Water } from "./Water";
import { WindTurbine } from "./WindTurbine";

export interface WorldProps {
  zone: ZoneId;
  selected: string | null;
  skill: Skill | null;
  reduced: boolean;
  onZone(z: ZoneId): void;
  onSail(z: ZoneId): void;
  onSelectProject(id: string): void;
  onSelectSkill(s: Skill): void;
}

export function World(p: WorldProps) {
  const moon = useRef<DirectionalLight>(null!);
  useFrame((_, dt) => {
    if (!p.reduced) uTime.value += Math.min(dt, 0.1);
    // Keep the moon's shadow box centred on the boat.
    const l = moon.current;
    l.position.set(sim.x + MOON_DIR.x * 80, MOON_DIR.y * 80, sim.z + MOON_DIR.z * 80);
    l.target.position.set(sim.x, 0, sim.z);
    l.target.updateMatrixWorld();
  });

  return (
    <>
      <color attach="background" args={[PALETTE.fog]} />
      <fog attach="fog" args={[PALETTE.fog, 70, 330]} />
      <hemisphereLight args={[PALETTE.hemiSky, PALETTE.hemiGround, 0.55]} />
      <directionalLight
        ref={moon}
        color={PALETTE.moonLight}
        intensity={1.3}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.05}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={45}
        shadow-camera-bottom={-45}
        shadow-camera-near={10}
        shadow-camera-far={180}
      />
      <Sky />
      <Water />
      <Scenery reduced={p.reduced} />
      <HarborHouse reduced={p.reduced} />
      <CargoBarge selected={p.selected} skill={p.skill} showLabels={p.zone === "projects"} onSelect={p.onSelectProject} />
      <ReefArch skill={p.skill} showLabels={p.zone === "skills"} reduced={p.reduced} onSelect={p.onSelectSkill} />
      <WindTurbine reduced={p.reduced} />
      {zones.map((z) => (
        <PlaceTag key={z.id} id={z.id} current={p.zone} onSail={p.onSail} />
      ))}
      <Boat onZone={p.onZone} />
      {!p.reduced && <Wake />}
      <ChaseCamera reduced={p.reduced} />
      <Effects />
    </>
  );
}
