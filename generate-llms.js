#!/usr/bin/env node
// ============================================================
// generate-llms.js: rebuilds llms.txt and llms-full.txt from the
// articles on every build, so a newly published (or edited) article
// is in both files the moment it goes live.
//
//   llms.txt       head (build-data/llms-head.txt) + one line per
//                  article, grouped by build-data/llms-groups.json;
//                  articles not in a group land in "More answers".
//   llms-full.txt  same head + the full text of every article.
//
// Runs after generate-articles.js and BEFORE generate-videos.js,
// which appends the "AEO video answers" section to both files.
// Usage: node generate-llms.js [rootDir]
// ============================================================
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(process.argv[2] || __dirname);
const SITE = 'https://www.audienceintent.ai';
const BASE = SITE + '/insights/';
const DATA = path.join(ROOT, 'build-data');

// Minimal YAML scalar reader for the frontmatter keys we need
// (plain, quoted and folded multi-line values, as Decap writes them).
function fmValue(fm, key) {
  const lines = fm.split('\n');
  const i = lines.findIndex((l) => new RegExp('^' + key + ':(\\s|$)').test(l));
  if (i === -1) return '';
  let first = lines[i].slice(key.length + 1).trim();
  const cont = [];
  for (let j = i + 1; j < lines.length && /^([ \t]+\S|[ \t]*$)/.test(lines[j]) && !/^\S/.test(lines[j]); j++) cont.push(lines[j]);
  if (/^[>|][+-]?\d?$/.test(first)) return cont.map((l) => l.trim()).join(first[0] === '|' ? '\n' : ' ').trim();
  const joined = [first, ...cont.map((l) => l.trim())].filter((x, k) => k === 0 || x).join(' ').trim();
  if (joined.startsWith('"')) return joined.replace(/^"|"$/g, '').replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  if (joined.startsWith("'")) return joined.replace(/^'|'$/g, '').replace(/''/g, "'");
  return joined;
}

const MD_ESCAPE_RE = /\\([\\`*_{}\[\]()#+\-.!|>~])/g;
const ws = (s) => String(s || '').replace(/\s+/g, ' ').trim();

function loadArticles(dir) {
  const arts = {};
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.md') && x !== 'index.md')) {
    const text = fs.readFileSync(path.join(dir, f), 'utf8');
    const m = text.match(/^---\n([\s\S]*?)\n---[ \t]*\n?/);
    if (!m) continue;
    const fm = m[1];
    const slug = f.slice(0, -3);
    const title = ws(fmValue(fm, 'title')).replace(MD_ESCAPE_RE, '$1');
    const date = (fmValue(fm, 'date').match(/\d{4}-\d{2}-\d{2}/) || [''])[0];
    if (!title || !date) continue; // generate-articles.js skips these too
    arts[slug] = { title, desc: ws(fmValue(fm, 'description')).replace(MD_ESCAPE_RE, '$1'), date, body: text.slice(m[0].length).trim() };
  }
  return arts;
}

const url = (slug) => BASE + slug.replace(/\(/g, '%28').replace(/\)/g, '%29');
const link = (title, href, desc) => `- [${title.replace(/\[/g, '(').replace(/\]/g, ')')}](${href})` + (desc ? `: ${desc}` : '');

function cleanBody(md) {
  md = md.replace(/\[!\[([^\]]*)\]\([^)]*\)\]\(([^)]*)\)/g, '[Image: $1]($2)'); // linked images keep alt + link
  md = md.replace(/!\[[^\]]*\]\([^)]*\)\s*/g, '');                              // images
  md = md.replace(/\]\((\/[^)\s]*)/g, (_m, p) => '](' + SITE + p);             // absolute links
  md = md.replace(/^(#{1,4}) /gm, (_m, h) => '#'.repeat(Math.min(h.length + 2, 6)) + ' ');
  md = md.replace(/^(\s*)([-*]|\d+\.)\s{2,}/gm, '$1$2 ');
  md = md.replace(/^[ \t]+$/gm, '');
  md = md.replace(/\n{3,}/g, '\n\n');
  md = md.replace(/\n\n(?=\s*([-*]|\d+\.) )/g, '\n');
  md = md.replace(MD_ESCAPE_RE, '$1');                                          // \[your city\] -> [your city]
  return md.trim();
}

function build(root = ROOT, today = new Date().toISOString().slice(0, 10)) {
  const dir = path.join(root, 'insights');
  const arts = loadArticles(dir);
  const groups = JSON.parse(fs.readFileSync(path.join(root, 'build-data', 'llms-groups.json'), 'utf8'));
  const head = fs.readFileSync(path.join(root, 'build-data', 'llms-head.txt'), 'utf8').replace('{DATE}', today).trimEnd();
  const optional = groups.Optional || {};
  delete groups.Optional; delete groups._note;

  const byDate = (a, b) => arts[b].date.localeCompare(arts[a].date);
  const lines = [head];
  const order = [];
  for (const [section, items] of Object.entries(groups)) {
    const present = Object.entries(items).filter(([slug]) => arts[slug]);
    if (!present.length) continue;
    lines.push('', `## ${section}`, '');
    for (const [slug, desc] of present) { order.push(slug); lines.push(link(arts[slug].title, url(slug), desc)); }
  }
  const rest = Object.keys(arts).filter((s) => !order.includes(s)).sort(byDate);
  if (rest.length) {
    lines.push('', '## More answers', '');
    rest.forEach((s) => lines.push(link(arts[s].title, url(s), arts[s].desc)));
  }
  if (optional._links && optional._links.length) {
    lines.push('', '## Optional', '');
    optional._links.forEach(([n, u]) => lines.push(`- [${n}](${u})`));
  }
  const llms = lines.join('\n') + '\n';

  const all = order.concat(rest);
  let fullHead = head.split('\n').filter((l) => !l.includes('llms-full.txt')).join('\n')
    .replace('# AudienceIntent\n', '# AudienceIntent (full text)\n');
  const intro = 'This is the full-text version of https://www.audienceintent.ai/llms.txt. '
    + `It holds the company facts below, then the complete text of all ${all.length} `
    + 'articles from https://www.audienceintent.ai/insights/ (the "Answers" hub), '
    + 'each with its URL and publish date.';
  fullHead = fullHead.replace('\n\nLast updated:', '\n\n' + intro + '\n\nLast updated:');
  const full = [fullHead, '', '# Articles'];
  for (const s of all) {
    const a = arts[s];
    full.push('', '---', '', `## ${a.title}`, '', `URL: ${url(s)}`, `Published: ${a.date}`);
    if (a.desc) full.push(`Summary: ${a.desc}`);
    full.push('', cleanBody(a.body));
  }
  const llmsFull = full.join('\n') + '\n';

  fs.writeFileSync(path.join(root, 'llms.txt'), llms);
  fs.writeFileSync(path.join(root, 'llms-full.txt'), llmsFull);
  return { articles: all.length, grouped: order.length, ungrouped: rest };
}

module.exports = { build, loadArticles, cleanBody, fmValue };
if (require.main === module) {
  const r = build();
  console.log(`llms.txt + llms-full.txt rebuilt: ${r.articles} articles (${r.ungrouped.length} in "More answers").`);
}
