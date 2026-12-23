import { ideas, journey, owner, projects, pullRequests, skills, zones, type Project, type Skill, type ZoneId } from "../data/portfolio";
import { cssVars } from "../lib/env";

interface Props {
  zone: ZoneId;
  open: boolean;
  selected: string | null;
  skill: Skill | null;
  onToggle(): void;
  onSail(z: ZoneId): void;
  onOpenProject(id: string): void;
  onToggleSkill(s: Skill): void;
}

const ext = { target: "_blank", rel: "noreferrer" } as const;

function ProjectList({ items, selected, skill, onOpen }: { items: Project[]; selected: string | null; skill: Skill | null; onOpen(id: string): void }) {
  return (
    <ul className="plist">
      {items.map((p) => (
        <li key={p.id}>
          <button
            className={`pitem${selected === p.id ? " on" : ""}${skill && !p.skills.includes(skill) ? " dim" : ""}`}
            style={cssVars({ "--c": p.color })}
            onClick={() => onOpen(p.id)}
          >
            <i aria-hidden="true" />
            <span>
              <b>{p.name}</b>
              <small>{p.summary}</small>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Body({ zone, selected, skill, onSail, onOpenProject, onToggleSkill }: Omit<Props, "open" | "onToggle">) {
  if (zone === "home") {
    return (
      <>
        <p className="lead">I build AI and data tools.</p>
        <p>
          {owner.role} student at {owner.school}. Many of my projects work with Indian languages and public data.
        </p>
        <p className="soft">
          This bay is my portfolio. Drive the boat with W, A, S and D or the arrow keys (or the stick on a phone), or pick a stop and the boat sails
          there by itself.
        </p>
        <div className="row">
          <button className="btn primary" onClick={() => onSail("projects")}>
            Sail to my projects
          </button>
          <a className="btn" href={owner.github} {...ext}>
            GitHub
          </a>
          <a className="btn" href={owner.linkedin} {...ext}>
            LinkedIn
          </a>
        </div>
      </>
    );
  }
  if (zone === "projects") {
    return (
      <>
        <p className="soft">Each shipping container on the barge holds one project. Click a container, or choose one here.</p>
        <h3>My own projects</h3>
        <ProjectList items={projects.filter((p) => !p.team)} selected={selected} skill={skill} onOpen={onOpenProject} />
        <h3>Team builds</h3>
        <ProjectList items={projects.filter((p) => p.team)} selected={selected} skill={skill} onOpen={onOpenProject} />
      </>
    );
  }
  if (zone === "skills") {
    const using = skill ? projects.filter((p) => p.skills.includes(skill)) : [];
    return (
      <>
        <p className="soft">The languages I work in, glowing under the arch. Choose one to light up the containers that use it.</p>
        <ul className="skills">
          {skills.map((s) => {
            const n = projects.filter((p) => p.skills.includes(s.name)).length;
            return (
              <li key={s.name}>
                <button aria-pressed={skill === s.name} style={cssVars({ "--c": s.color })} onClick={() => onToggleSkill(s.name)}>
                  <b>{s.name}</b>
                  <small>
                    Used in {n} project{n === 1 ? "" : "s"}
                  </small>
                </button>
              </li>
            );
          })}
        </ul>
        {skill && (
          <div className="used">
            <p>{skill} is used in:</p>
            <ul className="bullets">
              {using.map((p) => (
                <li key={p.id}>
                  <button className="link" onClick={() => onOpenProject(p.id)}>
                    {p.name}
                  </button>
                </li>
              ))}
            </ul>
            <button className="btn" onClick={() => onSail("projects")}>
              See them lit on the barge
            </button>
          </div>
        )}
      </>
    );
  }
  return (
    <>
      <ol className="timeline">
        {journey.map((m) => (
          <li key={m.month}>
            <b>{m.month}</b>
            <ul>
              {m.items.map((it) => (
                <li key={it.title}>
                  <span>{it.title}</span>
                  <small>{it.note}</small>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      <h3>Open-source pull requests</h3>
      <p className="soft">Five pull requests to the Exercism Go track, through my class's fork of the project.</p>
      <ul className="prs">
        {pullRequests.map((pr) => (
          <li key={pr.n}>
            <a href={`https://github.com/nst-org/exercism-go/pull/${pr.n}`} {...ext}>
              #{pr.n}
            </a>
            <span>{pr.title}</span>
          </li>
        ))}
      </ul>
      <h3>Ideas I'm working on</h3>
      <ul className="ideas">
        {ideas.map((i) => (
          <li key={i.name}>
            <b>
              {i.name} <span className="stage">{i.stage}</span>
            </b>
            <small>{i.note}</small>
          </li>
        ))}
      </ul>
      <h3>Get in touch</h3>
      <div className="row">
        <a className="btn primary" href={owner.linkedin} {...ext}>
          LinkedIn
        </a>
        <a className="btn" href={owner.github} {...ext}>
          GitHub
        </a>
        {owner.email && (
          <a className="btn" href={`mailto:${owner.email}`}>
            Email
          </a>
        )}
      </div>
    </>
  );
}

export function ZonePanel(p: Props) {
  const z = zones.find((q) => q.id === p.zone)!;
  return (
    <section className={`panel glass${p.open ? "" : " closed"}`} key={p.zone} aria-labelledby="panel-title">
      <div className="panel-head">
        <span>
          <h2 id="panel-title">{z.section}</h2>
          <small>{z.place}</small>
        </span>
        <button className="mini" aria-expanded={p.open} onClick={p.onToggle}>
          {p.open ? "Hide" : "Show"}
        </button>
      </div>
      {p.open && (
        <div className="panel-body scrolls">
          <Body zone={p.zone} selected={p.selected} skill={p.skill} onSail={p.onSail} onOpenProject={p.onOpenProject} onToggleSkill={p.onToggleSkill} />
        </div>
      )}
    </section>
  );
}
