import { PerformanceMonitor } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { useCallback, useEffect, useRef, useState } from "react";
import { Hud } from "./components/Hud";
import { SceneBoundary } from "./components/SceneBoundary";
import { zones, type Skill, type ZoneId } from "./data/portfolio";
import { hasWebGL, useReducedMotion } from "./lib/env";
import { input, sim } from "./scene/sim";
import { World } from "./scene/World";

const ORDER = zones.map((z) => z.id);
const MAX_DPR = 1.75;
const fullDpr = () => Math.min(window.devicePixelRatio || 1, MAX_DPR);
const DRIVE_KEYS = new Set(["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"]);

export default function App() {
  const reduced = useReducedMotion();
  const [webgl] = useState(hasWebGL);
  const [zone, setZone] = useState<ZoneId>(sim.zone);
  const [sailing, setSailing] = useState<ZoneId | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [skill, setSkill] = useState<Skill | null>(null);
  const [panelOpen, setPanelOpen] = useState(() => !window.matchMedia("(max-width: 760px)").matches);
  const [panelAlpha, setPanelAlpha] = useState(0.62);
  const [dpr, setDpr] = useState(fullDpr);
  const [driven, setDriven] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef(0);

  const sail = useCallback((z: ZoneId) => {
    if (sim.zone === z && !sim.auto) return;
    sim.auto = z;
    setSailing(z);
  }, []);

  const onZone = useCallback((z: ZoneId) => {
    setZone(z);
    setSailing((cur) => (cur === z ? null : cur));
    const place = zones.find((q) => q.id === z)!.place;
    setToast(`Arrived at the ${place}`);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const openProject = useCallback(
    (id: string) => {
      setSelected(id);
      if (sim.zone !== "projects") sail("projects");
    },
    [sail],
  );
  const toggleSkill = useCallback((s: Skill) => setSkill((cur) => (cur === s ? null : s)), []);

  // Keyboard driving, number keys to sail, Escape to close a project.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest("input, textarea, select")) return;
      const k = e.key.toLowerCase();
      if (DRIVE_KEYS.has(k)) {
        input.keys.add(k);
        if (k.startsWith("arrow")) e.preventDefault();
      } else if (/^[1-4]$/.test(k)) sail(ORDER[Number(k) - 1]);
      else if (k === "escape") setSelected(null);
    };
    const up = (e: KeyboardEvent) => input.keys.delete(e.key.toLowerCase());
    const clear = () => input.keys.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, [sail]);

  // Notice when the player takes the wheel (ends autopilot, hides the driving hint).
  useEffect(() => {
    const id = window.setInterval(() => {
      if (sim.driven) setDriven(true);
      if (!sim.auto) setSailing(null);
    }, 250);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="app">
      <div className="scene">
        {webgl ? (
          <SceneBoundary fallback={<div className="scene-fallback" />}>
            <Canvas
              shadows="percentage"
              dpr={dpr}
              camera={{ fov: 46, near: 0.1, far: 1400, position: [sim.x, 6, sim.z + 14] }}
              gl={{ antialias: false, powerPreference: "high-performance" }}
            >
              <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(fullDpr())} />
              <World
                zone={zone}
                selected={selected}
                skill={skill}
                reduced={reduced}
                onZone={onZone}
                onSail={sail}
                onSelectProject={openProject}
                onSelectSkill={toggleSkill}
              />
            </Canvas>
          </SceneBoundary>
        ) : (
          <div className="scene-fallback" />
        )}
      </div>
      <Hud
        zone={zone}
        sailing={sailing}
        selected={selected}
        skill={skill}
        panelOpen={panelOpen}
        panelAlpha={panelAlpha}
        driven={driven}
        toast={toast}
        onSail={sail}
        onOpenProject={openProject}
        onCloseProject={() => setSelected(null)}
        onToggleSkill={toggleSkill}
        onPanelOpen={setPanelOpen}
        onPanelAlpha={setPanelAlpha}
      />
    </div>
  );
}
