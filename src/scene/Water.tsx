import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { Color, PlaneGeometry, ShaderMaterial, Vector4 } from "three";
import { NOISE } from "./glsl";
import { MOON_DIR, PALETTE, SHORES } from "./layout";
import { uTime, useDispose } from "./materials";
import { TRAIL_N, sim, trail } from "./sim";

// Moonlit sea with glowing plankton: lights up along the boat's wake, at the bow and on every shoreline.
export function Water() {
  const geo = useMemo(() => new PlaneGeometry(1000, 1000, 1, 1).rotateX(-Math.PI / 2), []);
  const mat = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          uTime,
          uSimTime: { value: 0 },
          uMoon: { value: MOON_DIR },
          uDeep: { value: new Color(PALETTE.deep) },
          uSky: { value: new Color(PALETTE.seaSky) },
          uHorizon: { value: new Color(PALETTE.horizon) },
          uGlint: { value: new Color(PALETTE.glint) },
          uGlowCol: { value: new Color(PALETTE.glow) },
          uFog: { value: new Color(PALETTE.fog) },
          uTrail: { value: trail },
          uShore: { value: SHORES.map((s) => new Vector4(s.x, s.z, s.r, 0)) },
          uBoat: { value: new Vector4() },
        },
        vertexShader: /* glsl */ `
          varying vec3 vWorld;
          void main() {
            vec4 w = modelMatrix * vec4(position, 1.0);
            vWorld = w.xyz;
            gl_Position = projectionMatrix * viewMatrix * w;
          }`,
        fragmentShader: /* glsl */ `
          #define TRAIL_N ${TRAIL_N}
          #define SHORE_N ${SHORES.length}
          ${NOISE}
          uniform float uTime; uniform float uSimTime; uniform vec3 uMoon;
          uniform vec3 uDeep, uSky, uHorizon, uGlint, uGlowCol, uFog;
          uniform vec4 uTrail[TRAIL_N]; uniform vec4 uShore[SHORE_N]; uniform vec4 uBoat;
          varying vec3 vWorld;

          vec2 wave(vec2 p, vec2 dir, float f, float a, float s) {
            return dir * (a * f * cos(dot(dir, p) * f + uTime * s));
          }

          void main() {
            vec2 p = vWorld.xz;
            float t = uTime;
            // Swell (same as the boat physics) plus finer ripples.
            float sw = 0.07 * 0.31 * cos(0.31 * (p.x + p.y) + 1.7 * t);
            vec2 g = vec2(0.18 * 0.18 * cos(0.18 * p.x + 1.1 * t) + sw, 0.14 * 0.23 * cos(0.23 * p.y - 0.9 * t) + sw);
            g += wave(p, normalize(vec2(1.0, 0.35)), 0.9, 0.03, 1.9)
               + wave(p, normalize(vec2(-0.6, 1.0)), 1.5, 0.02, 2.4)
               + wave(p, normalize(vec2(0.3, -1.0)), 2.6, 0.012, 3.1)
               + wave(p, normalize(vec2(-1.0, -0.3)), 4.1, 0.007, 3.9);

            vec3 toCam = cameraPosition - vWorld;
            float dist = length(toCam);
            vec3 v = toCam / dist;
            vec3 n = normalize(mix(normalize(vec3(-g.x, 1.0, -g.y)), vec3(0.0, 1.0, 0.0), smoothstep(50.0, 220.0, dist)));
            float fres = 0.02 + 0.98 * pow(clamp(1.0 - dot(n, v), 0.0, 1.0), 5.0);
            vec3 r = reflect(-v, n);
            vec3 sky = mix(uHorizon, uSky, smoothstep(0.0, 0.5, r.y));
            vec3 c = mix(uDeep, sky, fres);
            float md = clamp(dot(r, uMoon), 0.0, 1.0);
            c += uGlint * (pow(md, 260.0) * 3.5 + pow(md, 22.0) * 0.16);

            float glow = 0.0;
            // The wake is drawn as a ribbon: distance to each segment between consecutive stern positions.
            for (int i = 0; i < TRAIL_N; i++) {
              int j = i + 1;
              if (j == TRAIL_N) j = 0;
              vec4 a = uTrail[i], b = uTrail[j];
              float age = uSimTime - a.z;
              if (age < 0.0 || age > 4.0 || b.z <= a.z || b.z - a.z > 0.3) continue;
              vec2 ab = b.xy - a.xy;
              float h = clamp(dot(p - a.xy, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0);
              float d = length(p - a.xy - ab * h);
              float w = 1.0 + age * 1.3;
              glow = max(glow, a.w * exp(-age * 0.85) * (1.0 - smoothstep(0.0, w, d)) * 1.4);
            }
            glow += uBoat.z * (1.0 - smoothstep(0.0, 3.2, length(p - uBoat.xy))) * 0.8;
            for (int i = 0; i < SHORE_N; i++) {
              vec4 s = uShore[i];
              float d = abs(length(p - s.xy) - s.z);
              glow += (1.0 - smoothstep(0.0, 1.8, d)) * (0.18 + 0.12 * sin(uTime * 1.4 + s.x));
            }
            float sparkle = 0.45 + 1.1 * vnoise(p * 2.2 + vec2(uTime * 0.6, -uTime * 0.4));
            c += uGlowCol * glow * sparkle * 1.8;

            c = mix(c, uFog, smoothstep(90.0, 330.0, dist));
            gl_FragColor = vec4(c, 1.0);
          }`,
      }),
    [],
  );
  useDispose(geo, mat);

  useFrame(() => {
    mat.uniforms.uSimTime.value = sim.time;
    (mat.uniforms.uBoat.value as Vector4).set(sim.x + Math.sin(sim.heading) * 2.4, sim.z + Math.cos(sim.heading) * 2.4, Math.min(1, Math.abs(sim.speed) / 12), 0);
  });

  return <mesh geometry={geo} material={mat} />;
}
