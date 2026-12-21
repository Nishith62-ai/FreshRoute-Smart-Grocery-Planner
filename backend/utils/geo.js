// Pure helpers for the optimizer. Haversine = great-circle (straight-line) distance, NOT road distance.
const EARTH_RADIUS_KM = 6371;
const rad = (v) => (v * Math.PI) / 180;

const haversineKm = (a, b) => {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
};

const permutations = (items) => {
  if (items.length <= 1) return [items];
  const out = [];
  items.forEach((item, i) => {
    const rest = [...items.slice(0, i), ...items.slice(i + 1)];
    permutations(rest).forEach((p) => out.push([item, ...p]));
  });
  return out;
};

/**
 * Shortest closed loop (straight-line) visiting every point once and returning to the start.
 * `origin` (optional) is the fixed start/end; otherwise the loop starts at the first store.
 * Brute force is fine: the optimizer never uses more than 3 stores.
 */
const shortestLoopKm = (points, origin = null) => {
  if (!origin && points.length <= 1) return 0;
  if (points.length === 0) return 0;

  const loopLength = (seq) => {
    let d = 0;
    for (let i = 1; i < seq.length; i++) d += haversineKm(seq[i - 1], seq[i]);
    d += haversineKm(seq[seq.length - 1], seq[0]);
    return d;
  };

  if (origin) {
    return Math.min(...permutations(points).map((p) => loopLength([origin, ...p])));
  }
  const [first, ...rest] = points;
  return Math.min(...permutations(rest).map((p) => loopLength([first, ...p])));
};

const combinations = (items, size, start = 0, current = [], output = []) => {
  if (current.length === size) {
    output.push([...current]);
    return output;
  }
  for (let i = start; i < items.length; i++) {
    current.push(items[i]);
    combinations(items, size, i + 1, current, output);
    current.pop();
  }
  return output;
};

module.exports = { haversineKm, shortestLoopKm, combinations, permutations };
