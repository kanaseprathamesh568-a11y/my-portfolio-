// Everything the site says about you lives in this one file.

export type Skill = "Python" | "HTML" | "CSS";
export type ZoneId = "home" | "projects" | "skills" | "journey";

export interface Link {
  label: string;
  href: string;
}

export interface Project {
  id: string;
  name: string;
  team: boolean;
  event?: string;
  color: string;
  summary: string;
  detail?: string;
  proof?: string;
  myPart?: string[];
  skills: Skill[];
  links: Link[];
}

const GH = "https://github.com/kanaseprathamesh568-a11y";

export const owner = {
  name: "Prathamesh Kanase",
  initials: "PK",
  role: "First-year B.Tech CSE (AI & ML)",
  school: "Newton School of Technology, S\u2011VYASA",
  github: GH,
  linkedin: "https://www.linkedin.com/in/prathamesh-kanase-a64723430",
  // Put your email address here (for example "name@example.com") to show an email button.
  email: "",
};

export const skills: { name: Skill; color: string }[] = [
  { name: "Python", color: "#7fd6ff" },
  { name: "HTML", color: "#ff8a5c" },
  { name: "CSS", color: "#ffc46b" },
];

export const projects: Project[] = [
  {
    id: "datasetu",
    name: "DataSetu",
    team: false,
    color: "#4fd1ff",
    summary: "Turns messy Indian government spreadsheets into clean, validated REST APIs with a single command.",
    detail:
      "Handles odd encodings, banner rows and multi-row headers, standardises place names to LGD codes, and serves the cleaned data through an API.",
    proof: "55/55 tests passing",
    skills: ["Python"],
    links: [
      { label: "Open live sandbox", href: "https://datasetu-five.vercel.app/" },
      { label: "Code", href: `${GH}/datasetu` },
    ],
  },
  {
    id: "sre",
    name: "SRE Incident Agent",
    team: false,
    color: "#ff9f43",
    summary: "An agent that handles server incidents such as crash-looping pods, then proves the fix worked.",
    detail:
      "It recalls past post-mortems, proposes bounded fixes inside a sandbox and checks live metrics before it calls an incident resolved. A Mission Control dashboard shows every step, and the full demo runs offline.",
    proof: "16 tests passing",
    skills: ["Python"],
    links: [{ label: "Code", href: `${GH}/sre-incident-agent` }],
  },
  {
    id: "ev",
    name: "EV Charging Network",
    team: false,
    color: "#ffd23f",
    summary: "A 13-slide pitch for valet-run city charging hubs plus shared highway chargers.",
    detail: "Built as an interactive web deck and as a PowerPoint generated with Python scripts.",
    proof: "Live web deck",
    skills: ["HTML", "CSS", "Python"],
    links: [
      { label: "Open the deck", href: "https://kanaseprathamesh568-a11y.github.io/ev-charging-network-presentation/" },
      { label: "Code", href: `${GH}/ev-charging-network-presentation` },
    ],
  },
  {
    id: "detective",
    name: "The Digital Detective",
    team: false,
    color: "#b39dff",
    summary: "Eight hands-on missions through how computers work, from hardware to networks.",
    detail:
      "Each mission has its own write-up: the terminal, processes and permissions, how programs run, number systems, Git and GitHub, and networking.",
    proof: "8 missions completed",
    skills: ["Python"],
    links: [{ label: "Read the report", href: `${GH}/digital-detective-8075` }],
  },
  {
    id: "sikora",
    name: "Sikora AI",
    team: true,
    event: "IIT Bombay Techfest, Perceptron hackathon",
    color: "#ff6b9a",
    summary: "A Socratic tutor that works out why a learner is stuck instead of just giving the answer.",
    myPart: [
      "Saved learner progress to a cloud database so it survives restarts",
      "Added streaks, daily challenges and XP levels",
      "Added Socratic teaching in Indian languages",
      "Built an answer gate: the solution opens only after the learner types the right answer",
    ],
    skills: ["Python"],
    links: [
      { label: "Open the app", href: "https://sikoraai.onrender.com" },
      { label: "Code", href: "https://github.com/kunalsinghparmar13/Misconception-Tutor" },
    ],
  },
  {
    id: "wards",
    name: "Secret Wards",
    team: true,
    event: "Team 0098 hackathon",
    color: "#6fe3d4",
    summary:
      "An offline privacy firewall that masks personal details in English, Hindi and Hinglish hospital exports, with no LLMs.",
    proof: "201 tests",
    myPart: [
      "Integrated the multilingual detector into the pipeline",
      "Fixed record-linkage handoffs and added readiness tests",
      "Hardened identity evidence and the FHIR output",
      "Added phone-number and Indic transliteration libraries without slowing the benchmark",
    ],
    skills: ["Python"],
    links: [{ label: "Code", href: "https://github.com/divyanshkush437-source/secret-wards-team-0098" }],
  },
  {
    id: "skillsetu",
    name: "SkillSetu",
    team: true,
    event: "Team project",
    color: "#ffb38a",
    summary: "A mobile-first, zero-commission directory that connects Mumbai's workers with local jobs.",
    myPart: [
      "Expanded the backend",
      "Built multilingual guided flows for search, sign-up and job posts",
      "Made speech playback reliable across browsers",
    ],
    skills: [],
    links: [{ label: "Code", href: "https://github.com/divyanshkush437-source/skillsetu" }],
  },
];

