// Export the presentation website to a PDF, one 16:9 page per slide.
//
// Usage (from the repo root, after `npm ci` in site/):
//   node scripts/export_pdf.mjs [out.pdf]
//
// Builds the site, serves it locally, opens each slide in headless Chromium at
// 1920x1080 with every animation jumped to its finished state, screenshots it,
// and joins the screenshots into one PDF (default: build/presentation.pdf).
import { createRequire } from 'node:module';
import { execSync, spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Playwright is resolved with require() so a global install works too (npm i -D playwright otherwise)
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = join(ROOT, 'site');
const OUT = resolve(process.argv[2] || join(ROOT, 'build', 'presentation.pdf'));
const SHOTS = join(ROOT, 'build', 'slides');
const PORT = 4179;
const BASE = `http://localhost:${PORT}/survivable-network-design-ttu/`;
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
  await page.goto(BASE + '?capture', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const ids = await page.$$eval('.slide', (s) => s.map((e) => e.id));
  const files = [];
  for (const [i, id] of ids.entries()) {
    await page.evaluate((id) => document.getElementById(id).scrollIntoView({ behavior: 'instant', block: 'start' }), id);
    if (id === 'case') await page.waitForSelector('#simSlot canvas', { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(id === 'case' ? 4000 : 1200);
    // finish every entrance animation so the page shows its final state
    await page.evaluate(() => {
      window.__chartsTimeline?.progress(1);
      document.querySelectorAll('.reveal').forEach((e) => { e.style.opacity = 1; e.style.transform = 'none'; });
    });
    await page.waitForTimeout(300);
    const file = join(SHOTS, `${String(i + 1).padStart(2, '0')}-${id}.png`);
    await page.screenshot({ path: file });
    files.push(file);
    console.log('captured', id);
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
