import {
  combineScores,
  distanceMeters,
  dotProduct,
  spatialScore,
} from "./geoMath.js";

export const CLUSTER_DEFAULTS = {
  alpha: 0.7,
  radiusM: 500,
  tau: 0.8,
  minSemantic: 0.83,
};

const ACTIVE_STATUSES = ["new", "in_progress"];

const normalize = (vector) => {
  const norm = Math.sqrt(dotProduct(vector, vector));
  return norm === 0 ? vector : vector.map((value) => value / norm);
};

export const computeCentroid = (members) => {
  const located = members.filter((member) => member.point);
  const embedded = members.filter((member) => member.embedding);

  const point = located.length
    ? {
        lat: located.reduce((sum, m) => sum + m.point.lat, 0) / located.length,
        lng: located.reduce((sum, m) => sum + m.point.lng, 0) / located.length,
      }
    : null;

  let embedding = null;
  if (embedded.length) {
    const sum = new Array(embedded[0].embedding.length).fill(0);
    for (const member of embedded) {
      member.embedding.forEach((value, i) => {
        sum[i] += value;
      });
    }
    embedding = normalize(sum);
  }

  return { point, embedding };
};

export const scoreAgainstCluster = (
  report,
  cluster,
  { alpha, radiusM } = CLUSTER_DEFAULTS,
) => {
  const semantic = Math.min(
    1,
    Math.max(0, dotProduct(report.embedding, cluster.embedding)),
  );
  const distance = distanceMeters(report.point, cluster.point);
  return combineScores(semantic, spatialScore(distance, radiusM), alpha);
};

export const closestCosine = (member, cluster) =>
  cluster.members.reduce(
    (best, other) =>
      other.embedding
        ? Math.max(best, dotProduct(member.embedding, other.embedding))
        : best,
    0,
  );

export const fitsRadius = (members, centroidPoint, radiusM) =>
  members.every(
    (member) =>
      member.point && distanceMeters(member.point, centroidPoint) <= radiusM,
  );

export const pickCluster = (member, clusters, params = CLUSTER_DEFAULTS) => {
  const { alpha, radiusM, tau, judge, minSemantic } = {
    ...CLUSTER_DEFAULTS,
    ...params,
  };

  const ranked = clusters
    .filter((cluster) => distanceMeters(member.point, cluster.point) <= radiusM)
    .filter(
      (cluster) =>
        minSemantic === undefined ||
        closestCosine(member, cluster) >= minSemantic,
    )
    .map((cluster) => ({
      cluster,
      score: scoreAgainstCluster(member, cluster, { alpha, radiusM }),
      verdict: judge ? (judge(member, cluster) ?? null) : null,
    }))
    .filter((item) =>
      item.verdict === null ? item.score >= tau : item.verdict,
    )
    .sort((a, b) => b.score - a.score);

  for (const { cluster } of ranked) {
    const members = [...cluster.members, member];
    const centroid = computeCentroid(members);
    if (fitsRadius(members, centroid.point, radiusM)) {
      return { cluster, members, centroid };
    }
  }
  return null;
};

export const deriveClusterStatus = (statuses) => {
  if (statuses.some((status) => ACTIVE_STATUSES.includes(status))) {
    return "active";
  }
  return statuses.includes("resolved") ? "resolved" : "closed";
};

export const pickRepresentative = (members, centroidEmbedding) => {
  if (!members.length) return null;
  if (!centroidEmbedding) return members[0].id;

  let best = null;
  let bestScore = -Infinity;
  for (const member of members) {
    if (!member.embedding) continue;
    const score = dotProduct(member.embedding, centroidEmbedding);
    if (score > bestScore) {
      best = member;
      bestScore = score;
    }
  }
  return (best ?? members[0]).id;
};

export const dominantValue = (values) => {
  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  let best = null;
  for (const [value, count] of counts) {
    if (best === null || count > counts.get(best)) best = value;
  }
  return best;
};

export const judgePairsFor = (member, cluster, { low, high, k }) => {
  const nearest = cluster.members
    .filter((other) => other.embedding)
    .map((other) => ({
      other,
      cosine: dotProduct(member.embedding, other.embedding),
    }))
    .sort((x, y) => y.cosine - x.cosine);

  if (!nearest.length) return [];
  if (nearest[0].cosine < low || nearest[0].cosine >= high) return [];
  return nearest
    .slice(0, k)
    .filter((item) => item.cosine >= low && item.cosine < high)
    .map((item) => item.other);
};

export const combineVerdicts = (verdicts, vote) => {
  if (!verdicts.length) return null;
  const yes = verdicts.filter(Boolean).length;
  return vote === "any" ? yes > 0 : yes * 2 > verdicts.length;
};
