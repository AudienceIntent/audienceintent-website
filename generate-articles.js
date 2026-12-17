// ============================================================
// generate-articles.js — AudienceIntent
// Netlify build script
// Generates: articles.json, articles-data.js, sitemap.xml, sitemap-images.xml
// Updated: August 2026
//
// CHANGES THIS REVISION:
//   • CANONICAL HOST FIX (server-rendered links always resolve
//     to www, matching the client-side fix already applied to
//     index.html's makeCard()):
//       - buildIndexCard()      → article card hrefs on the
//         pre-rendered /insights grid now use SITE_URL instead
//         of a relative "/insights/<slug>" path. This is the
//         server-side twin of index.html's client makeCard();
//         injectInsightsIndex() overwrites the static #grid
//         markup with this function's output on every build, so
//         fixing only the client-side script left the crawler-
//         visible pre-rendered cards still relative.
//       - buildArticleBodyHtml() → breadcrumb "Insights" link and
//         "Back to Insights" link now use SITE_URL too, for the
//         same reason: consistency with every other link on the
//         site now being absolute to the canonical www host.
//
// PRIOR REVISION:
//   • IMAGE PATH FIX (images always resolve):
//       - normalizeImagePath()  → forces leading slash on
//         relative paths so root-relative <img>/cards/JSON work
//         on nested /insights/<slug>/ URLs (Decap saves media
//         picks WITHOUT a leading slash, which broke previews).
//       - toAbsoluteUrl()       → full https:// URL for og:image,
//         twitter:image, schema image, and image sitemap, since
//         LinkedIn/Facebook/iMessage scrapers reject root-relative.
//       - Applied to: frontmatter image + og_image, inline body
//         <img> tags in markdownToHtml, schema, social tags,
//         and both sitemaps.
//
// PRIOR REVISION:
//   • SEO audit tightened to checklist targets:
//       - title         50–60 chars
//       - description  120–140 chars
//   • Auto-fill of missing fields (Issue B fix):
//       - meta_title    → derived from title (truncated to 60)
//       - updated_at    → falls back to date
//       - focus_keyword → derived from title (stop-words stripped)
//       - schema        → auto-generated Article + BreadcrumbList JSON-LD
//   • Smart description handling (Option B):
//       - In-range (120–140) descriptions kept as-is
//       - Over-140 descriptions smart-truncated at sentence,
//         then clause, then word boundary (never mid-word)
//       - Missing / too-short descriptions auto-generated from
//         the article body's first meaningful paragraph,
//         then trimmed to the 120–140 target band
//   • Dead Google/Bing sitemap pings removed (both deprecated 2023).
//     Replaced with IndexNow stub + Search Console guidance.
// ============================================================

const fs   = require('fs');
const path = require('path');

const INSIGHTS_DIR       = path.join(__dirname, 'insights');
const OUTPUT_FILE        = path.join(__dirname, 'articles.json');
const OUTPUT_JS_FILE     = path.join(__dirname, 'articles-data.js');
const SITEMAP_FILE       = path.join(__dirname, 'sitemap.xml');
const SITEMAP_IMG_FILE   = path.join(__dirname, 'sitemap-images.xml');
const SITE_URL           = 'https://www.audienceintent.ai';
const LOGO_URL           = SITE_URL + '/images/uploads/audienceintent-logo.png';
// Fallback image used when an article still points at the retired
// Framer CDN (framerusercontent.com). Lets the site cancel Framer
// without every article showing a broken hero/social image.
const PLACEHOLDER_IMAGE  = '/images/uploads/SocialShareJPEG.jpg';

// Rewrites any framerusercontent.com image URL to the placeholder.
// Returns other values untouched. Applied to article image +
// og_image at parse time, so JSON data, schema, social tags, the
// inline hero, and the image sitemap all inherit the clean path.
function stripFramerImage(p) {
  if (!p) return p;
  return /framerusercontent\.com/i.test(String(p)) ? PLACEHOLDER_IMAGE : p;
}
const ORG_ID             = SITE_URL + '/#organization';

// Today's date in ISO format for sitemap lastmod on static pages
const TODAY = new Date().toISOString().split('T')[0];

// Last commit date (YYYY-MM-DD) of a file, from git history. Used so
// sitemap <lastmod> and schema dateModified reflect real edits
// (Google ignores lastmod values that are always "today" or never change).
// Returns '' when git or history is unavailable.
const { execSync } = require('child_process');
function gitDate(relPath) {
  try {
    return execSync('git log -1 --format=%cs -- "' + relPath + '"', { cwd: __dirname, stdio: ['ignore', 'pipe', 'ignore'] })
      .toString().trim();
  } catch (e) { return ''; }
}
// Latest of several YYYY-MM-DD strings (empty values ignored)
function maxDate(...dates) {
  return dates.filter(Boolean).map(d => String(d).slice(0, 10)).sort().pop() || '';
}

// Stop words used when auto-deriving a focus_keyword from a title.
const STOP_WORDS = new Set([
  'a','an','and','are','as','at','be','been','but','by','can','could',
  'did','do','does','for','from','had','has','have','if','in','is','it',
  'its','may','might','more','most','must','my','of','on','or','our',
  'shall','should','some','that','the','this','to','was','we','were',
  'will','with','would','you','your','any','all'
]);

// ============================================================
// IMAGE PATH NORMALISATION
// Decap saves media-library picks as relative paths
// (e.g. "images/uploads/foo.jpg" — no leading slash). Those
// resolve fine in the CMS preview but break on nested article
// URLs like /insights/<slug>/ where the browser resolves them
// against the slug dir instead of the site root. We force a
// leading slash for on-page use, and a full https:// URL for
// social/OG tags and sitemaps (LinkedIn/Facebook/iMessage
// scrapers reject root-relative og:image values).
// ============================================================

