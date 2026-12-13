import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyPressDuration,
  decodeMorseSequence,
  encodeCharToMorse,
  encodeWordToMorse,
  formatMorseSymbols,
  getDitDurationMs,
  getMorseTimings,
  hasLongerMorseMatch,
} from './morse';

test('encodes and decodes International Morse characters', () => {
  assert.equal(encodeCharToMorse('e'), '.');
  assert.equal(encodeCharToMorse('T'), '-');
  assert.equal(encodeCharToMorse('S'), '...');
  assert.equal(encodeCharToMorse('O'), '---');
  assert.equal(encodeWordToMorse('SOS'), '... --- ...');
  assert.equal(decodeMorseSequence('.-'), 'A');
  assert.equal(decodeMorseSequence('-.-.'), 'C');
  assert.equal(decodeMorseSequence('........'), null);
});

test('computes PARIS timings and Farnsworth spacing accurately', () => {
  assert.equal(getDitDurationMs(20), 60);
  assert.equal(getDitDurationMs(12), 100);

  const standard = getMorseTimings(20, 20);
  assert.equal(standard.ditMs, 60);
  assert.equal(standard.dahMs, 180);
  assert.equal(standard.charGapMs, 180);
  assert.equal(standard.wordGapMs, 420);

  const farnsworth = getMorseTimings(20, 10);
  assert.equal(farnsworth.ditMs, 60);
  assert.equal(farnsworth.dahMs, 180);
  assert.ok(farnsworth.charGapMs > standard.charGapMs);
  assert.ok(farnsworth.wordGapMs > standard.wordGapMs);
});

test('classifies straight-key press duration into dit or dah', () => {
  const ditMs = 80; // threshold = 160ms
  assert.equal(classifyPressDuration(75, ditMs), '.');
  assert.equal(classifyPressDuration(159, ditMs), '.');
  assert.equal(classifyPressDuration(160, ditMs), '-');
  assert.equal(classifyPressDuration(260, ditMs), '-');
});

test('detects longer valid Morse prefixes and formats display symbols', () => {
  assert.equal(hasLongerMorseMatch('.', ['E', 'T', 'I', 'A']), true);
  assert.equal(hasLongerMorseMatch('.-', ['E', 'A']), false);
  assert.equal(hasLongerMorseMatch('.-', ['E', 'A', 'R']), true);
  assert.equal(formatMorseSymbols('.-.'), '· — ·');
});
