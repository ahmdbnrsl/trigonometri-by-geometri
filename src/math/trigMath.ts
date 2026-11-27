import {
  AngleUnit,
  computeRadianSymbolic,
  formatAnglePlain,
  formatDegreeNumber,
  isOneRadianAngle,
  RadianSymbolic,
  snapNearInteger,
} from './radianMath';

export type TrigMode = 'sin' | 'cos' | 'tan';

export type Quadrant = 'I' | 'II' | 'III' | 'IV' | 'axis';

export type AxisPosition = 'positive-x' | 'positive-y' | 'negative-x' | 'negative-y' | null;

export type SignStatus = 'Positif' | 'Negatif' | 'Nol' | 'Tidak Terdefinisi';

export interface SymbolicValue {
  /** True when the angle has a clean exact symbolic form (special angles) */
  isExact: boolean;
  /** True for undefined values such as tan(90°) and tan(270°) */
  isUndefined: boolean;
  /** Sign of the value: -1, 0, or 1 (0 for undefined or zero) */
  sign: -1 | 0 | 1;
  /** Positive integer numerator when there is no square root (e.g., 0, 1) */
  numeratorInt?: number;
  /** Radicand under √ in numerator (e.g., 2 for √2, 3 for √3) */
  numeratorSqrt?: number;
  /** Positive integer denominator when displayed as a fraction (> 1), e.g., 2 or 3 */
  denominator?: number;
  /** Underlying numeric value, or null when undefined */
  decimal: number | null;
  /** Accessible plain-text representation using true minus U+2212 (e.g., "−√3/2") */
  plainText: string;
  /** Formatted decimal string (4 decimals or clean exact decimal like "0.5", "−0.5", "0", "1", "−1") */
  decimalText: string;
  /** True when the decimal itself is exact (0, 1, -1, 0.5, -0.5) so '=' is valid instead of '≈' */
  isDecimalExact: boolean;
}

export interface TrigState {
  /** Displayed angle in degrees, clamped/wrapped within [0, 360] with full precision preserved */
  angleDeg: number;
  /** Clean formatted degree string without ° (e.g., "120" or "57.2958") */
  angleDegFormatted: string;
  /** Normalized angle in [0, 360) for periodic math */
  normalizedDeg: number;
  /** Angle in radians */
  angleRad: number;
  /** Exact symbolic π-fraction or 1-rad representation of θ */
  angleRadSymbolic: RadianSymbolic;
  /** True when θ is exact 1 radian (≈ 57.2958°) */
  isOneRadian: boolean;
  /** Arc length s = rθ on the unit circle (r = 1 -> s = θ in radians) */
  arcLength: number;
  /** True if angle lies directly on a coordinate axis (0°, 90°, 180°, 270°, 360°) */
  isAxisAngle: boolean;
  /** Which coordinate axis, or null when inside a quadrant */
  axisPosition: AxisPosition;
  /** Indonesian label for axis position */
  axisLabel: string | null;
  /** Quadrant I–IV or 'axis' */
  quadrant: Quadrant;
  /** Indonesian label e.g., "Kuadran II" or "Sumbu Y Positif" */
  locationLabel: string;
  /** Acute reference angle α in (0, 90) when in a quadrant; 0 or 90 on axis (flag isAxisAngle guards UI) */
  referenceAngleDeg: number;
  /** Clean formatted reference angle degree string without ° */
  refAngleDegFormatted: string;
  /** Exact symbolic π-fraction or decimal representation of reference angle α */
  refRadSymbolic: RadianSymbolic;
  /** Formula relating θ and α in degrees, e.g., "120° = 180° − 60°" */
  angleRelationExpr: string;
  /** Formula finding α from θ in degrees, e.g., "α = 180° − 120° = 60°" */
  referenceFormulaExpr: string;
  /** Formula relating θ and α in radians, e.g., "2π/3 = π − π/3" */
  radRelationExpr: string;
  /** Formula finding α from θ in radians, e.g., "α = π − 2π/3 = π/3" */
  radReferenceFormulaExpr: string;
  /** Numeric Cartesian x = cos(θ), snapped cleanly near zero */
  x: number;
  /** Numeric Cartesian y = sin(θ), snapped cleanly near zero */
  y: number;
  /** Always 1 on the unit circle */
  r: number;
  /** Geometric horizontal side length |x| >= 0 */
  sideX: number;
  /** Geometric vertical side length |y| >= 0 */
  sideY: number;
  /** Symbolic values for sin(θ), cos(θ), tan(θ) */
  sin: SymbolicValue;
  cos: SymbolicValue;
  tan: SymbolicValue;
  /** Symbolic values for reference angle α (all non-negative or undefined at 90°) */
  refSin: SymbolicValue;
  refCos: SymbolicValue;
  refTan: SymbolicValue;
  /** Non-negative symbolic geometric side lengths */
  absX: SymbolicValue;
  absY: SymbolicValue;
  /** Sign status labels */
  sinSign: SignStatus;
  cosSign: SignStatus;
  tanSign: SignStatus;
  /** Whether the angle is one of the supported special angles */
  isSpecialAngle: boolean;
  /** Pythagorean sum sin²θ + cos²θ */
  pythagoreanSum: number;
}

