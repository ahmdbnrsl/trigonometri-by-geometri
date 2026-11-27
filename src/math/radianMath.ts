export type AngleUnit = 'deg' | 'rad' | 'both';

export const ONE_RADIAN_DEG = 180 / Math.PI; // ≈ 57.29577951308232°
export const TWO_PI = 2 * Math.PI;

const EPSILON = 1e-9;
const RAD_EPSILON = 1e-7;
const MINUS = '−';

export interface RadianSymbolic {
  /** True when the angle equals a clean simplified rational multiple of π (e.g., 0, π/6, 2π/3, π, 2π) */
  isExactPiMultiple: boolean;
  /** True specifically when the angle equals 1 radian (≈ 57.2957795°) */
  isExactOneRad: boolean;
  /** Reduced non-negative integer numerator p in (p/q)π when isExactPiMultiple is true */
  piNum: number;
  /** Reduced positive integer denominator q in (p/q)π when isExactPiMultiple is true */
  piDen: number;
  /** Exact numeric value in radians */
  radians: number;
  /** Plain-text accessible representation (e.g. "0", "π/6", "2π/3", "π", "2π", "1", "0.6458") */
  plainText: string;
  /** Decimal approximation string (4 decimals or clean "0", "1") */
  decimalText: string;
  /** True when plainText is exact (pi multiple or exact 1 rad) */
  isExact: boolean;
}

export interface ConversionStepsData {
  angleDeg: number;
  angleDegFormatted: string;
  angleRad: number;
  radSymbolic: RadianSymbolic;
  /** Exact reduced fraction of π if angleDeg is a clean rational (e.g., integer degrees like 37° -> 37π/180) */
  hasExactRationalPi: boolean;
  /** Unreduced integer numerator before dividing by gcd (e.g. 120 in 120π/180) */
  rawDegNum?: number;
  /** Unreduced denominator before dividing by gcd (usually 180) */
  rawDegDen?: number;
  /** Greatest common divisor used to simplify rawDegNum/rawDegDen */
  gcdFactor?: number;
  /** Simplified numerator p of (pπ/q) */
  reducedPiNum?: number;
  /** Simplified denominator q of (pπ/q) */
  reducedPiDen?: number;
  /** Formatted reduced fraction plain text (e.g., "2π/3", "37π/180", "π", "0") */
  reducedPiText?: string;
}

export interface GeneralCircleGeometry {
  radius: number;
  diameter: number;
  circumference: number;
  /** Exact coefficient of π in K = (2r)π, formatted cleanly (e.g., "4" for r=2, "1" for r=0.5) */
  circumferencePiCoeff: number;
  /** Always Math.PI for any positive radius */
  ratioKOverD: number;
  /** Arc length s = rθ (θ in radians) */
  arcLength: number;
  /** Semicircular arc length K/2 = πr */
  semicircleArc: number;
  /** Cartesian x = r cos(θ) */
  x: number;
  /** Cartesian y = r sin(θ) */
  y: number;
  /** Trig ratios independent of radius */
  sinVal: number;
  cosVal: number;
  tanVal: number | null;
  /** Full diameters fitting in K (always 3) and fractional remainder (π - 3 ≈ 0.14159265) */
  fullDiameters: number;
  remainderDiameterFraction: number;
}

export type AngleParseResult =
  | { ok: true; angleDeg: number }
  | { ok: false; error: string };

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x === 0 ? 1 : x;
}

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

/** Snap values within EPSILON of an integer to that integer; otherwise preserve full floating-point precision */
export function snapNearInteger(val: number): number {
  const nearest = Math.round(val);
  if (Math.abs(val - nearest) < EPSILON) {
    return nearest === 0 ? 0 : nearest;
  }
  return val;
}

/** Format a degree number cleanly: exact integers show no decimals, non-integers show up to 4 decimals without trailing zeros */
export function formatDegreeNumber(deg: number): string {
  const clean = snapNearInteger(deg);
  if (Number.isInteger(clean)) {
    return clean < 0 ? `${MINUS}${Math.abs(clean)}` : String(clean);
  }
  const fixed = Math.abs(clean).toFixed(4).replace(/\.?0+$/, '');
  return clean < 0 ? `${MINUS}${fixed}` : fixed;
}

