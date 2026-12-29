'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { nextVersion } = require('../scripts/next-version.js');

test('the first build uses VERSION as it is', () => assert.equal(nextVersion('1.0.0\n', ['']), '1.0.0'));
test('a build raises only the last number, from the last one published', () => {
  assert.equal(nextVersion('1.0.0', ['v1.0.0']), '1.0.1');
  assert.equal(nextVersion('1.0.0', ['v1.0.9', 'v1.0.10', 'v1.0.2']), '1.0.11');
});
test('a version you set by hand is used as it is', () => {
  assert.equal(nextVersion('1.1.0', ['v1.0.10']), '1.1.0');
  assert.equal(nextVersion('2.0.0', ['v1.9.3']), '2.0.0');
  assert.equal(nextVersion('1.0.20', ['v1.0.10']), '1.0.20');
});
test('it carries on from there', () => assert.equal(nextVersion('1.1.0', ['v1.0.10', 'v1.1.0']), '1.1.1'));
test('it never goes backwards', () => assert.throws(() => nextVersion('1.0.0', ['v1.1.4']), /already published/));
test('other tags are ignored and a bad VERSION is refused', () => {
  assert.equal(nextVersion('1.0.0', ['nightly', 'v9']), '1.0.0');
  assert.throws(() => nextVersion('1.0', []), /VERSION file/);
});
