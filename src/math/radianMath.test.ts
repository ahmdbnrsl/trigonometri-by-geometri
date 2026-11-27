import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCircleGeometry,
  computeConversionSteps,
  computeRadianSymbolic,
  degToRad,
  ONE_RADIAN_DEG,
  parseAngleInput,
  radToDeg,
} from './radianMath';
import { computeTrigState } from './trigMath';

test('validates exact symbolic π fractions for all standard special angles', () => {
  const cases: Array<[number, string, number, number]> = [
    [0, '0', 0, 1],
    [30, 'π/6', 1, 6],
    [45, 'π/4', 1, 4],
    [60, 'π/3', 1, 3],
    [90, 'π/2', 1, 2],
    [120, '2π/3', 2, 3],
    [135, '3π/4', 3, 4],
    [150, '5π/6', 5, 6],
    [180, 'π', 1, 1],
    [210, '7π/6', 7, 6],
    [225, '5π/4', 5, 4],
    [240, '4π/3', 4, 3],
    [270, '3π/2', 3, 2],
    [300, '5π/3', 5, 3],
    [315, '7π/4', 7, 4],
    [330, '11π/6', 11, 6],
    [360, '2π', 2, 1],
  ];

  for (const [deg, expectedText, expectedNum, expectedDen] of cases) {
    const radSym = computeRadianSymbolic(deg);
    assert.equal(radSym.isExactPiMultiple, true, `${deg}° should be exact π multiple`);
    assert.equal(radSym.plainText, expectedText, `${deg}° plainText`);
    assert.equal(radSym.piNum, expectedNum, `${deg}° piNum`);
    assert.equal(radSym.piDen, expectedDen, `${deg}° piDen`);
    assert.ok(Math.abs(radSym.radians - degToRad(deg)) < 1e-12);
  }
});

test('preserves exact 1 radian ≈ 57.2957795° without rounding to 57°', () => {
  const st = computeTrigState(ONE_RADIAN_DEG);
  assert.ok(Math.abs(st.angleDeg - 57.29577951308232) < 1e-9);
  assert.notEqual(st.angleDeg, 57);
  assert.ok(Math.abs(st.angleRad - 1) < 1e-12);
  assert.equal(st.isOneRadian, true);
  assert.equal(st.angleRadSymbolic.isExactOneRad, true);
  assert.equal(st.angleRadSymbolic.plainText, '1');
  assert.equal(st.angleDegFormatted, '57.2958');
  assert.ok(Math.abs(st.arcLength - 1) < 1e-12); // on unit circle r = 1, s = θ = 1
  assert.equal(st.isSpecialAngle, false);
});

test('preserves distinction between 0 and 2π (360°) for traveled arc length', () => {
  const s0 = computeTrigState(0);
  const s360 = computeTrigState(360);

  assert.equal(s0.angleDeg, 0);
  assert.equal(s0.angleRad, 0);
  assert.equal(s0.arcLength, 0);
  assert.equal(s0.angleRadSymbolic.plainText, '0');

  assert.equal(s360.angleDeg, 360);
  assert.ok(Math.abs(s360.angleRad - 2 * Math.PI) < 1e-12);
  assert.ok(Math.abs(s360.arcLength - 2 * Math.PI) < 1e-12);
  assert.equal(s360.angleRadSymbolic.plainText, '2π');

  // Same terminal point (1, 0), same trig values
  assert.equal(s0.x, s360.x);
  assert.equal(s0.y, s360.y);
  assert.equal(s0.sin.plainText, s360.sin.plainText);
  assert.equal(s0.cos.plainText, s360.cos.plainText);
});