/** Format a clean decimal number for radius/diameter/length readouts */
export function formatCleanNumber(val: number, maxDecimals = 4): string {
  if (Math.abs(val) < EPSILON) return '0';
  const nearest = Math.round(val);
  if (Math.abs(val - nearest) < EPSILON) {
    return nearest < 0 ? `${MINUS}${Math.abs(nearest)}` : String(nearest);
  }
  const fixed = Math.abs(val).toFixed(maxDecimals).replace(/\.?0+$/, '');
  return val < 0 ? `${MINUS}${fixed}` : fixed;
}

export function formatPiFractionPlain(num: number, den: number): string {
  if (num === 0) return '0';
  const numPart = num === 1 ? 'π' : `${num}π`;
  if (den === 1) return numPart;
  return `${numPart}/${den}`;
}

export function isOneRadianAngle(angleDeg: number): boolean {
  const rad = degToRad(angleDeg);
  return Math.abs(rad - 1) < RAD_EPSILON;
}

/**
 * Computes exact symbolic π-fraction or 1-radian representation when applicable,
 * otherwise returns an honest decimal radian value.
 * Compact exact π multiples are recognized for clean rational denominators q <= 12
 * (covers all multiples of 15°, 18°, 20°, 30°, 45°, 60°, 90°, etc.).
 */
export function computeRadianSymbolic(angleDeg: number): RadianSymbolic {
  const cleanDeg = snapNearInteger(angleDeg);
  const radians = degToRad(cleanDeg);

  if (Math.abs(cleanDeg) < EPSILON) {
    return {
      isExactPiMultiple: true,
      isExactOneRad: false,
      piNum: 0,
      piDen: 1,
      radians: 0,
      plainText: '0',
      decimalText: '0',
      isExact: true,
    };
  }

  if (Math.abs(radians - 1) < RAD_EPSILON) {
    return {
      isExactPiMultiple: false,
      isExactOneRad: true,
      piNum: 0,
      piDen: 1,
      radians: 1,
      plainText: '1',
      decimalText: '1',
      isExact: true,
    };
  }

  // Check if angleDeg / 180 matches a clean reduced fraction p / q with q <= 12
  const piRatio = cleanDeg / 180;
  for (let den = 1; den <= 12; den++) {
    const rawNum = piRatio * den;
    const roundedNum = Math.round(rawNum);
    if (Math.abs(rawNum - roundedNum) < 1e-7) {
      const g = gcd(roundedNum, den);
      const p = roundedNum / g;
      const q = den / g;
      const exactRad = (p * Math.PI) / q;
      return {
        isExactPiMultiple: true,
        isExactOneRad: false,
        piNum: p,
        piDen: q,
        radians: exactRad,
        plainText: formatPiFractionPlain(p, q),
        decimalText: exactRad.toFixed(4),
        isExact: true,
      };
    }
  }

  const decimalText = radians.toFixed(4);
  return {
    isExactPiMultiple: false,
    isExactOneRad: false,
    piNum: 0,
    piDen: 1,
    radians,
    plainText: decimalText,
    decimalText,
    isExact: false,
  };
}

/** Format an angle as plain text for the selected measurement unit */
export function formatAnglePlain(
  angleDeg: number,
  unit: AngleUnit,
  options?: { includeRadUnit?: boolean; compactBoth?: boolean }
): string {
  const includeRadUnit = options?.includeRadUnit ?? false;
  const compactBoth = options?.compactBoth ?? false;
  const degStr = `${formatDegreeNumber(angleDeg)}°`;

  if (unit === 'deg') return degStr;

  const radSym = computeRadianSymbolic(angleDeg);
  const radCore = radSym.isExact ? radSym.plainText : `≈ ${radSym.decimalText}`;
  const radStr =
    radSym.isExactOneRad
      ? '1 rad'
      : includeRadUnit && radSym.plainText !== '0'
        ? `${radCore} rad`
        : radCore;

  if (unit === 'rad') return radStr;

  // 'both'
  if (compactBoth) {
    return `${degStr} (${radStr})`;
  }
  return radSym.isExact
    ? `${degStr} = ${radStr}`
    : `${degStr} ≈ ${radStr.replace(/^≈\s*/, '')}`;
}

/**
 * Safely parses user angle input in degrees, decimal radians, or symbolic π expressions.
 * Supports: "120", "57.2958", "π/3", "2π/3", "1.5π", "pi/4", "3*pi/2", "2/3π", "1 rad", etc.
 * Never evaluates arbitrary executable code.
 */
