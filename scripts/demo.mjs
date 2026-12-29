// Runs Daily Compass with made-up data, separate from your own workspace.
// Every person, company and number here is fictional.
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { openStore } from "../server/store.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const pad = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const DAYS = "Sunday Monday Tuesday Wednesday Thursday Friday Saturday".split(" ");
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

/** Sample workspace and job-hunt files, dated around `today` (YYYY-MM-DD). */
export function demoData(today) {
  const noon = new Date(`${today}T12:00:00`);
  const shift = (days) => {
    const d = new Date(noon);
    d.setDate(d.getDate() + days);
    return d;
  };
  const day = (days) => iso(shift(days));
  const sinceMonday = (noon.getDay() + 6) % 7;
  const events = (goal, dates) =>
    dates.map((date, n) => ({ id: `demo-${goal}-${n}`, goal, amount: 1, date }));

  const state = {
    areas: ["Career", "Learning", "Wellbeing", "Relationships", "Personal"],
    tasks: [
      {
        id: "demo-1",
        title: "Draft the Acme case study outline",
        area: "Career",
        date: today,
        done: false,
        goal: "deep-work",
        notes:
          "Problem: new customers stall at setup\n\n1. Who is stuck, and where?\n2. What did I test?\n3. What changed, and how do I know?\n\nNext: find one quote for the opening.",
      },
      { id: "demo-2", title: "Send Jamie a thank-you note", area: "Relationships", date: today, done: false, notes: "" },
      { id: "demo-3", title: "Read two chapters on user interviews", area: "Learning", date: today, done: false, notes: "" },
      { id: "demo-4", title: "Morning run by the river", area: "Wellbeing", date: today, done: true, notes: "" },
      { id: "demo-5", title: "Plan a weekend hike", area: "Personal", date: "", done: false, notes: "" },
      { id: "demo-6", title: "Compare note-taking apps", area: "Learning", date: "", done: false, notes: "" },
    ],
    routines: [
      { id: "direction", title: "Find your direction", note: "Choose what matters most today.", area: "Personal", baseline: true },
      { id: "connect", title: "Make a connection", note: "Reach out or move a conversation forward.", area: "Career", baseline: true },
      { id: "advance", title: "Move something forward", note: "Give one project a focused block of time.", area: "Career", baseline: true },
      { id: "close", title: "Plan the next step", note: "Leave a clear next action for tomorrow.", area: "Personal", baseline: true },
    ],
    followups: [
      { id: "f1", title: "Jamie Rivers · Acme", area: "Career", status: "Next action", next: "Send the thank-you note and ask about the design team.", note: "", date: today, last: day(-1), source: "" },
      { id: "f2", title: "Library book club", area: "Personal", status: "Next action", next: "Confirm next month's date.", note: "", date: day(2), last: "", source: "" },
      { id: "f3", title: "Priya Stone · Globex", area: "Career", status: "Waiting", next: "Hear back about a coffee chat.", note: "", date: day(4), last: day(-3), source: "" },
    ],
    goals: [
      { id: "deep-work", title: "Focused work sessions", area: "Career", kind: "Action", target: 5, period: "week", unit: "sessions", start: day(-30), baseline: 0 },
      { id: "movement", title: "Move for 30 minutes", area: "Wellbeing", kind: "Action", target: 4, period: "week", unit: "times", start: day(-30), baseline: 0 },
      { id: "conversations", title: "Useful conversations", area: "Career", kind: "Outcome", target: 10, period: "total", unit: "conversations", start: day(-30), baseline: 6 },
    ],
    visions: [
      { id: "city", title: "Do work that matters", note: "Useful products. Good people. Room to grow.", area: "Career", style: "city", goal: "conversations", image: "" },
      { id: "space", title: "Make room for a full life", note: "Stay curious. Spend time outside. Be present.", area: "Personal", style: "mountain", goal: "", image: "" },
    ],
    improvements: [],
    days: {
      [today]: {
        priority: "",
        done: ["direction"],
        wins: [],
        short: false,
        focusId: "demo-1",
        notes: "Dentist at 3. Pick up the library hold.",
      },
    },
    events: [
      ...events("deep-work", [day(-sinceMonday), today]),
      ...events("movement", [day(-sinceMonday), today]),
      ...events("conversations", [day(-1)]),
    ],
  };

  const app = (n, company, role, city, status, sent, next, due, note = "None") =>
    `| APP-${String(n).padStart(3, "0")} | JOB-${String(n).padStart(3, "0")} | ${company} | ${role} | ${city} | ${status} | ${sent} | ${next} | ${due} | ${note} | None |`;
  const wait = "Wait for a response";
  const monday = shift(-sinceMonday);
  const plan = [
    [["x", "Update the portfolio home page"], ["x", "Apply to Globex"]],
    [["x", "Call with Jamie Rivers"], [" ", "Ask Priya Stone about a coffee chat"]],
    [["x", "Choose three stories to practice"], [" ", "Draft the Acme case study"], [" ", "Send Jamie a thank-you note"]],
    [[" ", "Finish the Hooli application"], [" ", "Practice two interview stories out loud"]],
    [[" ", "Review the week and pick two priorities"]],
    [[" ", "Take the day off"]],
    [[" ", "Plan next week"]],
  ];
  const files = {
    "applications/STATUS_INDEX.md": [
      "| App ID | Job ID | Company | Role | Location | Status | Submitted | Next action | Next-action date | Note | Folder |",
      `|${" --- |".repeat(11)}`,
      app(8, "Hooli", "Product Intern", "Remote", "Preparing", "Not submitted", "Finish the application", day(1), "Resume ready"),
      app(7, "Acme", "Product Design Intern", "Springfield", "Interviewing", day(-9), "Prepare the case study", day(2), "First call went well"),
      app(6, "Globex", "Technology Analyst Intern", "Shelbyville", "Submitted", day(-sinceMonday), wait, "Not set"),
      app(5, "Initech", "Business Analyst Intern", "Remote", "Assessment", day(-12), "Complete the online assessment", day(5)),
      app(4, "Vandelay Industries", "Operations Intern", "New York", "Submitted", day(-15), wait, "Not set"),
      app(3, "Pied Piper", "Data Intern", "Remote", "Submitted", day(-18), wait, "Not set"),
      app(2, "Prestige Worldwide", "Marketing Intern", "Springfield", "Rejected", day(-25), "None", "Not set"),
      app(1, "Dunder Mifflin", "Sales Intern", "Scranton", "Rejected", day(-28), "None", "Not set"),
    ].join("\n"),
    "leads/PEOPLE.md": `| Person | Company | Group | What happened | Lead ID | Notes |
| --- | --- | --- | --- | --- | --- |
| Jamie Rivers | Acme | Talked with | 20-minute call about the design team | LEAD-001 | [Notes](../interviews/JAMIE_RIVERS_${day(-1)}.md) |
| Marcus Lake | Initech | Talked with | Met at a campus event | LEAD-002 | None |
| Priya Stone | Globex | Messaged | Asked for a coffee chat | LEAD-003 | None |
| Elena Brook | Hooli | Request pending | Product manager | LEAD-004 | None |
`,
    "leads/CONTACT_TRACKER.md": "| LEAD-001 |\n| LEAD-002 |\n| LEAD-003 |\n| LEAD-004 |\n",
    "roles/JOBS_TO_APPLY.md": `### Found ${day(-2)}

| Job ID | Company | Role | Location | Status | Next action / date |
| --- | --- | --- | --- | --- | --- |
| JOB-009 | Wayne Enterprises | Technology Intern | Gotham | [Official posting](https://example.com/jobs/9) | Compare with resume / ${day(3)} |
| JOB-010 | Stark Industries | Product Analyst Intern | Remote | [Official posting](https://example.com/jobs/10) | Check the start date / ${day(4)} |
`,
    "TO_DO.md": "## Don't forget\n\n- [ ] **Add the new project to the portfolio**\n- [ ] **Ask Marcus Lake for a book recommendation**\n",
    [`WEEK_PLAN_${iso(monday)}.md`]:
      "# This week\n\n" +
      plan
        .map((items, n) => {
          const d = shift(n - sinceMonday);
          const list = items.map(([mark, text]) => `- [${mark}] ${text}`).join("\n");
          return `### ${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}\n\n${list}\n`;
        })
        .join("\n"),
    [`interviews/JAMIE_RIVERS_${day(-1)}.md`]:
      "# Call with Jamie Rivers\n\n- The team is small and values clear writing.\n- Bring one project and explain the tradeoffs.\n",
  };
  return { state, files };
}

