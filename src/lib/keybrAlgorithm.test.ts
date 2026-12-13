import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialLetterStats,
  evaluateAndUnlockNext,
  generateLessonWords,
  getKeyOrder,
  getKeySummary,
  getUnlockedKeys,
  MIN_SAMPLES_FOR_CALIBRATION,
  recordLetterSample,
  selectTargetKey,
} from './keybrAlgorithm';

test('initializes with 6 unlocked keys in Keybr frequency order', () => {
  const order = getKeyOrder('en');
  const stats = createInitialLetterStats('en');
  const unlocked = getUnlockedKeys(stats, order);

  assert.deepEqual(unlocked, ['E', 'N', 'I', 'T', 'R', 'L']);
  assert.equal(getKeySummary(stats['E'], 15).status, 'uncalibrated');
  assert.equal(getKeySummary(stats['S'], 15).status, 'locked');
});

test('selects uncalibrated key first, then slowest key as target', () => {
  const order = getKeyOrder('en');
  let stats = createInitialLetterStats('en');
  const targetWpm = 15;

  // Initially E is the first uncalibrated key
  assert.equal(selectTargetKey(stats, order, targetWpm), 'E');

  // Calibrate all 6 initial keys, making T much slower than the rest
  for (const ch of ['E', 'N', 'I', 'R', 'L']) {
    for (let i = 0; i < MIN_SAMPLES_FOR_CALIBRATION; i++) {
      stats = recordLetterSample(stats, ch, 500, false); // ~24 WPM (fast/mastered)
    }
  }
  for (let i = 0; i < MIN_SAMPLES_FOR_CALIBRATION; i++) {
    stats = recordLetterSample(stats, 'T', 1500, false); // ~8 WPM (slow)
  }

  assert.equal(getKeySummary(stats['E'], targetWpm).status, 'mastered');
  assert.equal(getKeySummary(stats['T'], targetWpm).status, 'slow');
  assert.equal(selectTargetKey(stats, order, targetWpm), 'T');

  // Cannot unlock S while T is still slow
  const premature = evaluateAndUnlockNext(stats, order, targetWpm);
  assert.equal(premature.newlyUnlocked, null);
});

test('unlocks next letter in sequence when all unlocked letters turn green', () => {
  const order = getKeyOrder('en');
  let stats = createInitialLetterStats('en');
  const targetWpm = 15;

  for (const ch of ['E', 'N', 'I', 'T', 'R', 'L']) {
    for (let i = 0; i < MIN_SAMPLES_FOR_CALIBRATION; i++) {
      stats = recordLetterSample(stats, ch, 500, false); // 24 WPM >= 15 WPM
    }
  }

  const { stats: nextStats, newlyUnlocked } = evaluateAndUnlockNext(stats, order, targetWpm);
  assert.equal(newlyUnlocked, 'S');
  assert.equal(nextStats['S'].unlocked, true);
  assert.equal(selectTargetKey(nextStats, order, targetWpm), 'S');
});

test('generated words strictly use unlocked keys and always contain targetKey', () => {
  const unlockedKeys = ['E', 'N', 'I', 'T', 'R', 'L'];
  const targetKey = 'T';

  for (const language of ['en', 'es'] as const) {
    const words = generateLessonWords({
      unlockedKeys,
      targetKey,
      language,
      count: 25,
      seed: 42,
    });

    assert.equal(words.length, 25);
    const allowed = new Set(unlockedKeys);

    for (const word of words) {
      assert.ok(word.length >= 2, `Expected word "${word}" length >= 2`);
      const upper = word.toUpperCase();
      assert.ok(upper.includes(targetKey), `Expected word "${word}" to contain target "${targetKey}"`);
      for (const ch of upper) {
        assert.ok(allowed.has(ch), `Unexpected locked char "${ch}" in word "${word}"`);
      }
    }
  }
});