export function parseAngleInput(raw: string, unit: AngleUnit): AngleParseResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'Masukkan nilai sudut terlebih dahulu.' };
  }

  const lower = trimmed.toLowerCase();
  const hasExplicitDeg = lower.includes('°') || /\bdeg\b/.test(lower);
  const hasExplicitRad = /\brad(?:ian|ians)?\b/.test(lower);

  // Normalize decimal commas, unicode minus, pi spelling, and strip unit labels & spaces
  let cleaned = lower
    .replace(/,/g, '.')
    .replace(/−/g, '-')
    .replace(/°/g, '')
    .replace(/\bradians?\b/g, '')
    .replace(/\brad\b/g, '')
    .replace(/\bdeg\b/g, '')
    .replace(/pi/g, 'π')
    .replace(/\s+/g, '');

  if (!cleaned) {
    return { ok: false, error: 'Masukkan nilai sudut yang valid.' };
  }

  // Case 1: Symbolic π expression (always interpreted as radians unless invalid)
  if (cleaned.includes('π')) {
    // Reject multiple π occurrences or unsupported operators
    if ((cleaned.match(/π/g) ?? []).length > 1) {
      return {
        ok: false,
        error: 'Format π tidak valid. Contoh: π/3, 2π/3, atau 1.5π.',
      };
    }

    // Pattern A: [coeff][*]π[/den]  e.g. π, 2π, 1.5π, 2*π/3, π/6, -π/2
    const patternA = /^([+-]?(?:\d+(?:\.\d*)?|\.\d+)?)?\*?π(?:\/(\d+(?:\.\d*)?|\.\d+))?$/;
    // Pattern B: [num]/[den][*]π    e.g. 2/3π, 3/4*π, 1/2π
    const patternB = /^([+-]?(?:\d+(?:\.\d*)?|\.\d+))\/(\d+(?:\.\d*)?|\.\d+)\*?π$/;

    let num = 1;
    let den = 1;

    const matchB = cleaned.match(patternB);
    if (matchB) {
      num = Number(matchB[1]);
      den = Number(matchB[2]);
    } else {
      const matchA = cleaned.match(patternA);
      if (!matchA) {
        return {
          ok: false,
          error: 'Format tidak valid. Gunakan contoh seperti π/3, 2π/3, atau 1.5π.',
        };
      }
      const rawCoeff = matchA[1];
      if (!rawCoeff || rawCoeff === '+') {
        num = 1;
      } else if (rawCoeff === '-') {
        num = -1;
      } else {
        num = Number(rawCoeff);
      }
      den = matchA[2] !== undefined ? Number(matchA[2]) : 1;
    }

    if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) {
      return {
        ok: false,
        error: 'Penyebut tidak boleh nol dan nilai harus berupa angka.',
      };
    }

    const radVal = (num * Math.PI) / den;
    if (radVal < -EPSILON || radVal > TWO_PI + 1e-6) {
      return {
        ok: false,
        error: 'Masukkan sudut dalam rentang 0 hingga 2π rad.',
      };
    }

    const degVal = snapNearInteger(Math.max(0, Math.min(360, radToDeg(radVal))));
    return { ok: true, angleDeg: degVal };
  }

  // Case 2: Plain numeric expression (strictly decimal digits, optional sign)
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(cleaned)) {
    return {
      ok: false,
      error:
        unit === 'rad'
          ? 'Format tidak valid. Contoh: 1, 1.57, π/3, 2π/3, atau 1.5π.'
          : 'Format tidak valid. Contoh: 120, 45, π/3, atau 2π/3.',
    };
  }

  const numericVal = Number(cleaned);
  if (!Number.isFinite(numericVal)) {
    return { ok: false, error: 'Nilai sudut tidak valid.' };
  }

  const treatAsRad = hasExplicitRad || (unit === 'rad' && !hasExplicitDeg);

  if (treatAsRad) {
    if (numericVal < -EPSILON || numericVal > TWO_PI + 1e-4) {
      return {
        ok: false,
        error: 'Masukkan sudut dalam rentang 0 hingga 6.2832 rad (2π).',
      };
    }
    const clampedRad = Math.max(0, Math.min(TWO_PI, numericVal));
    if (Math.abs(clampedRad - TWO_PI) < 1e-4) {
      return { ok: true, angleDeg: 360 };
    }
    if (Math.abs(clampedRad) < EPSILON) {
      return { ok: true, angleDeg: 0 };
    }
    // Preserve exact 1 radian (and any decimal radian) without rounding to integer degrees
    return { ok: true, angleDeg: snapNearInteger(radToDeg(clampedRad)) };
  }

  // Degrees
  if (numericVal < -EPSILON || numericVal > 360 + EPSILON) {
    return {
      ok: false,
      error: 'Masukkan sudut dalam rentang 0° hingga 360°.',
    };
  }
  return {
    ok: true,
    angleDeg: snapNearInteger(Math.max(0, Math.min(360, numericVal))),
  };
}

