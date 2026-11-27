import React from 'react';
import { SymbolicValue } from '../math/trigMath';
import { AngleUnit, formatDegreeNumber, RadianSymbolic } from '../math/radianMath';
import { estimateSvgTextWidth } from '../math/annotationLayout';

export interface MathSqrtProps {
  radicand: number | string;
  className?: string;
}

/** Renders a clean typographic square root with vinculum (overbar) */
export function MathSqrt({ radicand, className = '' }: MathSqrtProps) {
  return (
    <span className={`inline-flex items-baseline font-math ${className}`}>
      <span className="leading-none select-none mr-[0.5px]" aria-hidden="true">
        √
      </span>
      <span className="border-t border-current leading-[1.08] px-[1.5px] pt-[0.5px]">
        {radicand}
      </span>
    </span>
  );
}

export interface MathFractionProps {
  numerator: React.ReactNode;
  denominator: React.ReactNode;
  sign?: -1 | 0 | 1;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_STYLES = {
  xs: { text: 'text-xs', frac: 'text-[0.82em]', gap: 'gap-[1px]', bar: 'my-[1.5px]' },
  sm: { text: 'text-sm', frac: 'text-[0.86em]', gap: 'gap-[1px]', bar: 'my-[1.5px]' },
  md: { text: 'text-base', frac: 'text-[0.88em]', gap: 'gap-[1.5px]', bar: 'my-[2px]' },
  lg: { text: 'text-xl', frac: 'text-[0.86em]', gap: 'gap-[2px]', bar: 'my-[2.5px]' },
  xl: { text: 'text-2xl', frac: 'text-[0.84em]', gap: 'gap-[2px]', bar: 'my-[3px]' },
};

/** Renders a vertically stacked mathematical fraction with proper minus sign */
export function MathFraction({
  numerator,
  denominator,
  sign = 1,
  size = 'md',
  className = '',
}: MathFractionProps) {
  const s = SIZE_STYLES[size];
  return (
    <span className={`inline-flex items-center font-math align-middle ${s.text} ${className}`}>
      {sign < 0 && (
        <span className="mr-[2px] leading-none font-normal" aria-hidden="true">
          −
        </span>
      )}
      <span className={`inline-flex flex-col items-center leading-none ${s.frac} ${s.gap}`}>
        <span className="px-1 text-center">{numerator}</span>
        <span className={`w-full border-t border-current ${s.bar}`} aria-hidden="true" />
        <span className="px-1 text-center">{denominator}</span>
      </span>
    </span>
  );
}

export interface SymbolicExprProps {
  value: SymbolicValue;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  /** If true and value is approximate, prepend ≈ inside the component */
  showApproxPrefix?: boolean;
  /** Wrap negative value in parentheses (useful for squaring or division) */
  parenthesizeNegative?: boolean;
  className?: string;
}

/**
 * Renders any SymbolicValue (integer, vertical fraction, square root, undefined, or approx decimal)
 * with publication-grade typography and accessible aria-label.
 */
export function SymbolicExpr({
  value,
  size = 'md',
  showApproxPrefix = false,
  parenthesizeNegative = false,
  className = '',
}: SymbolicExprProps) {
  const s = SIZE_STYLES[size];

  if (value.isUndefined) {
    return (
      <span className={`font-sans font-semibold ${className}`} aria-label="Tidak Terdefinisi">
        Tidak Terdefinisi
      </span>
    );
  }

  const needsParens = parenthesizeNegative && value.sign < 0;

  let inner: React.ReactNode;

  if (!value.isExact) {
    inner = (
      <span className={`inline-flex items-center font-mono-tabular ${s.text}`}>
        {showApproxPrefix && <span className="mr-1 font-math">≈</span>}
        <span>{value.decimalText}</span>
      </span>
    );
  } else if (value.denominator && value.denominator > 1) {
    const numNode =
      value.numeratorSqrt !== undefined ? (
        <MathSqrt radicand={value.numeratorSqrt} />
      ) : (
        <span>{value.numeratorInt ?? 1}</span>
      );
    inner = (
      <MathFraction
        numerator={numNode}
        denominator={<span>{value.denominator}</span>}
        sign={value.sign}
        size={size}
      />
    );
  } else if (value.numeratorSqrt !== undefined) {
    inner = (
      <span className={`inline-flex items-baseline font-math ${s.text}`}>
        {value.sign < 0 && <span className="mr-[1.5px]">−</span>}
        <MathSqrt radicand={value.numeratorSqrt} />
      </span>
    );
  } else {
    inner = (
      <span className={`inline-flex items-baseline font-math ${s.text}`}>
        {value.sign < 0 && <span className="mr-[1px]">−</span>}
        <span>{value.numeratorInt ?? 0}</span>
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center ${className}`} aria-label={value.plainText}>
      {needsParens && <span className={`font-math ${s.text} mr-[1px]`}>(</span>}
      {inner}
      {needsParens && <span className={`font-math ${s.text} ml-[1px]`}>)</span>}
    </span>
  );
}

export interface MathCoordPairProps {
  label?: string;
  xVal: SymbolicValue;
  yVal: SymbolicValue;
  showExact?: boolean;
  size?: 'xs' | 'sm' | 'md';
  xClassName?: string;
  yClassName?: string;
  className?: string;
}

export function MathCoordPair({
  label = 'P',
  xVal,
  yVal,
  showExact = true,
  size = 'sm',
  xClassName = 'text-orange-600 dark:text-orange-400',
  yClassName = 'text-emerald-600 dark:text-emerald-400',
  className = '',
}: MathCoordPairProps) {
  const s = SIZE_STYLES[size];
  const renderCoord = (v: SymbolicValue, cls: string) => {
    if (showExact && v.isExact) {
      return <SymbolicExpr value={v} size={size} className={cls} />;
    }
    return (
      <span className={`font-mono-tabular ${cls}`}>
        {!v.isDecimalExact ? '≈' : ''}
        {v.decimalText}
      </span>
    );
  };

  return (
    <span className={`inline-flex items-center gap-0.5 font-math ${s.text} ${className}`}>
      {label && <span className="italic font-semibold mr-0.5">{label}</span>}
      <span>(</span>
      {renderCoord(xVal, xClassName)}
      <span className="mr-1">,</span>
      {renderCoord(yVal, yClassName)}
      <span>)</span>
    </span>
  );
}

/**
 * Pure SVG renderer for a SymbolicValue centered at (cx, cy).
 * Draws crisp vertical fractions and square roots directly inside the SVG coordinate plane.
 */
export interface SvgSymbolicValueProps {
  value: SymbolicValue;
  cx: number;
  cy: number;
  fill: string;
  fontSize?: number;
  showExact?: boolean;
  prefix?: string;
  prefixFill?: string;
  bgFill?: string;
  bgStroke?: string;
  opacity?: number;
  dataAnnotationId?: string;
}

export interface SvgSymbolicBadgeMetrics {
  width: number;
  height: number;
  contentW: number;
  prefixW: number;
  valW: number;
  signW: number;
  fracNumW: number;
  effectivePrefix: string;
  displayText: string;
  isFrac: boolean;
  isApprox: boolean;
}

/**
 * Computes exact rendered badge dimensions and clean approximation notation
 * (converting trailing "= " in prefix to "≈ " whenever the displayed value is approximate,
 * eliminating redundant "= ≈" combinations).
 */
export function measureSvgSymbolicBadge(
  value: SymbolicValue,
  fontSize = 12,
  showExact = true,
  prefix?: string
): SvgSymbolicBadgeMetrics {
  const isFrac = showExact && value.isExact && !value.isUndefined && (value.denominator ?? 1) > 1;
  const isApprox = (!showExact || !value.isExact) && !value.isDecimalExact && !value.isUndefined;

  let effectivePrefix = prefix ?? '';
  let displayText: string;

  if (!showExact || !value.isExact) {
    if (isApprox && /=\s*$/.test(effectivePrefix)) {
      effectivePrefix = effectivePrefix.replace(/=\s*$/, '≈ ');
      displayText = value.decimalText;
    } else {
      displayText = `${isApprox ? '≈' : ''}${value.decimalText}`;
    }
  } else {
    displayText = value.plainText;
  }

  const prefixW = effectivePrefix
    ? estimateSvgTextWidth(effectivePrefix, fontSize, false) + (isFrac ? 2 : 0.5)
    : 0;
  const signW = isFrac && value.sign < 0 ? fontSize * 0.62 : 0;
  const fracNumW = isFrac
    ? value.numeratorSqrt !== undefined
      ? fontSize * 1.48
      : fontSize * 0.84
    : 0;
  const valW = isFrac
    ? signW + Math.max(fracNumW, fontSize * 0.85) + 2
    : estimateSvgTextWidth(displayText, fontSize, !(showExact && value.isExact)) + 1;
  const contentW = prefixW + valW;

  const width = Math.max(contentW + 14, 30);
  const height = isFrac ? fontSize * 2.38 + 6 : fontSize * 1.48 + 6;

  return {
    width,
    height,
    contentW,
    prefixW,
    valW,
    signW,
    fracNumW,
    effectivePrefix,
    displayText,
    isFrac,
    isApprox,
  };
}

export function SvgSymbolicBadge({
  value,
  cx,
  cy,
  fill,
  fontSize = 12,
  showExact = true,
  prefix,
  prefixFill,
  bgFill,
  bgStroke,
  opacity = 1,
  dataAnnotationId,
}: SvgSymbolicValueProps) {
  const m = measureSvgSymbolicBadge(value, fontSize, showExact, prefix);
  const startX = cx - m.contentW / 2;

  return (
    <g
      opacity={opacity}
      style={{ pointerEvents: 'none' }}
      data-annotation-id={dataAnnotationId}
    >
      {bgFill && (
        <rect
          x={cx - m.width / 2}
          y={cy - m.height / 2}
          width={m.width}
          height={m.height}
          rx={5}
          fill={bgFill}
          stroke={bgStroke ?? 'none'}
          strokeWidth={bgStroke ? 1 : 0}
        />
      )}

      {m.effectivePrefix && (
        <text
          x={startX}
          y={cy}
          dominantBaseline="central"
          textAnchor="start"
          fill={prefixFill ?? fill}
          fontSize={fontSize}
          fontFamily="var(--font-math)"
          fontWeight={600}
        >
          {m.effectivePrefix}
        </text>
      )}

      {m.isFrac ? (
        <g>
          {value.sign < 0 && (
            <text
              x={startX + m.prefixW + m.signW / 2}
              y={cy}
              dominantBaseline="central"
              textAnchor="middle"
              fill={fill}
              fontSize={fontSize}
              fontFamily="var(--font-math)"
              fontWeight={600}
            >
              −
            </text>
          )}
          {/* Numerator */}
          <text
            x={startX + m.prefixW + m.signW + m.fracNumW / 2 + 1}
            y={cy - fontSize * 0.54}
            dominantBaseline="central"
            textAnchor="middle"
            fill={fill}
            fontSize={fontSize * 0.88}
            fontFamily="var(--font-math)"
            fontWeight={600}
          >
            {value.numeratorSqrt !== undefined ? `√${value.numeratorSqrt}` : value.numeratorInt}
          </text>
          {/* Fraction bar */}
          <line
            x1={startX + m.prefixW + m.signW + 1}
            y1={cy}
            x2={startX + m.prefixW + m.signW + m.fracNumW + 1}
            y2={cy}
            stroke={fill}
            strokeWidth={1.15}
            strokeLinecap="round"
          />
          {/* Denominator */}
          <text
            x={startX + m.prefixW + m.signW + m.fracNumW / 2 + 1}
            y={cy + fontSize * 0.6}
            dominantBaseline="central"
            textAnchor="middle"
            fill={fill}
            fontSize={fontSize * 0.88}
            fontFamily="var(--font-math)"
            fontWeight={600}
          >
            {value.denominator}
          </text>
        </g>
      ) : (
        <text
          x={startX + m.prefixW + m.valW / 2}
          y={cy}
          dominantBaseline="central"
          textAnchor="middle"
          fill={fill}
          fontSize={fontSize}
          fontFamily={showExact && value.isExact ? 'var(--font-math)' : 'var(--font-mono)'}
          fontWeight={600}
        >
          {m.displayText}
        </text>
      )}
    </g>
  );
}

export interface PiFractionProps {
  num: number;
  den: number;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

/** Renders an exact rational multiple of π such as 0, π, 2π, π/3, 2π/3, or 120π/180 */
export function PiFraction({ num, den, size = 'sm', className = '' }: PiFractionProps) {
  const s = SIZE_STYLES[size];
  if (num === 0) {
    return <span className={`font-math ${s.text} ${className}`}>0</span>;
  }
  const numText = num === 1 ? 'π' : `${num}π`;
  if (den === 1) {
    return <span className={`font-math ${s.text} ${className}`}>{numText}</span>;
  }
  return (
    <MathFraction
      numerator={<span>{numText}</span>}
      denominator={<span>{den}</span>}
      size={size}
      className={className}
    />
  );
}

export interface RadianExprProps {
  value: RadianSymbolic;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showRadUnit?: boolean;
  showApproxPrefix?: boolean;
  /** Render inline fraction like 2π/3 instead of vertically stacked (useful inside compact single-line headers) */
  inline?: boolean;
  className?: string;
}

/** Renders a RadianSymbolic value (exact π fraction, exact 1 rad, 0, or decimal approximation) */
export function RadianExpr({
  value,
  size = 'sm',
  showRadUnit = false,
  showApproxPrefix = true,
  inline = false,
  className = '',
}: RadianExprProps) {
  const s = SIZE_STYLES[size];
  const unitSuffix =
    value.isExactOneRad
      ? ' rad'
      : showRadUnit && value.plainText !== '0'
        ? ' rad'
        : '';

  if (value.isExactOneRad) {
    return (
      <span
        className={`inline-flex items-baseline font-math ${s.text} ${className}`}
        aria-label="1 radian"
      >
        <span>1</span>
        <span className="text-[0.78em] font-sans ml-0.5 opacity-85">rad</span>
      </span>
    );
  }

  if (value.isExactPiMultiple) {
    if (inline) {
      return (
        <span
          className={`inline-flex items-baseline font-math ${s.text} ${className}`}
          aria-label={`${value.plainText}${unitSuffix}`}
        >
          <span>{value.plainText}</span>
          {unitSuffix && <span className="text-[0.78em] font-sans ml-0.5 opacity-85">rad</span>}
        </span>
      );
    }
    return (
      <span
        className={`inline-flex items-center ${className}`}
        aria-label={`${value.plainText}${unitSuffix}`}
      >
        <PiFraction num={value.piNum} den={value.piDen} size={size} />
        {unitSuffix && (
          <span className={`font-sans text-[0.72em] ml-1 opacity-85 ${s.text}`}>rad</span>
        )}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-baseline font-mono-tabular ${s.text} ${className}`}
      aria-label={`${showApproxPrefix ? 'kira-kira ' : ''}${value.decimalText} radian`}
    >
      {showApproxPrefix && <span className="font-math mr-0.5">≈</span>}
      <span>{value.decimalText}</span>
      {(showRadUnit || !inline) && (
        <span className="font-sans text-[0.75em] ml-0.5 opacity-80">rad</span>
      )}
    </span>
  );
}

export interface AngleValueProps {
  angleDeg: number;
  radSymbolic: RadianSymbolic;
  unit: AngleUnit;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showRadUnit?: boolean;
  showApproxPrefix?: boolean;
  inline?: boolean;
  separator?: string;
  className?: string;
  radClassName?: string;
}

/** Renders an angle in degrees, radians, or both synchronized with AngleUnit */
export function AngleValue({
  angleDeg,
  radSymbolic,
  unit,
  size = 'sm',
  showRadUnit = false,
  showApproxPrefix = true,
  inline = false,
  separator = '=',
  className = '',
  radClassName = '',
}: AngleValueProps) {
  const s = SIZE_STYLES[size];
  const degStr = `${formatDegreeNumber(angleDeg)}°`;

  if (unit === 'deg') {
    return <span className={`font-mono-tabular ${s.text} ${className}`}>{degStr}</span>;
  }

  if (unit === 'rad') {
    return (
      <RadianExpr
        value={radSymbolic}
        size={size}
        showRadUnit={showRadUnit}
        showApproxPrefix={showApproxPrefix}
        inline={inline}
        className={`${className} ${radClassName}`}
      />
    );
  }

  const effectiveSeparator = !radSymbolic.isExact && separator === '=' ? '≈' : separator;

  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <span className={`font-mono-tabular ${s.text}`}>{degStr}</span>
      <span className="font-math text-slate-400 dark:text-slate-500 text-[0.85em]">
        {effectiveSeparator}
      </span>
      <RadianExpr
        value={radSymbolic}
        size={size}
        showRadUnit={showRadUnit}
        showApproxPrefix={radSymbolic.isExact || separator !== '='}
        inline={inline}
        className={radClassName}
      />
    </span>
  );
}