export const SPECIAL_ANGLES: readonly number[] = [
  0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330, 360,
] as const;

export const TABLE_SPECIAL_ANGLES: readonly number[] = [0, 30, 45, 60, 90] as const;

const EPSILON = 1e-10;
const MINUS = '−';

export function snapZero(n: number): number {
  if (Math.abs(n) < EPSILON) return 0;
  if (Math.abs(n - 1) < EPSILON) return 1;
  if (Math.abs(n + 1) < EPSILON) return -1;
  if (Math.abs(n - 0.5) < EPSILON) return 0.5;
  if (Math.abs(n + 0.5) < EPSILON) return -0.5;
  return n;
}

export function formatDecimal(n: number): string {
  const clean = snapZero(n);
  if (clean === 0) return '0';
  if (clean === 1) return '1';
  if (clean === -1) return `${MINUS}1`;
  if (clean === 0.5) return '0.5';
  if (clean === -0.5) return `${MINUS}0.5`;
  const absFormatted = Math.abs(clean).toFixed(4);
  return clean < 0 ? `${MINUS}${absFormatted}` : absFormatted;
}

function makeInteger(val: -1 | 0 | 1): SymbolicValue {
  const plainText = val < 0 ? `${MINUS}${Math.abs(val)}` : String(val);
  return {
    isExact: true,
    isUndefined: false,
    sign: val,
    numeratorInt: Math.abs(val),
    decimal: val,
    plainText,
    decimalText: plainText,
    isDecimalExact: true,
  };
}

function makeHalf(sign: -1 | 1): SymbolicValue {
  const prefix = sign < 0 ? MINUS : '';
  return {
    isExact: true,
    isUndefined: false,
    sign,
    numeratorInt: 1,
    denominator: 2,
    decimal: sign * 0.5,
    plainText: `${prefix}1/2`,
    decimalText: `${prefix}0.5`,
    isDecimalExact: true,
  };
}

function makeSqrtOver(radicand: 2 | 3, den: 2 | 3, sign: -1 | 1): SymbolicValue {
  const prefix = sign < 0 ? MINUS : '';
  const decimal = (sign * Math.sqrt(radicand)) / den;
  return {
    isExact: true,
    isUndefined: false,
    sign,
    numeratorSqrt: radicand,
    denominator: den,
    decimal,
    plainText: `${prefix}√${radicand}/${den}`,
    decimalText: formatDecimal(decimal),
    isDecimalExact: false,
  };
}

function makeSqrt(radicand: 3, sign: -1 | 1): SymbolicValue {
  const prefix = sign < 0 ? MINUS : '';
  const decimal = sign * Math.sqrt(radicand);
  return {
    isExact: true,
    isUndefined: false,
    sign,
    numeratorSqrt: radicand,
    decimal,
    plainText: `${prefix}√${radicand}`,
    decimalText: formatDecimal(decimal),
    isDecimalExact: false,
  };
}

export function makeUndefined(): SymbolicValue {
  return {
    isExact: true,
    isUndefined: true,
    sign: 0,
    decimal: null,
    plainText: 'Tidak Terdefinisi',
    decimalText: 'Tidak Terdefinisi',
    isDecimalExact: false,
  };
}

function makeApprox(val: number): SymbolicValue {
  const clean = snapZero(val);
  const sign: -1 | 0 | 1 = clean > 0 ? 1 : clean < 0 ? -1 : 0;
  const decimalText = formatDecimal(clean);
  return {
    isExact: false,
    isUndefined: false,
    sign,
    decimal: clean,
    plainText: decimalText,
    decimalText,
    isDecimalExact: false,
  };
}

