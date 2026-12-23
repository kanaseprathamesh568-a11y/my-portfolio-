import { MathUtils, Vector4 } from "three";
import type { ZoneId } from "../data/portfolio";
import { BAY_R, COLLIDERS, ZONES } from "./layout";

// Boat simulation shared by the 3D scene and the HUD (mutable on purpose: it updates every frame).

const { clamp, damp } = MathUtils;
const MAX_FWD = 20, MAX_REV = 6, ACC = 11, DRAG = 0.5, TURN = 1.4;
export const BOAT_R = 2.2;
export const START = { x: 12, z: 30, heading: Math.PI };

export const sim = {
  x: START.x,
  z: START.z,
  y: 0,
  heading: START.heading,
  speed: 0,
  yawVel: 0,
  pitch: 0,
  roll: 0,
  bump: 0,
  time: 0,
  driven: false,
  auto: null as ZoneId | null,
  zone: "home" as ZoneId,
};

export const input = { keys: new Set<string>(), joyX: 0, joyY: 0 };

// Recent stern positions for the glowing wake: x, z, time, strength.
export const TRAIL_N = 64;
export const trail = Array.from({ length: TRAIL_N }, () => new Vector4(0, 0, -100, 0));
let head = 0, trailClock = 0;

// Same swell as the water shader, so the boat rides the visible waves.
export function waveHeight(x: number, z: number, t: number) {
  return 0.18 * Math.sin(0.18 * x + 1.1 * t) + 0.14 * Math.sin(0.23 * z - 0.9 * t) + 0.07 * Math.sin(0.31 * (x + z) + 1.7 * t);
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const axis = (pos: string[], neg: string[]) =>
  (pos.some((k) => input.keys.has(k)) ? 1 : 0) - (neg.some((k) => input.keys.has(k)) ? 1 : 0);

function controls() {
  const throttle = axis(["w", "arrowup"], ["s", "arrowdown"]) || input.joyY;
  const steer = axis(["d", "arrowright"], ["a", "arrowleft"]) || input.joyX;
  return { throttle, steer, manual: Math.abs(throttle) > 0.08 || Math.abs(steer) > 0.08 };
}

// Steer toward the stop's dock point. Nearby obstacles push the course outwards and along their edge,
// so the boat slides around them instead of bouncing between "aim" and "avoid".
const AVOID = 10;
function autopilot(target: ZoneId) {
  const { dock } = ZONES[target];
  const dx = dock.x - sim.x, dz = dock.z - sim.z, dist = Math.hypot(dx, dz);
  if (dist < 5) {
    sim.auto = null;
    return { throttle: 0, steer: 0 };
  }
  const fx = Math.sin(sim.heading), fz = Math.cos(sim.heading);
  let vx = dx / dist, vz = dz / dist;
  const aimX = vx, aimZ = vz;
  for (const c of COLLIDERS) {
    const ox = sim.x - c.x, oz = sim.z - c.z, centre = Math.hypot(ox, oz);
    const gap = centre - c.r - BOAT_R;
    if (gap > AVOID || centre === 0 || centre > dist + c.r + AVOID) continue;
    const nx = ox / centre, nz = oz / centre;
    if (-(nx * aimX + nz * aimZ) < -0.2) continue; // obstacle is behind us relative to the target
    const w = (AVOID - Math.max(gap, 0)) / AVOID;
    let tx = -nz, tz = nx;
    const along = tx * aimX + tz * aimZ;
    if (along < 0 || (Math.abs(along) < 0.15 && tx * fx + tz * fz < 0)) {
      tx = -tx;
      tz = -tz;
    }
    vx += nx * w * 1.2 + tx * w * 1.6;
    vz += nz * w * 1.2 + tz * w * 1.6;
  }
  const desired = Math.atan2(vx, vz);
  const diff = wrap(desired - sim.heading);
  let throttle = clamp(dist / 30, 0.3, 1) * (Math.abs(diff) > 1.3 ? 0.35 : 1);
  if (dist < 14 && sim.speed > dist * 0.8) throttle = -0.6;
  return { throttle, steer: clamp(-diff * 2, -1, 1) };
}

export function zoneAt(x: number, z: number): ZoneId | null {
  let best: ZoneId | null = null, bestD = Infinity;
  for (const id of Object.keys(ZONES) as ZoneId[]) {
    const zn = ZONES[id], d = Math.hypot(x - zn.x, z - zn.z);
    if (d < zn.r && d < bestD) {
      best = id;
      bestD = d;
    }
  }
  return best;
}

// Advance the boat one frame. Returns the new stop when the boat enters one.
export function stepBoat(rawDt: number, waveT: number): ZoneId | null {
  const dt = Math.min(rawDt, 0.05);
  sim.time += dt;
  const c = controls();
  if (c.manual) {
    sim.auto = null;
    sim.driven = true;
  }
  const { throttle, steer } = sim.auto ? autopilot(sim.auto) : c;

  sim.speed += throttle * (throttle >= 0 ? ACC : ACC * 0.7) * dt;
  sim.speed -= sim.speed * DRAG * dt;
  if (Math.abs(throttle) < 0.05) sim.speed = damp(sim.speed, 0, 0.6, dt);
  sim.speed = clamp(sim.speed, -MAX_REV, MAX_FWD);

  const grip = clamp(Math.abs(sim.speed) / 5, 0, 1) * (sim.speed >= 0 ? 1 : -1);
  sim.yawVel = damp(sim.yawVel, -steer * TURN * grip, 5, dt);
  sim.heading = wrap(sim.heading + sim.yawVel * dt);
  const fx = Math.sin(sim.heading), fz = Math.cos(sim.heading);
  sim.x += fx * sim.speed * dt;
  sim.z += fz * sim.speed * dt;

  sim.bump = Math.max(0, sim.bump - dt * 2);
  for (const col of COLLIDERS) {
    const dx = sim.x - col.x, dz = sim.z - col.z, d = Math.hypot(dx, dz), min = col.r + BOAT_R;
    if (d >= min || d === 0) continue;
    const nx = dx / d, nz = dz / d;
    sim.x = col.x + nx * min;
    sim.z = col.z + nz * min;
    if ((fx * -nx + fz * -nz) * Math.sign(sim.speed) > 0.2) {
      sim.bump = Math.min(1, Math.abs(sim.speed) / 10);
      sim.speed *= 0.35;
    }
  }
  const R = Math.hypot(sim.x, sim.z);
  if (R > BAY_R) {
    sim.x *= BAY_R / R;
    sim.z *= BAY_R / R;
    sim.speed *= 0.6;
  }

  // Ride the swell: pitch from bow and stern heights, roll from the sides plus a lean into turns.
  const h = (ox: number, oz: number) => waveHeight(sim.x + ox, sim.z + oz, waveT);
  const rx = -fz, rz = fx;
  sim.y = h(0, 0);
  const pitch = -Math.atan2(h(fx * 2, fz * 2) - h(-fx * 2, -fz * 2), 4) - (sim.speed / MAX_FWD) * 0.09;
  const roll = Math.atan2(h(-rx * 1.2, -rz * 1.2) - h(rx * 1.2, rz * 1.2), 2.4) - sim.yawVel * Math.abs(sim.speed) * 0.012;
  sim.pitch = damp(sim.pitch, pitch, 5, dt);
  sim.roll = damp(sim.roll, roll, 5, dt);

  trailClock += dt;
  if (trailClock > 0.06 && Math.abs(sim.speed) > 1.2) {
    trailClock = 0;
    trail[head].set(sim.x - fx * 2.4, sim.z - fz * 2.4, sim.time, clamp(Math.abs(sim.speed) / 14, 0.2, 1));
    head = (head + 1) % TRAIL_N;
  }

  const z = zoneAt(sim.x, sim.z);
  if (z && z !== sim.zone) {
    sim.zone = z;
    return z;
  }
  return null;
}
