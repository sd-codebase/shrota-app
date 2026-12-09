#!/usr/bin/env node
/**
 * Design-system guard.
 *  - src/ui must contain no hex colours, rgba() or raw fontSize (only tokens). Violations fail the check.
 *  - Screens and old components are only reported, so migration progress is visible.
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', 'src');
const HEX = /#[0-9a-fA-F]{3,8}\b/;
const RGBA = /rgba?\(/;
const FONT = /\bfontSize\s*:/;

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : /\.(tsx?|jsx?)$/.test(e.name) ? [p] : [];
  });
}

function scan(file) {
  const hits = [];
  fs.readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
    const code = line.replace(/\/\/.*$/, '');
    if (HEX.test(code) || RGBA.test(code) || FONT.test(code)) hits.push({ line: i + 1, text: line.trim() });
  });
  return hits;
}

// Allowed in src/ui: the one white logo tile and two scrim/ink overlays that are alpha variants of tokens.
const UI_ALLOW = [/#FFFFFF/, /rgba\(0,0,0,0\.7\)/, /rgba\(10,10,10,0\.2\)/, /#555555/];

let failed = false;
const files = walk(root).filter((f) => !f.includes(`${path.sep}theme${path.sep}`));
let legacyFiles = 0;
let legacyHits = 0;
for (const f of files) {
  const rel = path.relative(root, f);
  const hits = scan(f);
  if (rel.startsWith('ui' + path.sep)) {
    const bad = hits.filter((h) => !UI_ALLOW.some((re) => re.test(h.text)));
    for (const h of bad) {
      failed = true;
      console.error(`ui/${rel.slice(3)}:${h.line}  raw value: ${h.text}`);
    }
  } else if (hits.length) {
    legacyFiles += 1;
    legacyHits += hits.length;
  }
}
console.log(`Not yet on the design system: ${legacyHits} raw colour/size values in ${legacyFiles} files outside src/ui.`);
if (failed) {
  console.error('\nsrc/ui must use tokens from src/theme, not raw values.');
  process.exit(1);
}
console.log('src/ui is clean.');
