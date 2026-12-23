import { useMemo } from "react";
import { BackSide, Color, ShaderMaterial, SphereGeometry, Vector3 } from "three";
import { NOISE } from "./glsl";
import { MOON_DIR, PALETTE } from "./layout";
import { uTime, useDispose } from "./materials";

const col = (hex: string) => ({ value: new Color(hex) });

export function Sky() {
  const geo = useMemo(() => new SphereGeometry(500, 48, 24), []);
  const mat = useMemo(
    () =>
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        uniforms: {
          uTime,
          uMoon: { value: MOON_DIR },
          uBand: { value: new Vector3(0.3, 0.55, 0.78).normalize() },
          uZenith: col(PALETTE.zenith),
          uMid: col(PALETTE.mid),
          uHorizon: col(PALETTE.horizon),
          uHalo: col(PALETTE.halo),
          uMoonCol: col(PALETTE.moon),
          uNebula: col(PALETTE.nebula),
          uCloudDark: col(PALETTE.cloudDark),
          uCloudLit: col(PALETTE.cloudLit),
          uFog: col(PALETTE.fog),
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vec4 w = modelMatrix * vec4(position, 1.0);
            vDir = w.xyz - cameraPosition;
            gl_Position = projectionMatrix * viewMatrix * w;
          }`,
        fragmentShader: /* glsl */ `
          ${NOISE}
          uniform float uTime; uniform vec3 uMoon; uniform vec3 uBand;
          uniform vec3 uZenith, uMid, uHorizon, uHalo, uMoonCol, uNebula, uCloudDark, uCloudLit, uFog;
          varying vec3 vDir;
          void main() {
            vec3 d = normalize(vDir);
            float e = d.y;
            float m = clamp(dot(d, uMoon), 0.0, 1.0);
            vec3 c = mix(uHorizon, uMid, smoothstep(0.0, 0.25, e));
            c = mix(c, uZenith, smoothstep(0.25, 0.9, e));

            // A faint band of stars and haze across the sky.
            float band = exp(-pow(dot(d, uBand), 2.0) * 24.0) * smoothstep(0.0, 0.3, e);
            c += uNebula * band * (0.25 + 0.35 * fbm(d.xz * 6.0 + d.y * 3.0));

            // Stars: denser inside the band.
            vec3 cell = floor(d * 320.0);
            float h = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
            vec3 f = fract(d * 320.0) - 0.5;
            float star = step(0.993 - band * 0.01, h) * (1.0 - smoothstep(0.08, 0.42, length(f))) * smoothstep(0.04, 0.3, e);
            c += star * (0.55 + 0.45 * sin(uTime * 1.9 + h * 80.0)) * 1.4;

            // Thin clouds, brighter near the moon. Projected onto a flat layer so there is no seam.
            vec2 cp = d.xz / (max(e, 0.0) + 0.15);
            float n = fbm(cp * 1.1 + vec2(uTime * 0.01, 0.0));
            float cloud = smoothstep(0.55, 0.82, n) * smoothstep(0.02, 0.1, e) * (1.0 - smoothstep(0.2, 0.6, e));
            c = mix(c, mix(uCloudDark, uCloudLit, pow(m, 6.0)), cloud * 0.8);

            // Moon halo and disc (values above 1 feed the bloom).
            c += uHalo * (pow(m, 14.0) * 0.28 + pow(m, 160.0) * 0.55);
            float disc = smoothstep(0.99935, 0.99965, m);
            float mare = 0.82 + 0.18 * vnoise(d.xy * 1400.0) - 0.12 * smoothstep(0.55, 0.7, vnoise(d.xz * 700.0));
            c = mix(c, uMoonCol * 3.2 * mare, disc);

            c = mix(c, uFog, 1.0 - smoothstep(-0.06, 0.02, e));
            gl_FragColor = vec4(c, 1.0);
          }`,
      }),
    [],
  );
  useDispose(geo, mat);
  return <mesh geometry={geo} material={mat} renderOrder={-1} frustumCulled={false} />;
}