export function negateSymbolic(v: SymbolicValue): SymbolicValue {
  if (v.isUndefined || v.sign === 0) return v;
  const newSign = (v.sign * -1) as -1 | 1;
  const newDecimal = v.decimal !== null ? snapZero(-v.decimal) : null;
  const prefix = newSign < 0 ? MINUS : '';

  if (!v.isExact && newDecimal !== null) {
    return makeApprox(newDecimal);
  }

  let plainText = '';
  if (v.numeratorSqrt !== undefined) {
    plainText = v.denominator
      ? `${prefix}√${v.numeratorSqrt}/${v.denominator}`
      : `${prefix}√${v.numeratorSqrt}`;
  } else if (v.numeratorInt !== undefined) {
    plainText = v.denominator
      ? `${prefix}${v.numeratorInt}/${v.denominator}`
      : `${prefix}${v.numeratorInt}`;
  }

  return {
    ...v,
    sign: newSign,
    decimal: newDecimal,
    plainText,
    decimalText: newDecimal !== null ? formatDecimal(newDecimal) : v.decimalText,
  };
}

export function absSymbolic(v: SymbolicValue): SymbolicValue {
  if (v.isUndefined) return v;
  if (v.sign < 0) return negateSymbolic(v);
  return v;
}

export function squareSymbolic(v: SymbolicValue): SymbolicValue {
  if (v.isUndefined || v.decimal === null) return makeUndefined();
  if (!v.isExact) {
    return makeApprox(v.decimal * v.decimal);
  }
  if (v.sign === 0) return makeInteger(0);
  if (v.numeratorInt === 1 && !v.denominator) return makeInteger(1);
  if (v.numeratorInt === 1 && v.denominator === 2) {
    return {
      isExact: true,
      isUndefined: false,
      sign: 1,
      numeratorInt: 1,
      denominator: 4,
      decimal: 0.25,
      plainText: '1/4',
      decimalText: '0.25',
      isDecimalExact: true,
    };
  }
  if (v.numeratorSqrt === 2 && v.denominator === 2) {
    return makeHalf(1);
  }
  if (v.numeratorSqrt === 3 && v.denominator === 2) {
    return {
      isExact: true,
      isUndefined: false,
      sign: 1,
      numeratorInt: 3,
      denominator: 4,
      decimal: 0.75,
      plainText: '3/4',
      decimalText: '0.75',
      isDecimalExact: true,
    };
  }
  if (v.numeratorSqrt === 3 && !v.denominator) {
    return {
      isExact: true,
      isUndefined: false,
      sign: 1,
      numeratorInt: 3,
      decimal: 3,
      plainText: '3',
      decimalText: '3',
      isDecimalExact: true,
    };
  }
  if (v.numeratorSqrt === 3 && v.denominator === 3) {
    return {
      isExact: true,
      isUndefined: false,
      sign: 1,
      numeratorInt: 1,
      denominator: 3,
      decimal: 1 / 3,
      plainText: '1/3',
      decimalText: '0.3333',
      isDecimalExact: false,
    };
  }
  return makeApprox(v.decimal * v.decimal);
}

export function getSignStatus(v: SymbolicValue): SignStatus {
  if (v.isUndefined) return 'Tidak Terdefinisi';
  if (v.sign === 0) return 'Nol';
  return v.sign > 0 ? 'Positif' : 'Negatif';
}

function getExactRefValues(
  refDeg: number
): { sin: SymbolicValue; cos: SymbolicValue; tan: SymbolicValue } | null {
  switch (refDeg) {
    case 0:
      return { sin: makeInteger(0), cos: makeInteger(1), tan: makeInteger(0) };
    case 30:
      return {
        sin: makeHalf(1),
        cos: makeSqrtOver(3, 2, 1),
        tan: makeSqrtOver(3, 3, 1),
      };
    case 45:
      return {
        sin: makeSqrtOver(2, 2, 1),
        cos: makeSqrtOver(2, 2, 1),
        tan: makeInteger(1),
      };
    case 60:
      return {
        sin: makeSqrtOver(3, 2, 1),
        cos: makeHalf(1),
        tan: makeSqrt(3, 1),
      };
    case 90:
      return {
        sin: makeInteger(1),
        cos: makeInteger(0),
        tan: makeUndefined(),
      };
    default:
      return null;
  }
}