// Root-absolute path for in-page <img src> and JSON data.
// "images/uploads/x.jpg"  → "/images/uploads/x.jpg"
// "/images/uploads/x.jpg" → unchanged
// "https://cdn/x.jpg"     → unchanged (external / full URL)
// "//cdn/x.jpg"           → unchanged (protocol-relative)
function normalizeImagePath(p) {
  if (!p) return '';
  p = String(p).trim();
  if (!p) return '';
  if (/^https?:\/\//i.test(p)) return p; // already absolute URL
  if (/^\/\//.test(p))         return p; // protocol-relative
  if (/^(data|blob):/i.test(p)) return p; // inline data URIs
  return p.startsWith('/') ? p : '/' + p;
}

// Full https:// URL for og:image, twitter:image, schema, sitemaps.
function toAbsoluteUrl(p) {
  if (!p) return '';
  p = String(p).trim();
  if (!p) return '';
  if (/^https?:\/\//i.test(p)) return p;          // already full URL
  if (/^\/\//.test(p))         return 'https:' + p; // protocol-relative
  if (/^(data|blob):/i.test(p)) return p;          // can't absolutise
  return SITE_URL + (p.startsWith('/') ? p : '/' + p);
}

// ============================================================
// MARKDOWN → HTML CONVERTER
// ============================================================
function markdownToHtml(md) {
  if (!md) return '';
  // Markdown escapes (Decap writes \[your city\]): park the escaped
  // character so no rule below reads it as syntax, then restore it as a
  // plain character at the end. Readers never see the backslash.
  let html = md.replace(MD_ESCAPE_RE, (_m, ch) => String.fromCharCode(MD_ESCAPE_BASE + ch.charCodeAt(0)));

  // Remove leading image line (already captured as featured image)
  html = html.replace(/^!\[.*?\]\([^\)]+\)\s*\n?/m, '');

  // Headings
  html = html.replace(/^######\s+(.+)$/gm, '<h6>$1</h6>');
  html = html.replace(/^#####\s+(.+)$/gm,  '<h5>$1</h5>');
  html = html.replace(/^####\s+(.+)$/gm,   '<h4>$1</h4>');
  html = html.replace(/^###\s+(.+)$/gm,    '<h3>$1</h3>');
  html = html.replace(/^##\s+(.+)$/gm,     '<h2>$1</h2>');
  // A single '#' inside the article BODY must never become a second
  // <h1> — buildArticleBodyHtml() already renders the frontmatter
  // title as the page's one true <h1>. If a writer's markdown body
  // happens to start with (or contain) a '# Title' line duplicating
  // that title, this used to render a second real <h1> on the page
  // (confirmed on the AEO/GEO article). Downgrading to <h2> here
  // both fixes the duplicate-H1 bug and gives correct document
  // hierarchy for any body heading that isn't the page title.
  html = html.replace(/^#\s+(.+)$/gm,      '<h2>$1</h2>');

  // Bold and italic
  html = html.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
  html = html.replace(/\*\*(.+?)\*\*/g,     '<strong>$1</strong>');
  html = html.replace(/\*(.+?)\*/g,          '<em>$1</em>');

  // Inline code
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

  // Blockquotes — group all consecutive > lines into one block,
  // then convert inner list items and paragraphs properly.
  html = html.replace(/((?:^>[ \t]?.*\n?)+)/gm, function(block) {
    // Strip the leading > from every line
    var inner = block.replace(/^>[ \t]?/gm, '').trimEnd();

    // Convert inner list items (- or * or +) to <li> wrapped in <ul>
    inner = inner.replace(/((?:^[-*+]\s+.+\n?)+)/gm, function(listBlock) {
      var items = listBlock.trim().split('\n').map(function(line) {
        return '<li>' + line.replace(/^[-*+]\s+/, '') + '</li>';
      }).join('');
      return '<ul>' + items + '</ul>';
    });

    // Wrap remaining non-tag lines in <p>
    inner = inner.split('\n').map(function(line) {
      line = line.trim();
      if (!line) return '';
      if (/^</.test(line)) return line;
      return '<p>' + line + '</p>';
    }).filter(Boolean).join('\n');

    return '<blockquote>' + inner + '</blockquote>\n';
  });

  // Images and links
  // Inline body images: normalise the src so relative paths
  // (Decap default) resolve from the site root on nested URLs.
  html = html.replace(/!\[([^\]]*)\]\(([^\)]+)\)/g, function(_match, alt, src) {
    var safeSrc = normalizeImagePath(stripFramerImage(src.trim()));
    var safeAlt = (alt || '').trim();
    return '<img src="' + safeSrc + '" alt="' + safeAlt + '" title="' + safeAlt +
           '" loading="lazy" style="max-width:100%;border-radius:8px;margin:16px 0;">';
  });
  html = html.replace(/\[([^\]]+)\]\(([^\)]+)\)/g,  '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

  // Unordered lists
  html = html.replace(/((?:^[-*+]\s+.+\n?)+)/gm, function(block) {
    var items = block.trim().split('\n').map(function(line) {
      return '<li>' + line.replace(/^[-*+]\s+/, '') + '</li>';
    }).join('');
    return '<ul>' + items + '</ul>\n';
  });

  // Ordered lists
  html = html.replace(/((?:^\d+\.\s+.+\n?)+)/gm, function(block) {
    var items = block.trim().split('\n').map(function(line) {
      return '<li>' + line.replace(/^\d+\.\s+/, '') + '</li>';
    }).join('');
    return '<ol>' + items + '</ol>\n';
  });

  // Horizontal rules
  html = html.replace(/^[-*_]{3,}\s*$/gm, '<hr>');

  // Tables
  html = html.replace(/((?:^[^\n]*\|[^\n]*\n?)+)/gm, function(block) {
    const lines = block.trim().split('\n').filter(Boolean);
    if (lines.length < 2) return block;
    const isSeparator = /^[\s|:\-]+$/.test(lines[1]);
    if (!isSeparator) return block;
    const headerCells = lines[0].split('|').map(c => c.trim()).filter(Boolean);
    const thead = '<thead><tr>' + headerCells.map(c => '<th>' + c + '</th>').join('') + '</tr></thead>';
    const bodyRows = lines.slice(2).map(function(line) {
      const cells = line.split('|').map(c => c.trim()).filter(Boolean);
      return '<tr>' + cells.map(c => '<td>' + c + '</td>').join('') + '</tr>';
    }).join('');
    return '<div class="table-wrap"><table>' + thead + '<tbody>' + bodyRows + '</tbody></table></div>\n';
  });

  // Paragraphs
  const blockTags = /^(<h[1-6]|<ul|<ol|<li|<blockquote|<hr|<img|<div|<\/)/;
  html = html.split('\n\n').map(function(chunk) {
    chunk = chunk.trim();
    if (!chunk) return '';
    if (blockTags.test(chunk)) return chunk;
    chunk = chunk.replace(/\n/g, ' ');
    return '<p>' + chunk + '</p>';
  }).filter(Boolean).join('\n');

  return unparkEscapes(html);
}

const MD_ESCAPE_RE = /\\([\\`*_{}\[\]()#+\-.!|>~])/g;
const MD_ESCAPE_BASE = 0xE000;
function unparkEscapes(html) {
  return html.replace(/[\uE000-\uE0FF]/g, (c) => {
    const ch = String.fromCharCode(c.charCodeAt(0) - MD_ESCAPE_BASE);
    return ch === '>' ? '&gt;' : ch;
  });
}
// Strip markdown escapes from plain text (titles, schema strings).
function stripMdEscapes(text) {
  return String(text).replace(MD_ESCAPE_RE, '$1');
}

// ============================================================
// READING TIME CALCULATOR
// Average adult reads ~200 words per minute
// ============================================================
function calculateReadTime(content, bodyText) {
  const text = (bodyText || content || '').replace(/<[^>]+>/g, ' ');
  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.ceil(wordCount / 200);
  return Math.max(1, minutes);
}

// ============================================================
// AUTO-FILL HELPERS (Issue B fix)
// Produce sensible defaults for fields missing in frontmatter.
// ============================================================

// meta_title: keep title if ≤ 60 chars, else truncate at the
// last word boundary within 60 chars (avoids ugly mid-word cuts).
function deriveMetaTitle(title) {
  if (!title) return '';
  if (title.length <= 60) return title;
  const trimmed = title.substring(0, 60);
  return trimmed.replace(/\s+\S*$/, '').trim();
}

// focus_keyword: extract the 2–3 most meaningful words from the
// title (strip stop words, punctuation, short tokens).
function deriveFocusKeyword(title) {
  if (!title) return '';
  const words = title.toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 2 && !STOP_WORDS.has(w));
  return words.slice(0, 3).join(' ');
}

// Word count from HTML content, for schema enrichment.
function countWords(html) {
  if (!html) return 0;
  const text = html.replace(/<[^>]+>/g, ' ');
  return text.trim().split(/\s+/).filter(Boolean).length;
}

// ── DESCRIPTION HANDLING (Option B) ──────────────────────────
// Target band: 120–140 chars. The helpers below progressively
// try sentence → clause → word boundary so descriptions never
// terminate mid-word like the old "...better pro" / "...the foll"
// outputs from previous build scripts.
const DESC_TARGET_MIN = 120;
const DESC_TARGET_MAX = 140;
const DESC_HARD_MAX   = 140;     // never exceed this
const ELLIPSIS        = '…';     // single-char ellipsis (1 char, not 3)

// Smart-truncate a description to ≤ DESC_HARD_MAX chars.
// Preference order:
//   1. End at the nearest sentence break ≤ max
//   2. End at the nearest clause break (comma / semicolon / em-dash)
//   3. End at the nearest word boundary, append ellipsis
// Already in-range strings are returned untouched.
function smartTruncateDescription(text) {
  if (!text) return '';
  text = text.replace(/\s+/g, ' ').trim();

  if (text.length <= DESC_HARD_MAX) return text;

  // Reserve 1 char for the ellipsis when we have to fall back to it
  const hardCut = text.substring(0, DESC_HARD_MAX);

  // (1) Sentence boundary: last . ! ? not in an abbreviation
  // Look for terminal punctuation followed by space or end-of-string.
  const sentenceMatch = hardCut.match(/^[\s\S]*[.!?](?=\s|$)/);
  if (sentenceMatch) {
    const sentence = sentenceMatch[0].trim();
    if (sentence.length >= DESC_TARGET_MIN) return sentence;
  }

  // (2) Clause boundary: last , ; or em-dash inside the cut
  const clauseEnd = Math.max(
    hardCut.lastIndexOf(','),
    hardCut.lastIndexOf(';'),
    hardCut.lastIndexOf('—'),
    hardCut.lastIndexOf(' – ')
  );
  if (clauseEnd >= DESC_TARGET_MIN) {
    return hardCut.substring(0, clauseEnd).trim() + ELLIPSIS;
  }

  // (3) Word boundary: cut on the last space before max-1 (room for …)
  const safe = text.substring(0, DESC_HARD_MAX - 1);
  const lastSpace = safe.lastIndexOf(' ');
  if (lastSpace > 0) {
    return safe.substring(0, lastSpace).trim() + ELLIPSIS;
  }

  // Final fallback — single long token, just hard-cut and ellipsise
  return safe + ELLIPSIS;
}

// Pull a description-worthy paragraph from rendered HTML body.
// Strips HTML, joins paragraphs with spaces, then smart-truncates.
// Used when frontmatter has no description (or one too short).
function extractBodyDescription(html) {
  if (!html) return '';

  // Pull text from the first meaningful <p> tags only —
  // headings/lists/tables don't make good descriptions.
  const paragraphs = [];
  const re = /<p[^>]*>([\s\S]*?)<\/p>/gi;
  let m;
  let textPool = '';
  while ((m = re.exec(html)) !== null) {
    const txt = m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (txt.length < 20) continue; // skip short fragments (image captions, etc.)
    paragraphs.push(txt);
    textPool = paragraphs.join(' ');
    // Stop once we have enough material to truncate from
    if (textPool.length >= 220) break;
  }

  if (!textPool) {
    // Fallback: strip ALL tags from the body
    textPool = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  return smartTruncateDescription(textPool);
}

// Normalise a description: clean whitespace, decode common HTML
// entities that may have leaked in from markdown ampersand escaping.
function normaliseDescription(text) {
  if (!text) return '';
  return text
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

// Auto-generated JSON-LD: Article + BreadcrumbList in a single
// @graph. Returns a stringified JSON-LD ready to drop into a
// <script type="application/ld+json"> tag.
function generateAutoSchema(article) {
  const canonical = article.canonical || `${SITE_URL}/insights/${article.slug}`;
  // Schema image must be an absolute URL for Google rich results.
  const articleImage = toAbsoluteUrl(article.og_image || article.image) || LOGO_URL;
  const datePublished = article.date;
  const dateModified  = article.updated_at || article.date;

  const graph = [
    {
      "@type": "Article",
      "@id": canonical + "#article",
      "headline": article.title,
      "description": article.description || article.excerpt,
      "image": articleImage,
      "datePublished": datePublished,
      "dateModified": dateModified,
      "author": {"@id": "https://www.audienceintent.ai/about#kevin-bovett"},
      "publisher": {
        "@type": "Organization",
        "@id": ORG_ID,
        "name": "AudienceIntent",
        "logo": {
          "@type": "ImageObject",
          "url": LOGO_URL,
          "width": 512,
          "height": 512
        }
      },
      "mainEntityOfPage": {
        "@type": "WebPage",
        "@id": canonical
      },
      "articleSection": article.category || "Insights",
      "keywords": article.focus_keyword || "",
      "wordCount": countWords(article.content),
      "inLanguage": "en-US"
    },
    {
      "@type": "BreadcrumbList",
      "@id": canonical + "#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home",     "item": SITE_URL + "/" },
        { "@type": "ListItem", "position": 2, "name": "Answers", "item": SITE_URL + "/insights" },
        { "@type": "ListItem", "position": 3, "name": article.title, "item": canonical }
      ]
    }
  ];

  const schemaObj = {
    "@context": "https://schema.org",
    "@graph": graph
  };

  return JSON.stringify(schemaObj, null, 2);
}

// ============================================================
// AUTHOR ENFORCEMENT — runs on EVERY article's schema, whether
// auto-generated above or hand-written in frontmatter. Manually
// authored schema is common in this workflow (added per-article
// in Decap), so relying only on generateAutoSchema() means the
// correct author link never reaches those articles. This parses
// whatever schema string is already set, finds every node that
// has an "author" key, and overwrites it to point at the one
// canonical Person entity — regardless of what was typed in.
// If the existing schema fails to parse as JSON, it's left
// untouched and a warning is logged rather than crashing the
// build.
// ============================================================
const CANONICAL_AUTHOR_REF = { "@id": "https://www.audienceintent.ai/about#kevin-bovett" };

function enforceCorrectAuthor(schemaString, slugForLog) {
  let parsed;
  try {
    parsed = JSON.parse(schemaString);
  } catch (e) {
    console.log(`  ⚠  schema for "${slugForLog}" is not valid JSON — author NOT patched (${e.message})`);
    return schemaString; // leave as-is, don't break the build
  }

  let patchedCount = 0;
  const nodes = Array.isArray(parsed["@graph"]) ? parsed["@graph"] : [parsed];
  nodes.forEach(node => {
    if (node && typeof node === 'object' && 'author' in node) {
      node.author = CANONICAL_AUTHOR_REF;
      patchedCount++;
    }
  });

  if (patchedCount === 0) {
    console.log(`  ⚠  schema for "${slugForLog}" has no "author" field to patch — left unchanged`);
    return schemaString;
  }

  return JSON.stringify(parsed, null, 2);
}

// ============================================================
// SCHEMA FINALISE — runs after the real updated date is known, on
// every article (hand-written or auto schema), so the JSON-LD always
// agrees with what the page shows:
//   - an Article node always exists (a schema field holding only an
//     FAQPage used to ship with no Article at all);
//   - Article headline = the page H1; datePublished = the visible
//     publish date; dateModified = the visible "Updated" date;
//   - Article @id and inLanguage are always present;
//   - the AudienceIntent Organization is defined once, by the page
//     template; pasted copies (e.g. with logo-black.png) become @id refs;
//   - Kevin's jobTitle is "Founder"; markdown escapes are stripped.
// ============================================================
const SCHEMA_ARTICLE_TYPES = new Set(['Article', 'BlogPosting', 'NewsArticle', 'TechArticle']);
const SCHEMA_PAGE_TYPES = new Set(['WebPage', 'ItemPage', 'AboutPage', 'CollectionPage']);
const PERSON_REF_ID = 'https://www.audienceintent.ai/about#kevin-bovett';
function schemaTypes(n) {
  const t = n && n['@type'];
  return Array.isArray(t) ? t : (t ? [t] : []);
}
function isOurOrg(n) {
  return n && typeof n === 'object' && !Array.isArray(n) &&
    (n['@id'] === ORG_ID || (schemaTypes(n).includes('Organization') && /^audienceintent$/i.test(String(n.name || '').trim())));
}
function cleanSchemaValue(v, key) {
  if (typeof v === 'string') return stripMdEscapes(v);
  if (Array.isArray(v)) return v.map((x) => cleanSchemaValue(x, key));
  if (v && typeof v === 'object') {
    // nested copies of our Organization (publisher, worksFor...) -> @id ref
    if (key && isOurOrg(v)) return { '@id': ORG_ID };
    const out = {};
    for (const [k, x] of Object.entries(v)) out[k] = cleanSchemaValue(x, k);
    const isKevin = out['@id'] === PERSON_REF_ID || (schemaTypes(out).includes('Person') && out.name === 'Kevin Bovett');
    if (isKevin && 'jobTitle' in out) out.jobTitle = 'Founder';
    return out;
  }
  return v;
}
function finalizeSchema(article) {
  let obj;
  try { obj = JSON.parse(article.schema); } catch (e) { return article.schema; }
  let graph = Array.isArray(obj) ? obj : (Array.isArray(obj['@graph']) ? obj['@graph'] : [obj]);
  graph = graph.filter((n) => n && typeof n === 'object').map(({ ['@context']: _c, ...rest }) => rest);
  const canonical = article.canonical || `${SITE_URL}/insights/${article.slug}`;

  if (!graph.some((n) => schemaTypes(n).some((t) => SCHEMA_ARTICLE_TYPES.has(t)))) {
    const auto = JSON.parse(generateAutoSchema(article))['@graph'];
    const hasCrumb = graph.some((n) => schemaTypes(n).includes('BreadcrumbList'));
    graph = auto.filter((n) => !(hasCrumb && schemaTypes(n).includes('BreadcrumbList'))).concat(graph);
  }

  // The article template defines the Organization in full; drop copies here.
  graph = graph.filter((n) => !isOurOrg(n));
  graph = graph.map((n) => cleanSchemaValue(n, null));

  const title = stripMdEscapes(String(article.title || '').replace(/\s+/g, ' ').trim());
  const published = article.date;
  const modified = article.updated_at || article.date;
  for (const n of graph) {
    const types = schemaTypes(n);
    if (types.some((t) => SCHEMA_ARTICLE_TYPES.has(t))) {
      if (!n['@id']) n['@id'] = canonical + '#article';
      if (title) n.headline = title;
      if (published) n.datePublished = published;
      if (modified) n.dateModified = modified;
      if (!n.inLanguage) n.inLanguage = 'en-US';
      if (!n.publisher) n.publisher = { '@id': ORG_ID };
    } else if (types.includes('FAQPage')) {
      if (!n['@id']) n['@id'] = canonical + '#faq';
    } else if (types.some((t) => SCHEMA_PAGE_TYPES.has(t))) {
      if (published && n.datePublished) n.datePublished = published;
      if (modified && n.dateModified) n.dateModified = modified;
    }
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2);
}

// ============================================================
// SCHEMA CLEAN-UP — strip pasted <script> wrappers
// ============================================================
function unwrapSchemaScripts(schemaString, slugForLog) {
  const parts = schemaString
    .split(/<script[^>]*>|<\/script>/i)
    .map(p => p.trim())
    .filter(Boolean);
  if (parts.length === 1) return parts[0];
  const graph = [];
  for (const p of parts) {
    try {
      const obj = JSON.parse(p);
      const nodes = Array.isArray(obj) ? obj : (obj['@graph'] || [obj]);
      nodes.forEach(n => { const { ['@context']: _c, ...rest } = n; graph.push(rest); });
    } catch (e) {
      console.log(`  ⚠  schema block in "${slugForLog}" is not valid JSON — skipped (${e.message})`);
    }
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2);
}

// ============================================================
// FRONTMATTER PARSER
// ============================================================
function parseFrontmatter(text, filename) {
  const result = {
    slug:          filename.replace('.md', ''),
    title:         '',
    date:          '',
    updated_at:    '',
    category:      '',
    excerpt:       '',
    description:   '',
    image:         '',
    meta_title:    '',
    focus_keyword: '',
    canonical:     '',
    og_image:      '',
    author:        'Kevin Bovett - AudienceIntent',
    schema:        '',
    read_time:     0,
    content:       '',
    _auto_filled:  []   // internal flag list, stripped before serialize
  };

  const fmMatch = text.match(/^---\n([\s\S]*?)\n---/);
  if (!fmMatch) {
    console.log('  WARNING: No frontmatter in ' + filename);
    result.content   = markdownToHtml(text);
    result.read_time = calculateReadTime(result.content);
    return result;
  }

  const fm   = fmMatch[1];
  const body = text.slice(fmMatch[0].length).trim();

  // ── Title ──
  let tm = fm.match(/^title:\s*"((?:[^"\\]|\\.)*)"/m);
  if (tm) { result.title = tm[1].trim(); }
  else {
    tm = fm.match(/^title:\s*'((?:[^'\\]|\\.)*)'/m);
    if (tm) { result.title = tm[1].trim(); }
    else {
      tm = fm.match(/^title:\s*([\s\S]*?)(?=\n\w)/m);
      if (tm) { result.title = tm[1].replace(/\n\s+/g, ' ').trim(); }
    }
  }

  // YAML folds a multi-line title (quoted or plain) into one line.
  result.title = result.title.replace(/\s+/g, ' ').trim();

  // ── Published date ──
  const dm = fm.match(/^date:\s*"?(\d{4}-\d{2}-\d{2})"?/m);
  if (dm) { result.date = dm[1]; }

  // ── Updated date ──
  const um = fm.match(/^updated_at:\s*"?(\d{4}-\d{2}-\d{2})"?/m);
  if (um) { result.updated_at = um[1]; }
  if (!result.updated_at) {
    const lm = fm.match(/^last_modified:\s*"?(\d{4}-\d{2}-\d{2})"?/m);
    if (lm) { result.updated_at = lm[1]; }
  }

  // ── Category ──
  const cm = fm.match(/^category:\s*"?([^"\n]+)"?\s*$/m);
  if (cm) { result.category = cm[1].trim().replace(/^"|"$/g, ''); }

  // ── Image ──
  const im = fm.match(/^image:\s*"?([^"\n]+)"?\s*$/m);
  if (im) {
    result.image = im[1].trim().replace(/^"|"$/g, '');
  } else {
    const bm = body.match(/!\[.*?\]\(([^\s)"]+)/);
    if (bm) { result.image = bm[1]; }
  }

  // ── Description / excerpt ──
  let dem = fm.match(/^description:\s*"((?:[^"\\]|\\.)*)"/m);
  if (dem) {
    result.excerpt     = dem[1].trim();
    result.description = dem[1].trim();
  } else {
    dem = fm.match(/^description:\s*'((?:[^'\\]|\\.)*)'/m);
    if (dem) {
      result.excerpt     = dem[1].trim();
      result.description = dem[1].trim();
    } else {
      dem = fm.match(/^description:\s*(.+(?:\n[ \t]+.+)*)/m);
      if (dem) {
        const clean = dem[1].replace(/\n[ \t]+/g, ' ').trim().replace(/^"|"$/g, '');
        result.excerpt     = clean;
        result.description = clean;
      }
    }
  }

  // ── Meta title ──
  const mtm = fm.match(/^meta_title:\s*"?([^"\n]+)"?\s*$/m);
  if (mtm) { result.meta_title = mtm[1].trim().replace(/^"|"$/g, ''); }

  // ── Focus keyword ──
  const fkm = fm.match(/^focus_keyword:\s*"?([^"\n]+)"?\s*$/m);
  if (fkm) { result.focus_keyword = fkm[1].trim().replace(/^"|"$/g, ''); }

  // ── Canonical ──
  const canm = fm.match(/^canonical:\s*"?([^"\n]+)"?\s*$/m);
  if (canm) { result.canonical = canm[1].trim().replace(/^"|"$/g, ''); }

  // ── OG Image ──
  const ogm = fm.match(/^og_image:\s*"?([^"\n]+)"?\s*$/m);
  if (ogm) { result.og_image = ogm[1].trim().replace(/^"|"$/g, ''); }

  // ── Strip retired Framer CDN URLs → placeholder ──
  // Must run before normalizeImagePath so the result flows into
  // the hero img, JSON data, schema, social tags, and sitemaps.
  result.image    = stripFramerImage(result.image);
  result.og_image = stripFramerImage(result.og_image);

  // ── Normalise image paths (force leading slash) ──
  // Runs before content render + auto-fill so the inline hero,
  // JSON data, schema, and social tags all inherit the corrected
  // root-absolute path. Fixes Decap saving "images/uploads/x.jpg"
  // without a leading slash, which broke nested /insights/<slug>/.
  result.image    = normalizeImagePath(result.image);
  result.og_image = normalizeImagePath(result.og_image);

  // ── Author ──
  const autm = fm.match(/^author:\s*"?([^"\n]+)"?\s*$/m);
  if (autm) { result.author = autm[1].trim().replace(/^"|"$/g, ''); }

  // ── Schema (from frontmatter) ──
  const schm = fm.match(/^schema:\s*"((?:[^"\\]|\\[\s\S])*)"/m);
  if (schm) { result.schema = schm[1].trim(); }
  else {
    const schm2 = fm.match(/^schema:\s*'((?:[^'\\]|\\[\s\S])*)'/m);
    if (schm2) { result.schema = schm2[1].trim(); }
    else {
      // Also handles YAML block scalars (schema: >- / | / |- / >),
      // which is how Decap CMS saves multi-line JSON. Previously the
      // ">-" indicator leaked into the output, so every hand-written
      // schema was invalid JSON-LD and crawlers ignored it entirely.
      const schm3 = fm.match(/^schema:[ \t]*([>|][+-]?[0-9]?)?[ \t]*((?:.*)(?:\n(?:[ \t]+.*|[ \t]*(?=\n)))*)/m);
      // Blank lines inside the block are legal YAML (Decap keeps them
      // after a pasted <script> tag) and must not end the block.
      if (schm3) { result.schema = schm3[2].replace(/\n[ \t]*/g, ' ').trim(); }
    }
  }

  // Some hand-written schemas were pasted with their own
  // <script type="application/ld+json"> wrapper, which nests a
  // script inside the template's script and breaks the JSON.
  // Strip wrappers; if several blocks were pasted, merge them
  // into a single @graph.
  if (result.schema && /<\/?script/i.test(result.schema)) {
    result.schema = unwrapSchemaScripts(result.schema, result.slug);
  }

  // ── Content + read time ──
  result.content   = markdownToHtml(body);
  result.read_time = calculateReadTime(result.content);

  // ──────────────────────────────────────────────────────────
  // AUTO-FILL MISSING FIELDS (Issue B fix)
  // Runs after all explicit frontmatter parsing so explicit
  // values always win.
  // ──────────────────────────────────────────────────────────

  // Canonical: required for schema, always derive if missing.
  // A canonical pointing at a different /insights/ slug (e.g. a shortened
  // URL typed in Decap) 404s/410s and makes Google ignore canonicals.
  // Articles always canonicalise to their own URL.
  if (result.canonical && result.slug && result.canonical.startsWith(`${SITE_URL}/insights/`) &&
      result.canonical.replace(/\/$/, '') !== `${SITE_URL}/insights/${result.slug}`) {
    console.log(`  ⚠  canonical for "${result.slug}" pointed at ${result.canonical} — reset to its own URL`);
    result.canonical = `${SITE_URL}/insights/${result.slug}`;
  }
  if (!result.canonical && result.slug) {
    result.canonical = `${SITE_URL}/insights/${result.slug}`;
    result._auto_filled.push('canonical');
  }

  // updated_at → date (so dateModified is always present)
  if (!result.updated_at && result.date) {
    result.updated_at = result.date;
    result._auto_filled.push('updated_at');
  }

  // meta_title → title (truncated to 60 if needed)
  if (!result.meta_title && result.title) {
    result.meta_title = deriveMetaTitle(result.title);
    result._auto_filled.push('meta_title');
  }

  // focus_keyword → from title
  if (!result.focus_keyword && result.title) {
    result.focus_keyword = deriveFocusKeyword(result.title);
    result._auto_filled.push('focus_keyword');
  }

  // ── Description handling (Option B) ──────────────────────
  // Three cases:
  //   1. Has description in target band → normalise only, keep
  //   2. Description present but too long → smart-truncate
  //   3. Description missing or too short → derive from body
  //
  // Always normalise (strip leaked entities, collapse whitespace)
  // before measuring length so we don't mis-count escaped chars.
  const originalDesc = normaliseDescription(result.description || result.excerpt);

  if (!originalDesc) {
    // Case 3a: nothing in frontmatter — pull from body
    const derived = extractBodyDescription(result.content);
    if (derived) {
      result.description = derived;
      result.excerpt     = derived;
      result._auto_filled.push('description (derived from body)');
    }
  } else if (originalDesc.length > DESC_HARD_MAX) {
    // Case 2: too long — smart-truncate
    const trimmed = smartTruncateDescription(originalDesc);
    result.description = trimmed;
    result.excerpt     = trimmed;
    result._auto_filled.push(`description (truncated ${originalDesc.length}→${trimmed.length})`);
  } else if (originalDesc.length < DESC_TARGET_MIN) {
    // Case 3b: too short — try to extend from body, but only if
    // the body gives us a meaningfully better result. We do NOT
    // fabricate content; we just join the frontmatter description
    // with body content and re-truncate to the target band.
    const fromBody = extractBodyDescription(result.content);
    if (fromBody && fromBody.length >= DESC_TARGET_MIN) {
      result.description = fromBody;
      result.excerpt     = fromBody;
      result._auto_filled.push(`description (replaced ${originalDesc.length}-char with ${fromBody.length}-char from body)`);
    } else {
      // Keep the short original — better to under-spec than fabricate
      result.description = originalDesc;
      result.excerpt     = originalDesc;
    }
  } else {
    // Case 1: in target band — just normalise
    result.description = originalDesc;
    result.excerpt     = originalDesc;
  }

  // schema → auto-generated Article + BreadcrumbList JSON-LD
  // Only auto-generate if frontmatter didn't provide one.
  // Runs LAST so it picks up the corrected description above.
  if (!result.schema && result.title && result.date) {
    result.schema = generateAutoSchema(result);
    result._auto_filled.push('schema');
  } else if (result.schema) {
    // Manually-provided schema (common in this workflow) — still force
    // the author field to reference the canonical Person entity, on
    // every build, regardless of what was originally typed in.
    result.schema = enforceCorrectAuthor(result.schema, result.slug);
  }

  return result;
}

// ============================================================
// SEO AUDIT — logged at build time
// Tightened to checklist targets: title 50–60, description 120–140.
// ============================================================
function auditArticle(article) {
  const warnings = [];
  const titleToCheck = article.meta_title || article.title;
  const descToCheck  = article.description || article.excerpt;

  // ── Title length: aim 50–60 ──
  if (!titleToCheck) {
    warnings.push('MISSING title');
  } else if (titleToCheck.length < 50) {
    warnings.push(`SEO: title too short (${titleToCheck.length} chars, aim 50-60)`);
  } else if (titleToCheck.length > 60) {
    warnings.push(`SEO: title too long (${titleToCheck.length} chars, aim 50-60)`);
  }

  // ── Description length: aim 120–140 ──
  if (!descToCheck) {
    warnings.push('MISSING description');
  } else if (descToCheck.length < 120) {
    warnings.push(`SEO: description too short (${descToCheck.length} chars, aim 120-140)`);
  } else if (descToCheck.length > 140) {
    warnings.push(`SEO: description too long (${descToCheck.length} chars, aim 120-140)`);
  }

  if (!article.image) {
    warnings.push('SEO: no featured image');
  }

  if (!article.og_image && !article.image) {
    warnings.push('SEO: no og_image — social shares will use fallback');
  }

  return warnings;
}

// ============================================================
// SITEMAP GENERATOR
// ============================================================
function generateSitemap(articles) {
  const staticPages = [
    { url: '/',         priority: '1.0', changefreq: 'weekly',  lastmod: gitDate('index.html') || TODAY },
    { url: '/insights', priority: '0.9', changefreq: 'daily',   lastmod: gitDate('insights/index.html') || TODAY },
    { url: '/about',    priority: '0.6', changefreq: 'monthly', lastmod: gitDate('about.html') || TODAY },
    { url: '/referral/', priority: '0.5', changefreq: 'monthly', lastmod: gitDate('referral/index.html') || TODAY },
    { url: '/legal',    priority: '0.4', changefreq: 'monthly', lastmod: gitDate('legal.html') || TODAY },
    { url: '/es/',      priority: '0.8', changefreq: 'weekly',  lastmod: gitDate('es/index.html') || TODAY },
    { url: '/es/about', priority: '0.5', changefreq: 'monthly', lastmod: gitDate('es/about.html') || TODAY },
    { url: '/es/referral/', priority: '0.4', changefreq: 'monthly', lastmod: gitDate('es/referral/index.html') || TODAY },
    { url: '/es/legal', priority: '0.3', changefreq: 'monthly', lastmod: gitDate('es/legal.html') || TODAY },
  ];

  const staticUrls = staticPages.map(page => `  <url>
    <loc>${SITE_URL}${page.url}</loc>
    <lastmod>${page.lastmod}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`).join('\n');

  const articleUrls = articles.map(article => {
    const lastmod = article.updated_at || article.date || TODAY;
    return `  <url>
    <loc>${SITE_URL}/insights/${article.slug}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticUrls}
${articleUrls}
</urlset>`;
}

// ============================================================
// PER-ARTICLE STATIC HTML (fixes social share previews)
// LinkedIn / Facebook / X / iMessage do NOT run JavaScript, so
// JS-updated OG tags are never seen — they only get the static
// homepage defaults baked into article.html. This generator reads
// article.html as a template and stamps per-article meta into the
// head, writing one real file per slug at /insights/<slug>/index.html.
// ============================================================
const TEMPLATE_FILE = path.join(__dirname, 'article.html');

// HTML-escape a value destined for an attribute (content="...").
function escAttr(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// HTML-escape a value destined for visible text (not an attribute).
function escHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Format an ISO date (YYYY-MM-DD) as "Month D, YYYY".
// Mirrors formatDate() in the client template so the static
// and client-rendered output read identically.
function formatDateLong(d) {
  if (!d) return '';
  const p = String(d).split('-');
  const months = ['January','February','March','April','May','June',
                  'July','August','September','October','November','December'];
  const mi = parseInt(p[1], 10) - 1;
  if (isNaN(mi) || mi < 0 || mi > 11) return d;
  return months[mi] + ' ' + p[2] + ', ' + p[0];
}

// ============================================================
// SERVER-SIDE ARTICLE BODY RENDERER
// Produces the SAME markup the client script writes into
// #article-wrap, but at build time, so the article body is
// present in the static HTML on disk. AI crawlers (GPTBot,
// ClaudeBot, PerplexityBot, etc.) and any non-JS client read
// the full article from this output — no JS execution needed.
// Kept byte-for-byte aligned with render() in article.html so
// users and crawlers see identical content.
// ============================================================
function catLabel(c) {
  if (!c) return 'Answers';
  if (/ai recommended/i.test(c)) return 'Getting recommended';
  if (/company|news/i.test(c)) return 'Company news';
  return c;
}

function buildArticleBodyHtml(article) {
  const cat       = article.category || '';
  const title     = article.title || '';
  const author    = (article.author || 'Kevin Bovett').replace(/\s*[-\u2013\u2014]\s*AudienceIntent\s*$/i, '');
  const dateLong  = formatDateLong(article.date);
  const updLong   = formatDateLong(article.updated_at);
  const hasUpdate = article.updated_at && article.updated_at !== article.date;

  const imgAlt   = escAttr(article.image_alt || article.title || '');
  const imgSrc   = normalizeImagePath(stripFramerImage(article.image));
  const imgHTML  = article.image
    ? '<div class="art-img-wrap"><img class="art-img" src="' + escAttr(imgSrc) + '" alt="' + imgAlt + '" loading="eager" decoding="async" fetchpriority="high"></div>'
    : '<div style="height:40px"></div>';

  const breadcrumb = '<nav class="breadcrumb" aria-label="Breadcrumb">'
    + '<a href="' + SITE_URL + '/">Home</a><span aria-hidden="true">&rsaquo;</span>'
    + '<a href="' + SITE_URL + '/insights">Answers</a><span aria-hidden="true">&rsaquo;</span>'
    + '<span>' + escHtml(catLabel(cat)) + '</span></nav>';

  const metaLine = '<div class="art-meta"><span>' + escHtml(dateLong) + '</span>'
    + (article.read_time ? '<span aria-hidden="true">&middot;</span><span>' + escHtml(article.read_time + ' min read') + '</span>' : '')
    + (hasUpdate ? '<span aria-hidden="true">&middot;</span><span>Updated ' + escHtml(updLong) + '</span>' : '')
    + '</div>';

  const AUTHOR_LI = '<a class="au-li" href="https://www.linkedin.com/in/kevinbovett/" target="_blank" rel="noopener me" aria-label="Kevin Bovett on LinkedIn" title="Kevin Bovett on LinkedIn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg></a>';
  const authorBlock = '<div class="art-author"><img src="/assets/img/kevin-bovett.jpg" alt="Kevin Bovett, Founder of AudienceIntent" width="48" height="48">'
    + '<div><b>Written by <a href="' + SITE_URL + '/about">' + escHtml(author) + '</a>' + AUTHOR_LI + '</b>'
    + '<span>Founder, AudienceIntent</span></div></div>';

  const ctaBox = '<div class="art-cta"><div class="in">'
    + '<h3>Want this done for you?</h3>'
    + '<p>We get your business recommended by AI. See the weekly report our clients get, or book a call.</p>'
    + '<div class="ctas">'
    + '<button class="btn btn-blue" data-book>Book a call</button>'
    + '<a class="btn btn-ghost" href="https://report.audienceintent.ai/">Free AI Check <span class="arrow">&rarr;</span></a>'
    + '</div></div></div>';

  return '<section class="phero art-hero"><div class="wrap">'
    + breadcrumb
    + '<h1 class="art-title">' + escHtml(title) + '</h1>'
    + metaLine
    + authorBlock
    + '</div></section>'
    + '<div class="article-main">'
    + imgHTML
    + '<div class="art-body">' + (article.content || '') + '</div>'
    + ctaBox
    + '<div class="art-back"><a class="link" href="' + SITE_URL + '/insights">&larr; All answers</a></div>'
    + '</div>';
}

// ============================================================
// INSIGHTS INDEX — SERVER-SIDE GRID PRE-RENDER
// The /insights grid is JS-injected at runtime (makeCard() in
// index.html), so crawlers without JS saw only "Loading
// articles…". This pre-renders the first page of article cards
// into #grid at build time — the SAME markup makeCard()
// produces — so every article title and link is crawlable.
// The client script still runs for search/filter/pagination
// and harmlessly re-renders identical cards for JS visitors.
// ============================================================
const INDEX_FILE       = path.join(INSIGHTS_DIR, 'index.html');
const INDEX_PER_PAGE   = 9;   // must match PER in index.html
const INDEX_EAGER_MAX  = 4;   // featured + first 3 (matches index.html)

// Short month date — mirrors fmtDate() in index.html.
function fmtDateShort(d) {
  if (!d) return '';
  const p = String(d).split('-');
  const m = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const mi = parseInt(p[1], 10) - 1;
  if (isNaN(mi) || mi < 0 || mi > 11) return d;
  return m[mi] + ' ' + parseInt(p[2], 10) + ', ' + p[0];
}

// Category accent class — mirrors catColor() in index.html.
function catColor(category) {
  if (!category) return '';
  const c = category.toLowerCase();
  if (c.indexOf('ai') > -1) return ' card-cat-b';
  if (c.indexOf('company') > -1 || c.indexOf('news') > -1) return ' card-cat-w';
  return '';
}

// Build one card — byte-aligned with makeCard() in index.html,
// including that function's SITE_ORIGIN fix: hrefs are absolute
// to SITE_URL rather than relative "/insights/<slug>". This is
// the server-side twin of the client makeCard(); injectInsightsIndex()
// overwrites the static #grid markup with this function's output
// on every build, so the pre-rendered, crawler-visible cards need
// the same absolute-host fix as the client-rendered ones.
// Lean markup on purpose (content-to-code ratio): no aria-label (the
// card's own <h2> already names the link) and no per-image onerror —
// a single capture-phase error listener in insights/index.html <head>
// retries failed card images instead.
function buildIndexCard(a, isFeatured, eager) {
  const imgSrc     = normalizeImagePath(stripFramerImage(a.og_image || a.image || ''));
  const readTime   = a.read_time ? a.read_time + ' min read' : '';
  const titleEsc   = escAttr(a.title);
  const articleUrl = SITE_URL + '/insights/' + a.slug;
  const loadAttrs  = eager ? 'loading="eager" decoding="async"' : 'loading="lazy" decoding="async"';
  const cls        = isFeatured ? 'card-featured' : 'card';
  const exc        = (a.excerpt || '');
  const excShort   = isFeatured ? exc : exc.substring(0, 130) + (exc.length > 130 ? '&hellip;' : '');
  const imgHtml = imgSrc
    ? '<div class="card-img-wrap"><img class="card-img" src="' + escAttr(imgSrc) + '" alt="' + titleEsc + '" ' + loadAttrs + '></div>'
    : '<div class="card-img-wrap"><div class="card-no-img" aria-hidden="true">AI</div></div>';
  return '<a class="' + cls + '" href="' + articleUrl + '" data-cat="' + escAttr(a.category || '') + '">'
    + imgHtml
    + '<div class="card-body">'
    + '<div class="card-cat">' + escHtml(catLabel(a.category)) + '</div>'
    + '<h2 class="card-title">' + escHtml(a.title || '') + '</h2>'
    + '<div class="card-excerpt">' + (isFeatured ? escHtml(exc) : escHtml(exc.substring(0, 130)) + (exc.length > 130 ? '&hellip;' : '')) + '</div>'
    + '<div class="card-foot"><span>' + escHtml(fmtDateShort(a.date)) + (readTime ? ' &middot; ' + escHtml(readTime) : '') + '</span>'
    + '<span class="card-arrow" aria-hidden="true">&rarr;</span></div>'
    + '</div></a>';
}

// Bake EVERY article into the static grid so crawlers without JS
// can reach all of them via real <a href> links. The client script
// still re-renders the visible grid for filtering/pagination/search
// — this only changes what's present in the raw HTML on first load.
function buildIndexGridHtml(articles) {
  return articles.map((a, idx) => {
    const isFeatured = idx === 0;            // still just the first card
    const eager      = idx < INDEX_EAGER_MAX; // still only eager-load the first 4 images
    return buildIndexCard(a, isFeatured, eager);
  }).join('');
}

// Read /insights/index.html, inject the pre-rendered grid into
// #grid (replacing the "Loading articles…" placeholder), write back.
function injectInsightsIndex(articles) {
  if (!fs.existsSync(INDEX_FILE)) {
    console.log('  WARNING: insights/index.html not found — skipped index grid pre-render');
    return;
  }
  let html = fs.readFileSync(INDEX_FILE, 'utf8');
  const grid = buildIndexGridHtml(articles);

  const re = /(<div class="grid" id="grid">)[\s\S]*?(<\/div>\s*<div class="no-results")/;
  if (!re.test(html)) {
    console.log('  WARNING: #grid container not matched in index.html — skipped (markup changed?)');
    return;
  }
  html = html.replace(re, (_m, open, tail) => open + '\n' + grid + '\n' + tail);
  fs.writeFileSync(INDEX_FILE, html);
  console.log(`SUCCESS: insights/index.html grid pre-rendered — ${articles.length} cards baked in (crawlable)`);
}

function generatePageHtml(template, article) {
  const canonical = article.canonical || `${SITE_URL}/insights/${article.slug}`;
  const metaTitle = article.meta_title || article.title;
  const desc      = normaliseDescription(article.description || article.excerpt || '');
  // OG / Twitter image MUST be a full https:// URL — social
  // scrapers (LinkedIn/Facebook/iMessage) reject root-relative.
  const ogImage   = toAbsoluteUrl(article.og_image || article.image) || LOGO_URL;
  const published = article.date || '';
  const modified  = article.updated_at || article.date || '';
  const author    = article.author || 'Kevin Bovett';
  const section   = article.category || 'Insights';

  let html = template;

  // <title id="page-title">
  html = html.replace(
    /<title id="page-title">[\s\S]*?<\/title>/,
    `<title id="page-title">${escAttr(metaTitle)}</title>`
  );

  // Replace the content="" of a <meta id="..."> tag, regardless of
  // attribute order (handles both name="" and property="" tags).
  const setById = (id, value) => {
    // Match the tag by id wherever the id sits among the attributes
    // (e.g. <meta name="description" id="page-desc" ...>). The old
    // pattern required id to come first, so the meta description and
    // author were never replaced and every article shipped the generic
    // Insights-hub description.
    const re = new RegExp(`(<meta\\b[^>]*?\\bid="${id}"[^>]*?\\bcontent=")[^"]*(")`);
    const safe = escAttr(value);
    // Function replacement so any "$" in the value is inserted literally
    // and never read as a $1/$2 replacement pattern.
    html = html.replace(re, (_m, pre, post) => pre + safe + post);
  };

  setById('page-desc', desc);
  setById('og-title', metaTitle);
  setById('og-desc', desc);
  setById('og-image', ogImage);
  setById('og-url', canonical);
  setById('og-published', published);
  setById('og-modified', modified);
  setById('og-author', author);
  setById('og-section', section);
  setById('tw-title', metaTitle);
  setById('tw-desc', desc);
  setById('tw-image', ogImage);
  // Article thumbs are 1600x900; the shared template declares the homepage's 1200x630.
  if (ogImage !== LOGO_URL) {
    html = html.replace('<meta property="og:image:width" content="1200">', '<meta property="og:image:width" content="1600">')
               .replace('<meta property="og:image:height" content="630">', '<meta property="og:image:height" content="900">');
  }

  // canonical <link id="page-canonical">
  const safeCanonical = escAttr(canonical);
  html = html.replace(
    /(<link id="page-canonical" rel="canonical" href=")[^"]*(")/,
    (_m, pre, post) => pre + safeCanonical + post
  );

  // Bake the Article + BreadcrumbList JSON-LD into the static
  // <script id="page-schema"> so crawlers without JS get it too.
  const schema = article.schema && article.schema.trim()
    ? article.schema
    : generateAutoSchema(article);
  html = html.replace(
    /(<script type="application\/ld\+json" id="page-schema">)[\s\S]*?(<\/script>)/,
    (_m, open, close) => open + '\n' + schema + '\n' + close
  );

  // ── Inject the pre-rendered article body into the static page ──
  // Replaces the entire #article-wrap inner content (build marker +
  // "Loading article…" placeholder) with the fully rendered article.
  // This is what makes the content visible to AI crawlers and any
  // non-JS client. The client script in the template still runs and
  // harmlessly re-renders identical markup for JS visitors.
  const bodyHtml = buildArticleBodyHtml(article);
  // CRITICAL: insert bodyHtml via a replacement FUNCTION, not a template
  // string. String.prototype.replace() treats "$1", "$2", "$&" etc. in the
  // replacement as special patterns. Article content containing dollar
  // amounts like "$20,000" or "$3,000" would otherwise be corrupted —
  // "$2" read as capture-group-2, mangling the text and breaking the
  // <main> structure so the tail spilled below the footer. A function
  // replacement inserts the body verbatim, $ and all. The regex is also
  // greedy to the template's single real </main>, so a stray </main>
  // inside content can never close the wrapper early.
  const wrapRe = /(<main class="article-wrap" id="article-wrap">)[\s\S]*<\/main>/;
  if (wrapRe.test(html)) {
    html = html.replace(wrapRe, function (_match, open) {
      return open + '\n' + bodyHtml + '\n</main>';
    });
  }

  return html;
}

// ============================================================
// IMAGE SITEMAP GENERATOR
// Referenced in robots.txt as sitemap-images.xml
// ============================================================
function generateImageSitemap(articles) {
  const articlesWithImages = articles.filter(a => a.og_image || a.image);

  if (articlesWithImages.length === 0) {
    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
</urlset>`;
  }

  const urls = articlesWithImages.map(article => {
    // Image sitemap entries must be absolute URLs.
    const imgSrc = toAbsoluteUrl(article.og_image || article.image);
    const imgTitle = (article.title || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `  <url>
    <loc>${SITE_URL}/insights/${article.slug}</loc>
    <image:image>
      <image:loc>${imgSrc}</image:loc>
      <image:title>${imgTitle}</image:title>
      <image:caption>${(article.excerpt || article.description || '').substring(0, 200).replace(/&/g, '&amp;')}</image:caption>
    </image:image>
  </url>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls}
</urlset>`;
}

// ============================================================
// SEARCH ENGINE NOTIFICATION
// Google deprecated their sitemap ping endpoint in 2023.
// Bing deprecated theirs the same year.
// Modern replacement: IndexNow (Bing/Yandex/Naver/etc).
//
// To enable IndexNow:
//   1. Generate a key at https://www.bing.com/indexnow
//   2. Save key file at /<key>.txt at site root
//   3. Set INDEXNOW_KEY below and uncomment the call
// ============================================================
const INDEXNOW_KEY = ''; // e.g. 'abcdef1234567890abcdef1234567890'

async function notifyIndexNow(articles) {
  if (!INDEXNOW_KEY) {
    console.log('  INDEXNOW: skipped (no key set — see notifyIndexNow() comment)');
    return;
  }

  // Submit up to 100 URLs (older articles indexed already, ping recent only).
  const recentUrls = articles
    .slice(0, 100)
    .map(a => `${SITE_URL}/insights/${a.slug}`);

  const payload = {
    host: 'www.audienceintent.ai',
    key:  INDEXNOW_KEY,
    keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`,
    urlList: recentUrls
  };

  try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload)
    });
    console.log(`  INDEXNOW: ${res.status === 200 || res.status === 202 ? 'OK' : 'status ' + res.status} (${recentUrls.length} URLs)`);
  } catch (e) {
    console.log(`  INDEXNOW: failed (${e.message})`);
  }
}

// ============================================================
// MAIN
// ============================================================
async function main() {
  console.log('='.repeat(56));
  console.log('AudienceIntent — Article Build Script');
  console.log('='.repeat(56));

  try {
    if (!fs.existsSync(INSIGHTS_DIR)) {
      console.log('ERROR: /insights directory not found — writing empty articles.json');
      fs.writeFileSync(OUTPUT_FILE, '[]');
      process.exit(0);
    }

    const files = fs.readdirSync(INSIGHTS_DIR)
      .filter(f => f.endsWith('.md') && f !== 'index.md')
      .sort();

    console.log(`\nFound ${files.length} markdown file${files.length !== 1 ? 's' : ''} in /insights\n`);

    const articles = [];
    let totalWarnings = 0;
    let totalAutofills = 0;

    files.forEach(filename => {
      try {
        console.log(`Parsing: ${filename}`);
        const text   = fs.readFileSync(path.join(INSIGHTS_DIR, filename), 'utf8');
        const parsed = parseFrontmatter(text, filename);
        // Real last-modified date: the later of the frontmatter date and
        // the file's last git commit (layout/thumbnail/copy edits count).
        const gd = gitDate('insights/' + filename);
        if (gd) parsed.updated_at = maxDate(parsed.updated_at, parsed.date, gd);
        // Schema dates, headline, Article node and Organization follow the page.
        parsed.schema = finalizeSchema(parsed);

        if (!parsed.title || !parsed.date) {
          console.log('  SKIP: missing title or date\n');
          return;
        }

        console.log(`  title:      ${parsed.title.substring(0, 55)}${parsed.title.length > 55 ? '...' : ''}`);
        console.log(`  date:       ${parsed.date}${parsed.updated_at && parsed.updated_at !== parsed.date ? ' (updated: ' + parsed.updated_at + ')' : ''}`);
        console.log(`  author:     ${parsed.author}`);
        console.log(`  category:   ${parsed.category || '—'}`);
        console.log(`  read_time:  ${parsed.read_time} min`);
        console.log(`  image:      ${parsed.image ? '✓ ' + parsed.image : '✗ NONE'}`);
        console.log(`  og_image:   ${parsed.og_image ? '✓ ' + parsed.og_image : '— (falls back to image)'}`);
        console.log(`  desc chars: ${(parsed.description || parsed.excerpt || '').length}`);

        // Auto-fill log (informational, not warnings)
        if (parsed._auto_filled && parsed._auto_filled.length > 0) {
          console.log(`  ℹ  auto-filled: ${parsed._auto_filled.join(', ')}`);
          totalAutofills += parsed._auto_filled.length;
        }

        // SEO audit
        const warnings = auditArticle(parsed);
        if (warnings.length > 0) {
          warnings.forEach(w => console.log(`  ⚠  ${w}`));
          totalWarnings += warnings.length;
        } else {
          console.log(`  ✓  SEO checks passed`);
        }

        articles.push(parsed);
        console.log('');
      } catch(e) {
        console.log(`  ERROR parsing ${filename}: ${e.message}\n`);
      }
    });

    // Sort newest first
    articles.sort((a, b) => new Date(b.date) - new Date(a.date));

    // Strip internal flags before serialising
    const cleanArticles = articles.map(a => {
      const { _auto_filled, ...clean } = a;
      return clean;
    });

    // Write articles.json
    fs.writeFileSync(OUTPUT_FILE, JSON.stringify(cleanArticles, null, 2));
    console.log(`SUCCESS: articles.json — ${cleanArticles.length} article${cleanArticles.length !== 1 ? 's' : ''}`);

    // Write articles-data.js — listing format (no schema, no full content)
    const listingArticles = cleanArticles.map(a => ({
      slug:          a.slug,
      title:         a.title,
      date:          a.date,
      updated_at:    a.updated_at || '',
      category:      a.category,
      excerpt:       a.excerpt,
      description:   a.description,
      image:         a.image,
      image_alt:     a.image_alt || a.title || '',
      og_image:      a.og_image || a.image || '',
      author:        a.author,
      read_time:     a.read_time,
      meta_title:    a.meta_title || '',
      focus_keyword: a.focus_keyword || '',
      canonical:     a.canonical || (`${SITE_URL}/insights/${a.slug}`),
      review_needed: false,
    }));
    fs.writeFileSync(OUTPUT_JS_FILE, 'var ARTICLES = ' + JSON.stringify(listingArticles, null, 2) + ';');
    console.log(`SUCCESS: articles-data.js — ${listingArticles.length} articles (listing format)`);

    // Write sitemap.xml
    const sitemap = generateSitemap(cleanArticles);
    fs.writeFileSync(SITEMAP_FILE, sitemap);
    console.log(`SUCCESS: sitemap.xml — ${cleanArticles.length + 9} URLs (9 static + ${cleanArticles.length} articles)`);

    // Write sitemap-images.xml
    const imageSitemap = generateImageSitemap(cleanArticles);
    fs.writeFileSync(SITEMAP_IMG_FILE, imageSitemap);
    const imgCount = cleanArticles.filter(a => a.og_image || a.image).length;
    console.log(`SUCCESS: sitemap-images.xml — ${imgCount} image${imgCount !== 1 ? 's' : ''}`);

    // Write per-article static HTML (social share previews)
    if (fs.existsSync(TEMPLATE_FILE)) {
      const template = fs.readFileSync(TEMPLATE_FILE, 'utf8');
      let pageCount = 0;
      cleanArticles.forEach(article => {
        const dir = path.join(INSIGHTS_DIR, article.slug);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'index.html'), generatePageHtml(template, article));
        pageCount++;
      });
      console.log(`SUCCESS: ${pageCount} per-article HTML page${pageCount !== 1 ? 's' : ''} written to /insights/<slug>/index.html`);
    } else {
      console.log('  WARNING: article.html template not found — skipped per-article HTML generation');
    }

    // Pre-render the /insights index grid (crawlable article cards)
    injectInsightsIndex(cleanArticles);

    // Summary
    console.log('\n' + '─'.repeat(56));
    console.log(`ℹ  ${totalAutofills} field${totalAutofills !== 1 ? 's' : ''} auto-filled across all articles`);
    if (totalWarnings > 0) {
      console.log(`⚠  ${totalWarnings} SEO warning${totalWarnings !== 1 ? 's' : ''} across all articles — review above`);
    } else {
      console.log('✓  All articles passed SEO checks');
    }

    // Notify search engines (IndexNow only — Google/Bing pings deprecated)
    console.log('\nNotifying search engines...');
    await notifyIndexNow(cleanArticles);
    console.log('  GOOGLE: relies on auto-discovery via robots.txt sitemap + Search Console');
    console.log('  BING:   covered by IndexNow above (also pulls from Search Console)');

    console.log('\nBuild complete.\n');

  } catch(err) {
    console.error('\nFATAL BUILD ERROR:', err.message);
    fs.writeFileSync(OUTPUT_FILE, '[]');
    process.exit(1);
  }
}

main();
