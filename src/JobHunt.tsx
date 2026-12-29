import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { AlertTriangle, ArrowUpRight, Check, RotateCcw, X } from "lucide-react";
type Application = {
  key: string;
  id: string;
  company: string;
  role: string;
  count: number;
  location: string;
  status: string;
  submitted: string;
  next: string;
  due: string;
  note: string;
  files: { label: string; path: string }[];
};
type Job = {
  key: string;
  id: string;
  company: string;
  role: string;
  location: string;
  status: string;
  next: string;
  found: string;
  link: string;
  group: "recent" | "older" | "passed";
};
type Person = {
  key: string;
  name: string;
  company: string;
  group: string;
  detail: string;
  note: string;
};
type PlanItem = { text: string; done: boolean | null };
type Data = {
  available: boolean;
  warnings: string[];
  applications: Application[];
  people: Person[];
  jobs: Job[];
  plan: {
    title: string;
    start: string;
    sections: { title: string; date: string; items: PlanItem[] }[];
  } | null;
  openLoops: string[];
  notes: { path: string; title: string; date: string }[];
};
const WAITING = ["Submitted", "Assessment", "Interviewing", "Offer"];
const FILTERS: [string, (a: Application) => boolean][] = [
  ["All", () => true],
  ["To finish", (a) => a.status === "Preparing"],
  ["Waiting to hear", (a) => WAITING.includes(a.status)],
  ["Rejected", (a) => a.status === "Rejected"],
  ["Not applying", (a) => ["Not applying", "Closed"].includes(a.status)],
];
const GROUPS: [string, string][] = [
  ["Talked with", "You had a conversation or they replied."],
  ["Messaged", "You reached out. No reply is on record."],
  ["Request pending", "Your LinkedIn request hasn't been accepted yet."],
  ["Not contacted", "People found or suggested. Nothing sent."],
  ["Colleague or reference", "Not networking contacts."],
];
const total = (list: Application[]) => list.reduce((n, a) => n + a.count, 0);
const short = (date: string) =>
  new Date(date + "T12:00:00").toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
const has = (query: string, ...text: string[]) =>
  query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.join(" ").toLowerCase().includes(word));
const fileUrl = (path: string) =>
  `/api/job-hunt/file?path=${encodeURIComponent(path)}`;

