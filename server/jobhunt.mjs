// Reads the job-hunt Markdown folder. Read-only: nothing here writes to disk.
import { readFile, readdir, realpath } from "node:fs/promises";
import { join, sep } from "node:path";

export const APP_STATUSES = [
  "Preparing",
  "Submitted",
  "Assessment",
  "Interviewing",
  "Offer",
  "Accepted",
  "Rejected",
  "Not applying",
  "Closed",
];
export const PEOPLE_GROUPS = [
  "Talked with",
  "Messaged",
  "Request pending",
  "Not contacted",
  "Colleague or reference",
];
const PDF = /^applications\/(APP-\d{3}-[a-z0-9-]+)\/output\/pdf\/[\w.-]+\.pdf$/;
const NOTE = /^interviews\/[\w-]+\.md$/;

/** Hide contact details and GPA values before anything leaves the server. */
export function scrub(text) {
  return text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[email hidden]")
    .replace(/(?<![\d/-])\(?\d{3}\)?[-. ]\d{3}[-. ]\d{4}(?!\d)/g, "[phone hidden]")
    .replace(/(GPA\D{0,20})\d\.\d+(?![\d+])/gi, "$1[hidden]")
    .replace(/\d\.\d+(?![\d+])(\D{0,20}GPA)/gi, "[hidden]$1");
}
export function plain(text = "") {
  return scrub(
    text
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/\*\*|`/g, "")
      .replace(/^\s*None\s*$/, "")
      .trim(),
  );
}
const cells = (line) =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split(/(?<!\\)\|/)
    .map((c) => c.replace(/\\\|/g, "|").trim());

/** Every Markdown table as { heading, rows: [{ column: value }] }. */
export function tables(markdown) {
  const out = [];
  const lines = markdown.split(/\r?\n/);
  let heading = "";
  for (let i = 0; i < lines.length; i++) {
    if (/^#{1,6} /.test(lines[i])) heading = lines[i].replace(/^#+ /, "");
    if (!/^\s*\|/.test(lines[i]) || !/^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1] || ""))
      continue;
    const head = cells(lines[i]);
    const rows = [];
    // Some tables have blank lines between rows; keep reading past them unless
    // the next row starts a new table.
    for (i += 2; i < lines.length; i++) {
      if (!lines[i].trim()) {
        const next = lines.findIndex((l, n) => n > i && l.trim());
        if (
          next < 0 ||
          !/^\s*\|/.test(lines[next]) ||
          /^\s*\|[\s:|-]+\|\s*$/.test(lines[next + 1] || "")
        )
          break;
        continue;
      }
      if (!/^\s*\|/.test(lines[i])) break;
      const values = cells(lines[i]);
      rows.push(Object.fromEntries(head.map((h, n) => [h, values[n] || ""])));
    }
    i--;
    out.push({ heading, head, rows });
  }
  return out;
}
const isoDate = (s = "") => s.match(/\d{4}-\d{2}-\d{2}/)?.[0] || "";
const httpLink = (s = "") => s.match(/\]\((https?:\/\/[^)\s]+)\)/)?.[1] || "";

export function parseApplications(markdown) {
  const table = tables(markdown).find((t) => t.head[0] === "App ID");
  return (table?.rows || []).map((r, n) => ({
    key: `${r["App ID"]}-${n}`,
    id: plain(r["App ID"]),
    jobs: r["Job ID"].match(/JOB-\d+/g) || [],
    company: plain(r.Company),
    role: plain(r.Role),
    count: Number(r.Role.match(/^(\d+) roles?:/)?.[1] || 1),
    location: plain(r.Location),
    status: plain(r.Status),
    submitted: isoDate(r.Submitted),
    next: plain(r["Next action"]),
    due: isoDate(r["Next-action date"]),
    note: plain(r.Note),
    folder: r.Folder?.match(/\]\(([^)/]+)\/\)/)?.[1] || "",
  }));
}
export function parsePeople(markdown) {
  const table = tables(markdown).find((t) => t.head[0] === "Person");
  return (table?.rows || []).map((r, n) => {
    const note = r.Notes?.match(/\]\(\.\.\/(interviews\/[\w-]+\.md)\)/)?.[1];
    return {
      key: `${n}`,
      name: plain(r.Person),
      company: plain(r.Company),
      group: plain(r.Group),
      detail: plain(r["What happened"]),
      lead: r["Lead ID"].match(/LEAD-\d+/)?.[0] || "",
      note: note && NOTE.test(note) ? note : "",
    };
  });
}
/** Saved jobs with no application yet. Later rows for the same job win. */
export function parseSavedJobs(markdown, appliedJobs, today) {
  const cutoff = new Date(`${today}T12:00:00Z`);
  cutoff.setUTCDate(cutoff.getUTCDate() - 30);
  const recentFrom = cutoff.toISOString().slice(0, 10);
  const jobs = new Map();
  for (const t of tables(markdown)) {
    if (t.head[0] !== "Job ID") continue;
    const listed = isoDate(t.heading);
    for (const r of t.rows) {
      const id = r["Job ID"].match(/JOB-\d+/)?.[0];
      if (!id || appliedJobs.has(id)) continue;
      const company = plain(r.Company);
      const [next, due] = (r["Next action / date"] || "").split(/ \/ (?=[^/]*$)/);
      const status = plain(r.Status);
      const checked = status.match(/checked (\d{4}-\d{2}-\d{2})/)?.[1] || "";
      const found = [listed, checked].sort().pop();
      jobs.set(`${id} ${company.split(" ")[0]}`, {
        key: `${id} ${company}`,
        id,
        company,
        role: plain(r.Role || r["Reported role"]),
        location: plain(r.Location || r["Reported location"]),
        status,
        next: plain(next),
        due: isoDate(due),
        found,
        link: httpLink(r.Status),
        group: /^(Skipped|Deprioritized)/i.test(status)
          ? "passed"
          : found && found >= recentFrom
            ? "recent"
            : "older",
      });
    }
  }
  return [...jobs.values()].sort((a, b) => b.id.localeCompare(a.id));
}
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
/** Checklist sections of the week plan; day sections also get a date. */
export function parsePlan(markdown, startDate) {
  const sections = [];
  let title = "";
  let current = null;
  for (const line of markdown.split(/\r?\n/)) {
    const h = line.match(/^(#{1,3}) (.+)/);
    if (h) {
      if (h[1] === "#") title = plain(h[2]);
      else {
        const m = h[2].match(/\b([A-Z][a-z]{2}) (\d{1,2})\b/);
        const month = m ? MONTHS.indexOf(m[1]) : -1;
        let date = "";
        if (h[1] === "###" && month >= 0 && startDate) {
          const md = `${String(month + 1).padStart(2, "0")}-${m[2].padStart(2, "0")}`;
          const year = Number(startDate.slice(0, 4));
          date = `${md < startDate.slice(5) ? year + 1 : year}-${md}`;
        }
        current = { title: plain(h[2]), date, items: [] };
        sections.push(current);
      }
      continue;
    }
    const item = line.match(/^\s*- (?:\[([ xX])\] )?(.+)/);
    if (item && current)
      current.items.push({
        text: plain(item[2]),
        done: item[1] === undefined ? null : item[1] !== " ",
      });
  }
  return {
    title,
    sections: sections.filter((s) => s.items.some((i) => i.done !== null)),
  };
}
/** Unchecked items under "Don't forget" in TO_DO.md. */
export function parseOpenLoops(markdown) {
  const part = markdown.split(/^## /m).find((s) => /^Don.t forget/.test(s)) || "";
  return [...part.matchAll(/^- \[ \] (.+)$/gm)].map((m) => {
    const bold = m[1].match(/^\*\*(.+?)\*\*/);
    return plain(bold ? bold[1] : m[1]);
  });
}

async function read(root, path) {
  try {
    return await readFile(join(root, path), "utf8");
  } catch {
    return null;
  }
}
async function list(root, path) {
  try {
    return await readdir(join(root, path), { withFileTypes: true });
  } catch {
    return [];
  }
}

export async function loadJobHunt(root, today) {
  const warnings = [];
  const need = async (path) => {
    const text = await read(root, path);
    if (text === null) warnings.push(`Couldn't read ${path}.`);
    return text || "";
  };
  if (!(await list(root, ".")).length)
    return {
      available: false,
      warnings: ["No job-hunt folder is connected. This tab is optional; the README explains how to set it up."],
    };
  const [index, peopleText, contacts, jobsText, todo] = await Promise.all(
    [
      "applications/STATUS_INDEX.md",
      "leads/PEOPLE.md",
      "leads/CONTACT_TRACKER.md",
      "roles/JOBS_TO_APPLY.md",
      "TO_DO.md",
    ].map(need),
  );

  const applications = parseApplications(index);
  const folders = (await list(root, "applications"))
    .filter((d) => d.isDirectory() && d.name.startsWith("APP-"))
    .map((d) => d.name);
  const indexed = new Set(applications.map((a) => a.folder).filter(Boolean));
  const missing = folders.filter((f) => !indexed.has(f));
  if (missing.length)
    warnings.push(
      `Applications missing from the list: ${missing.join(", ")}. Add them to STATUS_INDEX.md.`,
    );
  const gone = [...indexed].filter((f) => !folders.includes(f));
  if (gone.length) warnings.push(`Application folders not found: ${gone.join(", ")}.`);
  const oddStatus = applications.filter((a) => !APP_STATUSES.includes(a.status));
  if (oddStatus.length)
    warnings.push(
      `Unrecognized status for: ${oddStatus.map((a) => `${a.id} ${a.company}`).join(", ")}.`,
    );
  for (const a of applications)
    a.files = (await listPdfs(root, a.folder)).map((name) => ({
      label: /Cover_Letter/i.test(name)
        ? "Cover letter"
        : /Resume/i.test(name)
          ? "Resume"
          : "Application",
      path: `applications/${a.folder}/output/pdf/${name}`,
    }));

  const people = parsePeople(peopleText);
  const known = new Set(people.map((p) => p.lead).filter(Boolean));
  const leads = new Set(
    [...contacts.matchAll(/^\|\s*(LEAD-\d+)/gm)].map((m) => m[1]),
  );
  const lost = [...leads].filter((l) => !known.has(l));
  if (lost.length)
    warnings.push(
      `People missing from the list: ${lost.join(", ")}. Add them to PEOPLE.md.`,
    );
  const oddGroup = people.filter((p) => !PEOPLE_GROUPS.includes(p.group));
  if (oddGroup.length)
    warnings.push(`Unrecognized group for: ${oddGroup.map((p) => p.name).join(", ")}.`);

  const planFile = (await list(root, "."))
    .map((d) => d.name)
    .filter((n) => /^WEEK_PLAN_\d{4}-\d{2}-\d{2}\.md$/.test(n))
    .sort()
    .pop();
  const start = isoDate(planFile);
  const plan = planFile
    ? { start, ...parsePlan(await need(planFile), start) }
    : null;

  const notes = [];
  for (const d of await list(root, "interviews")) {
    const path = `interviews/${d.name}`;
    if (!d.isFile() || !NOTE.test(path)) continue;
    const text = await read(root, path);
    notes.push({
      path,
      title: plain(text?.match(/^# (.+)/m)?.[1] || d.name),
      date: isoDate(d.name),
    });
  }
  notes.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));

  return {
    available: true,
    warnings,
    applications,
    people,
    jobs: parseSavedJobs(
      jobsText,
      new Set(applications.flatMap((a) => a.jobs)),
      today,
    ),
    plan,
    openLoops: parseOpenLoops(todo),
    notes,
  };
}
async function listPdfs(root, folder) {
  if (!folder) return [];
  return (await list(root, `applications/${folder}/output/pdf`))
    .filter((d) => d.isFile() && PDF.test(`applications/${folder}/output/pdf/${d.name}`))
    .map((d) => d.name)
    .sort()
    .reverse();
}

/**
 * Only two kinds of file can be opened: PDFs of applications in the index, and
 * interview notes. Returns null for anything else, including links that lead
 * outside the folder.
 */
export async function openJobHuntFile(root, path) {
  const pdf = path.match(PDF);
  if (!pdf && !NOTE.test(path)) return null;
  if (pdf) {
    const index = await read(root, "applications/STATUS_INDEX.md");
    if (!parseApplications(index || "").some((a) => a.folder === pdf[1])) return null;
  }
  try {
    const base = await realpath(root);
    const real = await realpath(join(root, path));
    if (real !== join(base, ...path.split("/")) || !real.startsWith(base + sep)) return null;
    if (pdf) return { type: "application/pdf", body: await readFile(real) };
    return { type: "text", body: scrub(await readFile(real, "utf8")) };
  } catch {
    return null;
  }
}