test('validates π = K/d, d = 2r, K = 2πr, s = rθ, semicircle πr, full circle 2πr for every positive radius', () => {
  const radii = [0.5, 1, 1.5, 2, 2.5, 3, 4.25, 5, 10];
  const testRad = (2 * Math.PI) / 3; // 120°

  for (const r of radii) {
    const geo = computeCircleGeometry(r, testRad);
    assert.ok(Math.abs(geo.diameter - 2 * r) < 1e-12);
    assert.ok(Math.abs(geo.circumference - 2 * Math.PI * r) < 1e-12);
    assert.ok(Math.abs(geo.ratioKOverD - Math.PI) < 1e-12, `K/d must equal π for r=${r}`);
    assert.ok(Math.abs(geo.arcLength - r * testRad) < 1e-12, `s = rθ for r=${r}`);
    assert.ok(Math.abs(geo.arcLength / r - testRad) < 1e-12, `θ = s/r for r=${r}`);
    assert.ok(Math.abs(geo.semicircleArc - Math.PI * r) < 1e-12);
    assert.equal(geo.fullDiameters, 3);
    assert.ok(Math.abs(geo.remainderDiameterFraction - (Math.PI - 3)) < 1e-12);

    // Radius independence of trig ratios
    assert.ok(Math.abs(geo.sinVal - Math.sin(testRad)) < 1e-12);
    assert.ok(Math.abs(geo.cosVal - Math.cos(testRad)) < 1e-12);
    assert.ok(geo.tanVal !== null && Math.abs(geo.tanVal - Math.tan(testRad)) < 1e-12);
  }
});

test('validates tangent remains undefined at π/2 and 3π/2', () => {
  const st90 = computeTrigState(radToDeg(Math.PI / 2));
  const st270 = computeTrigState(radToDeg((3 * Math.PI) / 2));

  assert.equal(st90.angleRadSymbolic.plainText, 'π/2');
  assert.equal(st90.tan.isUndefined, true);
  assert.equal(st90.tan.decimal, null);

  assert.equal(st270.angleRadSymbolic.plainText, '3π/2');
  assert.equal(st270.tan.isUndefined, true);
  assert.equal(st270.tan.decimal, null);

  const geo90 = computeCircleGeometry(2, Math.PI / 2);
  assert.equal(geo90.tanVal, null);
});

test('degree-to-radian-to-degree conversion preserves original angle and computes simplification steps', () => {
  for (const deg of [0, 15, 30, 37, 45, 60, 90, 120, 135, 180, 225, 270, 315, 360, ONE_RADIAN_DEG]) {
    const roundTrip = radToDeg(degToRad(deg));
    assert.ok(Math.abs(roundTrip - deg) < 1e-10, `round-trip failed for ${deg}`);
  }

  const c120 = computeConversionSteps(120);
  assert.equal(c120.hasExactRationalPi, true);
  assert.equal(c120.rawDegNum, 120);
  assert.equal(c120.rawDegDen, 180);
  assert.equal(c120.gcdFactor, 60);
  assert.equal(c120.reducedPiNum, 2);
  assert.equal(c120.reducedPiDen, 3);
  assert.equal(c120.reducedPiText, '2π/3');

  const c37 = computeConversionSteps(37);
  assert.equal(c37.hasExactRationalPi, true);
  assert.equal(c37.gcdFactor, 1);
  assert.equal(c37.reducedPiText, '37π/180');
});

test('safely parses symbolic π expressions, decimal radians, and rejects invalid or executable input', () => {
  const validCases: Array<[string, 'deg' | 'rad' | 'both', number]> = [
    ['π/3', 'rad', 60],
    ['2π/3', 'rad', 120],
    ['1.5π', 'rad', 270],
    ['pi/4', 'deg', 45],
    ['3*pi/2', 'both', 270],
    ['2/3π', 'rad', 120],
    ['2π', 'rad', 360],
    ['0', 'rad', 0],
    ['1', 'rad', ONE_RADIAN_DEG],
    ['1 rad', 'deg', ONE_RADIAN_DEG],
    ['120°', 'rad', 120],
    ['120', 'deg', 120],
    ['1,5π', 'rad', 270],
  ];

  for (const [input, unit, expectedDeg] of validCases) {
    const res = parseAngleInput(input, unit);
    assert.equal(res.ok, true, `Expected "${input}" (${unit}) to parse`);
    if (res.ok) {
      assert.ok(
        Math.abs(res.angleDeg - expectedDeg) < 1e-6,
        `Expected "${input}" -> ${expectedDeg}, got ${res.angleDeg}`
      );
    }
  }

  const invalidCases = [
    '',
    '   ',
    'abc',
    'alert(1)',
    'process.exit(1)',
    'π/0',
    'π + π',
    '2π/3 + 1',
    '-10',
    '370',
    '3π',
    '7', // > 2π in rad mode
  ];

  for (const bad of invalidCases) {
    const res = parseAngleInput(bad, 'rad');
    assert.equal(res.ok, false, `Expected "${bad}" to be rejected`);
  }
});