export default function JobHunt({ today }: { today: string }) {
  const [data, setData] = useState<Data | null>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false),
    [tab, setTab] = useState("overview"),
    [filter, setFilter] = useState("All"),
    [query, setQuery] = useState(""),
    [note, setNote] = useState<{ title: string; text: string } | null>(null);
  async function load() {
    setLoading(true);
    try {
      const r = await fetch(`/api/job-hunt?today=${today}`);
      if (!r.ok) throw Error();
      setData(await r.json());
      setError("");
    } catch {
      setError("Couldn't load your job-hunt files. Try Refresh.");
    }
    setLoading(false);
  }
  useEffect(() => {
    if (today) load();
  }, [today]);
  function go(next: string, status = "All") {
    setTab(next);
    setFilter(status);
    setQuery("");
    setNote(null);
  }
  async function openNote(path: string, title: string) {
    try {
      const r = await fetch(fileUrl(path));
      if (!r.ok) throw Error();
      setNote({ title, text: (await r.json()).text });
      setTab("notes");
      setQuery("");
    } catch {
      setError("Couldn't open that note.");
    }
  }
  if (!data)
    return (
      <div className="secondary-view">
        <p className="empty-line" role={error ? "alert" : "status"}>
          {error || "Loading your job hunt…"}
        </p>
        {error && (
          <button className="solid-button" onClick={load}>
            Refresh
          </button>
        )}
      </div>
    );
  if (!data.available)
    return (
      <div className="secondary-view">
        <Warnings list={data.warnings} />
      </div>
    );
  const { applications, people, plan } = data;
  const jobs = data.jobs.filter((j) => j.group === "recent");
  const talked = people.filter((p) => p.group === "Talked with");
  const sent = applications.filter((a) =>
    [...WAITING, "Accepted", "Rejected"].includes(a.status),
  );
  const count = (name: string) =>
    total(applications.filter(FILTERS.find(([f]) => f === name)![1]));
  const tiles: [string, number, () => void][] = [
    ["Applications sent", total(sent), () => go("applications")],
    [
      "Waiting to hear",
      count("Waiting to hear"),
      () => go("applications", "Waiting to hear"),
    ],
    ["To finish", count("To finish"), () => go("applications", "To finish")],
    ["Rejected", count("Rejected"), () => go("applications", "Rejected")],
    ["Saved jobs", jobs.length, () => go("jobs")],
    ["People talked with", talked.length, () => go("people")],
  ];
  const actions = applications
    .filter(
      (a) =>
        a.next &&
        a.next !== "Wait for a response" &&
        [...WAITING, "Preparing"].includes(a.status),
    )
    .sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"));
  const shown = applications
    .filter(FILTERS.find(([f]) => f === filter)![1])
    .filter((a) => has(query, a.company, a.role, a.location, a.status, a.id))
    .sort((a, b) => b.id.replace("No ID", "").localeCompare(a.id.replace("No ID", "")));
  const search = (label: string) => (
    <input
      className="jh-search"
      type="search"
      aria-label={label}
      placeholder={label}
      value={query}
      onChange={(e) => setQuery(e.target.value)}
    />
  );
  return (
    <div className="secondary-view job-hunt">
      <Warnings list={error ? [error, ...data.warnings] : data.warnings} />
      <div className="jh-bar">
        <div className="task-tabs" role="tablist" aria-label="Job hunt views">
          {[
            ["overview", "Overview"],
            ["applications", "Applications"],
            ["jobs", "Saved jobs"],
            ["people", "People"],
            ["notes", "Notes"],
          ].map(([key, label]) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              className={tab === key ? "active" : ""}
              onClick={() => go(key)}
            >
              {label}
            </button>
          ))}
        </div>
        <button className="jh-refresh" onClick={load} disabled={loading}>
          <RotateCcw size={12} />
          {loading ? "Loading…" : "Refresh"}
        </button>
      </div>

      {tab === "overview" && (
        <>
          <div className="jh-tiles">
            {tiles.map(([label, value, open]) => (
              <button key={label} onClick={open}>
                <strong>{value}</strong>
                <span>{label}</span>
              </button>
            ))}
          </div>
          <div className="jh-columns">
            <section>
              <h2>{plan?.title || "This week"}</h2>
              {plan ? (
                <Plan plan={plan} today={today} />
              ) : (
                <p className="empty-line">No week plan yet.</p>
              )}
            </section>
            <section>
              <h2>Applications that need you</h2>
              {actions.map((a) => (
                <div className="jh-action" key={a.key}>
                  <div>
                    <h3>{a.company}</h3>
                    <p>{a.next}</p>
                  </div>
                  <Due date={a.due} today={today} />
                </div>
              ))}
              {!actions.length && (
                <p className="empty-line">Nothing needs you right now.</p>
              )}
              {data.openLoops.length > 0 && (
                <>
                  <h2 className="jh-gap">Don't forget</h2>
                  <ul className="jh-list">
                    {data.openLoops.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          </div>
        </>
      )}

      {tab === "applications" && (
        <>
          <div className="jh-filters">
            {search("Search company, role or city")}
            <div role="group" aria-label="Filter by status">
              {FILTERS.map(([name]) => (
                <button
                  key={name}
                  aria-pressed={filter === name}
                  onClick={() => setFilter(name)}
                >
                  {name} <span>{count(name)}</span>
                </button>
              ))}
            </div>
          </div>
          <p className="jh-hint">
            Newest first. A row that lists several roles counts each one.
          </p>
          {shown.map((a) => (
            <article className="jh-row" key={a.key}>
              <div>
                <h3>{a.company}</h3>
                <p>{a.role}</p>
                <small>
                  {[a.id, a.location, a.submitted && `Sent ${short(a.submitted)}`]
                    .filter((x) => x && x !== "Not recorded")
                    .join(" · ")}
                </small>
              </div>
              <div>
                {a.next && <p>{a.next}</p>}
                {a.note && <small>{a.note}</small>}
                {a.files.length > 0 && (
                  <span className="jh-links">
                    {a.files.map((f) => (
                      <a
                        key={f.path}
                        href={fileUrl(f.path)}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`${f.label} for ${a.company}, ${a.role}`}
                      >
                        {f.label}
                      </a>
                    ))}
                  </span>
                )}
              </div>
              <div className="jh-side">
                <Status value={a.status} />
                {a.due && <Due date={a.due} today={today} />}
              </div>
            </article>
          ))}
          {!shown.length && <p className="empty-line">No applications match.</p>}
        </>
      )}

      {tab === "jobs" && (
        <>
          <div className="jh-filters">{search("Search saved jobs")}</div>
          <p className="jh-hint">
            Jobs you saved but haven't started. Check that each is still open.
          </p>
          <Jobs
            title="Found in the last 30 days"
            list={jobs.filter((j) => has(query, j.company, j.role, j.location))}
          />
          {(
            [
              ["older", "Older leads, probably out of date"],
              ["passed", "Skipped or low priority"],
            ] as const
          ).map(([group, title]) => {
            const list = data.jobs.filter(
              (j) =>
                j.group === group && has(query, j.company, j.role, j.location),
            );
            return (
              list.length > 0 && (
                <details className="jh-more" key={group} open={query ? true : undefined}>
                  <summary>
                    {title} ({list.length})
                  </summary>
                  <Jobs list={list} />
                </details>
              )
            );
          })}
        </>
      )}

      {tab === "people" && (
        <>
          <div className="jh-filters">{search("Search people or companies")}</div>
          {GROUPS.map(([group, hint]) => {
            const list = people.filter(
              (p) => p.group === group && has(query, p.name, p.company, p.detail),
            );
            return (
              list.length > 0 && (
                <section className="jh-people" key={group}>
                  <h2>
                    {group} <span>{list.length}</span>
                  </h2>
                  <p className="jh-hint">{hint}</p>
                  {list.map((p) => (
                    <div className="jh-person" key={p.key}>
                      <strong>{p.name}</strong>
                      <span
                        className={p.company === "Not recorded" ? "unknown" : ""}
                      >
                        {p.company === "Not recorded"
                          ? "Company not recorded"
                          : p.company}
                      </span>
                      <p>
                        {p.detail}{" "}
                        {p.note && (
                          <button
                            className="jh-link"
                            onClick={() => openNote(p.note, p.name)}
                          >
                            Read notes
                          </button>
                        )}
                      </p>
                    </div>
                  ))}
                </section>
              )
            );
          })}
          {!people.some((p) => has(query, p.name, p.company, p.detail)) && (
            <p className="empty-line">No people match.</p>
          )}
        </>
      )}

      {tab === "notes" &&
        (note ? (
          <article className="jh-note">
            <button className="jh-refresh" onClick={() => setNote(null)}>
              <X size={13} /> Close note
            </button>
            <Markdown text={note.text} />
          </article>
        ) : (
          <>
            <p className="jh-hint">Call notes, interview prep and advice.</p>
            {data.notes.map((n) => (
              <button
                className="jh-note-row"
                key={n.path}
                onClick={() => openNote(n.path, n.title)}
              >
                <span>{n.title}</span>
                <small>{n.date && short(n.date)}</small>
              </button>
            ))}
          </>
        ))}
    </div>
  );
}