export interface SvgRadianBadgeProps {
  value: RadianSymbolic;
  cx: number;
  cy: number;
  fill: string;
  fontSize?: number;
  prefix?: string;
  bgFill?: string;
  bgStroke?: string;
  dataAnnotationId?: string;
}

export interface SvgRadianBadgeMetrics {
  width: number;
  height: number;
  contentW: number;
  prefixW: number;
  fracW: number;
  valW: number;
  effectivePrefix: string;
  displayText: string;
  numText: string;
  isFrac: boolean;
}

export function measureSvgRadianBadge(
  value: RadianSymbolic,
  fontSize = 11.5,
  prefix = 's = '
): SvgRadianBadgeMetrics {
  const isFrac = value.isExactPiMultiple && value.piDen > 1;
  const isApprox = !value.isExact;

  let effectivePrefix = prefix;
  let displayText: string;

  if (value.isExactOneRad) {
    displayText = '1';
  } else if (value.isExactPiMultiple) {
    displayText = value.plainText;
  } else if (/=\s*$/.test(effectivePrefix)) {
    effectivePrefix = effectivePrefix.replace(/=\s*$/, '≈ ');
    displayText = value.decimalText;
  } else {
    displayText = `≈ ${value.decimalText}`;
  }

  const numText = value.piNum === 1 ? 'π' : `${value.piNum}π`;
  const prefixW = effectivePrefix
    ? estimateSvgTextWidth(effectivePrefix, fontSize, false) + (isFrac ? 2 : 0.5)
    : 0;
  const fracW = isFrac
    ? Math.max(
        estimateSvgTextWidth(numText, fontSize * 0.88, false),
        estimateSvgTextWidth(String(value.piDen), fontSize * 0.88, false)
      ) + 5
    : 0;
  const valW = isFrac
    ? fracW
    : estimateSvgTextWidth(displayText, fontSize, isApprox) + 1;
  const contentW = prefixW + valW;

  const width = Math.max(contentW + 14, 36);
  const height = isFrac ? fontSize * 2.34 + 6 : fontSize * 1.48 + 6;

  return {
    width,
    height,
    contentW,
    prefixW,
    fracW,
    valW,
    effectivePrefix,
    displayText,
    numText,
    isFrac,
  };
}

