// node article-schema.test.js: run after generate-articles.js, generate-llms.js
// and generate-videos.js. Checks every built article page's JSON-LD agrees with
// what the page shows, and the AI reading files list every article.
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ORG_ID = 'https://www.audienceintent.ai/#organization';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const iso = (long) => { const m = /([A-Z][a-z]+) (\d{1,2}), (\d{4})/.exec(long); return `${m[3]}-${String(MONTHS.indexOf(m[1]) + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}`; };
const decode = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').trim();
const types = (n) => [].concat(n['@type'] || []);

const slugs = fs.readdirSync('insights').filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3));
const llms = fs.readFileSync('llms.txt', 'utf8');
const full = fs.readFileSync('llms-full.txt', 'utf8');
for (const slug of slugs) {
  const file = path.join('insights', slug, 'index.html');
  if (!fs.existsSync(file)) continue; // skipped by the generator (no title/date)
  const html = fs.readFileSync(file, 'utf8');
  const raw = /<script type="application\/ld\+json" id="page-schema">([\s\S]*?)<\/script>/.exec(html)[1];
  const graph = JSON.parse(raw)['@graph'];
  const art = graph.find((n) => types(n).some((t) => ['Article', 'BlogPosting', 'NewsArticle'].includes(t)));
  assert.ok(art, slug + ': has an Article node');
  const h1 = decode(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)[1]);
  assert.strictEqual(art.headline, h1, slug + ': headline = H1');
  assert.ok(art['@id'] && art.inLanguage, slug + ': Article @id + inLanguage');
  const meta = /<div class="art-meta"><span>([^<]+)<\/span>[\s\S]*?<\/div>/.exec(html);
  assert.strictEqual(art.datePublished.slice(0, 10), iso(meta[1]), slug + ': datePublished = shown date');
  const upd = /Updated ([A-Z][a-z]+ \d{1,2}, \d{4})/.exec(meta[0]);
  assert.strictEqual(art.dateModified.slice(0, 10), upd ? iso(upd[1]) : iso(meta[1]), slug + ': dateModified = shown Updated date');
  assert.ok(!graph.some((n) => n['@id'] === ORG_ID), slug + ': Organization defined once (by the template), not again here');
  assert.ok(!raw.includes('logo-black.png'), slug + ': no logo-black Organization copy');
  assert.ok(!/Founder (&|&amp;|and) CEO/i.test(html), slug + ': Kevin is Founder, never CEO (schema and text)');
  const body = html.replace(/<script[\s\S]*?<\/script>/g, '');
  assert.ok(!/\\[\[\]]/.test(body), slug + ': no visible backslash before brackets');
  assert.ok(!/™|&trade;/.test(html), slug + ': no TM symbol');
  assert.ok(/<img src="\/assets\/img\/kevin-bovett\.jpg" alt="Kevin Bovett, Founder of AudienceIntent"/.test(html), slug + ': author photo alt');
  assert.ok(llms.includes('/insights/' + slug + ')'), slug + ': listed in llms.txt');
  assert.ok(full.includes('URL: https://www.audienceintent.ai/insights/' + slug), slug + ': in llms-full.txt');
}
assert.ok(!/™/.test(llms + full), 'llms files: no TM symbol');
assert.ok(!/Founder (&|and) CEO/i.test(llms + full), 'llms files: Founder, never CEO');
assert.ok(llms.includes('## AEO video answers'), 'videos still appended to llms.txt');
console.log('article-schema.test.js: all checks passed');
