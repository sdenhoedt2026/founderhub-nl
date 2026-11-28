// Post-build step: write a real HTML file for every route.
//
// The app is a client-rendered SPA, so without this a crawler sees one
// page with an empty <div id="root"> — 159 listings, none of them
// indexable. Each file here carries its own title, meta description,
// canonical URL, Open Graph tags and JSON-LD, plus the listing's actual
// text inside #root.
//
// That text is not a trick: it is the same content the app renders. React
// replaces #root on mount, so people get the app and crawlers that do not
// run JavaScript still get the words.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const SITE = 'https://founderslift.nl';

const initiatives = JSON.parse(
  fs.readFileSync(path.join(root, 'data/initiatives.json'), 'utf8'),
);

const slugify = (name) =>
  (name || '')
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');

/** Replace the head tags and #root contents of the built index.html. */
function render({ title, description, canonical, body, jsonld }) {
  let html = template;

  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
  html = html.replace(
    /<meta name="description"[^>]*>/,
    `<meta name="description" content="${esc(description)}" />`,
  );
  html = html.replace(
    /<meta property="og:title"[^>]*>/,
    `<meta property="og:title" content="${esc(title)}" />`,
  );
  html = html.replace(
    /<meta property="og:description"[^>]*>/,
    `<meta property="og:description" content="${esc(description)}" />`,
  );

  // The template ships a canonical pointing at the home page. Replace it
  // rather than adding a second one — two canonicals is worse than none,
  // since a crawler may disregard both.
  html = html.replace(
    /\s*<link rel="canonical"[^>]*>/,
    `\n    <link rel="canonical" href="${esc(canonical)}" />`,
  );

  const extra = [
    `<meta property="og:url" content="${esc(canonical)}" />`,
    `<meta name="twitter:card" content="summary" />`,
    jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>` : '',
  ].filter(Boolean).join('\n    ');

  html = html.replace('</head>', `  ${extra}\n  </head>`);
  html = html.replace('<div id="root"></div>', `<div id="root">${body}</div>`);
  return html;
}

function write(routePath, html) {
  const dir = routePath === '/' ? dist : path.join(dist, routePath);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html);
}

// ── Listing pages ────────────────────────────────────────────────────────
const urls = [];

for (const it of initiatives) {
  const slug = slugify(it.name);
  const canonical = `${SITE}/initiative/${slug}`;
  const where = [it.city, it.province].filter(Boolean).join(', ');

  const description =
    it.description ||
    `${it.name}${it.organization && it.organization !== it.name ? `, run by ${it.organization}` : ''}` +
      `${where ? ` in ${where}` : ''}. ${it.type} for founders in the Netherlands.`;

  const facts = [
    ['Type', it.secondaryType ? `${it.type} · ${it.secondaryType}` : it.type],
    ['Run by', it.organization],
    ['Where', where],
    ['Access', it.access],
    ['Cost', it.cost],
    ['Format', it.format],
    ['Runs', it.frequency],
  ].filter(([, v]) => v);

  const body = [
    '<article>',
    `<nav><a href="/">Founders Lift</a> / <a href="/directory">Directory</a></nav>`,
    `<h1>${esc(it.name)}</h1>`,
    it.organization ? `<p>${esc(it.organization)}</p>` : '',
    it.description ? `<p>${esc(it.description)}</p>` : '',
    it.url ? `<p><a href="${esc(it.url)}" rel="noopener noreferrer">Visit website</a></p>` : '',
    '<dl>',
    ...facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`),
    '</dl>',
    (it.industries || []).length
      ? `<p>Focus areas: ${it.industries.map(esc).join(', ')}</p>`
      : '',
    '</article>',
  ].filter(Boolean).join('');

  const jsonld = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: it.name,
    url: it.url || canonical,
    ...(it.description ? { description: it.description } : {}),
    ...(it.organization && it.organization !== it.name
      ? { parentOrganization: { '@type': 'Organization', name: it.organization } }
      : {}),
    ...(it.city
      ? { address: { '@type': 'PostalAddress', addressLocality: it.city, addressRegion: it.province || undefined, addressCountry: 'NL' } }
      : {}),
    mainEntityOfPage: canonical,
  };

  write(`initiative/${slug}`, render({
    title: `${it.name} — Founders Lift`,
    description: description.slice(0, 300),
    canonical,
    body,
    jsonld,
  }));

  urls.push({ loc: canonical, priority: '0.8' });
}