function Warnings({ list }: { list: string[] }) {
  if (!list.length) return null;
  return (
    <div className="jh-warning" role="alert">
      <AlertTriangle size={15} aria-hidden="true" />
      <div>
        <strong>Some of this may be out of date</strong>
        {list.map((w) => (
          <p key={w}>{w}</p>
        ))}
      </div>
    </div>
  );
}
function Status({ value }: { value: string }) {
  return (
    <span className={`jh-status s-${value.toLowerCase().replace(/\s/g, "-")}`}>
      {value === "Preparing" ? "To finish" : value}
    </span>
  );
}
function Due({ date, today }: { date: string; today: string }) {
  if (!date) return <small className="jh-due">No date</small>;
  const late = date < today;
  return (
    <small className={late ? "jh-due late" : "jh-due"}>
      {late ? "Was due " : date === today ? "Today, " : "By "}
      {short(date)}
    </small>
  );
}
function Plan({ plan, today }: { plan: NonNullable<Data["plan"]>; today: string }) {
  const days = plan.sections.filter((s) => s.date);
  const other = plan.sections.filter((s) => !s.date);
  const later = days.filter((d) => d.date > today);
  const past = days.filter((d) => d.date < today);
  const now = days.find((d) => d.date === today);
  const ended = days.length > 0 && !now && !later.length;
  return (
    <>
      {ended && (
        <p className="jh-hint">This plan has ended. Add a new week plan file to replace it.</p>
      )}
      {now && <Section s={now} label="Today" open />}
      {later.map((s, i) => (
        <Section key={s.title} s={s} open={!now && i === 0} />
      ))}
      {other.map((s) => (
        <Section key={s.title} s={s} />
      ))}
      {past.length > 0 && (
        <details className="jh-day">
          <summary>Earlier this week</summary>
          {past.map((s) => (
            <div key={s.title}>
              <h3>{s.title}</h3>
              <Checklist items={s.items} />
            </div>
          ))}
        </details>
      )}
      <p className="jh-hint">To check something off, edit the week plan file, then choose Refresh.</p>
    </>
  );
}
function Section({
  s,
  label,
  open,
}: {
  s: { title: string; items: PlanItem[] };
  label?: string;
  open?: boolean;
}) {
  const tasks = s.items.filter((i) => i.done !== null);
  return (
    <details className="jh-day" open={open}>
      <summary>
        {label && <b>{label}</b>}
        {s.title}
        <small>
          {tasks.filter((i) => i.done).length}/{tasks.length}
        </small>
      </summary>
      <Checklist items={s.items} />
    </details>
  );
}
function Checklist({ items }: { items: PlanItem[] }) {
  return (
    <ul className="jh-check">
      {items.map((i, n) => (
        <li key={n} className={i.done ? "done" : ""}>
          <i aria-hidden="true">{i.done && <Check size={10} />}</i>
          <span>
            {i.done && <span className="jh-sr">Done: </span>}
            {i.text}
          </span>
        </li>
      ))}
    </ul>
  );
}
function Jobs({ title, list }: { title?: string; list: Job[] }) {
  return (
    <>
      {title && (
        <h2>
          {title} <span className="jh-count">{list.length}</span>
        </h2>
      )}
      {list.map((j) => (
        <article className="jh-row" key={j.key}>
          <div>
            <h3>{j.company}</h3>
            <p>{j.role}</p>
            <small>
              {[j.id, j.location, j.found && `Saved ${short(j.found)}`]
                .filter(Boolean)
                .join(" · ")}
            </small>
          </div>
          <div>
            {j.next && <p>{j.next}</p>}
            {j.status && <small>{j.status}</small>}
          </div>
          <div className="jh-side">
            {j.link && (
              <a className="jh-posting" href={j.link} target="_blank" rel="noreferrer">
                Posting <ArrowUpRight size={12} />
              </a>
            )}
          </div>
        </article>
      ))}
      {title && !list.length && <p className="empty-line">No saved jobs match.</p>}
    </>
  );
}
/** Bold text and web links only; links between Markdown files show as text. */
function inline(text: string): ReactNode[] {
  return text
    .split(/(\*\*[^*]+\*\*|\[[^\]]*\]\([^)]*\))/)
    .map((part, i) => {
      if (part.startsWith("**")) return <b key={i}>{part.slice(2, -2)}</b>;
      const link = part.match(/^\[([^\]]*)\]\(([^)]*)\)$/);
      if (!link) return part.replace(/`/g, "");
      return /^https?:\/\//.test(link[2]) ? (
        <a key={i} href={link[2]} target="_blank" rel="noreferrer">
          {link[1]}
        </a>
      ) : (
        link[1]
      );
    });
}
function Markdown({ text }: { text: string }) {
  return (
    <>
      {text.split(/\r?\n/).map((line, i) => {
        const heading = line.match(/^(#+) (.+)/);
        if (heading)
          return heading[1].length === 1 ? (
            <h2 key={i}>{inline(heading[2])}</h2>
          ) : (
            <h3 key={i}>{inline(heading[2])}</h3>
          );
        const item = line.match(/^(\s*)(?:[-*]|(\d+)\.) (?:\[[ xX]\] )?(.+)/);
        if (item)
          return (
            <p
              key={i}
              className="jh-bullet"
              style={{ marginLeft: Math.min(item[1].length, 6) * 6 }}
            >
              <span aria-hidden="true">{item[2] ? `${item[2]}.` : "•"}</span>
              <span>{inline(item[3])}</span>
            </p>
          );
        if (/^\s*\|[\s:|-]+\|\s*$/.test(line) || /^\s*(-{3,})?\s*$/.test(line))
          return null;
        if (/^\s*\|/.test(line))
          return (
            <p key={i} className="jh-tablerow">
              {inline(line.trim().replace(/^\||\|$/g, "").trim().replace(/\s*\|\s*/g, " · "))}
            </p>
          );
        return <p key={i}>{inline(line.replace(/^> ?/, ""))}</p>;
      })}
    </>
  );
}
