// Render the ?film trailer: one screenshot per frame (30 fps), per shot, into film/out/<shot>/
// usage: node film/render.js [url] [width] [height] [shot...]
const T = '/Users/liyuanyuan/Desktop/Work/Wanaka/linkedin-20s/tools/node_modules/';
const puppeteer = require(T + 'puppeteer-core');
const fs = require('fs'), path = require('path');
const url = process.argv[2] || 'http://localhost:8840/?film&lang=zh';
const W = +(process.argv[3] || 1920), H = +(process.argv[4] || 1080);
const only = process.argv.slice(5).map(Number);
const FPS = 30, TAIL = 0.4; // extra frames after each shot for the cross-dissolve
(async () => {
  const browser = await puppeteer.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: 'new', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
    defaultViewport: { width: W, height: H, deviceScaleFactor: 1 },
  });
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  await page.goto(url, { waitUntil: 'networkidle0', timeout: 120000 });
  await page.waitForFunction(() => window.__film && document.body.classList.contains('ready'), { timeout: 120000 });
  await page.evaluate(() => document.fonts.ready);
  const durs = await page.evaluate(() => window.__film.shots);
  for (let i = 0; i < durs.length; i++) {
    if (only.length && !only.includes(i)) continue;
    const dir = path.join(__dirname, 'out', `s${i}`); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    await page.evaluate((i) => window.__film.cut(i), i);
    const n = Math.round((durs[i] + (i < durs.length - 1 ? TAIL : 0)) * FPS);
    const t0 = Date.now();
    for (let f = 0; f < n; f++) {
      await page.evaluate((t) => window.__film.step(t), f / FPS);
      await page.screenshot({ path: path.join(dir, `f${String(f).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 93 });
    }
    console.log(`shot ${i}: ${n} frames in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
  await browser.close();
})();
