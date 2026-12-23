import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  Color,
  ConeGeometry,
  CylinderGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  type Group,
  type Mesh,
} from "three";
import { box } from "./geometry";
import { PALETTE, TURBINE } from "./layout";
import { uTime, useDispose } from "./materials";

const HUB_Y = 39;
const RINGS = 3;

// Tapered turbine blade, root at the origin, pointing up.
function bladeGeometry() {
  const g = new BoxGeometry(1.4, 19, 0.28, 1, 8, 1).translate(0, 9.5, 0);
  const p = g.attributes.position as BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / 19;
    p.setX(i, p.getX(i) * (1 - t * 0.72) + t * 0.25);
  }
  g.computeVertexNormals();
  return g;
}

// Floating wind turbine: spar buoy, deck, tower, spinning rotor, blinking lights and radio rings.
export function WindTurbine({ reduced }: { reduced: boolean }) {
  const rotor = useRef<Group>(null!);
  const rings = useRef<Mesh[]>([]);
  const res = useMemo(
    () => ({
      spar: new CylinderGeometry(TURBINE.spar, TURBINE.spar, 9, 28).translate(0, -0.5, 0),
      band: new CylinderGeometry(TURBINE.spar + 0.05, TURBINE.spar + 0.05, 0.8, 28).translate(0, 1.6, 0),
      deck: new CylinderGeometry(5.5, 5.5, 0.5, 32).translate(0, 4.2, 0),
      rail: new TorusGeometry(5.3, 0.06, 6, 48),
      tower: new CylinderGeometry(0.9, 1.5, HUB_Y - 4.4, 20).translate(0, 4.4 + (HUB_Y - 4.4) / 2, 0),
      nacelle: box(2.4, 2.4, 6.5, 0, HUB_Y, -0.8),
      hub: new SphereGeometry(1.15, 18, 12),
      spinner: new ConeGeometry(1.1, 1.6, 18).rotateX(Math.PI / 2),
      blade: bladeGeometry(),
      lamp: new SphereGeometry(0.28, 10, 8),
      ring: new TorusGeometry(1, 0.04, 6, 96),
      white: new MeshStandardMaterial({ color: PALETTE.turbine, roughness: 0.45, metalness: 0.15 }),
      yellow: new MeshStandardMaterial({ color: PALETTE.spar, roughness: 0.6 }),
      dark: new MeshStandardMaterial({ color: "#1d232e", roughness: 0.6 }),
      steel: new MeshStandardMaterial({ color: PALETTE.steel, roughness: 0.5, metalness: 0.5 }),
      redLamp: new MeshBasicMaterial({ color: new Color(PALETTE.red) }),
      deckLamp: new MeshStandardMaterial({ color: PALETTE.lantern, emissive: PALETTE.lantern, emissiveIntensity: 5 }),
      ringMats: Array.from(
        { length: RINGS },
        () => new MeshBasicMaterial({ color: new Color(PALETTE.glow).multiplyScalar(2.2), transparent: true, depthWrite: false, blending: AdditiveBlending }),
      ),
    }),
    [],
  );
  useDispose(...Object.values(res).flat());

  const red = useMemo(() => new Color(PALETTE.red), []);
  useFrame((_, dt) => {
    const t = uTime.value;
    if (!reduced) rotor.current.rotation.z += dt * 0.55;
    res.redLamp.color.copy(red).multiplyScalar(reduced || Math.sin(t * 2.4) > 0.2 ? 8 : 0.4);
    rings.current.forEach((m, i) => {
      const ph = reduced ? (i + 0.5) / RINGS : (t * 0.28 + i / RINGS) % 1;
      m.scale.setScalar(1 + ph * 14);
      res.ringMats[i].opacity = Math.pow(1 - ph, 2) * 0.8;
    });
  });

  return (
    <group position={[TURBINE.x, 0, TURBINE.z]}>
      <mesh geometry={res.spar} material={res.yellow} castShadow receiveShadow />
      <mesh geometry={res.band} material={res.dark} />
      <mesh geometry={res.deck} material={res.steel} castShadow receiveShadow />
      <mesh geometry={res.rail} material={res.steel} position-y={5.3} rotation-x={Math.PI / 2} />
      <mesh geometry={res.tower} material={res.white} castShadow />
      <mesh geometry={res.nacelle} material={res.white} castShadow />
      <group ref={rotor} position={[0, HUB_Y, 2.7]}>
        <mesh geometry={res.hub} material={res.white} />
        <mesh geometry={res.spinner} material={res.white} position-z={0.9} />
        {[0, 1, 2].map((k) => (
          <mesh key={k} geometry={res.blade} material={res.white} rotation-z={(k * Math.PI * 2) / 3} castShadow />
        ))}
      </group>
      <mesh geometry={res.lamp} material={res.redLamp} position={[0, HUB_Y + 1.45, -2.5]} />
      <mesh geometry={res.lamp} material={res.redLamp} position={[1.25, HUB_Y * 0.55, 0]} />
      {[0, 1, 2, 3].map((k) => (
        <mesh key={k} geometry={res.lamp} material={res.deckLamp} position={[Math.cos(k * 1.57) * 5.2, 5.6, Math.sin(k * 1.57) * 5.2]} />
      ))}
      {res.ringMats.map((m, i) => (
        <mesh
          key={i}
          ref={(el) => {
            if (el) rings.current[i] = el;
          }}
          geometry={res.ring}
          material={m}
          position-y={HUB_Y + 1.6}
          rotation-x={Math.PI / 2}
        />
      ))}
    </group>
  );
}
