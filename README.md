# Daily Compass

A small, local daily workspace: do one task, organize the day, keep your vision in sight.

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

## Layout

- **Today:** task workspace with working notes and completion, daily tasks/inbox, recurring process, day notes, vision board, and a short goal summary. The desktop workspace fits a 1280 × 720 viewport. Long lists scroll inside their section; mobile stacks the sections.
- **Follow-ups:** next actions, waiting, and completed items.
- **Goals:** editable action and outcome goals. A task can count toward a goal when completed; reopening reverses its contribution.
- **Improve:** observations, experiments, review dates, and lessons.

There is no hero section or small-wins section. Daily notes and task notes save as you type. Tasks can be moved from the inbox into today, focused, completed, reopened, edited, and assigned to a date. Weekly goals reset on Monday; monthly goals reset at the start of the month. Activity history is preserved.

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
