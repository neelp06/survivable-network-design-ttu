// Export the presentation website to a PDF, one 16:9 page per slide.
//
// Usage:  node export_pdf.mjs <deck dir> [out.pdf]   (after `npm ci` in the deck dir)
//   DECK_BASE=/repo-name/ to match a GitHub Pages base path (default /).
//
// Builds the site, serves it locally, opens each slide in headless Chromium at
// 1920x1080 in capture mode (?capture=N: final build, no motion), screenshots it,
// and joins the screenshots into one PDF (default: build/presentation.pdf).
import { createRequire } from 'node:module';
import { execSync, spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Playwright is resolved with require() so a global install works too (npm i -D playwright otherwise)
const { chromium } = createRequire(import.meta.url)('playwright');
const SITE = resolve(process.argv[2] || '.');
const OUT = resolve(process.argv[3] || join(SITE, 'build', 'presentation.pdf'));
const SHOTS = join(SITE, 'build', 'slides');
const PORT = 4179;
const BASE = `http://localhost:${PORT}${process.env.DECK_BASE || '/'}`;
const W = 1920, H = 1080;

mkdirSync(SHOTS, { recursive: true });
execSync('npx vite build', { cwd: SITE, stdio: 'inherit' });
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: SITE, stdio: 'ignore' });

try {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(BASE)).ok) break; } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await page.goto(BASE + '?capture=1', { waitUntil: 'networkidle' });
  const pages = await page.evaluate(() => window.__deck.pages);
  const files = [];
  for (const [k, pg] of pages.entries()) {
    // each page is loaded fresh in capture mode: final build (or the listed one), no motion
    await page.goto(BASE + '?capture=' + pg.n + (pg.step != null ? '.' + pg.step : ''), { waitUntil: 'networkidle' });
    await page.evaluate(() => window.__ready);
    await page.waitForTimeout(400);
    const file = join(SHOTS, `${String(k + 1).padStart(2, '0')}-${pg.id}.png`);
    await page.screenshot({ path: file });
    files.push(file);
    console.log('captured', pg.id);
  }
  // one image per 16:9 page
  const html = `<!doctype html><style>@page{size:${W}px ${H}px;margin:0}body{margin:0}img{display:block;width:${W}px;height:${H}px;page-break-after:always}</style>` +
    files.map((f) => `<img src="data:image/png;base64,${readFileSync(f).toString('base64')}">`).join('');
  const pdfPage = await browser.newPage();
  await pdfPage.setContent(html, { waitUntil: 'load' });
  await pdfPage.pdf({ path: OUT, width: `${W}px`, height: `${H}px`, printBackground: true });
  await browser.close();
  console.log('wrote', OUT);
} finally {
  server.kill();
}