/** Pure SVG renderer for a RadianSymbolic value (e.g. s = 2π/3, s = 1, or s ≈ 0.2094) inside coordinate planes */
export function SvgRadianBadge({
  value,
  cx,
  cy,
  fill,
  fontSize = 11.5,
  prefix = 's = ',
  bgFill,
  bgStroke,
  dataAnnotationId,
}: SvgRadianBadgeProps) {
  const m = measureSvgRadianBadge(value, fontSize, prefix);
  const startX = cx - m.contentW / 2;

  return (
    <g style={{ pointerEvents: 'none' }} data-annotation-id={dataAnnotationId}>
      {bgFill && (
        <rect
          x={cx - m.width / 2}
          y={cy - m.height / 2}
          width={m.width}
          height={m.height}
          rx={5}
          fill={bgFill}
          stroke={bgStroke ?? 'none'}
          strokeWidth={bgStroke ? 1 : 0}
        />
      )}
      {m.effectivePrefix && (
        <text
          x={startX}
          y={cy}
          dominantBaseline="central"
          textAnchor="start"
          fill={fill}
          fontSize={fontSize}
          fontFamily="var(--font-math)"
          fontWeight={600}
        >
          {m.effectivePrefix}
        </text>
      )}
      {m.isFrac ? (
        <g>
          <text
            x={startX + m.prefixW + m.fracW / 2}
            y={cy - fontSize * 0.52}
            dominantBaseline="central"
            textAnchor="middle"
            fill={fill}
            fontSize={fontSize * 0.88}
            fontFamily="var(--font-math)"
            fontWeight={600}
          >
            {m.numText}
          </text>
          <line
            x1={startX + m.prefixW + 1}
            y1={cy}
            x2={startX + m.prefixW + m.fracW - 1}
            y2={cy}
            stroke={fill}
            strokeWidth={1.15}
            strokeLinecap="round"
          />
          <text
            x={startX + m.prefixW + m.fracW / 2}
            y={cy + fontSize * 0.58}
            dominantBaseline="central"
            textAnchor="middle"
            fill={fill}
            fontSize={fontSize * 0.88}
            fontFamily="var(--font-math)"
            fontWeight={600}
          >
            {value.piDen}
          </text>
        </g>
      ) : (
        <text
          x={startX + m.prefixW + m.valW / 2}
          y={cy}
          dominantBaseline="central"
          textAnchor="middle"
          fill={fill}
          fontSize={fontSize}
          fontFamily={value.isExact ? 'var(--font-math)' : 'var(--font-mono)'}
          fontWeight={600}
        >
          {m.displayText}
        </text>
      )}
    </g>
  );
}
