import fs from 'node:fs';
import path from 'node:path';

const PUBLIC = path.resolve('apps/web/public/images');
const products = [
  {
    id: 'p1', name: 'Apple Nebula Pro', brand: 'Apple', body: '#0b0d11', screen: '#05070a', accent: '#6fffd1', accent2: '#38e1ff',
    backdrop: '0 0 120px rgba(111,255,209,0.16)', textColor: '#ffffff',
  },
  {
    id: 'p2', name: 'Samsung Galaxy Aura 5', brand: 'Samsung', body: '#f0f2f5', screen: '#0a0c0f', accent: '#7c5cff', accent2: '#5c4ef5',
    backdrop: '0 0 120px rgba(124,92,255,0.14)', textColor: '#0f1115',
  },
  {
    id: 'p3', name: 'Google Pixel Prism', brand: 'Google', body: '#12151b', screen: '#06080b', accent: '#38e1ff', accent2: '#1fd7e2',
    backdrop: '0 0 120px rgba(56,225,255,0.15)', textColor: '#ffffff',
  },
  {
    id: 'p4', name: 'Xiaomi Horizon X', brand: 'Xiaomi', body: '#050709', screen: '#020305', accent: '#ff6ff0', accent2: '#c132ff',
    backdrop: '0 0 120px rgba(255,111,240,0.14)', textColor: '#ffffff',
  },
  {
    id: 'p5', name: 'OnePlus Nord Vega', brand: 'OnePlus', body: '#0a101b', screen: '#04060a', accent: '#1fd7e2', accent2: '#38e1ff',
    backdrop: '0 0 120px rgba(31,215,226,0.14)', textColor: '#ffffff',
  },
  {
    id: 'p6', name: 'Nothing Ghost 3', brand: 'Nothing', body: '#e8ecf2', screen: '#030406', accent: '#ffffff', accent2: '#9aa3af',
    backdrop: '0 0 110px rgba(255,255,255,0.10)', textColor: '#0f1115',
  },
  {
    id: 'p7', name: 'Sony Xperia Lumen', brand: 'Sony', body: '#0f1114', screen: '#050709', accent: '#ff6ff0', accent2: '#ff4d7f',
    backdrop: '0 0 120px rgba(255,111,240,0.14)', textColor: '#ffffff',
  },
  {
    id: 'p8', name: 'Honor Magic Vista', brand: 'Honor', body: '#f4f6f9', screen: '#07090c', accent: '#ffb800', accent2: '#ff8c00',
    backdrop: '0 0 120px rgba(255,184,0,0.14)', textColor: '#0f1115',
  },
  {
    id: 'p9', name: 'Realme Nova Glow', brand: 'Realme', body: '#2a143a', screen: '#160a24', accent: '#ff6ff0', accent2: '#7c5cff',
    backdrop: '0 0 120px rgba(124,92,255,0.16)', textColor: '#ffffff',
  },
  {
    id: 'p10', name: 'Motorola Edge Prism', brand: 'Motorola', body: '#eef2f6', screen: '#080a0d', accent: '#38e1ff', accent2: '#6fffd1',
    backdrop: '0 0 110px rgba(56,225,255,0.12)', textColor: '#0f1115',
  },
  {
    id: 'p11', name: 'ASUS ROG Nexus', brand: 'ASUS ROG', body: '#0c0e13', screen: '#040507', accent: '#ff4d7f', accent2: '#ff6ff0',
    backdrop: '0 0 130px rgba(255,77,127,0.16)', textColor: '#ffffff',
  },
  {
    id: 'p12', name: 'Oppo Reno Veil', brand: 'Oppo', body: '#0d0f16', screen: '#05070a', accent: '#6fffd1', accent2: '#1fd7e2',
    backdrop: '0 0 120px rgba(111,255,209,0.14)', textColor: '#ffffff',
  },
];

const size = 1000;
const margin = 60;
const bodyW = 460;
const bodyH = 860;
const bodyX = margin + (size - margin * 2 - bodyW) / 2;
const bodyY = margin + 40;

function gradient(id, x1, y1, x2, y2, stops) {
  const s = stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}" />`).join('');
  return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${s}</linearGradient>`;
}

function radial(id, cx, cy, r, stops) {
  const s = stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}" />`).join('');
  return `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${s}</radialGradient>`;
}

function roundRect(x, y, w, h, rx) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" />`;
}

function iconPath(cx, cy, size, type) {
  const s = size / 2;
  const r = size * 0.22;
  if (type === 'app') {
    return `<rect x="${cx - s}" y="${cy - s}" width="${size}" height="${size}" rx="${r}" fill="white" opacity="0.09" stroke="white" stroke-width="1" stroke-opacity="0.12"/>`;
  }
  if (type === 'circle') {
    return `<circle cx="${cx}" cy="${cy}" r="${size * 0.16}" fill="none" stroke="white" stroke-width="3" stroke-opacity="0.10"/>`;
  }
  if (type === 'line') {
    return `<path d="M ${cx - s * 0.6} ${cy} L ${cx + s * 0.6} ${cy} M ${cx} ${cy - s * 0.45} L ${cx} ${cy + s * 0.45}" stroke="white" stroke-width="2.5" stroke-opacity="0.10" stroke-linecap="round"/>`;
  }
  return '';
}

