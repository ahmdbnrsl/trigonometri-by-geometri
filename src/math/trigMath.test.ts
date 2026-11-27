import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeTrigState,
  squareSymbolic,
  SPECIAL_ANGLES,
  getConceptualSummary,
} from './trigMath';

test('validates all required special angles and exact symbolic values', () => {
  const expected: Array<{
    deg: number;
    sin: string;
    cos: string;
    tan: string;
    quadrant: string;
    ref?: number;
  }> = [
    { deg: 0, sin: '0', cos: '1', tan: '0', quadrant: 'axis' },
    { deg: 30, sin: '1/2', cos: '√3/2', tan: '√3/3', quadrant: 'I', ref: 30 },
    { deg: 45, sin: '√2/2', cos: '√2/2', tan: '1', quadrant: 'I', ref: 45 },
    { deg: 60, sin: '√3/2', cos: '1/2', tan: '√3', quadrant: 'I', ref: 60 },
    { deg: 90, sin: '1', cos: '0', tan: 'Tidak Terdefinisi', quadrant: 'axis' },
    { deg: 120, sin: '√3/2', cos: '−1/2', tan: '−√3', quadrant: 'II', ref: 60 },
    { deg: 135, sin: '√2/2', cos: '−√2/2', tan: '−1', quadrant: 'II', ref: 45 },
    { deg: 150, sin: '1/2', cos: '−√3/2', tan: '−√3/3', quadrant: 'II', ref: 30 },
    { deg: 180, sin: '0', cos: '−1', tan: '0', quadrant: 'axis' },
    { deg: 210, sin: '−1/2', cos: '−√3/2', tan: '√3/3', quadrant: 'III', ref: 30 },
    { deg: 225, sin: '−√2/2', cos: '−√2/2', tan: '1', quadrant: 'III', ref: 45 },
    { deg: 240, sin: '−√3/2', cos: '−1/2', tan: '√3', quadrant: 'III', ref: 60 },
    { deg: 270, sin: '−1', cos: '0', tan: 'Tidak Terdefinisi', quadrant: 'axis' },
    { deg: 300, sin: '−√3/2', cos: '1/2', tan: '−√3', quadrant: 'IV', ref: 60 },
    { deg: 315, sin: '−√2/2', cos: '√2/2', tan: '−1', quadrant: 'IV', ref: 45 },
    { deg: 330, sin: '−1/2', cos: '√3/2', tan: '−√3/3', quadrant: 'IV', ref: 30 },
    { deg: 360, sin: '0', cos: '1', tan: '0', quadrant: 'axis' },
  ];

  assert.equal(expected.length, SPECIAL_ANGLES.length);

  for (const c of expected) {
    const st = computeTrigState(c.deg);
    assert.equal(st.isSpecialAngle, true, `${c.deg}° should be special`);
    assert.equal(st.sin.plainText, c.sin, `sin(${c.deg}°)`);
    assert.equal(st.cos.plainText, c.cos, `cos(${c.deg}°)`);
    assert.equal(st.tan.plainText, c.tan, `tan(${c.deg}°)`);
    assert.equal(st.quadrant, c.quadrant, `quadrant(${c.deg}°)`);
    if (c.ref !== undefined) {
      assert.equal(st.referenceAngleDeg, c.ref, `refAngle(${c.deg}°)`);
      assert.equal(st.isAxisAngle, false);
    } else {
      assert.equal(st.isAxisAngle, true);
    }
  }
});

test('tan(90°) and tan(270°) are cleanly undefined without NaN or Infinity', () => {
  for (const deg of [90, 270]) {
    const st = computeTrigState(deg);
    assert.equal(st.tan.isUndefined, true);
    assert.equal(st.tan.decimal, null);
    assert.equal(st.tanSign, 'Tidak Terdefinisi');
    assert.equal(st.x, 0);
    assert.equal(Number.isFinite(st.y), true);
  }
});

test('all 361 integer angles satisfy unit circle, non-negative sides, and Pythagorean identity', () => {
  for (let deg = 0; deg <= 360; deg++) {
    const st = computeTrigState(deg);
    assert.ok(st.sideX >= 0, `sideX must be nonnegative at ${deg}°`);
    assert.ok(st.sideY >= 0, `sideY must be nonnegative at ${deg}°`);
    assert.ok(st.absX.sign >= 0, `absX symbolic must be nonnegative at ${deg}°`);
    assert.ok(st.absY.sign >= 0, `absY symbolic must be nonnegative at ${deg}°`);
    assert.ok(Math.abs(st.x * st.x + st.y * st.y - 1) < 1e-10, `unit circle at ${deg}°`);
    assert.ok(Math.abs(st.pythagoreanSum - 1) < 1e-10, `sin²+cos²=1 at ${deg}°`);
    if (deg !== 90 && deg !== 270) {
      assert.equal(st.tan.isUndefined, false);
      assert.ok(st.tan.decimal !== null && Number.isFinite(st.tan.decimal));
    }
  }
});

test('nonspecial angles use approximate representation and never fabricate radicals', () => {
  for (const deg of [17, 37, 123, 215, 312]) {
    const st = computeTrigState(deg);
    assert.equal(st.isSpecialAngle, false);
    assert.equal(st.sin.isExact, false);
    assert.equal(st.cos.isExact, false);
    assert.equal(st.tan.isExact, false);
    assert.equal(st.sin.isDecimalExact, false);
    assert.equal(st.sin.numeratorSqrt, undefined);
    assert.equal(st.cos.numeratorSqrt, undefined);
  }
});

test('distinguishes signed coordinates from nonnegative geometric side lengths at 120°', () => {
  const st = computeTrigState(120);
  assert.equal(st.cos.plainText, '−1/2');
  assert.equal(st.absX.plainText, '1/2');
  assert.equal(st.sin.plainText, '√3/2');
  assert.equal(st.absY.plainText, '√3/2');
  assert.equal(st.x, -0.5);
  assert.equal(st.sideX, 0.5);
  assert.equal(squareSymbolic(st.sin).plainText, '3/4');
  assert.equal(squareSymbolic(st.cos).plainText, '1/4');
});

test('generates Indonesian conceptual explanations for all modes and axis cases', () => {
  const s120 = computeTrigState(120);
  assert.ok(getConceptualSummary(s120, 'cos').headline.includes('120°'));
  assert.ok(getConceptualSummary(s120, 'sin').headline.includes('positif'));
  assert.ok(getConceptualSummary(s120, 'tan').headline.includes('negatif'));

  const s90 = computeTrigState(90);
  assert.ok(getConceptualSummary(s90, 'tan').headline.includes('tidak terdefinisi'));
});
