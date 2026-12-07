import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { geoMercator } from 'd3-geo';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../..');
const geoPath = path.join(repo, 'backend/data/geo/states.geojson');
const brandPath = path.join(here, '../src/lib/brand.ts');
const source = fs.readFileSync(geoPath, 'utf8');
const states = JSON.parse(source);
const keyOf = (point) => point.map((value) => Number(value).toFixed(6)).join(',');

// Cancel shared state borders to create one silhouette from the exact map geometry.
const edges = new Map();
for (const feature of states.features) {
  const rings = feature.geometry.type === 'Polygon'
    ? feature.geometry.coordinates
    : feature.geometry.coordinates.flat();
  for (const ring of rings) {
    for (let i = 1; i < ring.length; i += 1) {
      const a = ring[i - 1];
      const b = ring[i];
      const aKey = keyOf(a);
      const bKey = keyOf(b);
      const edgeKey = aKey < bKey ? `${aKey}|${bKey}` : `${bKey}|${aKey}`;
      const edge = edges.get(edgeKey);
      if (edge) edge.count += 1;
      else edges.set(edgeKey, { count: 1, a, b });
    }
  }
}

const boundary = [...edges.values()].filter((edge) => edge.count % 2 === 1);
const adjacency = new Map();
const connect = (key, point) => {
  const neighbors = adjacency.get(key) ?? [];
  neighbors.push(point);
  adjacency.set(key, neighbors);
};
for (const edge of boundary) {
  connect(keyOf(edge.a), edge.b);
  connect(keyOf(edge.b), edge.a);
}

if ([...adjacency.values()].some((neighbors) => neighbors.length !== 2)) {
  throw new Error('State boundaries do not form one clean outer outline.');
}

const ring = [boundary[0].a, boundary[0].b];
let previous = keyOf(boundary[0].a);
let current = keyOf(boundary[0].b);
let guard = 0;
while (current !== keyOf(ring[0]) && guard++ <= boundary.length + 1) {
  const next = adjacency.get(current).find((point) => keyOf(point) !== previous);
  if (!next) throw new Error(`Open state boundary at ${current}.`);
  previous = current;
  current = keyOf(next);
  if (current !== keyOf(ring[0])) ring.push(next);
}
if (current !== keyOf(ring[0])) throw new Error('State outline did not close.');

let signedArea = 0;
for (let i = 1; i < ring.length; i += 1) {
  signedArea += ring[i - 1][0] * ring[i][1] - ring[i][0] * ring[i - 1][1];
}
if (signedArea > 0) ring.reverse();

const outline = {
  type: 'Feature',
  properties: {},
  geometry: { type: 'Polygon', coordinates: [[...ring, ring[0]]] },
};
const projection = geoMercator().fitExtent([[24, 24], [776, 561]], outline);
const points = ring.map((point) => projection(point));

const distanceToSegment = (point, start, end) => {
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const denominator = dx * dx + dy * dy;
  const t = denominator === 0
    ? 0
    : Math.max(0, Math.min(1, ((point[0] - start[0]) * dx + (point[1] - start[1]) * dy) / denominator));
  return Math.hypot(point[0] - start[0] - t * dx, point[1] - start[1] - t * dy);
};

const simplify = (segment, tolerance) => {
  let maxDistance = 0;
  let splitAt = -1;
  for (let i = 1; i < segment.length - 1; i += 1) {
    const distance = distanceToSegment(segment[i], segment[0], segment.at(-1));
    if (distance > maxDistance) {
      maxDistance = distance;
      splitAt = i;
    }
  }
  if (maxDistance <= tolerance || splitAt < 0) return [segment[0], segment.at(-1)];
  const left = simplify(segment.slice(0, splitAt + 1), tolerance);
  const right = simplify(segment.slice(splitAt), tolerance);
  return [...left.slice(0, -1), ...right];
};

let farthest = 1;
let farthestDistance = 0;
for (let i = 1; i < points.length; i += 1) {
  const distance = Math.hypot(points[i][0] - points[0][0], points[i][1] - points[0][1]);
  if (distance > farthestDistance) {
    farthestDistance = distance;
    farthest = i;
  }
}
const firstSide = simplify(points.slice(0, farthest + 1), 4);
const secondSide = simplify([...points.slice(farthest), points[0]], 4);
const simplified = [...firstSide.slice(0, -1), ...secondSide.slice(0, -1)];
const generated = `M${simplified.map((point) => point.map(Math.round).join(' ')).join('L')}Z`;

const brandSource = fs.readFileSync(brandPath, 'utf8');
const match = brandSource.match(/export const BRAND_PATH\s*=\s*'([^']+)'/);
if (!match) throw new Error('Could not read BRAND_PATH from src/lib/brand.ts.');

if (process.argv.includes('--write')) {
  fs.writeFileSync(brandPath, brandSource.replace(match[1], generated));
  process.stdout.write(`Updated logo outline from ${states.features.length} state boundaries.\n`);
} else if (match[1] !== generated) {
  process.stderr.write('Logo outline differs from backend/data/geo/states.geojson. Run npm run sync:brand.\n');
  process.exitCode = 1;
} else {
  process.stdout.write(`Logo outline matches ${states.features.length} state boundaries.\n`);
}
