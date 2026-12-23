import { useEffect, useRef } from "react";
import { zones, type ZoneId } from "../data/portfolio";
import { ARCH_PILLARS, BARGE, BAY_R, HARBOR, ISLETS, TURBINE, ZONES } from "../scene/layout";
import { sim } from "../scene/sim";

// Top-down map of the bay with the boat's live position and speed. Click a number to sail there.
export function Minimap({ onSail }: { onSail(z: ZoneId): void }) {
  const boat = useRef<SVGGElement>(null);
  const speed = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      boat.current?.setAttribute("transform", `translate(${sim.x.toFixed(1)} ${sim.z.toFixed(1)}) rotate(${(180 - (sim.heading * 180) / Math.PI).toFixed(1)})`);
      if (speed.current) speed.current.textContent = String(Math.round(Math.abs(sim.speed) * 1.6));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="minimap glass">
      <svg viewBox={`${-BAY_R - 6} ${-BAY_R - 6} ${BAY_R * 2 + 12} ${BAY_R * 2 + 12}`} role="img" aria-label="Map of the bay">
        <circle r={BAY_R} className="bay" />
        {ISLETS.map((c, i) => (
          <circle key={i} cx={c.x} cy={c.z} r={c.r} className="isle" />
        ))}
        <rect x={HARBOR.x - 7} y={HARBOR.z - 5} width={14} height={10} className="isle" />
        <rect x={BARGE.x - BARGE.len / 2} y={BARGE.z - BARGE.width / 2} width={BARGE.len} height={BARGE.width} className="isle" />
        {ARCH_PILLARS.map((c, i) => (
          <circle key={`p${i}`} cx={c.x} cy={c.z} r={c.r} className="isle" />
        ))}
        <circle cx={TURBINE.x} cy={TURBINE.z} r={TURBINE.spar + 2} className="isle" />
        {zones.map((z, i) => {
          const zn = ZONES[z.id];
          return (
            <g key={z.id} className="mark" onClick={() => onSail(z.id)}>
              <circle cx={zn.x} cy={zn.z} r={13} />
              <text x={zn.x} y={zn.z + 5}>
                {i + 1}
              </text>
            </g>
          );
        })}
        <g ref={boat}>
          <path d="M0,-10 L7,8 L0,4 L-7,8 Z" className="boat" />
        </g>
      </svg>
      <p className="speed">
        <span ref={speed}>0</span> kn
      </p>
    </div>
  );
}