/** Starts the app on its own port with the sample data in a temporary folder. */
export async function startDemo({ port, today }) {
  const dir = mkdtempSync(join(tmpdir(), "daily-compass-demo-"));
  const { state, files } = demoData(today);
  const store = openStore(join(dir, "data", "compass.sqlite"));
  store.save(state, 0);
  store.close();
  for (const [path, text] of Object.entries(files)) {
    const file = join(dir, "job-hunt", path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
  const server = spawn(process.execPath, ["server/index.mjs"], {
    cwd: root,
    env: {
      ...process.env,
      HOST: "127.0.0.1",
      PORT: String(port),
      COMPASS_DATA_DIR: join(dir, "data"),
      JOB_HUNT_DIR: join(dir, "job-hunt"),
    },
    stdio: ["ignore", "ignore", "inherit"],
  });
  const exited = new Promise((done) => server.once("exit", done));
  const stop = async () => {
    server.kill();
    await exited;
    rmSync(dir, { recursive: true, force: true });
  };
  const url = `http://localhost:${port}`;
  for (let tries = 0; tries < 50; tries++) {
    await new Promise((done) => setTimeout(done, 100));
    if (server.exitCode !== null) break;
    try {
      const saved = await (await fetch(`${url}/api/state`)).json();
      // Another app may already hold this port. Only continue with sample data.
      if (saved.state?.tasks?.[0]?.id === "demo-1") return { url, stop, exited };
    } catch {
      // Not ready yet.
    }
  }
  await stop();
  throw Error(`Couldn't start the demo. Is port ${port} already in use?`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { url, stop, exited } = await startDemo({
    port: Number(process.env.PORT || 4318),
    today: iso(new Date()),
  });
  console.log(`Demo with made-up data → ${url}\nPress Ctrl+C to stop. Changes are not kept.`);
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  await exited;
}
