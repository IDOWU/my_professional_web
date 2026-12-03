// Full-page screenshot: node screenshot.mjs <url> [label] [width]
// Saves to "./temporary screenshots/screenshot-N[-label].png" (auto-incremented, never overwritten).
import puppeteer from 'puppeteer';
import { mkdir, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const [url = 'http://localhost:3000', label, widthArg] = process.argv.slice(2);
const width = Number(widthArg) || 1440;
const dir = 'temporary screenshots';
await mkdir(dir, { recursive: true });

const nums = (await readdir(dir))
  .map((f) => /^screenshot-(\d+)/.exec(f)?.[1])
  .filter(Boolean)
  .map(Number);
const n = (nums.length ? Math.max(...nums) : 0) + 1;
const out = join(dir, `screenshot-${n}${label ? `-${label}` : ''}.png`);

// Uses the Chrome already installed on this PC (channel: 'chrome'); no separate Chrome download needed.
const browser = await puppeteer.launch({ headless: true, channel: 'chrome' });
try {
  const page = await browser.newPage();
  await page.setViewport({ width, height: 900, deviceScaleFactor: 1, isMobile: width < 600, hasTouch: width < 600 });
  await page.goto(url, { waitUntil: 'networkidle0', timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  // Trigger scroll-reveal animations so the full page renders as a visitor would see it.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 120)); }
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  await new Promise((r) => setTimeout(r, 900));
  await page.screenshot({ path: out, fullPage: true });
  console.log(`Saved ${out}`);
} finally {
  await browser.close();
}
