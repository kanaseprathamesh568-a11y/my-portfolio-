import { Vector3 } from "three";
import type { ZoneId } from "../data/portfolio";

// Moonwake Bay: a moonlit bay with glowing plankton (sRGB hex; three.js converts to linear).
export const PALETTE = {
  zenith: "#040a1e",
  mid: "#0c1c44",
  horizon: "#1d3768",
  halo: "#8fa8ff",
  moon: "#eef2ff",
  nebula: "#2b3f93",
  cloudDark: "#0a1430",
  cloudLit: "#5d76b8",
  fog: "#0a1832",
  deep: "#02101a",
  seaSky: "#1a3460",
  glint: "#dfe8ff",
  glow: "#3be6ff",
  warm: "#ffb35c",
  lantern: "#ffcf7a",
  wood: "#6b4a35",
  woodDark: "#3f2c22",
  walls: "#d9cbb3",
  roof: "#2f3d52",
  hull: "#262b34",
  stripe: "#ff7a2f",
  deck: "#3a3f48",
  steel: "#5b6474",
  rock: "#2b3340",
  palm: "#1d4a3c",
  trunk: "#4a3628",
  hills: "#0b1630",
  turbine: "#e8edf5",
  spar: "#f2c230",
  red: "#ff4757",
  green: "#2ed573",
  boat: "#e9ecf2",
  boatTrim: "#ff6b4a",
  boatBottom: "#1b2433",
  moonLight: "#a9bfff",
  hemiSky: "#3a5a9a",
  hemiGround: "#05070f",
};

export const MOON_DIR = new Vector3(0.38, 0.36, -0.85).normalize();
export const BAY_R = 165;

export interface Circle {
  x: number;
  z: number;
  r: number;
}

export const HARBOR = { x: 0, z: 0, deckY: 1.8, jettyX: 4, jettyY: 1.2 };
export const BARGE = { x: 62, z: -38, len: 34, width: 12, deckY: 1.4 };
export const ARCH_PILLARS: [Circle, Circle] = [
  { x: -70, z: -42, r: 4.2 },
  { x: -50, z: -58, r: 4.2 },
];
export const ARCH_MID = { x: -60, z: -50 };
export const TURBINE = { x: 8, z: -112, spar: 3.2 };

export const ISLETS: Circle[] = [
  { x: -32, z: 14, r: 9 },
  { x: 36, z: 16, r: 7 },
  { x: -28, z: -98, r: 10 },
  { x: 58, z: -96, r: 8 },
  { x: 98, z: 2, r: 10 },
  { x: -98, z: -8, r: 11 },
  { x: -12, z: -62, r: 5 },
  { x: 32, z: -64, r: 4.5 },
];

export const BUOYS: { x: number; z: number; red: boolean }[] = [
  { x: 1, z: -22, red: true },
  { x: 17, z: -22, red: false },
  { x: 0, z: -58, red: true },
  { x: 18, z: -58, red: false },
  { x: 38, z: -6, red: true },
  { x: 30, z: -16, red: false },
  { x: -30, z: -22, red: true },
  { x: -22, z: -32, red: false },
];

// Where the boat bumps into things.
export const COLLIDERS: Circle[] = [
  { x: HARBOR.x, z: HARBOR.z, r: 8.6 },
  { x: HARBOR.jettyX, z: 9, r: 1.8 },
  { x: HARBOR.jettyX, z: 14, r: 1.8 },
  { x: HARBOR.jettyX, z: 19, r: 1.8 },
  { x: BARGE.x - 12, z: BARGE.z, r: 6.5 },
  { x: BARGE.x, z: BARGE.z, r: 6.5 },
  { x: BARGE.x + 12, z: BARGE.z, r: 6.5 },
  ...ARCH_PILLARS,
  { x: TURBINE.x, z: TURBINE.z, r: 5.6 },
  ...ISLETS,
  ...BUOYS.map((b) => ({ x: b.x, z: b.z, r: 1 })),
];

// Water lines that glow softly.
export const SHORES: Circle[] = [...ISLETS, ...ARCH_PILLARS, { x: TURBINE.x, z: TURBINE.z, r: TURBINE.spar }];

export interface Zone extends Circle {
  dock: { x: number; z: number };
  tag: [number, number, number];
  // What the camera frames once the boat has docked.
  focus: [number, number, number];
}

export const ZONES: Record<ZoneId, Zone> = {
  home: { x: 6, z: 20, r: 24, dock: { x: 12, z: 24 }, tag: [0, 10, 0], focus: [0, 2.5, 0] },
  projects: { x: 62, z: -22, r: 24, dock: { x: 62, z: -23 }, tag: [62, 10.5, -38], focus: [62, 4, -38] },
  skills: { x: -58, z: -46, r: 24, dock: { x: -51, z: -39 }, tag: [-60, 19, -50], focus: [-60, 6, -50] },
  journey: { x: 8, z: -96, r: 24, dock: { x: 8, z: -97 }, tag: [8, 14, -106], focus: [8, 12, -112] },
};
