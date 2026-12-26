#!/usr/bin/env node
// Draws a phone lock screen image for everyone in src/team.json: <slug>/<slug>-lockscreen.jpg.
// Unlike build.mjs this needs a browser: `npm install --no-save playwright && npx playwright install chromium`.
//   node src/lockscreens.mjs            everyone
//   node src/lockscreens.mjs ken tim    only these people
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const QRCode = require('./vendor/qrcode.cjs');
const { chromium } = require('playwright');

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { company, people } = JSON.parse(readFileSync(join(root, 'src/team.json'), 'utf8'));
const only = process.argv.slice(2);

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const data = (path, type) => `data:${type};base64,${readFileSync(join(root, path)).toString('base64')}`;

// A shorter contact than the downloadable .vcf: fewer characters means a coarser, easier-to-scan code.
function vcard(p) {
  const t = (s) => String(s).replace(/[\\,;]/g, '\\$&');
  return [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${t(p.last)};${t(p.first)};;;`,
    `FN:${t(`${p.first} ${p.last}`)}`,
    `ORG:${t(company.name)}`,
    `TITLE:${t(p.title)}`,
    `TEL;TYPE=WORK:${company.phone}${p.extension ? `,${p.extension}` : ''}`,
    // textOnCard: false keeps the number off anything shown to others.
    p.text && p.textOnCard !== false && `TEL;TYPE=CELL:${p.text}`,
    `EMAIL:${p.email}`,
    `URL:${company.site}/${p.slug}/`,
    'END:VCARD',
  ].filter(Boolean).join('\r\n');
}

// 1290x2796 is a large iPhone; phones with other shapes centre-crop it.
// The top third is left to the clock and widgets, the bottom fifth to notifications and shortcut buttons.
const WIDTH = 1290;
const HEIGHT = 2796;

const assets = {
  font: data('assets/fonts/montserrat-latin.woff2', 'font/woff2'),
  cover: data('assets/img/cover-1600.webp', 'image/webp'),
  logo: data('assets/logo.png', 'image/png'),
};

function page(p) {
  const name = `${p.first} ${p.last}`;
  const qr = new QRCode({ content: vcard(p), container: 'svg-viewbox', join: true, ecl: 'M', padding: 0, color: '#000' })
    .svg()
    .replace(/<\?xml[^>]*\?>/, '');
  return `<!DOCTYPE html><meta charset="UTF-8"><style>
@font-face { font-family: Montserrat; src: url(${assets.font}) format('woff2'); font-weight: 100 900; }
* { box-sizing: border-box; margin: 0; }
body { position: relative; width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; background: #333c4e; color: #fff; font: 500 44px/1.35 Montserrat; text-align: center; }
.cover { position: absolute; inset: 0 0 auto; height: 1150px; background: url(${assets.cover}) 40% 0 / cover; opacity: .45; mask-image: linear-gradient(#000 55%, transparent); }
main { position: absolute; top: 1000px; left: 145px; width: 1000px; display: flex; flex-direction: column; align-items: center; }
.portrait { width: 250px; height: 250px; border: 6px solid #f46a00; border-radius: 50%; object-fit: cover; }
h1 { margin-top: 24px; font-size: 80px; font-weight: 800; line-height: 1.1; white-space: nowrap; }
.job { margin-top: 8px; white-space: nowrap; }
.qr { width: 700px; margin-top: 40px; padding: 48px; border-radius: 40px; background: #fff; line-height: 0; }
.qr svg { width: 100%; height: auto; }
.cta { margin-top: 28px; font-size: 36px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
.logo { position: absolute; top: 2400px; left: ${(WIDTH - 180) / 2}px; width: 180px; }
</style>
<div class="cover"></div>
<main>
  <img class="portrait" src="${data(`assets/img/${p.slug}.webp`, 'image/webp')}" alt="">
  <h1>${esc(name)}</h1>
  <p class="job">${esc(p.title)}${p.certification ? `, ${esc(p.certification)}` : ''}</p>
  <div class="qr">${qr}</div>
  <p class="cta">Scan to save my contact</p>
</main>
<img class="logo" src="${assets.logo}" alt="">`;
}

const unknown = only.filter((slug) => !people.some((p) => p.slug === slug));
if (unknown.length) {
  console.error(`not in team.json: ${unknown.join(', ')}`);
  process.exit(1);
}

const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
for (const p of people.filter((p) => !only.length || only.includes(p.slug))) {
  await tab.setContent(page(p), { waitUntil: 'load' });
  await tab.evaluate(() => document.fonts.ready);
  mkdirSync(join(root, p.slug), { recursive: true });
  const path = `${p.slug}/${p.slug}-lockscreen.jpg`;
  await tab.screenshot({ path: join(root, path), type: 'jpeg', quality: 90 });
  console.log(`wrote: ${path}`);
}
await browser.close();