export function clampAngle(raw: number): number {
  if (!Number.isFinite(raw)) return 0;
  const snapped = snapNearInteger(raw);
  if (snapped < 0) {
    const mod = ((snapped % 360) + 360) % 360;
    return snapNearInteger(mod);
  }
  if (snapped > 360) {
    const mod = snapped % 360;
    return snapNearInteger(mod === 0 ? 360 : mod);
  }
  return snapped;
}

export function computeTrigState(inputDeg: number): TrigState {
  const angleDeg = clampAngle(inputDeg);
  const angleDegFormatted = formatDegreeNumber(angleDeg);
  const normalizedDeg = angleDeg === 360 ? 0 : angleDeg;
  const angleRad = (angleDeg * Math.PI) / 180;
  const angleRadSymbolic = computeRadianSymbolic(angleDeg);
  const isOneRadian = isOneRadianAngle(angleDeg);
  const arcLength = angleRad; // On unit circle r = 1, s = rθ = θ

  let isAxisAngle = false;
  let axisPosition: AxisPosition = null;
  let axisLabel: string | null = null;
  let quadrant: Quadrant = 'I';
  let locationLabel = 'Kuadran I';
  let referenceAngleDeg = 0;
  let angleRelationExpr = '';
  let referenceFormulaExpr = '';

  if (angleDeg === 0 || angleDeg === 360) {
    isAxisAngle = true;
    axisPosition = 'positive-x';
    axisLabel = 'Sumbu x positif';
    quadrant = 'axis';
    locationLabel = 'Sumbu x Positif';
    referenceAngleDeg = 0;
    angleRelationExpr = `${angleDegFormatted}° berada tepat pada sumbu x positif`;
    referenceFormulaExpr = 'Berada di sumbu koordinat (bukan sudut lancip kuadran)';
  } else if (angleDeg === 90) {
    isAxisAngle = true;
    axisPosition = 'positive-y';
    axisLabel = 'Sumbu y positif';
    quadrant = 'axis';
    locationLabel = 'Sumbu y Positif';
    referenceAngleDeg = 90;
    angleRelationExpr = '90° berada tepat pada sumbu y positif';
    referenceFormulaExpr = 'Berada di sumbu koordinat (tegak lurus sumbu x)';
  } else if (angleDeg === 180) {
    isAxisAngle = true;
    axisPosition = 'negative-x';
    axisLabel = 'Sumbu x negatif';
    quadrant = 'axis';
    locationLabel = 'Sumbu x Negatif';
    referenceAngleDeg = 0;
    angleRelationExpr = '180° berada tepat pada sumbu x negatif';
    referenceFormulaExpr = 'Berada di sumbu koordinat (berlawanan arah sumbu x positif)';
  } else if (angleDeg === 270) {
    isAxisAngle = true;
    axisPosition = 'negative-y';
    axisLabel = 'Sumbu y negatif';
    quadrant = 'axis';
    locationLabel = 'Sumbu y Negatif';
    referenceAngleDeg = 90;
    angleRelationExpr = '270° berada tepat pada sumbu y negatif';
    referenceFormulaExpr = 'Berada di sumbu koordinat (tegak lurus sumbu x)';
  } else if (angleDeg > 0 && angleDeg < 90) {
    quadrant = 'I';
    locationLabel = 'Kuadran I';
    referenceAngleDeg = angleDeg;
    angleRelationExpr = `${angleDegFormatted}° = ${formatDegreeNumber(referenceAngleDeg)}°`;
    referenceFormulaExpr = `α = θ = ${formatDegreeNumber(referenceAngleDeg)}°`;
  } else if (angleDeg > 90 && angleDeg < 180) {
    quadrant = 'II';
    locationLabel = 'Kuadran II';
    referenceAngleDeg = snapNearInteger(180 - angleDeg);
    const refFmt = formatDegreeNumber(referenceAngleDeg);
    angleRelationExpr = `${angleDegFormatted}° = 180° ${MINUS} ${refFmt}°`;
    referenceFormulaExpr = `α = 180° ${MINUS} ${angleDegFormatted}° = ${refFmt}°`;
  } else if (angleDeg > 180 && angleDeg < 270) {
    quadrant = 'III';
    locationLabel = 'Kuadran III';
    referenceAngleDeg = snapNearInteger(angleDeg - 180);
    const refFmt = formatDegreeNumber(referenceAngleDeg);
    angleRelationExpr = `${angleDegFormatted}° = 180° + ${refFmt}°`;
    referenceFormulaExpr = `α = ${angleDegFormatted}° ${MINUS} 180° = ${refFmt}°`;
  } else {
    quadrant = 'IV';
    locationLabel = 'Kuadran IV';
    referenceAngleDeg = snapNearInteger(360 - angleDeg);
    const refFmt = formatDegreeNumber(referenceAngleDeg);
    angleRelationExpr = `${angleDegFormatted}° = 360° ${MINUS} ${refFmt}°`;
    referenceFormulaExpr = `α = 360° ${MINUS} ${angleDegFormatted}° = ${refFmt}°`;
  }

  const refAngleDegFormatted = formatDegreeNumber(referenceAngleDeg);
  const refRadSymbolic = computeRadianSymbolic(referenceAngleDeg);

  const thetaRadLabel = angleRadSymbolic.isExact
    ? angleRadSymbolic.isExactOneRad
      ? '1 rad'
      : angleRadSymbolic.plainText
    : `${angleRadSymbolic.decimalText} rad`;
  const refRadLabel = refRadSymbolic.isExact
    ? refRadSymbolic.isExactOneRad
      ? '1 rad'
      : refRadSymbolic.plainText
    : `${refRadSymbolic.decimalText} rad`;

  let radRelationExpr = '';
  let radReferenceFormulaExpr = '';
  if (isAxisAngle) {
    radRelationExpr = `${thetaRadLabel} berada tepat pada ${axisLabel?.toLowerCase() ?? 'sumbu koordinat'}`;
    radReferenceFormulaExpr = referenceFormulaExpr;
  } else if (quadrant === 'I') {
    radRelationExpr = `${thetaRadLabel} = ${refRadLabel}`;
    radReferenceFormulaExpr = `α = θ = ${refRadLabel}`;
  } else if (quadrant === 'II') {
    radRelationExpr = `${thetaRadLabel} = π ${MINUS} ${refRadLabel}`;
    radReferenceFormulaExpr = `α = π ${MINUS} ${thetaRadLabel} = ${refRadLabel}`;
  } else if (quadrant === 'III') {
    radRelationExpr = `${thetaRadLabel} = π + ${refRadLabel}`;
    radReferenceFormulaExpr = `α = ${thetaRadLabel} ${MINUS} π = ${refRadLabel}`;
  } else {
    radRelationExpr = `${thetaRadLabel} = 2π ${MINUS} ${refRadLabel}`;
    radReferenceFormulaExpr = `α = 2π ${MINUS} ${thetaRadLabel} = ${refRadLabel}`;
  }

  const exactRef = Number.isInteger(referenceAngleDeg) ? getExactRefValues(referenceAngleDeg) : null;
  const isSpecialAngle = exactRef !== null;

  const refRad = (referenceAngleDeg * Math.PI) / 180;
  const refSin: SymbolicValue = exactRef ? exactRef.sin : makeApprox(Math.sin(refRad));
  const refCos: SymbolicValue = exactRef ? exactRef.cos : makeApprox(Math.cos(refRad));
  const refTan: SymbolicValue = exactRef
    ? exactRef.tan
    : Math.abs(Math.cos(refRad)) < EPSILON
      ? makeUndefined()
      : makeApprox(Math.tan(refRad));

  let sinSignMult: -1 | 1 = 1;
  let cosSignMult: -1 | 1 = 1;
  let tanSignMult: -1 | 1 = 1;

  if (quadrant === 'II') {
    sinSignMult = 1;
    cosSignMult = -1;
    tanSignMult = -1;
  } else if (quadrant === 'III') {
    sinSignMult = -1;
    cosSignMult = -1;
    tanSignMult = 1;
  } else if (quadrant === 'IV') {
    sinSignMult = -1;
    cosSignMult = 1;
    tanSignMult = -1;
  } else if (axisPosition === 'negative-x') {
    cosSignMult = -1;
  } else if (axisPosition === 'negative-y') {
    sinSignMult = -1;
  }

  const sinVal = sinSignMult < 0 ? negateSymbolic(refSin) : refSin;
  const cosVal = cosSignMult < 0 ? negateSymbolic(refCos) : refCos;
  const tanVal = refTan.isUndefined
    ? makeUndefined()
    : tanSignMult < 0
      ? negateSymbolic(refTan)
      : refTan;

  const x = snapZero(cosVal.decimal ?? Math.cos(angleRad));
  const y = snapZero(sinVal.decimal ?? Math.sin(angleRad));
  const sideX = Math.abs(x);
  const sideY = Math.abs(y);

  const absX = absSymbolic(cosVal);
  const absY = absSymbolic(sinVal);

  const pythagoreanSum = x * x + y * y;

  return {
    angleDeg,
    angleDegFormatted,
    normalizedDeg,
    angleRad,
    angleRadSymbolic,
    isOneRadian,
    arcLength,
    isAxisAngle,
    axisPosition,
    axisLabel,
    quadrant,
    locationLabel,
    referenceAngleDeg,
    refAngleDegFormatted,
    refRadSymbolic,
    angleRelationExpr,
    referenceFormulaExpr,
    radRelationExpr,
    radReferenceFormulaExpr,
    x,
    y,
    r: 1,
    sideX,
    sideY,
    sin: sinVal,
    cos: cosVal,
    tan: tanVal,
    refSin,
    refCos,
    refTan,
    absX,
    absY,
    sinSign: getSignStatus(sinVal),
    cosSign: getSignStatus(cosVal),
    tanSign: getSignStatus(tanVal),
    isSpecialAngle,
    pythagoreanSum,
  };
}

