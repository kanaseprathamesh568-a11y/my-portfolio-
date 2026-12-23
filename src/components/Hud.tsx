import { owner, projects, zones, type Skill, type ZoneId } from "../data/portfolio";
import { cssVars, useMediaQuery } from "../lib/env";
import { Joystick } from "./Joystick";
import { Minimap } from "./Minimap";
import { ProjectDrawer } from "./ProjectDrawer";
import { ZonePanel } from "./ZonePanel";

export interface HudProps {
  zone: ZoneId;
  sailing: ZoneId | null;
  selected: string | null;
  skill: Skill | null;
  panelOpen: boolean;
  panelAlpha: number;
  driven: boolean;
  toast: string | null;
  onSail(z: ZoneId): void;
  onOpenProject(id: string): void;
  onCloseProject(): void;
  onToggleSkill(s: Skill): void;
  onPanelOpen(open: boolean): void;
  onPanelAlpha(v: number): void;
}

export function Hud(p: HudProps) {
  const coarse = useMediaQuery("(pointer: coarse)");
  const project = projects.find((x) => x.id === p.selected) ?? null;
  const cls = ["hud", project && "has-drawer", p.panelOpen && "panel-open"].filter(Boolean).join(" ");

  return (
    <div className={cls} style={cssVars({ "--panel-alpha": p.panelAlpha })}>
      <header className="badge glass">
        <span className="mark" aria-hidden="true">
          {owner.initials}
        </span>
        <span className="who">
          <h1>{owner.name}</h1>
          <small>{owner.role}</small>
        </span>
      </header>

      <div className="controls">
        <button className="chip" aria-pressed={!p.panelOpen} onClick={() => p.onPanelOpen(!p.panelOpen)}>
          {p.panelOpen ? "Hide panel" : "Show panel"}
        </button>
        <label className="chip alpha">
          Panels
          <input type="range" min={0.15} max={0.9} step={0.05} value={p.panelAlpha} onChange={(e) => p.onPanelAlpha(Number(e.target.value))} />
        </label>
      </div>

      <nav className="rail glass" aria-label="Sail to a stop">
        <p className="rail-title">Sail to</p>
        <ol>
          {zones.map((z, i) => (
            <li key={z.id}>
              <button
                aria-current={p.zone === z.id ? "location" : undefined}
                className={p.sailing === z.id ? "sailing" : undefined}
                onClick={() => p.onSail(z.id)}
              >
                <span className="num">{i + 1}</span>
                <span className="txt">
                  <b>{z.section}</b>
                  <small>{p.sailing === z.id ? "Sailing there\u2026" : p.zone === z.id ? `At the ${z.place}` : z.place}</small>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <ZonePanel
        zone={p.zone}
        open={p.panelOpen}
        selected={p.selected}
        skill={p.skill}
        onToggle={() => p.onPanelOpen(!p.panelOpen)}
        onSail={p.onSail}
        onOpenProject={p.onOpenProject}
        onToggleSkill={p.onToggleSkill}
      />

      {project && <ProjectDrawer project={project} onClose={p.onCloseProject} />}
      <Minimap onSail={p.onSail} />
      {coarse && <Joystick />}
      {p.toast && (
        <p className="toast" role="status">
          {p.toast}
        </p>
      )}
      {!p.driven && !coarse && <p className="hint">Drive with W, A, S and D or the arrow keys. Press 1 to 4 to sail to a stop.</p>}
    </div>
  );
}
