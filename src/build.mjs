#!/usr/bin/env node
// Generates the directory, every card and every vCard from src/team.json.
//   node src/build.mjs          write the files
//   node src/build.mjs --check  report anything out of date, without writing
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const QRCode = createRequire(import.meta.url)('./vendor/qrcode.cjs');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
const { company, people } = JSON.parse(readFileSync(join(root, 'src/team.json'), 'utf8'));

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const a = company.address;
const addressLine = [a.street, a.suite, a.city, `${a.state} ${a.zip}`].filter(Boolean).join(', ');
const phone = (p) => company.phone + (p.extension ? `,${p.extension}` : '');
const cardUrl = (p) => `${company.site}/${p.slug}/`;

// ---------- checks ----------

const problems = [];
const slugs = new Set();
for (const p of people) {
  const who = p.slug || JSON.stringify(p);
  for (const key of ['slug', 'first', 'last', 'title', 'email']) if (!p[key]) problems.push(`${who}: missing "${key}"`);
  if (!/^[a-z0-9-]+$/.test(p.slug || '')) problems.push(`${who}: slug must be lowercase letters, digits or hyphens`);
  if (['assets', 'src'].includes(p.slug)) problems.push(`${who}: slug is reserved`);
  if (slugs.has(p.slug)) problems.push(`${who}: duplicate slug`);
  slugs.add(p.slug);
  if (p.extension && !/^\d+$/.test(p.extension)) problems.push(`${who}: extension must be digits`);
  if (p.text && !/^\+\d+$/.test(p.text)) problems.push(`${who}: text must look like +12055550123`);
  if (!existsSync(join(root, `assets/img/${p.slug}.webp`))) problems.push(`${who}: missing photo assets/img/${p.slug}.webp`);
}
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

// ---------- shared markup ----------

const icon = (body) =>
  `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const logoIcon = (d) => `<svg class="icon" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="${d}"/></svg>`;

const icons = {
  share: icon('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>'),
  qr: icon('<path d="M4 4h5v5H4zM15 4h5v5h-5zM4 15h5v5H4zM14 14h2v2h-2zM20 14v2M14 20h2M19 19h1v1h-1z"/>'),
  close: icon('<path d="M18 6 6 18M6 6l12 12"/>'),
  copy: icon('<path d="M10 9h9a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zM5 15a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1"/>'),
  save: icon('<circle cx="10" cy="7" r="4"/><path d="M3 21v-1a7 7 0 0 1 10-6.300M18 14v7M15 18l3 3 3-3"/>'),
  phone: icon('<path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'),
  text: icon('<path d="M4 21V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H8zM8 9h8M8 13h5"/>'),
  email: icon('<path d="M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3.500 7.500 12 13l8.500-5.500"/>'),
  calendar: icon('<path d="M6 5h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM16 3v4M8 3v4M4 11h16"/>'),
  facebook: logoIcon('M12.001 2.002c-5.522 0-9.999 4.477-9.999 9.999 0 4.99 3.656 9.126 8.437 9.879v-6.988h-2.54v-2.891h2.54V9.798c0-2.508 1.493-3.891 3.776-3.891 1.094 0 2.24.195 2.24.195v2.459h-1.264c-1.24 0-1.628.772-1.628 1.563v1.875h2.771l-.443 2.891h-2.328v6.988C18.344 21.129 22 16.992 22 12.001c0-5.522-4.477-9.999-9.999-9.999z'),
  linkedin: logoIcon('M20 3H4a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1zM8.339 18.337H5.667v-8.59h2.672v8.59zM7.003 8.574a1.548 1.548 0 1 1 0-3.096 1.548 1.548 0 0 1 0 3.096zm11.335 9.763h-2.669V14.16c0-.996-.018-2.277-1.388-2.277-1.39 0-1.601 1.086-1.601 2.207v4.248h-2.667v-8.59h2.56v1.174h.037c.355-.675 1.227-1.387 2.524-1.387 2.704 0 3.203 1.778 3.203 4.092v4.71z'),
  instagram: logoIcon('M4.796,1.577C4.072,1.859 3.459,2.234 2.847,2.847C2.234,3.455 1.859,4.073 1.577,4.793C1.304,5.49 1.121,6.291 1.067,7.463C1.013,8.634 1,9.01 1,11.998C1,14.985 1.013,15.361 1.067,16.533C1.121,17.705 1.309,18.505 1.577,19.203C1.859,19.927 2.234,20.54 2.847,21.153C3.459,21.766 4.072,22.141 4.796,22.423C5.494,22.696 6.294,22.879 7.466,22.933C8.637,22.987 9.013,23 12,23C14.987,23 15.363,22.987 16.534,22.933C17.706,22.879 18.506,22.691 19.204,22.423C19.928,22.141 20.541,21.766 21.153,21.153C21.766,20.54 22.141,19.927 22.423,19.203C22.696,18.505 22.879,17.705 22.933,16.533C22.987,15.361 23,14.985 23,11.998C23,9.01 22.987,8.634 22.933,7.463C22.879,6.291 22.691,5.49 22.423,4.793C22.141,4.073 21.766,3.455 21.158,2.847C20.545,2.234 19.933,1.859 19.208,1.577C18.511,1.304 17.71,1.121 16.539,1.067C15.367,1.013 14.991,1 12.004,1C9.017,1 8.642,1.013 7.47,1.067C6.294,1.116 5.494,1.304 4.796,1.577ZM16.445,3.044C17.518,3.093 18.099,3.272 18.488,3.424C19.002,3.625 19.369,3.862 19.754,4.247C20.138,4.632 20.375,4.998 20.576,5.513C20.728,5.902 20.907,6.483 20.957,7.557C21.01,8.715 21.019,9.064 21.019,12.002C21.019,14.941 21.006,15.289 20.957,16.448C20.907,17.521 20.728,18.103 20.576,18.492C20.375,19.006 20.138,19.373 19.754,19.757C19.369,20.142 19.002,20.379 18.488,20.58C18.099,20.732 17.518,20.911 16.445,20.961C15.287,21.014 14.938,21.023 12,21.023C9.062,21.023 8.713,21.01 7.555,20.961C6.482,20.911 5.901,20.732 5.512,20.58C4.998,20.379 4.631,20.142 4.246,19.757C3.862,19.373 3.625,19.006 3.424,18.492C3.272,18.103 3.093,17.521 3.043,16.448C2.99,15.289 2.981,14.941 2.981,12.002C2.981,9.064 2.994,8.715 3.043,7.557C3.093,6.483 3.272,5.902 3.424,5.513C3.625,4.998 3.862,4.632 4.246,4.247C4.631,3.862 4.998,3.625 5.512,3.424C5.901,3.272 6.482,3.093 7.555,3.044C8.713,2.99 9.062,2.981 12,2.981C14.938,2.981 15.287,2.99 16.445,3.044ZM6.352,12.002C6.352,15.124 8.883,17.651 12,17.651C15.117,17.651 17.648,15.12 17.648,12.002C17.648,8.885 15.121,6.354 12,6.354C8.879,6.354 6.352,8.88 6.352,12.002ZM15.667,12.002C15.667,14.028 14.026,15.67 12,15.67C9.974,15.67 8.333,14.028 8.333,12.002C8.333,9.976 9.974,8.335 12,8.335C14.026,8.335 15.667,9.976 15.667,12.002ZM17.876,4.811C18.604,4.811 19.195,5.402 19.195,6.13C19.195,6.858 18.604,7.449 17.876,7.449C17.148,7.449 16.557,6.858 16.557,6.13C16.557,5.402 17.148,4.811 17.876,4.811Z'),
};

// `base` is '../' for cards, './' for the directory and '/' for the 404 page, which is served at any depth.
const head = (title, base, extra = '') => `<!DOCTYPE html>
<!-- Generated from src/team.json by src/build.mjs. Edit those, not this file. -->
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <meta name="theme-color" content="#333c4e">
  <title>${esc(title)}</title>
