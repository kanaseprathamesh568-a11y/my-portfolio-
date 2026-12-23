import { Html } from "@react-three/drei";
import { zones, type ZoneId } from "../data/portfolio";
import { ZONES } from "./layout";

// Floating name tag above a landmark. Click it to sail there.
export function PlaceTag({ id, current, onSail }: { id: ZoneId; current: ZoneId; onSail(z: ZoneId): void }) {
  const z = zones.find((q) => q.id === id)!;
  return (
    <Html position={ZONES[id].tag} center zIndexRange={[20, 0]}>
      <button className={`place${current === id ? " here" : ""}`} tabIndex={-1} onClick={() => onSail(id)}>
        <b>{z.section}</b>
        <small>{z.place}</small>
      </button>
    </Html>
  );
}
