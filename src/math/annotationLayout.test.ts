import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AnnotationSpec,
  closestPointOnRectPerimeter,
  ObstacleSpec,
  rectFromCenter,
  rectIntersectsCircle,
  rectIntersectsSegment,
  rectsOverlap,
  solveAnnotationLayout,
} from './annotationLayout';

test('rectsOverlap detects overlapping and padded clearances accurately', () => {
  const a = rectFromCenter(100, 100, 40, 20); // x: 80..120, y: 90..110
  const b = rectFromCenter(142, 100, 40, 20); // x: 122..162, y: 90..110 (gap = 2px)

  assert.equal(rectsOverlap(a, b, 0), false);
  assert.equal(rectsOverlap(a, b, 1.5), false);
  assert.equal(rectsOverlap(a, b, 4), true);
});

test('rectIntersectsSegment catches diagonal intersections and ignores disjoint segments', () => {
  const box = rectFromCenter(100, 100, 30, 20);
  assert.equal(
    rectIntersectsSegment(box, { x1: 60, y1: 60, x2: 140, y2: 140 }, 0),
    true
  );
  assert.equal(
    rectIntersectsSegment(box, { x1: 20, y1: 20, x2: 60, y2: 20 }, 2),
    false
  );
});

test('rectIntersectsCircle detects circle-box intersection accurately', () => {
  const box = rectFromCenter(100, 100, 30, 20);
  assert.equal(rectIntersectsCircle(box, 120, 100, 6, 0), true);
  assert.equal(rectIntersectsCircle(box, 130, 100, 6, 2), false);
});

test('priority ordering keeps higher-priority label at preferred slot and relocates lower-priority label', () => {
  const bounds = { x: 0, y: 0, width: 520, height: 520 };
  const annotations: AnnotationSpec[] = [
    {
      id: 'low',
      priority: 50,
      width: 60,
      height: 22,
      anchor: { x: 200, y: 200 },
      candidates: [
        { key: 'primary', cx: 200, cy: 200, preferredPenalty: 0 },
        { key: 'below', cx: 200, cy: 238, preferredPenalty: 8 },
      ],
      allowLeaderLine: true,
    },
    {
      id: 'high',
      priority: 100,
      width: 60,
      height: 22,
      anchor: { x: 200, y: 200 },
      candidates: [
        { key: 'primary', cx: 200, cy: 200, preferredPenalty: 0 },
        { key: 'above', cx: 200, cy: 162, preferredPenalty: 8 },
      ],
    },
  ];

  const placed = solveAnnotationLayout(annotations, [], bounds, { padding: 5 });
  const high = placed.get('high')!;
  const low = placed.get('low')!;

  assert.equal(high.candidateKey, 'primary');
  assert.equal(low.candidateKey, 'below');
  assert.equal(rectsOverlap(high.rect, low.rect, 5), false);
  assert.equal(high.overlapCount, 0);
  assert.equal(low.overlapCount, 0);
});

test('boundary clamping keeps annotations strictly within SVG bounds', () => {
  const bounds = { x: 0, y: 0, width: 360, height: 228 };
  const annotations: AnnotationSpec[] = [
    {
      id: 'edge-label',
      priority: 90,
      width: 110,
      height: 24,
      anchor: { x: 10, y: 220 },
      candidates: [{ key: 'outside-left', cx: -20, cy: 235, preferredPenalty: 0 }],
    },
  ];

  const placed = solveAnnotationLayout(annotations, [], bounds, { boundMargin: 6 });
  const item = placed.get('edge-label')!;
  assert.ok(item.rect.x >= 5.9, `expected x >= 6, got ${item.rect.x}`);
  assert.ok(item.rect.x + item.rect.width <= 354.1);
  assert.ok(item.rect.y >= 5.9);
  assert.ok(item.rect.y + item.rect.height <= 222.1);
});