${extra}  <link rel="preload" href="${base}assets/fonts/montserrat-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${base}assets/style.css">
</head>`;

const cover = (base, sizes) => `<div class="cover">
      <img class="cover-photo" src="${base}assets/img/cover-900.webp" srcset="${base}assets/img/cover-900.webp 900w, ${base}assets/img/cover-1600.webp 1600w" sizes="${sizes}" width="900" height="506" alt="" fetchpriority="high">
      <img class="cover-logo" src="${base}assets/logo.png" width="218" height="192" alt="${esc(company.name)}">
    </div>`;

const footer = `<footer>Created with <a href="https://enbizcard.vishnuraghav.com/" target="_blank" rel="noopener noreferrer">EnBizCard</a></footer>`;

// ---------- pages ----------

function card(p) {
  const name = `${p.first} ${p.last}`;
  const title = `${name}${name.endsWith('s') ? '’' : '’s'} Digital Business Card`;
  const qr = new QRCode({ content: cardUrl(p), container: 'svg-viewbox', join: true, ecl: 'M', padding: 0, color: '#383a45' })
    .svg()
    .replace(/<\?xml[^>]*\?>/, '')
    .replace('<svg ', '<svg role="img" aria-label="QR code" ')
    .replace(/\s*\n\s*/g, '');
  const action = (href, label, svg, external) =>
    `<li><a href="${esc(href)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}><span class="disc">${svg}</span>${label}</a></li>`;
  const social = (href, label, svg) =>
    `<li><a class="disc" href="${esc(href)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(company.name)} on ${label}">${svg}</a></li>`;
  const actions = [
    action(`tel:${phone(p)}`, 'Phone', icons.phone),
    p.text && p.textOnCard !== false && action(`sms:${p.text}`, 'SMS', icons.text),
    action(`mailto:${p.email}`, 'Email', icons.email),
    p.calendar && action(p.calendar, 'Calendar', icons.calendar, true),
  ].filter(Boolean);

  return `${head(title, '../', `  <meta property="og:title" content="${esc(title)}">\n`)}
<body class="card">
  <header>
    <button type="button" id="open-qr" aria-label="Show QR code" hidden>${icons.qr}</button>
    <button type="button" id="share" aria-label="Share this card" hidden>${icons.share}</button>
  </header>
  <main>
    ${cover('../', '(min-width: 30rem) 28rem, 100vw')}
    <img class="portrait" src="../assets/img/${p.slug}.webp" width="160" height="160" alt="${esc(name)}">
    <h1>${esc(name)}</h1>
${p.certification ? `    <p class="certification">${esc(p.certification)}</p>\n` : ''}    <p class="job">${esc(p.title)}</p>
    <p class="company">${esc(company.name)}</p>
    <address>${esc(addressLine)}</address>
    <p class="tagline">${esc(company.tagline)}</p>
    <a class="button" href="${p.slug}.vcf" download target="_blank" rel="noreferrer">${icons.save}Save Contact</a>
    <ul class="actions">
      ${actions.join('\n      ')}
    </ul>
    <ul class="actions social">
      ${social(company.facebook, 'Facebook', icons.facebook)}
      ${social(company.linkedin, 'LinkedIn', icons.linkedin)}
      ${social(company.instagram, 'Instagram', icons.instagram)}
    </ul>
  </main>
  ${footer}
  <dialog id="qr" closedby="any" aria-labelledby="qr-title">
    <form method="dialog"><button aria-label="Close">${icons.close}</button></form>
    <div class="qr-code">${qr}</div>
    <h1 id="qr-title">Scan the QR Code</h1>
    <p>to view my Business Card on another device</p>
    <button type="button" class="button" id="copy" data-url="${esc(cardUrl(p))}">${icons.copy}Copy URL</button>
    <p id="copy-status" role="status"></p>
  </dialog>
  <script src="../assets/card.js" data-cfasync="false" defer></script>
</body>
</html>
`;
}

