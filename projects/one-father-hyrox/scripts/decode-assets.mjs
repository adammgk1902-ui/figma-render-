// Decode base64-encoded binary assets shipped as text (models + fonts).
import {readdirSync, readFileSync, writeFileSync, statSync} from 'fs';
import {join} from 'path';
const walk = (dir) => readdirSync(dir).flatMap((name) => {
  const p = join(dir, name);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
for (const file of walk('public')) {
  if (file.endsWith('.b64')) {
    writeFileSync(file.slice(0, -4), Buffer.from(readFileSync(file, 'utf8'), 'base64'));
    console.log('decoded', file);
  }
}