test('hysteresis retains previous collision-free candidate across small angle changes', () => {
  const bounds = { x: 0, y: 0, width: 520, height: 520 };
  const prev = new Map<string, string>([['badge', 'alt']]);

  const annotations: AnnotationSpec[] = [
    {
      id: 'badge',
      priority: 80,
      width: 56,
      height: 22,
      anchor: { x: 260, y: 200 },
      candidates: [
        { key: 'primary', cx: 260, cy: 170, preferredPenalty: 0 },
        { key: 'alt', cx: 260, cy: 230, preferredPenalty: 6 },
      ],
    },
  ];

  const placed = solveAnnotationLayout(annotations, [], bounds, {
    prevPlacements: prev,
    hysteresisBonus: 18,
  });
  assert.equal(placed.get('badge')!.candidateKey, 'alt');
});

test('fallback search activates leader line when all authored candidates hit obstacles', () => {
  const bounds = { x: 0, y: 0, width: 520, height: 520 };
  const obstacles: ObstacleSpec[] = [
    { kind: 'circle', cx: 300, cy: 260, r: 22, weight: 5000, margin: 4 },
  ];

  const annotations: AnnotationSpec[] = [
    {
      id: 'crowded',
      priority: 70,
      width: 66,
      height: 24,
      anchor: { x: 300, y: 260 },
      candidates: [{ key: 'blocked', cx: 300, cy: 260, preferredPenalty: 0 }],
      allowLeaderLine: true,
      leaderThreshold: 14,
    },
  ];

  const placed = solveAnnotationLayout(annotations, obstacles, bounds);
  const item = placed.get('crowded')!;
  assert.equal(item.overlapCount, 0);
  assert.equal(rectIntersectsCircle(item.rect, 300, 260, 22, 4), false);
  assert.equal(item.needsLeader, true);

  // Leader endpoint must lie on the badge perimeter
  const expectedEdge = closestPointOnRectPerimeter(item.leaderFrom, item.rect);
  assert.ok(Math.abs(item.leaderTo.x - expectedEdge.x) < 1e-6);
  assert.ok(Math.abs(item.leaderTo.y - expectedEdge.y) < 1e-6);
});

