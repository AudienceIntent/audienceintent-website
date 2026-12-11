const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');

for (const prefix of ['', 'es/']) {
  const home = prefix + 'index.html';
  const about = prefix + 'about.html';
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
