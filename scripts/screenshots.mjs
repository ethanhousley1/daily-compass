// Takes the README screenshots from the demo, never from your own workspace.
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { startDemo } from "./demo.mjs";

const today = "2027-03-10"; // Fixed, so the pictures only change when the app does.
const out = fileURLToPath(new URL("../docs/screenshots/", import.meta.url));
const shots = [
  { name: "today", width: 1280, height: 720 },
  { name: "job-hunt", tab: "Job hunt", ready: "Applications that need you", width: 1280, height: 720 },
  { name: "applications", tab: "Job hunt", ready: "Applications that need you", view: "Applications", width: 1280, height: 720 },
  { name: "phone", width: 390, height: 844 },
];

mkdirSync(out, { recursive: true });
const demo = await startDemo({ port: Number(process.env.PORT || 4319), today });
let browser;
try {
  // Uses the browser you already have. For Edge, set BROWSER_CHANNEL=msedge.
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" });
  for (const shot of shots) {
    const context = await browser.newContext({
      viewport: { width: shot.width, height: shot.height },
      deviceScaleFactor: 2,
      colorScheme: "light",
      reducedMotion: "reduce",
      locale: "en-US",
    });
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date(`${today}T09:00:00`));
    await page.goto(demo.url);
    await page.getByText("All changes saved").waitFor({ state: "attached" });
    if (shot.tab)
      await page
        .getByRole("navigation", { name: "Main navigation" })
        .getByRole("button", { name: shot.tab })
        .click();
    if (shot.ready) await page.getByRole("heading", { name: shot.ready }).waitFor();
    if (shot.view) await page.getByRole("tab", { name: shot.view, exact: true }).click();
    await page.mouse.move(0, 0);
    await page.screenshot({ path: `${out}${shot.name}.png` });
    console.log(`Saved docs/screenshots/${shot.name}.png`);
    await context.close();
  }
} finally {
  await browser?.close();
  await demo.stop();
}