test('synthetic 361-angle sweep maintains zero label-label overlaps and zero out-of-bounds placements', () => {
  const bounds = { x: 0, y: 0, width: 520, height: 520 };
  const cx = 260;
  const cy = 260;
  const R = 190;
  let prev = new Map<string, string>();

  for (let deg = 0; deg <= 360; deg++) {
    const rad = (deg * Math.PI) / 180;
    const px = cx + R * Math.cos(rad);
    const py = cy - R * Math.sin(rad);
    const qx = px;
    const qy = cy;

    const obstacles: ObstacleSpec[] = [
      { kind: 'circle', cx: px, cy: py, r: 9, weight: 8000, margin: 4 },
      { kind: 'circle', cx, cy, r: 6, weight: 4000, margin: 3 },
      { kind: 'segment', segment: { x1: cx, y1: cy, x2: px, y2: py }, weight: 180, margin: 2 },
    ];

    const annotations: AnnotationSpec[] = [
      {
        id: 'P',
        priority: 100,
        width: 18,
        height: 18,
        anchor: { x: px, y: py },
        candidates: [
          { key: 'out', cx: cx + (R + 24) * Math.cos(rad), cy: cy - (R + 24) * Math.sin(rad), preferredPenalty: 0 },
          { key: 'ccw', cx: cx + (R + 24) * Math.cos(rad + 0.14), cy: cy - (R + 24) * Math.sin(rad + 0.14), preferredPenalty: 6 },
          { key: 'cw', cx: cx + (R + 24) * Math.cos(rad - 0.14), cy: cy - (R + 24) * Math.sin(rad - 0.14), preferredPenalty: 6 },
        ],
      },
      {
        id: 'y',
        priority: 90,
        width: 78,
        height: 24,
        anchor: { x: qx, y: (cy + py) / 2 },
        candidates: [
          { key: 'out', cx: qx + (Math.cos(rad) >= 0 ? 48 : -48), cy: (cy + py) / 2, preferredPenalty: 0 },
          { key: 'in', cx: qx + (Math.cos(rad) >= 0 ? -48 : 48), cy: (cy + py) / 2, preferredPenalty: 10 },
          { key: 'up', cx: qx + (Math.cos(rad) >= 0 ? 46 : -46), cy: py - 32, preferredPenalty: 18, needsLeader: true },
          { key: 'down', cx: qx + (Math.cos(rad) >= 0 ? 46 : -46), cy: py + 32, preferredPenalty: 18, needsLeader: true },
        ],
        allowLeaderLine: true,
      },
      {
        id: 'x',
        priority: 82,
        width: 78,
        height: 24,
        anchor: { x: (cx + qx) / 2, y: cy },
        candidates: [
          { key: 'below', cx: (cx + qx) / 2, cy: cy + 36, preferredPenalty: 0 },
          { key: 'above', cx: (cx + qx) / 2, cy: cy - 34, preferredPenalty: 8 },
          { key: 'below-far', cx: cx + (Math.cos(rad) >= 0 ? 72 : -72), cy: cy + 54, preferredPenalty: 18, needsLeader: true },
          { key: 'above-far', cx: cx + (Math.cos(rad) >= 0 ? 72 : -72), cy: cy - 54, preferredPenalty: 18, needsLeader: true },
        ],
        allowLeaderLine: true,
      },
      {
        id: 's',
        priority: 85,
        width: 74,
        height: 24,
        anchor: { x: cx + R * Math.cos(rad / 2), y: cy - R * Math.sin(rad / 2) },
        candidates: [
          { key: 'mid', cx: cx + (R + 30) * Math.cos(rad / 2), cy: cy - (R + 30) * Math.sin(rad / 2), preferredPenalty: 0 },
          { key: 'plus', cx: cx + (R + 30) * Math.cos(rad / 2 + 0.3), cy: cy - (R + 30) * Math.sin(rad / 2 + 0.3), preferredPenalty: 10 },
          { key: 'minus', cx: cx + (R + 30) * Math.cos(rad / 2 - 0.3), cy: cy - (R + 30) * Math.sin(rad / 2 - 0.3), preferredPenalty: 10 },
        ],
        allowLeaderLine: true,
      },
      {
        id: 'r',
        priority: 65,
        width: 44,
        height: 20,
        anchor: { x: (cx + px) / 2, y: (cy + py) / 2 },
        candidates: [
          { key: 'p1', cx: (cx + px) / 2 - Math.sin(rad) * 22, cy: (cy + py) / 2 - Math.cos(rad) * 22, preferredPenalty: 0 },
          { key: 'p2', cx: (cx + px) / 2 + Math.sin(rad) * 22, cy: (cy + py) / 2 + Math.cos(rad) * 22, preferredPenalty: 4 },
        ],
        allowLeaderLine: true,
      },
    ];

    const placed = solveAnnotationLayout(annotations, obstacles, bounds, {
      padding: 4,
      prevPlacements: prev,
    });
    const list = Array.from(placed.values());

    // Check 0 overlaps between any pair & 0 out-of-bounds
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      assert.ok(a.rect.x >= 3.5 && a.rect.x + a.rect.width <= 516.5, `x OOB at ${deg}° for ${a.id}`);
      assert.ok(a.rect.y >= 3.5 && a.rect.y + a.rect.height <= 516.5, `y OOB at ${deg}° for ${a.id}`);
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        assert.equal(
          rectsOverlap(a.rect, b.rect, 4),
          false,
          `Overlap at ${deg}° between ${a.id} and ${b.id}`
        );
      }
    }

    prev = new Map(list.map((p) => [p.id, p.candidateKey]));
  }
});