export interface DerivationStepData {
  stepNumber: number;
  title: string;
  body: string;
  formulaKind?:
    | 'quadrant'
    | 'refAngle'
    | 'geoIdentity'
    | 'substitution'
    | 'tanRatio'
    | 'axisDirect'
    | 'axisTanUndefined'
    | 'interpretation';
}

export function getQuadrantSignInfo(quadrant: Quadrant): {
  xSign: '+' | '-' | '0';
  ySign: '+' | '-' | '0';
  xDirection: string;
  yDirection: string;
  reflectionDescription: string;
} {
  switch (quadrant) {
    case 'I':
      return {
        xSign: '+',
        ySign: '+',
        xDirection: 'di sebelah kanan sumbu y (x > 0)',
        yDirection: 'di atas sumbu x (y > 0)',
        reflectionDescription:
          'Sudut berada langsung di Kuadran I, sehingga segitiga utama sama persis dengan segitiga acuannya.',
      };
    case 'II':
      return {
        xSign: '-',
        ySign: '+',
        xDirection: 'di sebelah kiri titik nol (x < 0)',
        yDirection: 'di atas sumbu x (y > 0)',
        reflectionDescription:
          'Segitiga di Kuadran II adalah pencerminan segitiga acuan terhadap sumbu y: koordinat x berbalik tanda menjadi negatif, sedangkan tinggi y tetap positif dan panjang sisi tidak berubah.',
      };
    case 'III':
      return {
        xSign: '-',
        ySign: '-',
        xDirection: 'di sebelah kiri titik nol (x < 0)',
        yDirection: 'di bawah sumbu x (y < 0)',
        reflectionDescription:
          'Segitiga di Kuadran III adalah pencerminan segitiga acuan terhadap titik asal O(0, 0): baik koordinat x maupun y berbalik menjadi negatif, sementara panjang sisi geometris tetap sama.',
      };
    case 'IV':
      return {
        xSign: '+',
        ySign: '-',
        xDirection: 'di sebelah kanan titik nol (x > 0)',
        yDirection: 'di bawah sumbu x (y < 0)',
        reflectionDescription:
          'Segitiga di Kuadran IV adalah pencerminan segitiga acuan terhadap sumbu x: koordinat x tetap positif, sedangkan koordinat y berbalik tanda menjadi negatif.',
      };
    case 'axis':
      return {
        xSign: '0',
        ySign: '0',
        xDirection: 'tepat pada sumbu koordinat',
        yDirection: 'tepat pada sumbu koordinat',
        reflectionDescription:
          'Titik P terletak tepat pada sumbu koordinat sehingga tidak membentuk segitiga siku-siku dengan luas positif.',
      };
  }
}

