# Job hunt tab

This tab is optional. It shows a job search kept as Markdown files in a separate folder. The app only reads that folder, and none of its contents go into the database, the Docker image or Git.

## Connect a folder

The app looks for `../job-hunt`, next to this project. To use another location, set `JOB_HUNT_DIR` to its path.

With Docker, add a `.env` file to this project, then run `docker compose up -d --build`:

```sh
COMPOSE_FILE=compose.yaml:compose.job-hunt.yaml
JOB_HUNT_DIR=../job-hunt
```

On Windows, separate the two file names with `;` instead of `:`.

## Files it reads

| File | Shows |
| --- | --- |
| `applications/STATUS_INDEX.md` | Applications |
| `leads/PEOPLE.md` | People |
| `leads/CONTACT_TRACKER.md` | Lead IDs only, to spot anyone missing from People |
| `roles/JOBS_TO_APPLY.md` | Saved jobs |
| `WEEK_PLAN_YYYY-MM-DD.md` | This week (the newest file) |
| `TO_DO.md` | The "Don't forget" list |
| `interviews/*.md` | Notes |

[`scripts/demo.mjs`](../scripts/demo.mjs) has a working example of every file, including the table columns. After editing a file, choose Refresh. The tab warns about applications or people missing from the lists, but it can't tell when a status is out of date.

## Privacy

Only interview notes and the PDFs of listed applications can be opened. Email addresses, phone numbers and GPA values are hidden from text, but not inside PDFs.
