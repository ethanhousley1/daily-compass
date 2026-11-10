import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
export function validState(s) {
  if (
    !s ||
    ![
      "areas",
      "routines",
      "followups",
      "goals",
      "visions",
      "improvements",
      "events",
    ].every((k) => Array.isArray(s[k])) ||
    !s.days ||
    typeof s.days !== "object" ||
    Array.isArray(s.days)
  )
    return false;
  if (!s.areas.every((a) => typeof a === "string" && a.length < 200))
    return false;
  for (const key of [
    "routines",
    "followups",
    "goals",
    "visions",
    "improvements",
  ])
    if (
      !s[key].every(
        (i) => i && typeof i.id === "string" && typeof i.title === "string",
      )
    )
      return false;
  if (s.tasks && !Array.isArray(s.tasks)) return false;
  if (
    s.tasks &&
    !s.tasks.every(
      (t) => t && typeof t.id === "string" && typeof t.title === "string",
    )
  )
    return false;
  if (!s.goals.every((g) => Number.isFinite(g.target) && g.target > 0))
    return false;
  return Object.values(s.days).every(
    (d) =>
      d &&
      typeof d.priority === "string" &&
      Array.isArray(d.done) &&
      Array.isArray(d.wins),
  );
}
export function openStore(path) {
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(
    "PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY CHECK(id=1), value TEXT NOT NULL, revision INTEGER NOT NULL)",
  );
  return {
    read() {
      const row = db
        .prepare("SELECT value,revision FROM state WHERE id=1")
        .get();
      return row
        ? { state: JSON.parse(row.value), revision: row.revision }
        : { state: null, revision: 0 };
    },
    save(state, revision) {
      if (!validState(state) || !Number.isInteger(revision))
        throw new Error("Invalid backup or state");
      return (
        db
          .prepare(
            "INSERT INTO state (id,value,revision) VALUES (1,?,1) ON CONFLICT(id) DO UPDATE SET value=excluded.value,revision=state.revision+1 WHERE state.revision=? RETURNING revision",
          )
          .get(JSON.stringify(state), revision) || null
      );
    },
    close() {
      db.close();
    },
  };
}
