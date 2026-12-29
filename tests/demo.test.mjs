import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { demoData } from "../scripts/demo.mjs";
import { loadJobHunt } from "../server/jobhunt.mjs";
import { validState } from "../server/store.mjs";

test("Demo data loads without warnings on any day, including new year", async () => {
  // Monday, Wednesday, Sunday, and a week that crosses into a new year.
  for (const today of ["2027-03-08", "2027-03-10", "2027-03-14", "2027-01-01"]) {
    const { state, files } = demoData(today);
    assert.ok(validState(state));
    const dir = mkdtempSync(join(tmpdir(), "demo-test-"));
    try {
      for (const [path, text] of Object.entries(files)) {
        mkdirSync(dirname(join(dir, path)), { recursive: true });
        writeFileSync(join(dir, path), text);
      }
      const d = await loadJobHunt(dir, today);
      assert.deepEqual(d.warnings, []);
      assert.ok(d.plan.sections.some((s) => s.date === today), today);
      assert.equal(d.jobs.filter((j) => j.group === "recent").length, 2);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});
