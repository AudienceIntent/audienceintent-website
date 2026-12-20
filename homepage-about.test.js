const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');

for (const prefix of ['', 'es/']) {
  const home = prefix + 'index.html';
  const about = prefix + 'about.html';
  test(`${home}: links to the company Trustpilot profile in Organization schema`, () => {
    const scripts = [...read(home).matchAll(/<script\b[^>]*\btype="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
    const graph = scripts.flatMap(([, raw]) => {
      const schema = JSON.parse(raw);
      return schema['@graph'] || [schema];
    });
    const orgs = graph.filter(node => node['@id'] === 'https://www.audienceintent.ai/#organization');
    assert.equal(orgs.length, 1, 'Expected a single Organization node');
    const trustpilot = 'https://www.trustpilot.com/review/audienceintent.ai';
    assert.equal(orgs[0].sameAs.filter(url => url === trustpilot).length, 1, 'Expected one Trustpilot identity link');
  });
  test(`${home}: feature labels follow the card order`, () => {
    const section = read(home).match(/<section\b[^>]*\bid="included"[^>]*>([\s\S]*?)<\/section>/)?.[1];
    assert.ok(section, 'Expected a What’s included section');
    const labels = Array.from(section.matchAll(/<span class="n">([^<]+)<\/span>/g), match => match[1]);
    assert.deepEqual(labels, ['01', '02', '03', '04', '05', '06 + 07', '08']);
  });
  test(`${home}: hero has no product pill, but pricing retains the plan name`, () => {
    const html = read(home);
    const hero = html.match(/<section\b[^>]*\bclass="hero [^"]*"[^>]*>([\s\S]*?)<\/section>/)?.[1];
    assert.ok(hero, 'Expected a homepage hero');
    assert.doesNotMatch(hero, /AI Recommended(?:&trade;|™)/);
    assert.match(html, /<h3>AI Recommended<\/h3>/);
  });
  test(`${about}: Sebastian’s title, portrait and bio sit directly above How we work`, () => {
    const section = read(about).match(/<section\b[^>]*\bid="sebastian-pinto"[^>]*>([\s\S]*?)<\/section>\s*<div\b[^>]*\bid="how-we-work"/);
    assert.ok(section, 'Expected Sebastian’s bio immediately before How we work');
    const [, bio] = section;
    assert.match(bio, /<h2[^>]*>Sebastian Pinto<\/h2>/);
    assert.match(bio, prefix ? /Vicepresidente de Clientes/ : /VP, Clients/);
    assert.match(bio, /<img\b[^>]*\bsrc="\/assets\/img\/sebastian-pinto\.jpg"[^>]*>/);
    assert.match(bio, /\balt="[^"]*Sebastian Pinto[^"]*"/);
    assert.equal([...bio.matchAll(/<p\b/g)].length, 3);
    assert.ok(fs.statSync(path.join(__dirname, 'assets/img/sebastian-pinto.jpg')).size > 0);
  });
}

test('insights/index.html: hero says Honest answers with no Answers eyebrow pill', () => {
  const html = read('insights/index.html');
  const hero = html.match(/<section\b[^>]*\bclass="phero center"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(hero, 'Expected insights hero section');
  assert.doesNotMatch(hero, /class="eyebrow"/);
  assert.match(hero, /<h1>Real questions\.<br><span class="g">Honest answers\.<\/span><\/h1>/);
  assert.match(html, /<title>Real Questions, Honest Answers About AI \| AudienceIntent<\/title>/);
});

for (const prefix of ['', 'es/']) {
  const about = prefix + 'about.html';
  test(`${about}: hero omits About pill and lists ChatGPT, Gemini, Claude or Perplexity`, () => {
    const html = read(about);
    const hero = html.match(/<section\b[^>]*\bclass="phero ab-hero"[^>]*>([\s\S]*?)<\/section>/)?.[1];
    assert.ok(hero, 'Expected about hero section');
    assert.doesNotMatch(hero, /class="eyebrow"/);
    if (prefix) {
      assert.match(hero, /motores como ChatGPT, Gemini, Claude o Perplexity a quién contratar, reciban tu nombre\./);
    } else {
      assert.match(hero, /We get your business recommended by AI, so when customers ask engines like ChatGPT, Gemini, Claude or Perplexity who to hire, they are given your name\./);
    }
  });
}
