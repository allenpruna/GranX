import fs from 'node:fs';
const p = 'apps/web/src/pages/Admin.tsx';
let s = fs.readFileSync(p, 'utf8');
s = s.replace(/&& \(\n\s*<div className="/g, '? (\n<div className="');
s = s.replace(/<\/div>\n\)}/g, '</div>\n) : null}');
fs.writeFileSync(p, s);
console.log('done');
