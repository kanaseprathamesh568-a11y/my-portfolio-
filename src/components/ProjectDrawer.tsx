import { useEffect, useRef } from "react";
import type { Project } from "../data/portfolio";
import { cssVars } from "../lib/env";

export function ProjectDrawer({ project, onClose }: { project: Project; onClose(): void }) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => close.current?.focus(), [project.id]);

  return (
    <aside className="drawer glass scrolls" role="dialog" aria-labelledby="drawer-title" style={cssVars({ "--c": project.color })}>
      <button ref={close} className="close" onClick={onClose}>
        Close
      </button>
      <p className="meta">{project.team ? `Team build${project.event ? `, ${project.event}` : ""}` : "My own project"}</p>
      <h2 id="drawer-title">{project.name}</h2>
      <p>{project.summary}</p>
      {project.detail && <p className="soft">{project.detail}</p>}
      {project.proof && <p className="proof">{project.proof}</p>}
      {project.myPart && (
        <>
          <h3>My part</h3>
          <ul className="bullets">
            {project.myPart.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </>
      )}
      {project.skills.length > 0 && <p className="soft">Skills used: {project.skills.join(", ")}</p>}
      <div className="row">
        {project.links.map((l, i) => (
          <a key={l.href} className={i === 0 ? "btn primary" : "btn"} href={l.href} target="_blank" rel="noreferrer">
            {l.label}
          </a>
        ))}
      </div>
    </aside>
  );
}