function productSvg({ id, body, screen, accent, accent2, backdrop, textColor, index }) {
  const glow = index % 2 === 0 ? accent : accent2;
  const screenY = bodyY + 90;
  const screenW = bodyW - 70;
  const screenH = bodyH - 180;
  const screenX = bodyX + 35;
  const bodyGrad = `body-grad-${id}`;
  const screenGrad = `screen-grad-${id}`;
  const backGrad = `back-grad-${id}`;
  const shadow = `shadow-${id}`;
  const bodyGlow = `bodyglow-${id}`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    ${gradient(bodyGrad, '0%', '0%', '0%', '100%', [
      ['0%', '#ffffff0a'],
      ['40%', '#00000012'],
      ['100%', '#0000002a'],
    ])}
    ${radial(shadow, '50%', '50%', '60%', [
      ['0%', '#00000022'],
      ['60%', '#00000000'],
      ['100%', '#00000000'],
    ])}
    ${gradient(screenGrad, '0%', '0%', '0%', '100%', [
      ['0%', '#12151b'],
      ['60%', '#07090c'],
      ['100%', '#020305'],
    ])}
    ${radial(backGrad, '50%', '50%', '45%', [
      ['0%', `${glow}1a`],
      ['45%', '#00000000'],
      ['100%', '#00000000'],
    ])}
    ${gradient(bodyGlow, '0%', '0%', '100%', '100%', [
      ['0%', `${glow}10`],
      ['50%', `${glow}05`],
      ['100%', '#00000000'],
    ])}
  </defs>
  <rect width="${size}" height="${size}" fill="#07080a"/>
  <ellipse cx="${size / 2}" cy="${size * 0.55}" rx="${size * 0.42}" ry="${size * 0.34}" fill="${glow}0a"/>
  <rect width="${size}" height="${size}" fill="url(#bodyGlow)"/>
  <use href="#shadow" x="${bodyX}" y="${bodyY}" width="${bodyW}" height="${bodyH}" fill="url(#shadow)" opacity="0.35"/>
  <g transform="translate(${bodyX},${bodyY})">
    ${roundRect(0, 0, bodyW, bodyH, 92)}
    <rect x="0" y="0" width="${bodyW}" height="${bodyH}" rx="92" fill="url(#${bodyGrad})" />
    <rect x="0" y="0" width="${bodyW}" height="${bodyH}" rx="92" fill="none" stroke="white" stroke-width="1" stroke-opacity="0.14"/>
    <rect x="0" y="0" width="${bodyW}" height="140" rx="92" fill="white" opacity="0.06"/>

    ${roundRect(screenX - bodyX, screenY - bodyY, screenW, screenH, 56)}
    <rect x="${screenX - bodyX}" y="${screenY - bodyY}" width="${screenW}" height="${screenH}" rx="56" fill="url(#${screenGrad})"/>
    <rect x="${screenX - bodyX}" y="${screenY - bodyY}" width="${screenW}" height="120" rx="56" fill="white" opacity="0.06"/>

    ${backModule()}
    ${screenContent(screenX, screenY, screenW, screenH, index)}
    ${buttons()}
    ${bottomDetails()}
    ${reflection()}
  </g>
  <rect x="${bodyX}" y="${bodyY}" width="${bodyW}" height="${bodyH}" rx="92" fill="none" pointer-events="none"/>
</svg>`;
}

function backModule() {
  const cx = bodyX + bodyW / 2;
  const moduleX = cx - 100;
  const moduleY = bodyY + 44;
  const moduleW = 200;
  const moduleH = 104;
  return `
    <g>
      <rect x="${moduleX}" y="${moduleY}" width="${moduleW}" height="${moduleH}" rx="32" fill="#00000014"/>
      <rect x="${moduleX}" y="${moduleY}" width="${moduleW}" height="${moduleH}" rx="32" fill="none" stroke="white" stroke-width="1" stroke-opacity="0.16"/>
      <circle cx="${moduleX + 52}" cy="${moduleY + 52}" r="22" fill="#00000022"/>
      <circle cx="${moduleX + 52}" cy="${moduleY + 52}" r="14" fill="#0000000a"/>
      <circle cx="${moduleX + 148}" cy="${moduleY + 52}" r="16" fill="#00000022"/>
      <circle cx="${moduleX + 148}" cy="${moduleY + 52}" r="10" fill="#0000000a"/>
      <circle cx="${moduleX + 98}" cy="${moduleY + 92}" r="8" fill="#0000001a"/>
    </g>
  `;
}

function screenContent(screenX, screenY, screenW, screenH, index) {
  const cx = screenX + screenW / 2;
  const cy = screenY + 220;
  const rows = [
    [cx - 130, cy - 90],
    [cx, cy - 90],
    [cx + 130, cy - 90],
    [cx - 130, cy],
    [cx, cy],
    [cx + 130, cy],
    [cx - 130, cy + 90],
    [cx, cy + 90],
    [cx + 130, cy + 90],
  ];
  return rows.map((p) => iconPath(p[0], p[1], 70, index % 3 === 0 ? 'circle' : index % 3 === 1 ? 'line' : 'app')).join('');
}

function buttons() {
  const sideX = bodyX - 14;
  const sideY = bodyY + 120;
  return `
    <rect x="${sideX}" y="${sideY}" width="10" height="46" rx="6" fill="white" opacity="0.10"/>
    <rect x="${sideX}" y="${sideY + 60}" width="10" height="34" rx="6" fill="white" opacity="0.10"/>
  `;
}

function bottomDetails() {
  const y = bodyY + bodyH - 110;
  return `
    <rect x="${bodyX + 30}" y="${y}" width="16" height="4" rx="2" fill="white" opacity="0.12"/>
    <rect x="${bodyX + 70}" y="${y}" width="16" height="4" rx="2" fill="white" opacity="0.12"/>
    <rect x="${bodyX + 110}" y="${y}" width="16" height="4" rx="2" fill="white" opacity="0.12"/>
    <rect x="${bodyX + 190}" y="${bodyY + bodyH - 74}" width="80" height="12" rx="6" fill="#00000022"/>
  `;
}

function reflection() {
  return `<ellipse cx="${bodyX + bodyW / 2}" cy="${bodyY + 40}" rx="${bodyW * 0.34}" ry="24" fill="white" opacity="0.08" transform="rotate(-12 ${bodyX + bodyW / 2} ${bodyY + 40})"/>`;
}

function heroSvg() {
  const p = products[0];
  return `<svg width="1600" height="1100" viewBox="0 0 1600 1100" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="hero-grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#07080a"/>
      <stop offset="60%" stop-color="#0a0d15"/>
      <stop offset="100%" stop-color="#07080a"/>
    </linearGradient>
    <radialGradient id="hero-glow" cx="50%" cy="55%" r="70%">
      <stop offset="0%" stop-color="#38e1ff22"/>
      <stop offset="45%" stop-color="#38e1ff08"/>
      <stop offset="100%" stop-color="#00000000"/>
    </radialGradient>
  </defs>
  <rect width="1600" height="1100" fill="url(#hero-grad)"/>
  <ellipse cx="1280" cy="340" rx="520" ry="380" fill="#7c5cff12"/>
  <rect width="1600" height="1100" fill="url(#hero-glow)"/>
  <g transform="translate(240, 80) scale(1.12)">
    ${productSvg({ ...p, index: 0, body: '#0e1117', screen: '#05070a', accent: '#38e1ff', accent2: '#6fffd1', backdrop: '', textColor: '#ffffff' })}
  </g>
</svg>`;
}

function faviconSvg() {
  return `<svg width="64" height="64" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
  <rect width="64" height="64" rx="16" fill="#07080a"/>
  <rect x="6" y="12" width="52" height="40" rx="10" fill="#151921" stroke="#38e1ff" stroke-width="2"/>
  <rect x="14" y="22" width="36" height="24" rx="6" fill="#07080a"/>
  <circle cx="22" cy="34" r="4" fill="#38e1ff"/>
  <circle cx="42" cy="34" r="4" fill="#7c5cff"/>
  <rect x="26" y="46" width="12" height="6" rx="3" fill="#38e1ff"/>
</svg>`;
}

fs.mkdirSync(PUBLIC, { recursive: true });
fs.mkdirSync(path.resolve(PUBLIC, 'products'), { recursive: true });
fs.writeFileSync(path.resolve(PUBLIC, 'hero.svg'), heroSvg());
fs.writeFileSync(path.resolve(PUBLIC, 'favicon.svg'), faviconSvg());
for (const p of products) {
  fs.writeFileSync(path.resolve(PUBLIC, 'products', `${p.id}.svg`), productSvg(p));
  fs.writeFileSync(path.resolve(PUBLIC, 'products', `${p.id}-back.svg`), productSvg({ ...p, body: p.body === '#050709' ? '#030406' : '#020304', screen: '#00000000', accent: p.accent2, index: p.id.charCodeAt(0) }));
  fs.writeFileSync(path.resolve(PUBLIC, 'products', `${p.id}-detail.svg`), productSvg({ ...p, accent: p.accent2, index: p.id.charCodeAt(0) + 100 }));
}
console.log(`Generated ${products.length * 3 + 2} images in ${PUBLIC}`);
