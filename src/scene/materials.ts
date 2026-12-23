import { useEffect } from "react";
import { AdditiveBlending, Color, DoubleSide, FrontSide, ShaderMaterial, type ColorRepresentation, type Side } from "three";
import { FRESNEL_VERT } from "./glsl";

// One ambient clock for every shader; World advances it (and freezes it for reduced motion).
export const uTime = { value: 0 };

// Free GPU memory for geometries and materials made with useMemo when a component unmounts.
export function useDispose(...items: Array<{ dispose(): void }>) {
  useEffect(() => () => items.forEach((i) => i.dispose()), items); // eslint-disable-line react-hooks/exhaustive-deps
}

// Pulsing energy glow: bright fresnel rim, values above 1 so only these bloom.
export function createEnergyMaterial(color: ColorRepresentation, phase = 0, side: Side = FrontSide) {
  return new ShaderMaterial({
    side,
    uniforms: { uTime, uColor: { value: new Color(color) }, uBoost: { value: 1 }, uPhase: { value: phase } },
    vertexShader: FRESNEL_VERT,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uTime; uniform float uBoost; uniform float uPhase;
      varying vec3 vN; varying vec3 vV;
      void main() {
        float f = pow(clamp(1.0 - abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0), 2.0);
        float pulse = 0.78 + 0.22 * sin(uTime * 2.6 + uPhase);
        gl_FragColor = vec4(uColor * (0.9 + f * 2.6) * pulse * uBoost, 1.0);
      }`,
  });
}

// Soft light cone (boat headlight).
export function createBeamMaterial(color: ColorRepresentation, strength = 0.5) {
  return new ShaderMaterial({
    uniforms: { uColor: { value: new Color(color) }, uStrength: { value: strength } },
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
    vertexShader: FRESNEL_VERT,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uStrength;
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main() {
        float edge = pow(clamp(abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0), 1.6);
        float a = pow(clamp(vUv.y, 0.0, 1.0), 2.4) * edge * uStrength;
        gl_FragColor = vec4(uColor, a);
      }`,
  });
}

// Round, soft, additive particles (wake spray, lantern sparks).
export function createSparkMaterial(color: ColorRepresentation, size: number) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uColor: { value: new Color(color) }, uScale: { value: 1000 }, uSize: { value: size } },
    vertexShader: /* glsl */ `
      attribute float aLife;
      uniform float uScale; uniform float uSize;
      varying float vLife;
      void main() {
        vLife = aLife;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * (0.4 + aLife) * uScale / max(-mv.z, 0.5);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; varying float vLife;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = (1.0 - smoothstep(0.0, 0.5, d)) * clamp(vLife, 0.0, 1.0);
        gl_FragColor = vec4(uColor * 2.2, a);
      }`,
  });
}
