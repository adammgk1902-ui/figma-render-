// Render QA stills with ONE browser (fast): node scripts/stills.mjs <bundleDir> <compId> <outPrefix> <scale> <sec> [sec...]
// Bundle first:  npx remotion bundle src/index.ts --out-dir /tmp/bundle   (or let render.sh do it)
// Local ARM Linux: export REMOTION_CHROME=/path/to/chrome-headless-shell (x86/macOS: leave unset, Remotion downloads one)
import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';
const [serveUrl, id, prefix, scale, ...ts] = process.argv.slice(2);
const browserExecutable = process.env.REMOTION_CHROME || null;
const chromiumOptions = {gl: 'swangle'};
const browser = await openBrowser('chrome', {browserExecutable, chromiumOptions});
const comp = await selectComposition({serveUrl, id, puppeteerInstance: browser, browserExecutable, chromiumOptions});
for (const s of ts) {
  const frame = Math.min(comp.durationInFrames - 1, Math.round(parseFloat(s) * comp.fps));
  const t0 = Date.now();
  try {
    await renderStill({composition: comp, serveUrl, frame, output: `${prefix}_${s}.jpg`, imageFormat: 'jpeg', jpegQuality: 85, scale: parseFloat(scale), puppeteerInstance: browser, browserExecutable, chromiumOptions, timeoutInMilliseconds: 120000,
      onBrowserLog: (l) => { if (l.type === 'error') console.log('BROWSER', l.text.slice(0, 300)); }});
    console.log('ok', s, Date.now() - t0, 'ms');
  } catch (e) { console.log('FAIL', s, String(e).slice(0, 500)); }
}
await browser.close({silent: true});
