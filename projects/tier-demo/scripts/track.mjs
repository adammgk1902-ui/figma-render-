// Collect TRACK logs for a frame range: node scripts/track.mjs <bundleDir> <compId> <from> <to> <out.json>
// Renders at scale 0.2 (positions are logged in full-res 1080x1920 pixels, independent of scale).
import {renderMedia, selectComposition} from '@remotion/renderer';
import fs from 'node:fs';
const [serveUrl, id, a, b, out] = process.argv.slice(2);
const browserExecutable = process.env.REMOTION_CHROME || null; const chromiumOptions = {gl: 'swangle'}; const inputProps = {track: true};
const comp = await selectComposition({serveUrl, id, inputProps, browserExecutable, chromiumOptions});
const rows = [];
await renderMedia({composition: comp, serveUrl, codec: 'h264', outputLocation: '/tmp/_track.mp4', frameRange: [parseInt(a), parseInt(b)], scale: 0.2, inputProps, browserExecutable, chromiumOptions, concurrency: 1, muted: true,
  onBrowserLog: (l) => { const m = l.text.match(/^TRACK (\d+) (\S+) ([\d.-]+) ([\d.-]+)/); if (m) rows.push({f: +m[1], name: m[2], x: +m[3], y: +m[4]}); }});
fs.writeFileSync(out, JSON.stringify(rows)); console.log('tracked', rows.length, 'points ->', out);
