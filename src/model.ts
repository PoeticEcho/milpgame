import solver, { type SolveResult } from 'javascript-lp-solver';

export type Point = { x: number; y: number; val: number };
export type Routes = [number[], number[]];
export const base: Point = { x: 250, y: 200, val: 0 };
export const sample: Point[] = [
  { x: 157, y: 78, val: 70 },
  { x: 59, y: 174, val: 50 },
  { x: 77, y: 313, val: 30 },
  { x: 214, y: 339, val: 60 },
  { x: 333, y: 285, val: 80 },
  { x: 445, y: 200, val: 40 },
  { x: 395, y: 65, val: 90 },
  { x: 265, y: 40, val: 20 },
];
export const example: Routes = [
  [1, 2],
  [5, 6],
];
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export function measure(targets: Point[], path: number[]) {
  let dist = 0,
    val = 0,
    prev = base;
  for (const id of path) {
    const next = targets[id - 1];
    dist += distance(prev, next);
    val += next.val;
    prev = next;
  }
  return { dist: dist + distance(prev, base), val };
}

// Farthest-point sampling keeps hit targets apart, even on narrow phones.
export function generate(n: number, initial: Point[] = []) {
  const points = initial.slice(0, n);
  while (points.length < n) {
    let winner: Point,
      best = -1;
    for (let i = 0; i < 160; i++) {
      const p = {
        x: 30 + Math.random() * 440,
        y: 24 + Math.random() * 352,
        val: 10 * (1 + Math.floor(Math.random() * 9)),
      };
      const gap = Math.min(distance(base, p) * 0.8, ...points.map((q) => distance(p, q)));
      if (gap > best) {
        best = gap;
        winner = p;
      }
      if (best > 97) break;
    }
    points.push(winner);
  }
  return points;
}

// Exact two-route orienteering by Held–Karp and a disjoint subset search.
export function optimal(targets: Point[], maxFuel: number) {
  const start = performance.now();
  const N = targets.length;
  const nodes = [base, ...targets];
  const dist = Array(N + 1)
    .fill(0)
    .map(() => Array(N + 1).fill(0));
  for (let i = 0; i <= N; i++) {
    for (let j = 0; j <= N; j++) {
      dist[i][j] = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
    }
  }

  const numSubsets = 1 << N;
  const dp = Array(numSubsets)
    .fill(0)
    .map(() => Array(N + 1).fill(Infinity));
  const parent = Array(numSubsets)
    .fill(0)
    .map(() => Array(N + 1).fill(-1));

  for (let i = 1; i <= N; i++) dp[1 << (i - 1)][i] = dist[0][i];

  for (let mask = 1; mask < numSubsets; mask++) {
    for (let i = 1; i <= N; i++) {
      if ((mask & (1 << (i - 1))) !== 0) {
        const prevMask = mask ^ (1 << (i - 1));
        if (prevMask === 0) continue;
        for (let j = 1; j <= N; j++) {
          if ((prevMask & (1 << (j - 1))) !== 0) {
            const cost = dp[prevMask][j] + dist[j][i];
            if (cost < dp[mask][i]) {
              dp[mask][i] = cost;
              parent[mask][i] = j;
            }
          }
        }
      }
    }
  }

  const minPathDist = Array(numSubsets).fill(Infinity);
  const bestEndNode = Array(numSubsets).fill(-1);
  const subsetValue = Array(numSubsets).fill(0);

  for (let mask = 0; mask < numSubsets; mask++) {
    if (mask === 0) {
      minPathDist[mask] = 0;
      continue;
    }
    let maxVal = 0;
    for (let i = 1; i <= N; i++) {
      if ((mask & (1 << (i - 1))) !== 0) {
        maxVal += nodes[i].val;
        const costToReturn = dp[mask][i] + dist[i][0];
        if (costToReturn < minPathDist[mask]) {
          minPathDist[mask] = costToReturn;
          bestEndNode[mask] = i;
        }
      }
    }
    subsetValue[mask] = maxVal;
  }

  let bestTotalVal = -1,
    bestTotalDist = Infinity,
    bestMask1 = 0,
    bestMask2 = 0;

  for (let m1 = 0; m1 < numSubsets; m1++) {
    if (minPathDist[m1] > maxFuel) continue;
    const complement = (numSubsets - 1) ^ m1;
    let m2 = complement;

    while (true) {
      if (minPathDist[m2] <= maxFuel) {
        const totalVal = subsetValue[m1] + subsetValue[m2];
        const totalDist = minPathDist[m1] + minPathDist[m2];
        if (totalVal > bestTotalVal || (totalVal === bestTotalVal && totalDist < bestTotalDist)) {
          bestTotalVal = totalVal;
          bestTotalDist = totalDist;
          bestMask1 = m1;
          bestMask2 = m2;
        }
      }
      if (m2 === 0) break;
      m2 = (m2 - 1) & complement;
    }
  }

  const reconstructPath = (mask) => {
    if (mask === 0) return [];
    let currNode = bestEndNode[mask],
      currMask = mask;
    const pathReversed = [];
    while (currNode !== -1 && currMask !== 0) {
      pathReversed.push(currNode);
      const p = parent[currMask][currNode];
      currMask = currMask ^ (1 << (currNode - 1));
      currNode = p;
    }
    return pathReversed.reverse();
  };

  const paths: Routes = [reconstructPath(bestMask1), reconstructPath(bestMask2)];
  return { paths, score: bestTotalVal, dist: bestTotalDist, ms: performance.now() - start };
}

// One relief flight. The LP relaxation only removes the integrality restriction.
export function cargo(limit: number, relaxed = false) {
  const result = solver.Solve({
    optimize: 'points',
    opType: 'max',
    constraints: { kg: { max: limit }, kits: { max: 1 }, litres: { max: 6 } },
    variables: { x: { kg: 4, kits: 1, points: 30 }, y: { kg: 1, litres: 1, points: 10 } },
    binaries: relaxed ? {} : { x: 1 },
  }) as SolveResult;
  if (!result.feasible || !result.bounded) throw Error('No bounded cargo solution');
  return { x: Number(result.x ?? 0), y: Number(result.y ?? 0), score: result.result };
}
