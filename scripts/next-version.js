'use strict';
/*
 * Works out the version number for a build.
 *
 *   VERSION file   what you set by hand: any of the three numbers, such as 1.4.0
 *   stdin          every version published so far, one per line (v1.4.0 or 1.4.0)
 *   prints         the version to publish
 *
 * The rule: a build may only raise the LAST number on its own, starting from the last one
 * published. The first two numbers only ever change when you change VERSION.
 */
const fs = require('fs');
const path = require('path');

const parse = (s) => { const m = /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(String(s).trim()); return m ? m.slice(1).map(Number) : null; };
const compare = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

function nextVersion(versionFile, published) {
  const want = parse(versionFile);
  if (!want) throw new Error(`The VERSION file must hold one version such as 1.4.0, but it says "${String(versionFile).trim()}".`);
  const newest = published.map(parse).filter(Boolean).sort(compare).pop();
  if (!newest) return want.join('.');
  if (newest[0] === want[0] && newest[1] === want[1]) {
    return want[2] > newest[2] ? want.join('.') : [want[0], want[1], newest[2] + 1].join('.');
  }
  if (compare(newest, want) > 0) throw new Error(`The VERSION file says ${want.join('.')}, but ${newest.join('.')} is already published. Set VERSION to ${newest[0]}.${newest[1]}.0 or higher.`);
  return want.join('.');
}

module.exports = { nextVersion };
if (require.main === module) {
  try {
    const file = fs.readFileSync(path.join(__dirname, '..', 'VERSION'), 'utf8');
    console.log(nextVersion(file, fs.readFileSync(0, 'utf8').split('\n')));
  } catch (err) { console.error(`::error::${err.message}`); process.exit(1); }
}
