import { useEffect, useState, useRef } from "react";
import {
  Compass,
  ArrowUpRight,
  Plus,
  Check,
  GripVertical,
  MoreHorizontal,
  X,
  Trash2,
  Pencil,
  Download,
  Upload,
  Target,
  RotateCcw,
  Undo2,
} from "lucide-react";
import JobHunt from "./JobHunt";
type Item = { id: string; [key: string]: any };
type State = {
  tasks: Item[];
  areas: string[];
  routines: Item[];
  followups: Item[];
  goals: Item[];
  visions: Item[];
  improvements: Item[];
  days: Record<
    string,
    {
      done: string[];
      short: boolean;
      notes?: string;
      focusId?: string; // A task or a daily process step
      stepNotes?: Record<string, string>; // Working notes by step id
    }
  >;
  events: Item[];
};
const uid = () => crypto.randomUUID();
const localDate = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const initial: State = {
  tasks: [],
  areas: ["Career", "Learning", "Wellbeing", "Relationships", "Personal"],
  routines: [
    {
      id: "orient",
      title: "Find your direction",
      note: "Check your calendar. Choose one meaningful priority.",
      area: "Personal",
      baseline: true,
    },
    {
      id: "connect",
      title: "Make a connection",
      note: "Reach out thoughtfully or move a conversation forward.",
      area: "Career",
      baseline: true,
    },
    {
      id: "advance",
      title: "Move something forward",
      note: "Give an application, project or skill a focused block of time.",
      area: "Career",
      baseline: true,
    },
    {
      id: "grow",
      title: "Invest in yourself",
      note: "Practice an interview story, learn, or step outside.",
      area: "Learning",
      baseline: false,
    },
    {
      id: "close",
      title: "Plan the next step",
      note: "Leave a clear next action for tomorrow.",
      area: "Personal",
      baseline: true,
    },
  ],
  followups: [],
  goals: [
    {
      id: "contacts",
      title: "Thoughtful connections",
      area: "Career",
      kind: "Action",
      target: 10,
      period: "week",
      start: localDate(),
      baseline: 0,
    },
    {
      id: "practice",
      title: "Practice interview stories",
      area: "Learning",
      kind: "Action",
      target: 2,
      period: "week",
      start: localDate(),
      baseline: 0,
    },
    {
      id: "interviews",
      title: "Conversations that open doors",
      area: "Career",
      kind: "Outcome",
      target: 3,
      period: "total",
      start: localDate(),
      baseline: 0,
    },
  ],
  visions: [
    {
      id: "city",
      title: "Build a life you love",
      note: "Meaningful work. New connections. A place to call home.",
      area: "Career",
      style: "city",
      image: "",
    },
    {
      id: "space",
      title: "Make room for a full life",
      note: "Stay curious. Spend time outside. Be present with people.",
      area: "Personal",
      style: "mountain",
      image: "",
    },
  ],
  improvements: [],
  days: {},
  events: [],
};
function validate(s: any): s is State {
  return (
    s &&
    [
      "areas",
      "routines",
      "followups",
      "goals",
      "visions",
      "improvements",
      "events",
    ].every((k) => Array.isArray(s[k])) &&
    s.days &&
    typeof s.days === "object"
  );
}
function normalize(s: State): State {
  return {
    ...s,
    tasks: s.tasks || [],
    routines: s.routines.map((r) =>
      r.id === "close" && r.title === "Notice what you did"
        ? {
            ...r,
            title: "Plan the next step",
            note: "Leave a clear next action for tomorrow.",
          }
        : r,
    ),
  };
}
function Scene({ kind }: { kind: string }) {
  return (
    <svg
      className="scene"
      viewBox="0 0 500 330"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {kind === "city" ? (
        <>
          <defs>
            <linearGradient id="sky" x2="0" y2="1">
              <stop stopColor="#a5b9bc" />
              <stop offset="1" stopColor="#e8ceab" />
            </linearGradient>
          </defs>
          <rect width="500" height="330" fill="url(#sky)" />
          <circle cx="365" cy="87" r="35" fill="#f5e5c2" />
          <path
            d="M0 244 44 235 44 176 75 176 75 231 100 231 100 148 116 148 116 113 123 104 130 113 130 148 148 148 148 241 165 241 165 182 192 182 192 236 215 236 215 119 229 119 229 72 232 65 235 72 235 119 252 119 252 235 269 235 269 163 300 143 320 163 320 239 338 239 338 188 352 188 352 161 371 161 371 188 385 188 385 249 409 249 409 210 442 210 442 241 500 241 500 330 0 330Z"
            fill="#536561"
          />
          <path d="M0 286 Q120 250 250 281 T500 275V330H0" fill="#344b43" />
          {[108, 137, 223, 243, 279, 300, 347, 370].map((x, i) => (
            <path
              key={i}
              d={`M${x} 194v30`}
              stroke="#ddc99c"
              strokeWidth="3"
              strokeDasharray="4 6"
            />
          ))}
        </>
      ) : (
        <>
          <rect width="500" height="330" fill="#bfcac2" />
          <circle cx="380" cy="65" r="32" fill="#f5ead3" />
          <path d="m0 230 148-190 150 205 90-114 112 123v76H0" fill="#82998a" />
          <path d="m91 112 57-72 56 77-55-23Z" fill="#e7e8dc" />
          <path
            d="m0 290 176-164 150 204H0m215 40 143-121 142 112v79H215"
            fill="#4f715f"
          />
          <path d="m190 330 48-96 35 48 35 48" fill="#e6cfaa" />
          <path d="m0 310 500-9v29H0" fill="#365648" />
        </>
      )}
    </svg>
  );
}
export default function App() {
  const [s, setS] = useState<State>(initial),
    [loaded, setLoaded] = useState(false),
    [status, setStatus] = useState("Loading your space…"),
    [error, setError] = useState(""),
    [page, setPage] = useState("today"),
    [filter, setFilter] = useState("All areas"),
    [followTab, setFollowTab] = useState("next"),
    [modal, setModal] = useState<{ kind: string; item?: Item } | null>(null),
    [draft, setDraft] = useState<any>({}),
    [dayKey, setDayKey] = useState(""),
    [history, setHistory] = useState(false),
    [taskText, setTaskText] = useState(""),
    [taskTab, setTaskTab] = useState("today"),
    [dragging, setDragging] = useState<"list" | "focus" | null>(null),
    [settings, setSettings] = useState(false);
  useEffect(() => {
    if (!modal) return;
    const old = document.activeElement as HTMLElement;
    const panel = document.querySelector(".modal")!;
    const first = panel.querySelector(
      "input,textarea,select,button",
    ) as HTMLElement;
    first?.focus();
    const listener = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModal(null);
      if (e.key === "Tab") {
        const els = Array.from(
          panel.querySelectorAll<HTMLElement>(
            "button,input,textarea,select,a[href]",
          ),
        ).filter((el) => !el.hasAttribute("disabled"));
        const first = els[0],
          last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", listener);
    return () => {
      document.removeEventListener("keydown", listener);
      old?.focus();
    };
  }, [modal]);
  const rev = useRef(0),
    latest = useRef(s),
    saving = useRef(false),
    dirty = useRef(false),
    blocked = useRef(false),
    timer = useRef<any>(null),
    importRef = useRef<HTMLInputElement>(null);
  const day = s.days[dayKey] || {
    done: [],
    short: false,
  };
  useEffect(() => {
    setDayKey(localDate());
    fetch("/api/state")
      .then(async (r) => {
        if (!r.ok)
          throw Error(
            r.status === 401
              ? "Could not load your workspace."
              : "Could not load your space. Reload to try again.",
          );
        return r.json();
      })
      .then((d: any) => {
        if (d.state && !validate(d.state))
          throw Error("Your saved data could not be read.");
        if (d.state) {
          const value = normalize(d.state);
          setS(value);
          latest.current = value;
        }
        rev.current = d.revision;
        setLoaded(true);
        setStatus("All changes saved");
      })
      .catch((e) => setError(e.message));
    const t = setInterval(() => setDayKey(localDate()), 30000);
    return () => clearInterval(t);
  }, []);
  async function flush() {
    if (saving.current || blocked.current || !dirty.current) return;
    saving.current = true;
    dirty.current = false;
    setStatus("Saving…");
    try {
      const r = await fetch("/api/state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state: latest.current, revision: rev.current }),
      });
      const d: any = await r.json();
      if (!r.ok) {
        if (r.status === 409) blocked.current = true;
        throw Error(d.error || "Could not save");
      }
      rev.current = d.revision;
      setStatus("All changes saved");
      setError("");
    } catch (e: any) {
      dirty.current = true;
      setError(e.message);
      setStatus("Changes not saved");
    } finally {
      saving.current = false;
      if (dirty.current && !blocked.current)
        timer.current = setTimeout(flush, 5000);
    }
  }
  function update(fn: (prev: State) => State) {
    if (!loaded || blocked.current) return;
    const next = fn(latest.current);
    latest.current = next;
    setS(next);
    dirty.current = true;
    setStatus("Saving…");
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 350);
  }
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty.current || saving.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);
  function changeDay(p: any) {
    update((prev) => ({
      ...prev,
      days: {
        ...prev.days,
        [dayKey]: {
          ...(prev.days[dayKey] || {
            done: [],
            short: false,
          }),
          ...p,
        },
      },
    }));
  }
  function open(kind: string, item?: Item) {
    setModal({ kind, item });
    setDraft(
      item
        ? { ...item }
        : {
            area: s.areas[0],
            status: kind === "improvements" ? "Trying" : "Next action",
            kind: "Action",
            period: "week",
            target: 5,
            style: "mountain",
            baseline: true,
            review: localDate(),
            date: kind === "tasks" ? dayKey : "",
            goal: "",
            image: "",
          },
    );
  }
  function remove(kind: string, id: string) {
    if (
      !confirm(
        "Remove this item? Your past activity will stay in your history.",
      )
    )
      return;
    update((p) => ({
      ...p,
      [kind]: (p as any)[kind].filter((i: Item) => i.id !== id),
    }));
    setModal(null);
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!modal) return;
    const formDraft = {
      ...draft,
      ...Object.fromEntries(new FormData(e.currentTarget as HTMLFormElement)),
    };
    const kind = modal.kind;
    if (kind === "area") {
      const name = formDraft.title.trim();
      if (!s.areas.includes(name))
        update((p) => ({ ...p, areas: [...p.areas, name] }));
    } else {
      const item = { ...formDraft, id: modal.item?.id || uid() };
      if (kind === "tasks") {
        item.done = !!item.done;
      }
      if (kind === "goals") {
        item.target = Math.max(1, Number(item.target));
        item.baseline = Number(item.baseline) || 0;
        item.start = item.start || dayKey;
      }
      update((p) => ({
        ...p,
        [kind]: modal.item
          ? (p as any)[kind].map((i: Item) => (i.id === item.id ? item : i))
          : [...(p as any)[kind], item],
      }));
    }
    setModal(null);
  }
  const matches = (i: Item) => filter === "All areas" || i.area === filter;
  function count(g: Item) {
    const now = new Date(dayKey + "T12:00:00");
    const monday = new Date(now);
    monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    const start =
      g.period === "week"
        ? localDate(monday)
        : g.period === "month"
          ? dayKey.slice(0, 7) + "-01"
          : "0000";
    return (
      (g.period === "total" ? g.baseline || 0 : 0) +
      s.events
        .filter((e) => e.goal === g.id && e.date >= start && e.date <= dayKey)
        .reduce((a, e) => a + Number(e.amount), 0)
    );
  }
  function logGoal(g: Item, amount = 1) {
    update((p) => ({
      ...p,
      events: [...p.events, { id: uid(), goal: g.id, amount, date: dayKey }],
    }));
  }
  function exportData() {
    const blob = new Blob([JSON.stringify(latest.current, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `daily-compass-${dayKey}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
  async function importData(file?: File) {
    if (!file) return;
    try {
      if (file.size > 1500000) throw Error("This backup is too large.");
      const value = JSON.parse(await file.text());
      if (!validate(value)) throw Error("Choose a Daily Compass JSON backup.");
      if (
        confirm(
          "Replace your current space with this backup? Export your current data first if you want to keep it.",
        )
      )
        update(() => normalize(value));
    } catch (e: any) {
      setError(e.message);
    }
    if (importRef.current) importRef.current.value = "";
  }
  const routine = s.routines
    .filter(matches)
    .filter((i) => !day.short || i.baseline);
  const completed = routine.filter((i) => day.done.includes(i.id)).length;
  const due = s.followups.filter(
    (i) => i.status === "Next action" && i.date && i.date <= dayKey,
  ).length;
  const follow = s.followups
    .filter(matches)
    .filter((i) =>
      followTab === "waiting"
        ? i.status === "Waiting"
        : followTab === "done"
          ? i.status === "Done"
          : i.status === "Next action",
    )
    .sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));
  const field = (
    key: string,
    label: string,
    type = "text",
    required = false,
  ) => (
    <label>
      {label}
      {type === "textarea" ? (
        <textarea
          name={key}
          value={draft[key] || ""}
          onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
          rows={3}
        />
      ) : (
        <input
          name={key}
          type={type}
          required={required}
          value={draft[key] ?? ""}
          onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
        />
      )}
    </label>
  );
  const select = (
    key: string,
    label: string,
    opts: { value: string; label: string }[],
  ) => (
    <label>
      {label}
      <select
        aria-label={label}
        name={key}
        value={draft[key] || ""}
        onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
      >
        {opts.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
  const areaOptions = s.areas.map((x) => ({ value: x, label: x }));

  const todayTasks = s.tasks.filter((t) => t.date === dayKey && matches(t));
  // The item in "Do now" leaves its own list until it is finished or put back.
  const focusTask = s.tasks.find(
    (t) => t.id === day.focusId && !t.done && (!t.date || t.date === dayKey),
  );
  const focusStep = focusTask
    ? undefined
    : s.routines.find((r) => r.id === day.focusId && !day.done.includes(r.id));
  const focus = focusTask || focusStep;
  const tasksIn = (tab: string) =>
    s.tasks
      .filter(matches)
      .filter((t) =>
        tab === "done"
          ? t.done
          : !t.done &&
            t.id !== focus?.id &&
            (tab === "inbox" ? !t.date : t.date === dayKey),
      );
  const visibleTasks = tasksIn(taskTab);
  const dragFrom = (from: "list" | "focus", id: string) => ({
    draggable: true,
    onDragStart: (e: React.DragEvent) => {
      e.dataTransfer.setData("application/x-daily-compass", id);
      e.dataTransfer.effectAllowed = "move";
      setDragging(from);
    },
    onDragEnd: () => setDragging(null),
  });
  const dropFrom = (from: "list" | "focus", drop: (id: string) => void) => ({
    onDragOver: (e: React.DragEvent) => {
      if (dragging === from) e.preventDefault();
    },
    onDrop: (e: React.DragEvent) => {
      if (dragging !== from) return;
      e.preventDefault();
      setDragging(null);
      drop(e.dataTransfer.getData("application/x-daily-compass"));
    },
  });
  const focusOn = (id: string) => changeDay({ focusId: id });
  // Not a <button>: Firefox can't start a drag from one.
  const focusName = (className: string, item: Item) => (
    <span
      className={className}
      role="button"
      tabIndex={0}
      title={item.note || undefined}
      aria-label={`Do now: ${item.title}`}
      onClick={() => focusOn(item.id)}
      onKeyDown={(e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        focusOn(item.id);
      }}
    >
      {item.title}
    </span>
  );
  function addTask(e: React.FormEvent) {
    e.preventDefault();
    if (!taskText.trim()) return;
    const item = {
      id: uid(),
      title: taskText.trim(),
      area: filter === "All areas" ? s.areas[0] : filter,
      date: taskTab === "inbox" ? "" : dayKey,
      done: false,
      notes: "",
    };
    update((p) => ({ ...p, tasks: [...p.tasks, item] }));
    setTaskText("");
  }
  function toggleStep(id: string) {
    const done = day.done.includes(id);
    changeDay({
      done: done ? day.done.filter((x) => x !== id) : [...day.done, id],
      ...(day.focusId === id && { focusId: "" }),
    });
  }
  function toggleTask(t: Item) {
    const focused = day.focusId === t.id;
    // Older versions copied a step into a task, linked by routineId.
    const steps = day.done.filter((x) => x !== t.routineId);
    update((p) => ({
      ...p,
      tasks: p.tasks.map((x) =>
        x.id === t.id
          ? { ...x, done: !t.done, date: x.date || (focused ? dayKey : "") }
          : x,
      ),
      days:
        t.routineId || focused
          ? {
              ...p.days,
              [dayKey]: {
                ...(p.days[dayKey] || day),
                done: t.routineId && !t.done ? [...steps, t.routineId] : steps,
                focusId: focused ? "" : day.focusId,
              },
            }
          : p.days,
      events: t.done
        ? p.events.filter((e) => e.task !== t.id)
        : t.goal
          ? [
              ...p.events,
              { id: uid(), goal: t.goal, amount: 1, date: dayKey, task: t.id },
            ]
          : p.events,
    }));
  }
  function focusNotes(text: string) {
    if (focusStep)
      changeDay({ stepNotes: { ...day.stepNotes, [focusStep.id]: text } });
    else if (focusTask)
      update((p) => ({
        ...p,
        tasks: p.tasks.map((t) =>
          t.id === focusTask.id ? { ...t, notes: text } : t,
        ),
      }));
  }
  const goalList = (
    <>
      {s.goals.filter(matches).map((g) => (
        <div className="goal-row" key={g.id}>
          <div>
            <button className="plain-title" onClick={() => open("goals", g)}>
              {g.title}
            </button>
            <small>
              {g.kind} ·{" "}
              {g.period === "week"
                ? "This week"
                : g.period === "month"
                  ? "This month"
                  : "Longer term"}
            </small>
          </div>
          <span className="fraction">
            {count(g)}
            <span> / {g.target}</span>
          </span>
          <button
            className="icon-button"
            aria-label={`Log progress for ${g.title}`}
            onClick={() => logGoal(g)}
          >
            <Plus size={15} />
          </button>
          <button
            className="icon-button"
            aria-label={`Undo progress for ${g.title}`}
            disabled={
              !s.events.some(
                (e) => e.goal === g.id && e.date === dayKey && !e.task,
              )
            }
            onClick={() => {
              const e = [...s.events]
                .reverse()
                .find((e) => e.goal === g.id && e.date === dayKey && !e.task);
              if (e)
                update((p) => ({
                  ...p,
                  events: p.events.filter((x) => x.id !== e.id),
                }));
            }}
          >
            <RotateCcw size={13} />
          </button>
        </div>
      ))}
    </>
  );
  return (
    <div className="app">
      <header className="topbar">
        <button
          className="brand"
          onClick={() => {
            setPage("today");
            setHistory(false);
          }}
        >
          <Compass size={21} />
          Daily Compass
        </button>
        <nav aria-label="Main navigation">
          {[
            ["today", "Today"],
            ["jobhunt", "Job hunt"],
            ["followups", "Follow-ups"],
            ["goals", "Goals"],
            ["improve", "Improve"],
          ].map(([key, label]) => (
            <button
              key={key}
              className={page === key && !history ? "active" : ""}
              onClick={() => {
                setPage(key);
                setHistory(false);
              }}
            >
              {label}
              {key === "followups" && due > 0 && (
                <span className="badge">{due}</span>
              )}
            </button>
          ))}
        </nav>
        <span className="save-status" role="status">
          {status}
        </span>
        <button
          className="icon-button"
          aria-label="Workspace settings"
          onClick={() => setSettings(!settings)}
        >
          <MoreHorizontal size={20} />
        </button>
      </header>
      {error && (
        <div className="error-banner" role="alert">
          {error}
          <button onClick={exportData}>Export changes</button>
          <button onClick={() => location.reload()}>Reload</button>
        </div>
      )}
      {settings && (
        <div className="settings-bar">
          <button onClick={exportData}>
            <Download size={14} />
            Export backup
          </button>
          <button onClick={() => importRef.current?.click()}>
            <Upload size={14} />
            Import backup
          </button>
          <button
            onClick={() => {
              setHistory(!history);
              setSettings(false);
            }}
          >
            History
          </button>
          <button onClick={() => open("area")}>
            <Plus size={14} />
            Life area
          </button>
        </div>
      )}
      <input
        hidden
        type="file"
        accept="application/json,.json"
        ref={importRef}
        onChange={(e) => importData(e.target.files?.[0])}
      />
      <main inert={!loaded ? true : undefined}>
        <div className="daybar">
          <h1>
            {history
              ? "History"
              : page === "today"
                ? "Today"
                : page === "jobhunt"
                  ? "Job hunt"
                : page === "followups"
                  ? "Follow-ups"
                  : page === "goals"
                    ? "Goals"
                    : "Improve"}
            <span>
              {dayKey &&
                new Date(dayKey + "T12:00:00").toLocaleDateString(undefined, {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                })}
            </span>
          </h1>
          {(page !== "jobhunt" || history) && (
          <label className="area-filter">
            <span>Area</span>
            <select
              aria-label="Filter by life area"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              {["All areas", ...s.areas].map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          )}
        </div>
        {history ? (
          <div className="secondary-view">
            {Object.entries(s.days)
              .sort(([a], [b]) => b.localeCompare(a))
              .map(([date, d]) => (
                <article className="history-row" key={date}>
                  <small>{date}</small>
                  <h2>Daily notes</h2>
                  <p>{d.notes || "No notes recorded."}</p>
                  {Object.entries(d.stepNotes || {})
                    .filter(([, text]) => text.trim())
                    .map(([id, text]) => (
                      <p key={id}>
                        <strong>
                          {s.routines.find((r) => r.id === id)?.title ||
                            "Removed step"}
                        </strong>
                        {"\n" + text}
                      </p>
                    ))}
                  <small>
                    {s.tasks.filter((t) => t.date === date && t.done).length}{" "}
                    tasks completed · {d.done.length} process steps
                  </small>
                </article>
              ))}
          </div>
        ) : page === "jobhunt" ? (
          <JobHunt today={dayKey} />
        ) : page === "today" ? (
          <div className="workspace">
            <section
              className={
                "focus-pane " + (dragging === "list" ? "drop-target" : "")
              }
              aria-label="Task workspace"
              {...dropFrom("list", focusOn)}
            >
              <div className="pane-heading">
                <h2>Do now</h2>
                <span>
                  {dragging === "list" ? "Drop it here" : "One task at a time"}
                </span>
              </div>
              {focus ? (
                <>
                  <div className="focus-title">
                    <span className="tag">{focus.area}</span>
                    <span className="focus-actions">
                      <button
                        className="icon-button"
                        aria-label="Put back in the list"
                        title="Put back in the list"
                        onClick={() => focusOn("")}
                      >
                        <Undo2 size={15} />
                      </button>
                      <button
                        className="icon-button"
                        aria-label="Edit current task"
                        title="Edit"
                        onClick={() =>
                          open(focusStep ? "routines" : "tasks", focus)
                        }
                      >
                        <Pencil size={15} />
                      </button>
                    </span>
                    <h3 {...dragFrom("focus", focus.id)}>{focus.title}</h3>
                  </div>
                  {focusStep?.note && (
                    <p className="step-note">{focusStep.note}</p>
                  )}
                  {focus.source && /^https?:\/\//.test(focus.source) && (
                    <a
                      className="work-link"
                      href={focus.source}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open work link <ArrowUpRight size={14} />
                    </a>
                  )}
                  <label className="working-notes">
                    Working notes
                    <textarea
                      aria-label="Task working notes"
                      placeholder="Draft the message. Outline the answer. Break the task into steps…"
                      value={
                        (focusStep
                          ? day.stepNotes?.[focusStep.id]
                          : focus.notes) || ""
                      }
                      onChange={(e) => focusNotes(e.target.value)}
                    />
                  </label>
                  <div className="focus-footer">
                    <span>
                      {focus.goal
                        ? `Counts toward ${s.goals.find((g) => g.id === focus.goal)?.title || "your goal"}`
                        : "Your work saves as you go."}
                    </span>
                    <button
                      className="solid-button"
                      onClick={() =>
                        focusStep ? toggleStep(focus.id) : toggleTask(focus)
                      }
                    >
                      <Check size={16} />
                      Complete task
                    </button>
                  </div>
                </>
              ) : (
                <div className="focus-empty">
                  <Target size={27} />
                  <h3>Drag a task here</h3>
                  <p>
                    Pick one from your day or your daily process. You can also
                    click its name.
                  </p>
                </div>
              )}
            </section>
            <section
              className={
                "organize-pane " + (dragging === "focus" ? "drop-target" : "")
              }
              aria-label="Daily organization"
              {...dropFrom("focus", () => focusOn(""))}
            >
              <div className="pane-heading">
                <h2>Organize your day</h2>
                <span>
                  {todayTasks.filter((t) => t.done).length}/{todayTasks.length}{" "}
                  done
                </span>
              </div>
              <div className="task-tabs" role="tablist" aria-label="Task lists">
                {[
                  ["today", "Today"],
                  ["inbox", "Inbox"],
                  ["done", "Done"],
                ].map(([key, label]) => (
                  <button
                    role="tab"
                    aria-selected={taskTab === key}
                    className={taskTab === key ? "active" : ""}
                    onClick={() => setTaskTab(key)}
                    key={key}
                  >
                    {label}
                    <span>{tasksIn(key).length}</span>
                  </button>
                ))}
              </div>
              <form className="quick-add" onSubmit={addTask}>
                <Plus size={15} />
                <input
                  aria-label="New task"
                  placeholder={
                    taskTab === "inbox"
                      ? "Capture something for later…"
                      : "Add a task for today…"
                  }
                  value={taskText}
                  onChange={(e) => setTaskText(e.target.value)}
                />
                <button type="submit" disabled={!taskText.trim()}>
                  Add
                </button>
              </form>
              <div className="task-list">
                {visibleTasks.map((t) => (
                  <div
                    key={t.id}
                    className="task-row"
                    {...(!t.done && dragFrom("list", t.id))}
                  >
                    {!t.done && <GripVertical className="grip" size={12} />}
                    <button
                      className={"check " + (t.done ? "checked" : "")}
                      aria-label={`${t.done ? "Reopen" : "Complete"} ${t.title}`}
                      onClick={() => toggleTask(t)}
                    >
                      {t.done && <Check size={13} />}
                    </button>
                    {t.done ? (
                      <button
                        className="task-name"
                        onClick={() => open("tasks", t)}
                      >
                        {t.title}
                      </button>
                    ) : (
                      focusName("task-name", t)
                    )}
                    <button
                      className="icon-button"
                      aria-label={`Edit task ${t.title}`}
                      onClick={() => open("tasks", t)}
                    >
                      <MoreHorizontal size={15} />
                    </button>
                  </div>
                ))}
                {!visibleTasks.length && (
                  <p className="empty-line">
                    {taskTab === "today"
                      ? "A clear place for today’s work."
                      : taskTab === "inbox"
                        ? "Capture tasks here before deciding when to do them."
                        : "Completed tasks will appear here."}
                  </p>
                )}
              </div>
              <div className="daily-process">
                <div className="subheading">
                  <h3>
                    Daily process{" "}
                    <span>
                      {completed}/{routine.length}
                    </span>
                  </h3>
                  <button
                    className="icon-button"
                    aria-label="Add a process step"
                    onClick={() => open("routines")}
                  >
                    <Plus size={14} />
                  </button>
                  <button
                    className="mode-button"
                    onClick={() => changeDay({ short: !day.short })}
                  >
                    {day.short ? "Small day" : "Full day"}
                  </button>
                </div>
                {routine
                  .filter((r) => r.id !== focus?.id)
                  .map((r) => {
                    const done = day.done.includes(r.id);
                    return (
                      <div
                        className="process-row"
                        key={r.id}
                        {...(!done && dragFrom("list", r.id))}
                      >
                        <GripVertical
                          className={"grip " + (done ? "hidden" : "")}
                          size={12}
                        />
                        <button
                          className={"check " + (done ? "checked" : "")}
                          aria-label={`${done ? "Uncomplete" : "Complete"} step ${r.title}`}
                          onClick={() => toggleStep(r.id)}
                        >
                          {done && <Check size={12} />}
                        </button>
                        {done ? (
                          <span className="process-name" title={r.note}>
                            {r.title}
                          </span>
                        ) : (
                          focusName("process-name", r)
                        )}
                        <button
                          className="icon-button"
                          aria-label={`Edit step ${r.title}`}
                          onClick={() => open("routines", r)}
                        >
                          <MoreHorizontal size={15} />
                        </button>
                      </div>
                    );
                  })}
              </div>
              <label className="day-notes">
                Day notes
                <textarea
                  aria-label="Day notes"
                  placeholder="Appointments, loose ends, things to remember…"
                  value={day.notes || ""}
                  onChange={(e) => changeDay({ notes: e.target.value })}
                />
              </label>
            </section>
            <aside className="vision-pane" aria-label="Vision board">
              <div className="pane-heading">
                <h2>Vision board</h2>
                <button
                  className="icon-button"
                  aria-label="Add a vision"
                  onClick={() => open("visions")}
                >
                  <Plus size={16} />
                </button>
              </div>
              <div className="vision-list">
                {s.visions.filter(matches).map((v) => (
                  <button
                    className="vision-card"
                    key={v.id}
                    onClick={() => open("visions", v)}
                  >
                    {v.image ? (
                      <img src={v.image} alt={v.title} />
                    ) : (
                      <Scene kind={v.style} />
                    )}
                    <span className="vision-shade" />
                    <span className="vision-caption">
                      <strong>{v.title}</strong>
                      <small>{v.note}</small>
                    </span>
                  </button>
                ))}
                {!s.visions.filter(matches).length && (
                  <button
                    className="empty-vision"
                    onClick={() => open("visions")}
                  >
                    + Add something you’re working toward
                  </button>
                )}
              </div>
              <div className="goal-summary">
                <div className="subheading">
                  <h3>Goals</h3>
                  <button
                    className="text-button"
                    onClick={() => setPage("goals")}
                  >
                    View all <ArrowUpRight size={12} />
                  </button>
                </div>
                {s.goals
                  .filter(matches)
                  .slice(0, 3)
                  .map((g) => (
                    <button
                      className="compact-goal"
                      key={g.id}
                      onClick={() => open("goals", g)}
                    >
                      <span>{g.title}</span>
                      <b>
                        {count(g)}
                        <small>/{g.target}</small>
                      </b>
                    </button>
                  ))}
              </div>
            </aside>
          </div>
        ) : page === "followups" ? (
          <section className="secondary-view">
            <div className="view-toolbar">
              <div className="task-tabs">
                {[
                  ["next", "Next actions"],
                  ["waiting", "Waiting on others"],
                  ["done", "Done"],
                ].map(([key, label]) => (
                  <button
                    className={followTab === key ? "active" : ""}
                    key={key}
                    onClick={() => setFollowTab(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                className="solid-button"
                onClick={() => open("followups")}
              >
                <Plus size={15} />
                Add follow-up
              </button>
            </div>
            {follow.map((f) => (
              <article className="follow-row" key={f.id}>
                <div>
                  <button
                    className="plain-title"
                    onClick={() => open("followups", f)}
                  >
                    {f.title}
                  </button>
                  <p>{f.next || "Choose a next step"}</p>
                  <small>
                    {f.area}
                    {f.last && ` · Last contact ${f.last}`}
                  </small>
                  {f.source && /^https?:\/\//.test(f.source) && (
                    <a
                      className="follow-link"
                      href={f.source}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Open link for ${f.title}`}
                    >
                      Open link <ArrowUpRight size={12} />
                    </a>
                  )}
                </div>
                <button
                  className="date-button"
                  onClick={() => open("followups", f)}
                >
                  {f.date || "Set date"}
                </button>
                <button
                  className="icon-button"
                  aria-label={`Edit ${f.title}`}
                  onClick={() => open("followups", f)}
                >
                  <Pencil size={14} />
                </button>
              </article>
            ))}
            {!follow.length && (
              <p className="empty-line">
                Nothing here yet. Add a person, promise, or next step.
              </p>
            )}
          </section>
        ) : page === "goals" ? (
          <section className="secondary-view">
            <div className="view-toolbar">
              <p>Track what you do and where you want it to lead.</p>
              <button className="solid-button" onClick={() => open("goals")}>
                <Plus size={15} />
                Add goal
              </button>
            </div>
            {goalList}
          </section>
        ) : (
          <section className="secondary-view">
            <div className="view-toolbar">
              <p>Notice what isn’t working. Try one change.</p>
              <button
                className="solid-button"
                onClick={() => open("improvements")}
              >
                <Plus size={15} />
                Add improvement
              </button>
            </div>
            {s.improvements.filter(matches).map((i) => (
              <article className="improvement" key={i.id}>
                <div>
                  <button
                    className="plain-title"
                    onClick={() => open("improvements", i)}
                  >
                    {i.title}
                  </button>
                  <span className="tag">{i.status}</span>
                </div>
                <dl>
                  <dt>Observation</dt>
                  <dd>{i.note || "—"}</dd>
                  <dt>Try</dt>
                  <dd>{i.experiment || "—"}</dd>
                  <dt>Learned</dt>
                  <dd>{i.learning || "—"}</dd>
                </dl>
                <small>
                  {i.review ? `Review ${i.review}` : "No review date"}
                </small>
              </article>
            ))}
            {!s.improvements.filter(matches).length && (
              <p className="empty-line">
                Add an observation and a small experiment to improve your
                process.
              </p>
            )}
          </section>
        )}
      </main>
      {modal && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModal(null);
          }}
        >
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <div className="section-heading">
              <h2 id="modal-title">
                {modal.item ? "Edit" : "Add"}{" "}
                {
                  (
                    {
                      tasks: "a task",
                      routines: "a process step",
                      followups: "a follow-up",
                      goals: "a goal",
                      visions: "a vision",
                      improvements: "an improvement",
                      area: "a life area",
                    } as any
                  )[modal.kind]
                }
              </h2>
              <button
                className="icon-button"
                aria-label="Close dialog"
                onClick={() => setModal(null)}
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={submit}>
              {field(
                "title",
                modal.kind === "followups" ? "Person or subject" : "Title",
                "text",
                true,
              )}
              {modal.kind !== "area" &&
                select("area", "Life area", areaOptions)}
              {modal.kind === "tasks" && (
                <>
                  {field("notes", "Working notes", "textarea")}
                  {field("date", "Plan for", "date")}
                  {select("goal", "Count completion toward", [
                    { value: "", label: "No goal" },
                    ...s.goals.map((g) => ({ value: g.id, label: g.title })),
                  ])}
                  {field("source", "Work link", "url")}
                </>
              )}
              {modal.kind === "routines" && (
                <>
                  {field("note", "What does this step involve?", "textarea")}
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={!!draft.baseline}
                      onChange={(e) =>
                        setDraft({ ...draft, baseline: e.target.checked })
                      }
                    />
                    Include on small days
                  </label>
                </>
              )}
              {modal.kind === "followups" && (
                <>
                  {field("next", "Next action", "textarea")}
                  {field("note", "Context / notes", "textarea")}
                  {select(
                    "status",
                    "Status",
                    ["Next action", "Waiting", "Done"].map((x) => ({
                      value: x,
                      label: x,
                    })),
                  )}
                  <div className="form-row">
                    {field("date", "Follow-up date", "date")}
                    {field("last", "Last interaction (if known)", "date")}
                  </div>
                  {field(
                    "source",
                    "Source link (calendar, LinkedIn, notes…)",
                    "url",
                  )}
                </>
              )}
              {modal.kind === "goals" && (
                <>
                  {select(
                    "kind",
                    "Type",
                    ["Action", "Outcome"].map((x) => ({ value: x, label: x })),
                  )}
                  {field("target", "Target", "number", true)}
                  {select("period", "Tracking period", [
                    { value: "week", label: "Weekly (resets Monday)" },
                    { value: "month", label: "Monthly" },
                    { value: "total", label: "Longer term" },
                  ])}
                  {draft.period === "total" &&
                    field("baseline", "Starting progress", "number")}
                </>
              )}
              {modal.kind === "visions" && (
                <>
                  {field("note", "Why this matters", "textarea")}
                  {select("style", "Illustration", [
                    { value: "city", label: "City & possibility" },
                    { value: "mountain", label: "Mountains & open space" },
                  ])}
                  {field("image", "Image URL (optional)", "url")}
                  <label>
                    Or upload your own image
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (file.size > 400000) {
                          alert(
                            "Choose an image under 400 KB, or use an image URL.",
                          );
                          return;
                        }
                        const reader = new FileReader();
                        reader.onload = () =>
                          setDraft((d: any) => ({
                            ...d,
                            image: reader.result,
                          }));
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                  {draft.image && (
                    <>
                      <img
                        className="image-preview"
                        src={draft.image}
                        alt="Vision preview"
                      />
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => setDraft({ ...draft, image: "" })}
                      >
                        Remove image
                      </button>
                    </>
                  )}
                </>
              )}
              {modal.kind === "improvements" && (
                <>
                  {field("note", "What isn’t working?", "textarea")}
                  {field("experiment", "What will you try?", "textarea")}
                  {field("review", "Review date", "date")}
                  {select(
                    "status",
                    "Status",
                    ["Trying", "Keep", "Adjust", "Retired"].map((x) => ({
                      value: x,
                      label: x,
                    })),
                  )}
                  {field("learning", "What did you learn?", "textarea")}
                </>
              )}
              <div className="modal-actions">
                {modal.item && (
                  <button
                    type="button"
                    className="delete-button"
                    onClick={() => remove(modal.kind, modal.item!.id)}
                  >
                    <Trash2 size={15} />
                    Remove
                  </button>
                )}
                <button
                  type="button"
                  className="outline-button"
                  onClick={() => setModal(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="solid-button">
                  Save
                  <Check size={15} />
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
