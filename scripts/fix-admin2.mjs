import fs from 'node:fs';
const p = 'apps/web/src/pages/Admin.tsx';
const lines = fs.readFileSync(p, 'utf8').split('\n');
for (const n of [265, 303, 316, 317, 375, 417, 459, 527, 574]) {
  const i = n - 1;
  lines[i] = lines[i].replace(/\)\}/g, ') : null}');
}
fs.writeFileSync(p, lines.join('\n'));
console.log('done');
