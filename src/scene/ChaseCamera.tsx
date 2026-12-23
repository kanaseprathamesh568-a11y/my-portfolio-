import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { ZONES } from "./layout";
import { START, sim } from "./sim";

const { damp, clamp } = MathUtils;
const chase = new Vector3(), chaseLook = new Vector3(), dock = new Vector3(), dockLook = new Vector3();

// Third-person camera that trails the boat. Drag to look around (it drifts back), scroll to zoom.
export function ChaseCamera({ reduced }: { reduced: boolean }) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const el = useThree((s) => s.gl.domElement);
  const st = useRef({
    pos: new Vector3(START.x, 6, START.z + 14),
    look: new Vector3(START.x, 1.5, START.z - 6),
    yawOff: 0,
    pitchOff: 0,
    dist: 13,
    dragging: false,
    lastX: 0,
    lastY: 0,
    lastDrag: 0,
    dock: 0,
  });

  // Portrait screens: wider lens, and frame the boat in the upper part above the panel.
  useEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return;
    const portrait = size.height > size.width;
    camera.fov = portrait ? 62 : 46;
    if (portrait) camera.setViewOffset(size.width, size.height, 0, size.height * 0.12, size.width, size.height);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);

  useEffect(() => {
    const s = st.current;
    const down = (e: PointerEvent) => {
      s.dragging = true;
      s.lastX = e.clientX;
      s.lastY = e.clientY;
    };
    const move = (e: PointerEvent) => {
      if (!s.dragging) return;
      s.yawOff -= (e.clientX - s.lastX) * 0.006;
      s.pitchOff = clamp(s.pitchOff + (e.clientY - s.lastY) * 0.02, -3, 8);
      s.lastX = e.clientX;
      s.lastY = e.clientY;
      s.lastDrag = performance.now();
    };
    const up = () => (s.dragging = false);
    const wheel = (e: WheelEvent) => (s.dist = clamp(s.dist + e.deltaY * 0.01, 8, 28));
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    el.addEventListener("wheel", wheel, { passive: true });
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      el.removeEventListener("wheel", wheel);
    };
  }, [el]);

  useFrame((_, dt) => {
    const s = st.current;
    if (!s.dragging && performance.now() - s.lastDrag > 2200) {
      s.yawOff = damp(s.yawOff, 0, 1.4, dt);
      s.pitchOff = damp(s.pitchOff, 0, 1.4, dt);
    }
    // Chase view: behind the boat, looking ahead.
    const yaw = sim.heading + s.yawOff;
    const dist = s.dist + Math.max(0, sim.speed) * 0.25;
    chase.set(sim.x - Math.sin(yaw) * dist, 4.8 + s.pitchOff + dist * 0.12, sim.z - Math.cos(yaw) * dist);
    chaseLook.set(sim.x + Math.sin(sim.heading) * 6, 1.6, sim.z + Math.cos(sim.heading) * 6);

    // Docked view: once the boat idles at a stop, swing round so the landmark sits behind the boat.
    const zn = ZONES[sim.zone];
    const inZone = Math.hypot(sim.x - zn.x, sim.z - zn.z) < zn.r;
    s.dock = damp(s.dock, inZone && !sim.auto && Math.abs(sim.speed) < 2.5 && !s.dragging ? 1 : 0, 1.6, dt);
    if (s.dock > 0.001) {
      const [fx, fy, fz] = zn.focus;
      let ax = sim.x - fx, az = sim.z - fz;
      const len = Math.hypot(ax, az) || 1;
      const turn = s.yawOff;
      [ax, az] = [(ax * Math.cos(turn) - az * Math.sin(turn)) / len, (ax * Math.sin(turn) + az * Math.cos(turn)) / len];
      const back = s.dist * 0.8 + fy * 0.6;
      dock.set(sim.x + ax * back, 5 + fy * 0.55 + s.pitchOff, sim.z + az * back);
      dockLook.set(MathUtils.lerp(sim.x, fx, 0.7), MathUtils.lerp(1.2, fy, 0.75), MathUtils.lerp(sim.z, fz, 0.7));
      chase.lerp(dock, s.dock);
      chaseLook.lerp(dockLook, s.dock);
    }

    const k = reduced ? 8 : 4;
    s.pos.x = damp(s.pos.x, chase.x, k, dt);
    s.pos.y = damp(s.pos.y, chase.y, k, dt);
    s.pos.z = damp(s.pos.z, chase.z, k, dt);
    s.look.x = damp(s.look.x, chaseLook.x, 6, dt);
    s.look.y = damp(s.look.y, chaseLook.y, 6, dt);
    s.look.z = damp(s.look.z, chaseLook.z, 6, dt);
    camera.position.copy(s.pos);
    if (!reduced && sim.bump > 0) {
      camera.position.x += (Math.random() - 0.5) * sim.bump * 0.4;
      camera.position.y += (Math.random() - 0.5) * sim.bump * 0.4;
    }
    camera.lookAt(s.look);
  });

  return null;
}