/**
 * Computes step-by-step exact symbolic conversion data between degrees and radians
 * for any current angle, including fraction simplification with GCD.
 */
export function computeConversionSteps(angleDeg: number): ConversionStepsData {
  const cleanDeg = snapNearInteger(angleDeg);
  const angleRad = degToRad(cleanDeg);
  const radSymbolic = computeRadianSymbolic(cleanDeg);
  const angleDegFormatted = formatDegreeNumber(cleanDeg);

  // If integer degree (or exact clean rational π multiple), provide exact fraction simplification steps
  if (Number.isInteger(cleanDeg) && cleanDeg >= 0 && cleanDeg <= 360) {
    if (cleanDeg === 0) {
      return {
        angleDeg: 0,
        angleDegFormatted: '0',
        angleRad: 0,
        radSymbolic,
        hasExactRationalPi: true,
        rawDegNum: 0,
        rawDegDen: 180,
        gcdFactor: 180,
        reducedPiNum: 0,
        reducedPiDen: 1,
        reducedPiText: '0',
      };
    }
    const g = gcd(cleanDeg, 180);
    const p = cleanDeg / g;
    const q = 180 / g;
    return {
      angleDeg: cleanDeg,
      angleDegFormatted,
      angleRad,
      radSymbolic,
      hasExactRationalPi: true,
      rawDegNum: cleanDeg,
      rawDegDen: 180,
      gcdFactor: g,
      reducedPiNum: p,
      reducedPiDen: q,
      reducedPiText: formatPiFractionPlain(p, q),
    };
  }

  // If clean π multiple with non-integer degrees (e.g. 22.5° = π/8)
  if (radSymbolic.isExactPiMultiple) {
    return {
      angleDeg: cleanDeg,
      angleDegFormatted,
      angleRad,
      radSymbolic,
      hasExactRationalPi: true,
      reducedPiNum: radSymbolic.piNum,
      reducedPiDen: radSymbolic.piDen,
      reducedPiText: radSymbolic.plainText,
    };
  }

  return {
    angleDeg: cleanDeg,
    angleDegFormatted,
    angleRad,
    radSymbolic,
    hasExactRationalPi: false,
  };
}

/**
 * Computes general circle geometry for any positive radius r and angle θ (in radians).
 * Used in the adjustable-radius π & radian exploration lab (completely independent of the unit circle).
 */
export function computeCircleGeometry(radius: number, angleRad: number): GeneralCircleGeometry {
  const safeR = Number.isFinite(radius) && radius > 0 ? radius : 1;
  const diameter = 2 * safeR;
  const circumference = 2 * Math.PI * safeR;
  const ratioKOverD = circumference / diameter;
  const arcLength = safeR * angleRad;
  const semicircleArc = Math.PI * safeR;

  const rawCos = Math.cos(angleRad);
  const rawSin = Math.sin(angleRad);
  const cosVal = Math.abs(rawCos) < EPSILON ? 0 : rawCos;
  const sinVal = Math.abs(rawSin) < EPSILON ? 0 : rawSin;
  const tanVal = cosVal === 0 ? null : sinVal / cosVal;

  return {
    radius: safeR,
    diameter,
    circumference,
    circumferencePiCoeff: 2 * safeR,
    ratioKOverD,
    arcLength,
    semicircleArc,
    x: safeR * cosVal,
    y: safeR * sinVal,
    sinVal,
    cosVal,
    tanVal,
    fullDiameters: 3,
    remainderDiameterFraction: Math.PI - 3,
  };
}

/**
 * Returns a clean radian reference relation formula for Quadrant I–IV:
 * Q1: α, Q2: π − α, Q3: π + α, Q4: 2π − α
 */
export function getRadianReferenceIdentity(quadrant: 'I' | 'II' | 'III' | 'IV'): string {
  switch (quadrant) {
    case 'I':
      return 'α';
    case 'II':
      return `π ${MINUS} α`;
    case 'III':
      return 'π + α';
    case 'IV':
      return `2π ${MINUS} α`;
  }
}