const directory = () => `${head('Our Team - Staff Directory', './')}
<body class="directory">
  <main>
    ${cover('./', '(min-width: 60rem) 58rem, 100vw')}
    <h1>Our Team</h1>
    <p class="tagline">${esc(company.tagline)}</p>
    <ul class="people">
${people
  .map((p, i) => `      <li><a href="/${p.slug}/"><img src="./assets/img/${p.slug}.webp" width="96" height="96" alt=""${i < 4 ? '' : ' loading="lazy"'}>${esc(p.first)}</a></li>`)
  .join('\n')}
    </ul>
  </main>
  ${footer}
</body>
</html>
`;

const notFound = () => `${head('Page not found', '/')}
<body class="card not-found">
  <main>
    ${cover('/', '(min-width: 30rem) 28rem, 100vw')}
    <h1>Page not found</h1>
    <p>We couldn’t find a card at this address. Check the spelling, or look for the person in our directory.</p>
    <a class="button" href="/">View our team</a>
  </main>
</body>
</html>
`;

// ---------- vCard 3.0 (RFC 2426) ----------

function vcard(p) {
  const t = (s) => String(s).replace(/[\\,;]/g, '\\$&').replace(/\n/g, '\\n');
  return [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${t(p.last)};${t(p.first)};;;`,
    `FN:${t(`${p.first} ${p.last}`)}`,
    `ORG:${t(company.name)}`,
    `TITLE:${t(p.title)}`,
    // PO box; extended address; street; city; state; postal code; country
    `ADR;TYPE=WORK:;${[a.suite ?? '', a.street, a.city, a.state, a.zip, a.country].map(t).join(';')}`,
    `TEL;TYPE=WORK,VOICE:${phone(p)}`,
    p.text && `TEL;TYPE=CELL,MSG:${p.text}`,
    `EMAIL;TYPE=INTERNET,WORK:${p.email}`,
    `URL:${company.website}`,
    `item1.URL:${cardUrl(p)}`,
    'item1.X-ABLabel:Digital Business Card',
    `item2.URL:${company.linkedin}`,
    'item2.X-ABLabel:LinkedIn',
    `NOTE:${t(company.tagline)}`,
    'END:VCARD',
    '',
  ].filter((line) => line !== undefined && line !== false).join('\r\n');
}

// ---------- output ----------

const files = { 'index.html': directory(), '404.html': notFound() };
for (const p of people) {
  files[`${p.slug}/index.html`] = card(p);
  files[`${p.slug}/${p.slug}.vcf`] = vcard(p);
}

let stale = 0;
for (const [path, content] of Object.entries(files)) {
  const full = join(root, path);
  if (existsSync(full) && readFileSync(full, 'utf8') === content) continue;
  stale++;
  console.log(`${check ? 'out of date' : 'wrote'}: ${path}`);
  if (!check) {
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content);
  }
}

// Folders are never deleted automatically; name any card that no longer has an entry.
const leftovers = readdirSync(root, { withFileTypes: true }).filter(
  (d) => d.isDirectory() && !slugs.has(d.name) && existsSync(join(root, d.name, `${d.name}.vcf`)),
);
for (const d of leftovers) console.log(`no longer in team.json, delete by hand: ${d.name}/`);

console.log(`${people.length} people, ${stale} file(s) ${check ? 'out of date' : 'updated'}`);
if (check && (stale || leftovers.length)) process.exit(1);
