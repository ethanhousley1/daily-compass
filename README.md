# Daily Compass

A small, local daily workspace: do one task, organize the day, keep your vision in sight.

![The Today page: one task with working notes, the day's task list, a vision board and goals](docs/screenshots/today.png)

| Job hunt overview | Applications |
| --- | --- |
| ![This week's plan, application counts and next actions](docs/screenshots/job-hunt.png) | ![Applications with search, filters, statuses and next steps](docs/screenshots/applications.png) |

<details>
<summary>At phone width</summary>

<img src="docs/screenshots/phone.png" alt="The Today page stacked in one column at phone width" width="300">

</details>

Everything in these pictures is made up.

## Run

### Docker

With Docker Desktop running:

```sh
docker compose up -d --build
```

Open http://localhost:4317. The container uses the existing `data/` directory,
so your saved workspace survives container rebuilds and restarts. Personal data
is excluded from the image and Git. Only this computer can access the published port.

```sh
docker compose logs -f       # View logs
docker compose down          # Stop; keeps data/
```

### Without Docker

Requires Node.js 24 or newer.

```sh
npm ci
npm run build
npm start
```

Open http://localhost:4317. For development, run `npm run dev` instead.

### Try it with sample data

```sh
npm ci
npm run build
npm run demo
```

Open http://localhost:4318. The demo uses made-up data in a temporary folder and never touches your own workspace. Nothing you change in it is kept.

## Layout

- **Today:** task workspace with working notes and completion, daily tasks/inbox, recurring process, day notes, vision board, and a short goal summary. The desktop workspace fits a 1280 × 720 viewport. Long lists scroll inside their section; mobile stacks the sections.
- **Job hunt:** this week's plan, applications, saved jobs, people and notes, read live from a separate Markdown folder. View only.
- **Follow-ups:** next actions, waiting, and completed items.
- **Goals:** editable action and outcome goals. A task can count toward a goal when completed; reopening reverses its contribution.
- **Improve:** observations, experiments, review dates, and lessons.

There is no hero section or small-wins section. Daily notes and task notes save as you type. Tasks can be moved from the inbox into today, focused, completed, reopened, edited, and assigned to a date. Weekly goals reset on Monday; monthly goals reset at the start of the month. Activity history is preserved.

## Job hunt tab

This tab is optional; the rest of the app works without it. It reads a job-hunt folder on this computer each time it loads, and none of the folder's contents go into the image, the database or Git.

The app looks for the folder next to this one, at `../job-hunt`. To use another location, set `JOB_HUNT_DIR` to its path.

With Docker, connect the folder by adding a `.env` file here (Git ignores it), then run the usual `docker compose up -d --build`. Docker mounts the folder read-only.

```sh
COMPOSE_FILE=compose.yaml:compose.job-hunt.yaml
JOB_HUNT_DIR=../job-hunt
```

On Windows, separate the two file names with `;` instead of `:`.

It reads `applications/STATUS_INDEX.md`, `leads/PEOPLE.md`, `leads/CONTACT_TRACKER.md` (lead IDs only), `roles/JOBS_TO_APPLY.md`, `TO_DO.md`, the newest `WEEK_PLAN_*.md` and `interviews/`. Edit those files to change what the tab shows, then choose Refresh. A warning appears when an application folder or a lead is missing from the two index files. It can't tell when a listed status is old.

Only interview notes and PDFs of listed applications can be opened. Email addresses, phone numbers and GPA values are hidden from text, but not from inside PDFs.

## Data and portability

This version has no ChatGPT hosting, authentication, cloud bindings, or external API requirement. It runs on loopback and uses Node's SQLite support. Data lives in `data/compass.sqlite`, excluded from Git. Set `COMPASS_DATA_DIR` to choose another directory; set `PORT` to change the port.

Use the menu at the top right to export/import a JSON backup. Backups from the original hosted version are compatible. Existing data migrated on the author's computer stays in the ignored database, not in this repository. Vision uploads are limited to 400 KB per image and the total state to 1.5 MB.

This is a single-user local app. For remote hosting, add an authentication boundary and durable storage before exposing it; the server intentionally listens only on 127.0.0.1 and rejects unexpected hosts/origins. A GitHub repository stores source code; it does not host the running app or synchronize your SQLite data across devices.

## Checks

```sh
npm test
npm run build
```

React + TypeScript + Vite; Node HTTP server + SQLite. No platform-specific runtime. Integrations with calendar, LinkedIn, and Muse AI are deferred.

## Screenshots

`npm run screenshots` rebuilds the app, starts the demo and retakes the pictures in `docs/screenshots/`. It uses Google Chrome; set `BROWSER_CHANNEL=msedge` for Edge.

## License

[MIT](LICENSE)
