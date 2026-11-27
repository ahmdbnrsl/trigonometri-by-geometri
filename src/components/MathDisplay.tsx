import React from 'react';
import { SymbolicValue } from '../math/trigMath';
import { AngleUnit, formatDegreeNumber, RadianSymbolic } from '../math/radianMath';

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
}: SvgSymbolicValueProps) {
  const isFrac = showExact && value.isExact && !value.isUndefined && (value.denominator ?? 1) > 1;
  const displayText = !showExact || !value.isExact
    ? `${!value.isDecimalExact ? '≈' : ''}${value.decimalText}`
    : value.plainText;

  // Accurate narrow metric estimate for prefix like "x = " or "Samping = "
  const prefixW = prefix ? prefix.length * (fontSize * 0.45) + 2 : 0;
  const signW = isFrac && value.sign < 0 ? fontSize * 0.58 : 0;
  const fracNumW = isFrac
    ? value.numeratorSqrt !== undefined
      ? fontSize * 1.38
      : fontSize * 0.78
    : 0;
  const valW = isFrac
    ? signW + Math.max(fracNumW, fontSize * 0.8) + 2
    : displayText.length * (fontSize * 0.54) + 2;
  const contentW = prefixW + valW;

  const boxW = Math.max(contentW + 12, 28);
  const boxH = isFrac ? fontSize * 2.35 + 6 : fontSize * 1.45 + 6;
  const startX = cx - contentW / 2;

  return (
    <g opacity={opacity} style={{ pointerEvents: 'none' }}>
      {bgFill && (
        <rect
          x={cx - boxW / 2}
          y={cy - boxH / 2}
          width={boxW}
          height={boxH}
          rx={5}
          fill={bgFill}
          stroke={bgStroke ?? 'none'}
          strokeWidth={bgStroke ? 1 : 0}
        />
      )}

      {prefix && (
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
          {prefix}
        </text>
      )}

      {isFrac ? (
        <g>
          {value.sign < 0 && (
            <text
              x={startX + prefixW + signW / 2}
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
            x={startX + prefixW + signW + fracNumW / 2 + 1}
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
            x1={startX + prefixW + signW + 1}
            y1={cy}
            x2={startX + prefixW + signW + fracNumW + 1}
            y2={cy}
            stroke={fill}
            strokeWidth={1.15}
            strokeLinecap="round"
          />
          {/* Denominator */}
          <text
            x={startX + prefixW + signW + fracNumW / 2 + 1}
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
          x={startX + prefixW + valW / 2}
          y={cy}
          dominantBaseline="central"
          textAnchor="middle"
          fill={fill}
          fontSize={fontSize}
          fontFamily={showExact && value.isExact ? 'var(--font-math)' : 'var(--font-mono)'}
          fontWeight={600}
        >
          {displayText}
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
        inline={inline}
        className={`${className} ${radClassName}`}
      />
    );
  }

  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <span className={`font-mono-tabular ${s.text}`}>{degStr}</span>
      <span className="font-math text-slate-400 dark:text-slate-500 text-[0.85em]">{separator}</span>
      <RadianExpr
        value={radSymbolic}
        size={size}
        showRadUnit={showRadUnit}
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
}

/** Pure SVG renderer for a RadianSymbolic value (e.g. s = 2π/3 or s = 1) inside coordinate planes */
export function SvgRadianBadge({
  value,
  cx,
  cy,
  fill,
  fontSize = 11.5,
  prefix = 's = ',
  bgFill,
  bgStroke,
}: SvgRadianBadgeProps) {
  const isFrac = value.isExactPiMultiple && value.piDen > 1;
  const displayText = value.isExactOneRad
    ? '1'
    : value.isExactPiMultiple
      ? value.plainText
      : `≈ ${value.decimalText}`;

  const numText = value.piNum === 1 ? 'π' : `${value.piNum}π`;
  const prefixW = prefix ? prefix.length * (fontSize * 0.48) + 2 : 0;
  const fracW = isFrac ? Math.max(numText.length * fontSize * 0.56, String(value.piDen).length * fontSize * 0.56) + 4 : 0;
  const valW = isFrac ? fracW : displayText.length * (fontSize * 0.55) + 2;
  const contentW = prefixW + valW;

  const boxW = Math.max(contentW + 12, 34);
  const boxH = isFrac ? fontSize * 2.3 + 6 : fontSize * 1.45 + 6;
  const startX = cx - contentW / 2;

  return (
    <g style={{ pointerEvents: 'none' }}>
      {bgFill && (
        <rect
          x={cx - boxW / 2}
          y={cy - boxH / 2}
          width={boxW}
          height={boxH}
          rx={5}
          fill={bgFill}
          stroke={bgStroke ?? 'none'}
          strokeWidth={bgStroke ? 1 : 0}
        />
      )}
      {prefix && (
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
          {prefix}
        </text>
      )}
      {isFrac ? (
        <g>
          <text
            x={startX + prefixW + fracW / 2}
            y={cy - fontSize * 0.52}
            dominantBaseline="central"
            textAnchor="middle"
            fill={fill}
            fontSize={fontSize * 0.88}
            fontFamily="var(--font-math)"
            fontWeight={600}
          >
            {numText}
          </text>
          <line
            x1={startX + prefixW + 1}
            y1={cy}
            x2={startX + prefixW + fracW - 1}
            y2={cy}
            stroke={fill}
            strokeWidth={1.15}
            strokeLinecap="round"
          />
          <text
            x={startX + prefixW + fracW / 2}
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
          x={startX + prefixW + valW / 2}
          y={cy}
          dominantBaseline="central"
          textAnchor="middle"
          fill={fill}
          fontSize={fontSize}
          fontFamily={value.isExact ? 'var(--font-math)' : 'var(--font-mono)'}
          fontWeight={600}
        >
          {displayText}
        </text>
      )}
    </g>
  );
}
