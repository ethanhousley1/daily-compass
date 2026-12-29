import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { loadJobHunt, openJobHuntFile, scrub } from "../server/jobhunt.mjs";

// All names, companies and contact details here are made up.
const files = {
  "applications/STATUS_INDEX.md": `# Index

| App ID | Job ID | Company | Role | Location | Status | Submitted | Next action | Next-action date | Note | Folder |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| APP-001 | JOB-001 | Acme | Product Intern | Springfield | Submitted | 2030-01-05 | Wait for a response | Not set | None | [Open](APP-001-acme/) |
| APP-002 | JOB-002, JOB-003 | Globex | 2 roles: Data; Ops | Shelbyville | Preparing | Not submitted | Finish form | 2030-01-09 | None | [Open](APP-002-globex/) |
`,
  "applications/APP-001-acme/output/pdf/Sample_Resume.pdf": "%PDF-sample",
  "applications/APP-002-globex/FIT_NOTES.md": "private",
  "applications/APP-003-forgotten/output/pdf/Sample_Resume.pdf": "%PDF-sample",
  "leads/PEOPLE.md": `| Person | Company | Group | What happened | Lead ID | Notes |
| --- | --- | --- | --- | --- | --- |
| Pat Example | Acme | Talked with | Call; pat@example.com or 555-555-0100 | LEAD-001 | [Notes](../interviews/PAT.md) |
| Sam Sample | Not recorded | Mystery | None | None | None |
`,
  "leads/CONTACT_TRACKER.md": "| LEAD-001 | Pat |\n\n| LEAD-002 | Lee |\n",
  "roles/JOBS_TO_APPLY.md": `### Old finds 2029-10-01

| Job ID | Company | Role | Location | Status | Next action / date |
| --- | --- | --- | --- | --- | --- |
| JOB-001 | Acme | Product Intern | Springfield | Open | Applied / Not set |

| JOB-004 | Initech | Analyst | Remote | Open | Check / Not set |

### New finds 2030-01-02

| Job ID | Company | Role | Location | Status | Next action / date |
| --- | --- | --- | --- | --- | --- |
| JOB-005 | Umbrella | PM Intern | Remote | [Official](https://example.com/job); GPA 3.5+ required | Apply / 2030-01-08 |
| JOB-006 | Hooli | PM Intern | Remote | **Skipped 2030-01-02.** Too far | None |
`,
  "TO_DO.md":
    "# To do\n\n## Don't forget\n\n- [ ] **Fix website** soon\n- [x] **Done thing**\n\n## Other\n\n- [ ] Not this\n",
  "WEEK_PLAN_2029-12-31.md":
    "# Week plan\n\n### Monday, Dec 31\n\n- [x] First\n\n### Tuesday, Jan 1: rest\n\n- [ ] Second\n- Plain\n",
  "interviews/PAT.md": "# Pat call\n\nGPA 3.11 and pat@example.com\n",
  "context/PERSONAL_APPLICATION_DETAILS.md": "secret",
};
function folder() {
  const dir = mkdtempSync(join(tmpdir(), "jobhunt-test-"));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  return dir;
}
test("Reads the job-hunt files and flags anything missing from the lists", async () => {
  const dir = folder();
  try {
    const d = await loadJobHunt(dir, "2030-01-03");
    assert.equal(d.applications.length, 2);
    assert.equal(d.applications[1].count, 2);
    assert.equal(d.applications[1].due, "2030-01-09");
    assert.equal(d.applications[1].submitted, "");
    assert.deepEqual(d.applications[0].files.map((f) => f.label), ["Resume"]);
    assert.deepEqual(
      d.jobs.map((j) => [j.id, j.group]),
      [["JOB-006", "passed"], ["JOB-005", "recent"], ["JOB-004", "older"]],
    );
    assert.equal(d.jobs[1].link, "https://example.com/job");
    assert.match(d.jobs[1].status, /GPA 3\.5\+ required/);
    assert.deepEqual(d.plan.sections.map((s) => s.date), ["2029-12-31", "2030-01-01"]);
    assert.deepEqual(d.plan.sections[1].items.map((i) => i.done), [false, null]);
    assert.deepEqual(d.openLoops, ["Fix website"]);
    assert.equal(d.people[0].note, "interviews/PAT.md");
    assert.equal(d.people[0].detail, "Call; [email hidden] or [phone hidden]");
    const warnings = d.warnings.join("\n");
    assert.match(warnings, /APP-003-forgotten/);
    assert.match(warnings, /LEAD-002/);
    assert.doesNotMatch(warnings, /LEAD-001/);
    assert.match(warnings, /Sam Sample/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
test("A missing folder is reported instead of failing", async () => {
  const d = await loadJobHunt(join(tmpdir(), "no-such-job-hunt"), "2030-01-03");
  assert.equal(d.available, false);
  assert.equal(d.warnings.length, 1);
});
test("Only indexed PDFs and interview notes can be opened", async () => {
  const dir = folder();
  try {
    symlinkSync(
      join(dir, "context/PERSONAL_APPLICATION_DETAILS.md"),
      join(dir, "interviews/LINK.md"),
    );
    const pdf = "applications/APP-001-acme/output/pdf/Sample_Resume.pdf";
    assert.equal((await openJobHuntFile(dir, pdf)).type, "application/pdf");
    const note = await openJobHuntFile(dir, "interviews/PAT.md");
    assert.doesNotMatch(note.body, /3\.11|example\.com/);
    for (const path of [
      "",
      "context/PERSONAL_APPLICATION_DETAILS.md",
      "interviews/../context/PERSONAL_APPLICATION_DETAILS.md",
      "interviews/LINK.md",
      "interviews/MISSING.md",
      "/etc/passwd",
      "../secret.md",
      "leads/CONTACT_TRACKER.md",
      "applications/APP-002-globex/FIT_NOTES.md",
      "applications/APP-003-forgotten/output/pdf/Sample_Resume.pdf",
      "applications/APP-001-acme/output/pdf/../../../../TO_DO.md",
    ])
      assert.equal(await openJobHuntFile(dir, path), null, path);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
test("GPA values are hidden; dates and job numbers are not", () => {
  assert.equal(scrub("GPA is 3.28."), "GPA is [hidden].");
  assert.equal(scrub("a 3.28 GPA"), "a [hidden] GPA");
  assert.equal(scrub("2026-12-28, job 4498563848"), "2026-12-28, job 4498563848");
});