export function getConceptualSummary(
  state: TrigState,
  mode: TrigMode,
  unit: AngleUnit = 'deg'
): {
  headline: string;
  paragraphs: string[];
  keyTakeaway: string;
} {
  const { angleDeg, quadrant, referenceAngleDeg, isAxisAngle, axisPosition } = state;
  const angleLabel = formatAnglePlain(angleDeg, unit, { compactBoth: true });
  const refLabel = formatAnglePlain(referenceAngleDeg, unit, { compactBoth: true });

  if (isAxisAngle) {
    const coordText =
      axisPosition === 'positive-x'
        ? '(1, 0)'
        : axisPosition === 'positive-y'
          ? '(0, 1)'
          : axisPosition === 'negative-x'
            ? '(−1, 0)'
            : '(0, −1)';

    if (mode === 'tan' && (axisPosition === 'positive-y' || axisPosition === 'negative-y')) {
      return {
        headline: `Mengapa tan(${angleLabel}) tidak terdefinisi?`,
        paragraphs: [
          `Pada sudut ${angleLabel}, titik P berhenti tepat di ${state.axisLabel} pada koordinat ${coordText}.`,
          `Nilai tangen dihitung dari perbandingan posisi vertikal terhadap horizontal, yaitu y / x. Karena koordinat x bernilai 0, pembagian dengan nol tidak memiliki hasil yang terdefinisi dalam matematika.`,
          `Secara geometris, garis jari-jari berdiri tegak lurus tanpa perpindahan mendatar sama sekali, sehingga kemiringannya tidak berhingga.`,
        ],
        keyTakeaway:
          unit === 'deg'
            ? 'Tangen tidak terdefinisi setiap kali cos(θ) = x = 0, yaitu pada sudut 90° dan 270°.'
            : 'Tangen tidak terdefinisi setiap kali cos(θ) = x = 0, yaitu pada sudut 90° (π/2) dan 270° (3π/2).',
      };
    }

    if (mode === 'sin') {
      return {
        headline: `Mengapa sin(${angleLabel}) bernilai ${state.sin.plainText}?`,
        paragraphs: [
          `Pada sudut ${angleLabel}, titik P terletak tepat di ${state.axisLabel} dengan koordinat ${coordText}. Karena titik ini berada di sumbu, tidak terbentuk segitiga siku-siku.`,
          `Namun definisi lingkaran satuan tetap berlaku: dengan jari-jari r = 1, nilai sinus selalu sama dengan koordinat vertikal y.`,
          `Karena posisi vertikal titik P adalah y = ${state.sin.plainText}, maka sin(${angleLabel}) = ${state.sin.plainText} / 1 = ${state.sin.plainText}.`,
        ],
        keyTakeaway: 'Definisi lingkaran satuan (x = cos θ, y = sin θ) tetap bekerja mulus meski segitiga siku-siku menyusut ke sumbu.',
      };
    }

    if (mode === 'cos') {
      return {
        headline: `Mengapa cos(${angleLabel}) bernilai ${state.cos.plainText}?`,
        paragraphs: [
          `Pada sudut ${angleLabel}, titik P terletak tepat di ${state.axisLabel} dengan koordinat ${coordText}.`,
          `Pada lingkaran satuan berjari-jari r = 1, cosinus menunjukkan koordinat horizontal x dari titik P.`,
          `Karena posisi mendatar titik P adalah x = ${state.cos.plainText}, maka cos(${angleLabel}) = ${state.cos.plainText} / 1 = ${state.cos.plainText}.`,
        ],
        keyTakeaway: 'Cosinus selalu membaca posisi mendatar x pada lingkaran satuan berjari-jari 1.',
      };
    }

    return {
      headline: `Mengapa tan(${angleLabel}) bernilai 0?`,
      paragraphs: [
        `Pada sudut ${angleLabel}, titik P berada di ${state.axisLabel} pada koordinat ${coordText}.`,
        `Karena titik P tepat berada di sumbu x, posisi vertikalnya y = 0 sementara posisi horizontalnya x = ${state.cos.plainText} (bukan nol).`,
        `Maka perbandingan y / x = 0 / (${state.cos.plainText}) = 0.`,
      ],
      keyTakeaway: 'Saat garis jari-jari mendatar (y = 0 dan x ≠ 0), kemiringan atau nilai tangen selalu 0.',
    };
  }

  const qInfo = getQuadrantSignInfo(quadrant);

  if (mode === 'sin') {
    const signWord = state.sin.sign > 0 ? 'positif' : 'negatif';
    const posWord = state.sin.sign > 0 ? 'di atas' : 'di bawah';
    return {
      headline: `Mengapa sin(${angleLabel}) bernilai ${signWord}?`,
      paragraphs: [
        `Sinus membaca posisi vertikal (koordinat y) dibandingkan dengan jari-jari lingkaran r = 1. Pada sudut ${angleLabel}, titik P berada di ${state.locationLabel}, yaitu ${posWord} sumbu horizontal x, sehingga koordinat y bernilai ${signWord}.`,
        quadrant === 'I'
          ? `Karena berada langsung di Kuadran I, tinggi vertikal segitiga sama dengan panjang sisi depan |y| = ${state.absY.plainText}.`
          : `Bandingkan dengan segitiga acuan bersudut ${refLabel} di Kuadran I: panjang sisi tegak (Depan) keduanya sama persis (${state.absY.plainText}), karena panjang sisi geometris tidak pernah negatif. Yang berubah hanyalah arah koordinat y akibat pencerminan.`,
      ],
      keyTakeaway:
        quadrant === 'I'
          ? 'Di atas sumbu x, koordinat y positif sehingga sinus selalu positif.'
          : `Panjang sisi geometris selalu tak negatif (|y| = ${state.absY.plainText}), sedangkan tanda ${signWord} pada sin(${angleLabel}) berasal dari posisi koordinat y ${posWord} sumbu x.`,
    };
  }

  if (mode === 'cos') {
    const signWord = state.cos.sign > 0 ? 'positif' : 'negatif';
    const posWord = state.cos.sign > 0 ? 'di sebelah kanan' : 'di sebelah kiri';
    return {
      headline: `Mengapa cos(${angleLabel}) bernilai ${signWord}?`,
      paragraphs: [
        `Cosinus membaca posisi horizontal (koordinat x) dibandingkan dengan jari-jari lingkaran r = 1. Pada sudut ${angleLabel}, titik P berada di ${state.locationLabel}, yaitu ${posWord} sumbu vertikal y, sehingga koordinat x bernilai ${signWord}.`,
        quadrant === 'I'
          ? `Panjang alas mendatar segitiga (Samping) adalah |x| = ${state.absX.plainText}, dan karena berada di kanan titik nol, koordinat x juga bernilai ${state.cos.plainText}.`
          : `${qInfo.reflectionDescription} Panjang sisi Samping tetap |x| = ${state.absX.plainText}, sementara koordinat x bertanda ${signWord} (${state.cos.plainText}).`,
      ],
      keyTakeaway: `Aturan tanda kuadran bukan sekadar hafalan: cos(${angleLabel}) bernilai ${signWord} semata-mata karena titik P terletak ${posWord} sumbu y.`,
    };
  }

  // mode === 'tan'
  const tanSignWord = state.tan.sign > 0 ? 'positif' : 'negatif';
  const sameSign = state.x * state.y > 0;
  return {
    headline: `Mengapa tan(${angleLabel}) bernilai ${tanSignWord}?`,
    paragraphs: [
      `Tangen adalah perbandingan antara perpindahan vertikal (y) dan perpindahan horizontal (x), yaitu tan θ = y / x = sin θ / cos θ.`,
      sameSign
        ? `Di ${state.locationLabel}, koordinat x (${state.cos.plainText}) dan y (${state.sin.plainText}) memiliki tanda yang sama. Pembagian dua bilangan bertanda sama selalu menghasilkan nilai positif.`
        : `Di ${state.locationLabel}, koordinat x (${state.cos.plainText}) dan y (${state.sin.plainText}) memiliki tanda yang berlawanan. Pembagian dua bilangan berlawanan tanda selalu menghasilkan nilai negatif.`,
      quadrant === 'I'
        ? `Besar perbandingannya langsung mengikuti segitiga siku-siku dengan Depan = ${state.absY.plainText} dan Samping = ${state.absX.plainText}.`
        : `Secara ukuran, perbandingan sisi Depan / Samping sama persis dengan segitiga acuan bersudut ${refLabel}, hanya tandanya menyesuaikan arah koordinat (x, y).`,
    ],
    keyTakeaway: sameSign
      ? 'Tangen bernilai positif saat x dan y bertanda sama (Kuadran I dan III).'
      : 'Tangen bernilai negatif saat x dan y berlawanan tanda (Kuadran II dan IV).',
  };
}
