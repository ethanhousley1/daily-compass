# Daily Compass

A daily workspace that runs on your own computer: do one task, organize the day, keep your goals in sight.

![The Today page: one task with working notes, the day's task list, a vision board and goals](docs/screenshots/today.png)

| Job hunt overview | Applications |
| --- | --- |
| ![This week's plan, application counts and next actions](docs/screenshots/job-hunt.png) | ![Applications with search, filters, statuses and next steps](docs/screenshots/applications.png) |

Everything in these pictures is made up.

## Try the demo

Requires [Node.js](https://nodejs.org) 24 or newer.

```sh
npm ci
npm run build
npm run demo
```

Open http://localhost:4318. It uses sample data, and nothing you change is kept.

## Use it yourself

With Docker:

```sh
docker compose up -d --build
```

Or with Node, after the first two demo commands:

```sh
npm start
```

Open http://localhost:4317.

## What's inside

- **Today:** drag one task at a time into Do now, with your task list, a daily routine, notes and a vision board.
- **Job hunt:** applications, people and a weekly plan, read from a folder of Markdown files. Optional; [set it up here](docs/job-hunt.md).
- **Follow-ups:** who you need to get back to, and who you're waiting on.
- **Goals:** weekly, monthly or longer-term. Finishing a task can count toward one.
- **Improve:** what isn't working, what you'll try, and what you learned.

## Your data

Everything you add is saved in `data/` on your computer and ignored by Git. There's no account, and only your computer can open the app. Use the menu at the top right to export or import a backup.

Don't put it on the public internet as is, because it has no login.

## Development

Built with React, TypeScript, Vite, Node and SQLite.

```sh
npm run dev          # Reloads as you edit
npm test
npm run screenshots  # Retakes the pictures above (needs Google Chrome)
```

Set `PORT` or `COMPASS_DATA_DIR` to change the port or data folder.

## License

[MIT](LICENSE)
