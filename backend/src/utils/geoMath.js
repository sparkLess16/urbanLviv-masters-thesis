export const distanceMeters = (a, b) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const earthRadius = 6371000;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * earthRadius * Math.asin(Math.sqrt(h));
};

export const spatialScore = (distance, radiusM) => {
  if (distance === null || distance === undefined) return 0;
  return Math.max(0, 1 - distance / radiusM);
};

export const atlasScoreToCosine = (atlasScore) =>
  Math.min(1, Math.max(0, 2 * atlasScore - 1));

export const dotProduct = (a, b) => {
  let sum = 0;
  for (let i = 0; i < a.length; i += 1) sum += a[i] * b[i];
  return sum;
};

export const combineScores = (semantic, spatial, alpha) =>
  alpha * semantic + (1 - alpha) * spatial;
