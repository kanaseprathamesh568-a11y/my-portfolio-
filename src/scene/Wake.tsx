import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { BufferAttribute, BufferGeometry } from "three";
import { PALETTE } from "./layout";
import { createSparkMaterial, useDispose } from "./materials";
import { sim, waveHeight } from "./sim";
import { uTime } from "./materials";

const N = 280;

// Glowing spray thrown up from the stern; more of it the faster you go.
export function Wake() {
  const { geo, mat, vel } = useMemo(() => {
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(new Float32Array(N * 3).fill(-999), 3));
    geo.setAttribute("aLife", new BufferAttribute(new Float32Array(N), 1));
    return { geo, mat: createSparkMaterial(PALETTE.glow, 0.11), vel: new Float32Array(N * 3) };
  }, []);
  useDispose(geo, mat);
  const state = useMemo(() => ({ next: 0, carry: 0 }), []);

  useFrame(({ gl, size }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    mat.uniforms.uScale.value = gl.getPixelRatio() * size.height * 1.2;
    const pos = geo.attributes.position as BufferAttribute;
    const life = geo.attributes.aLife as BufferAttribute;
    const fx = Math.sin(sim.heading), fz = Math.cos(sim.heading);
    const speed = Math.abs(sim.speed);

    state.carry += speed * dt * 7;
    while (state.carry >= 1) {
      state.carry -= 1;
      const i = state.next;
      state.next = (state.next + 1) % N;
      const side = Math.random() < 0.5 ? -1 : 1;
      pos.setXYZ(i, sim.x - fx * 2.5 + -fz * side * 0.6, sim.y + 0.2, sim.z - fz * 2.5 + fx * side * 0.6);
      const spread = 0.8 + Math.random() * 1.6;
      vel[i * 3] = -fx * speed * 0.15 + -fz * side * spread;
      vel[i * 3 + 1] = 1 + Math.random() * 2.2;
      vel[i * 3 + 2] = -fz * speed * 0.15 + fx * side * spread;
      life.setX(i, 1);
    }
    for (let i = 0; i < N; i++) {
      const l = life.getX(i);
      if (l <= 0) continue;
      vel[i * 3 + 1] -= 7 * dt;
      const x = pos.getX(i) + vel[i * 3] * dt, z = pos.getZ(i) + vel[i * 3 + 2] * dt;
      const y = Math.max(pos.getY(i) + vel[i * 3 + 1] * dt, waveHeight(x, z, uTime.value) + 0.05);
      pos.setXYZ(i, x, y, z);
      life.setX(i, l - dt * 0.9);
    }
    pos.needsUpdate = true;
    life.needsUpdate = true;
  });

  return <points geometry={geo} material={mat} frustumCulled={false} />;
}
