import test from 'node:test';
import assert from 'node:assert/strict';
import { sample, example, cargo, optimal, generate, measure } from '../src/model.ts';

test('all 17 capacity settings match independent integer and fractional optima', () => {
  for (let half = 4; half <= 20; half++) {
    const cap = half / 2;
    const int = cargo(cap),
      lp = cargo(cap, true);
    const expected = Math.max(10 * Math.min(6, cap), cap >= 4 ? 30 + 10 * (cap - 4) : 0);
    assert.equal(int.score, expected);
    assert.equal(lp.score, 10 * Math.min(6, cap) + 7.5 * Math.max(0, cap - 6));
    assert([0, 1].includes(int.x));
    for (const plan of [int, lp]) {
      assert(plan.x >= 0 && plan.x <= 1 && plan.y >= 0 && plan.y <= 6);
      assert(4 * plan.x + plan.y <= cap);
      assert.equal(plan.score, 30 * plan.x + 10 * plan.y);
    }
  }
  assert.deepEqual(cargo(7.5), { x: 1, y: 3.5, score: 65 });
  assert.deepEqual(cargo(7.5, true), { x: 0.375, y: 6, score: 71.25 });
});

test('sample and empty solution include the return flight', () => {
  assert.equal(
    example.reduce((s, p) => s + measure(sample, p).val, 0),
    240,
  );
  assert.equal(optimal(sample, 650).score, 360);
  assert.deepEqual(optimal(sample, 10).paths, [[], []]);
  assert.equal(measure([{ x: 250, y: 350, val: 20 }], [1]).dist, 300);
});

test('dynamic programming agrees with exhaustive two-drone permutations', () => {
  const points = sample.slice(0, 6);
  for (const limit of [300, 500, 650, 1500]) {
    let score = 0,
      dist = 0;
    function visit(a, b, left) {
      const m = measure(points, a),
        n = measure(points, b);
      if (m.dist > limit || n.dist > limit) return;
      if (m.val + n.val > score || (m.val + n.val === score && m.dist + n.dist < dist)) {
        score = m.val + n.val;
        dist = m.dist + n.dist;
      }
      for (const i of left) {
        const next = left.filter((j) => j !== i);
        if (!b.length) visit([...a, i], b, next);
        visit(a, [...b, i], next);
      }
    }
    visit(
      [],
      [],
      points.map((_, i) => i + 1),
    );
    const result = optimal(points, limit);
    assert.equal(result.score, score);
    assert(Math.abs(result.dist - dist) < 1e-6);
  }
});
test('routes are disjoint and inside the selected limits at every map size', () => {
  for (let n = 5; n <= 11; n++) {
    const nodes = generate(n);
    for (const limit of [300, 650, 1500]) {
      const { paths, score } = optimal(nodes, limit);
      assert.equal(new Set(paths.flat()).size, paths.flat().length);
      assert.equal(
        paths.reduce((t, p) => {
          const m = measure(nodes, p);
          assert(m.dist <= limit);
          return t + m.val;
        }, 0),
        score,
      );
    }
  }
});