export const journey: { month: string; items: { title: string; note: string }[] }[] = [
  {
    month: "October 2026",
    items: [
      { title: "Git, terminal and log analysis", note: "Class worksheets: repos, commits and a Python log summariser" },
      { title: "EV Charging Network", note: "13-slide pitch as a web deck and PowerPoint" },
    ],
  },
  {
    month: "November 2026",
    items: [
      { title: "DataSetu and SRE Incident Agent", note: "Two full Python projects with tests" },
      { title: "The Digital Detective", note: "Eight missions on computer fundamentals" },
      { title: "Sikora AI", note: "Saved progress, gamification and Indian languages" },
      { title: "SkillSetu and Secret Wards", note: "Two team hackathon builds in one week" },
    ],
  },
  {
    month: "December 2026",
    items: [
      { title: "Sikora AI answer gate", note: "Learners must answer before the solution opens" },
      { title: "Open source", note: "Five pull requests to the Exercism Go track" },
    ],
  },
];

export const pullRequests: { n: number; title: string }[] = [
  { n: 44, title: "Explained what a Go test file does and how to run it" },
  { n: 45, title: "Checked the two-fer instructions by running them" },
  { n: 46, title: "Showed the 'faster' leap-year method was slower on an Apple M5" },
  { n: 47, title: "Fixed a code example that was not in standard Go format" },
  { n: 48, title: "Explained which Pig Latin rules can share one loop" },
];

export const ideas: { name: string; stage: string; note: string }[] = [
  {
    name: "EV Charging Network",
    stage: "Pitch",
    note: "Valet-run charging hubs in cities, plus home and business chargers that highway travellers can book and unlock safely.",
  },
  {
    name: "Night-time road visibility",
    stage: "Idea",
    note: "Motion-triggered light strips and road markers that make pedestrians and hazards visible at night. Picked from the T-Hub Climate Tech Launchpad problem statements.",
  },
  {
    name: "Bottles to 3D-printer filament",
    stage: "Pitch",
    note: "A small, low-cost machine that shreds, dries and extrudes PET bottles into filament for schools, colleges and makerspaces.",
  },
];

export const zones: { id: ZoneId; place: string; section: string }[] = [
  { id: "home", place: "Harbor House", section: "About" },
  { id: "projects", place: "Cargo Barge", section: "Projects" },
  { id: "skills", place: "Reef Arch", section: "Skills" },
  { id: "journey", place: "Wind Turbine", section: "Journey and contact" },
];
