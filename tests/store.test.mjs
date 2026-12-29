import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openStore, validState } from "../server/store.mjs";
const state = {
  areas: ["Personal"],
  routines: [],
  followups: [],
  goals: [],
  visions: [],
  improvements: [],
  events: [],
  days: {},
  tasks: [{ id: "t1", title: "Write the first draft", done: false }],
};
test("State persists across restarts and rejects writes from a stale tab", () => {
  const dir = mkdtempSync(join(tmpdir(), "compass-test-"));
  const path = join(dir, "data.sqlite");
  let store = openStore(path);
  try {
    assert.deepEqual(store.read(), { state: null, revision: 0 });
    assert.equal(store.save(state, 0).revision, 1);
    assert.equal(store.save({ ...state, tasks: [] }, 0), null);
    store.close();
    store = openStore(path);
    assert.deepEqual(store.read(), { state, revision: 1 });
    assert.equal(store.save({ ...state, tasks: [] }, 1).revision, 2);
  } finally {
    store.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
test("Old backups are compatible; malformed state cannot replace valid records", () => {
  const old = { ...state };
  delete old.tasks;
  assert.ok(validState(old));
  assert.ok(!validState({ ...state, tasks: {} }));
  assert.ok(
    !validState({ ...state, goals: [{ id: "g", title: "Goal", target: 0 }] }),
  );
  assert.ok(!validState({ ...state, days: { today: null } }));
  assert.ok(validState({ ...state, days: { today: { done: [] } } }));
  // Older versions also saved a priority and wins for each day.
  assert.ok(
    validState({ ...state, days: { today: { priority: "", done: [], wins: [] } } }),
  );
  assert.ok(!validState({ ...state, routines: [{}] }));
});