// ── Static routes ────────────────────────────────────────────────────────
const byType = initiatives.reduce((acc, i) => ((acc[i.type] = (acc[i.type] || 0) + 1), acc), {});
const typeSummary = Object.entries(byType)
  .sort((a, b) => b[1] - a[1])
  .map(([t, n]) => `${n} ${t.toLowerCase()}`)
  .join(', ');

const directoryBody = [
  '<article>',
  '<h1>Directory of founder initiatives in the Netherlands</h1>',
  `<p>${initiatives.length} accelerators, incubators, campuses, communities, programmes and events.</p>`,
  '<ul>',
  ...initiatives.map((i) => {
    const where = [i.city, i.province].filter(Boolean).join(', ');
    return `<li><a href="/initiative/${slugify(i.name)}">${esc(i.name)}</a>` +
      ` — ${esc(i.type)}${where ? `, ${esc(where)}` : ''}` +
      `${i.description ? `. ${esc(i.description)}` : ''}</li>`;
  }),
  '</ul>',
  '</article>',
].join('');

write('directory', render({
  title: 'Directory — Founders Lift',
  description: `Browse ${initiatives.length} founder initiatives across the Netherlands: ${typeSummary}.`,
  canonical: `${SITE}/directory`,
  body: directoryBody,
  jsonld: {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Directory of founder initiatives in the Netherlands',
    url: `${SITE}/directory`,
    numberOfItems: initiatives.length,
  },
}));
urls.push({ loc: `${SITE}/directory`, priority: '0.9' });

write('about', render({
  title: 'About — Founders Lift',
  description: 'Why Founders Lift exists: one searchable directory of the founder initiatives scattered across the Dutch startup ecosystem.',
  canonical: `${SITE}/about`,
  body: '<article><h1>About Founders Lift</h1><p>The Dutch startup ecosystem is thriving, but finding the right community, event, or program can be overwhelming. Founders Lift brings together every founder initiative in the Netherlands into one searchable directory.</p></article>',
}));
urls.push({ loc: `${SITE}/about`, priority: '0.5' });

write('submit', render({
  title: 'Submit an initiative — Founders Lift',
  description: 'Know a founder initiative missing from the directory? Add it. Submissions are reviewed weekly.',
  canonical: `${SITE}/submit`,
  body: '<article><h1>Submit an initiative</h1><p>Know of a founder initiative that should be in the directory? Tell us about it. We review submissions weekly.</p></article>',
}));
urls.push({ loc: `${SITE}/submit`, priority: '0.6' });

// Home: rewrite in place, with the listing links so crawlers find them.
const homeBody = [
  '<article>',
  '<h1>Find your founder community</h1>',
  `<p>Browse ${initiatives.length} accelerators, incubators, campuses, communities, programmes and events for founders across the Netherlands.</p>`,
  '<p><a href="/directory">Browse all initiatives</a> · <a href="/submit">Add an initiative</a></p>',
  '<ul>',
  ...initiatives.map((i) => `<li><a href="/initiative/${slugify(i.name)}">${esc(i.name)}</a></li>`),
  '</ul>',
  '</article>',
].join('');

fs.writeFileSync(path.join(dist, 'index.html'), render({
  title: 'Founders Lift — Find Your Founder Community in the Netherlands',
  description: `Browse ${initiatives.length} accelerators, incubators, campuses, communities, programmes and events for founders across the Netherlands.`,
  canonical: `${SITE}/`,
  body: homeBody,
  jsonld: {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Founders Lift',
    url: `${SITE}/`,
  },
}));
urls.push({ loc: `${SITE}/`, priority: '1.0' });

// ── sitemap.xml and robots.txt ───────────────────────────────────────────
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(dist, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map((u) =>
    `  <url><loc>${u.loc}</loc><lastmod>${today}</lastmod><priority>${u.priority}</priority></url>`,
  ).join('\n') +
  '\n</urlset>\n');

fs.writeFileSync(path.join(dist, 'robots.txt'),
  `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);

console.log(`prerendered ${initiatives.length} listing pages + 4 routes`);
console.log(`sitemap.xml: ${urls.length} urls`);
