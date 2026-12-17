// Checks that each English page and its Norwegian version have the same structure.
// Run with: node tests/pages.test.js
// Text, links and translated attributes may differ; tags, ids, classes, data-i18n keys,
// inputs and event handlers must match, so a change made to one page is not forgotten in the other.

const fs = require('fs');
const path = require('path');

const PAIRS = [
    ['index.html', 'no/index.html'],
    ['americano/index.html', 'no/americano/index.html']
];

// Attributes that define structure; everything else (text, href, lang, alt, placeholder, ...) may differ
const KEPT = ['id', 'class', 'type', 'name', 'value', 'for', 'style', 'onclick', 'src', 'rel',
    'data-i18n', 'data-i18n-placeholder', 'data-i18n-aria-label', 'checked', 'required', 'hidden'];

function structure(file) {
    const html = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    const body = html.slice(html.indexOf('<body'));
    const tags = [];
    for (const match of body.matchAll(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)([^>]*)>/g)) {
        const [, closing, name, attrs] = match;
        const kept = [];
        for (const attr of attrs.matchAll(/([a-zA-Z-]+)(?:="([^"]*)")?/g)) {
            if (KEPT.includes(attr[1])) kept.push(attr[1] + (attr[2] !== undefined ? '=' + attr[2] : ''));
        }
        tags.push(closing + name.toLowerCase() + (kept.length ? ' ' + kept.sort().join(' ') : ''));
    }
    return tags;
}

let failures = 0;
for (const [a, b] of PAIRS) {
    const sa = structure(a);
    const sb = structure(b);
    const length = Math.max(sa.length, sb.length);
    for (let i = 0; i < length; i++) {
        if (sa[i] !== sb[i]) {
            console.error(`FAIL ${a} vs ${b}: tag ${i + 1} differs\n  ${a}: <${sa[i]}>\n  ${b}: <${sb[i]}>`);
            failures++;
            break;
        }
    }
    if (sa.length === sb.length && !failures) console.log(`ok   ${a} and ${b}: ${sa.length} tags match`);
}
process.exit(failures ? 1 : 0);
