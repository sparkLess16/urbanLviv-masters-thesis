import mongoose from "mongoose";
import Report from "../models/Report.js";
import {
  atlasScoreToCosine,
  combineScores,
  distanceMeters,
  dotProduct,
  spatialScore,
} from "../utils/geoMath.js";
import { geoToLatLng } from "../utils/geo.js";

export const VECTOR_INDEX_NAME = "reports_embedding_index";

export const DEFAULTS = { alpha: 0.8, radiusM: 500, limit: 5 };

const DEFAULT_EXCLUDED_STATUSES = ["cancelled"];
const EARTH_RADIUS_M = 6378100;

const GEO_CANDIDATES = 200;
const VECTOR_CANDIDATES = 100;
const VECTOR_NUM_CANDIDATES = 200;

const PUBLIC_FIELDS = {
  title: 1,
  type_id: 1,
  district_id: 1,
  status_id: 1,
  geo: 1,
};

const round = (value, digits = 4) => Number(value.toFixed(digits));

export const rankCandidates = (
  candidates,
  { point = null, alpha, radiusM, limit, minScore = 0, minSemantic = 0 },
) => {
  const effectiveAlpha = point ? alpha : 1;

  return candidates
    .map((candidate) => {
      const location = geoToLatLng(candidate.geo);
      const distance =
        point && location ? distanceMeters(point, location) : null;
      const spatial = spatialScore(distance, radiusM);
      const score = combineScores(candidate.semantic, spatial, effectiveAlpha);

      return {
        reportId: candidate._id,
        title: candidate.title,
        type_id: candidate.type_id,
        district_id: candidate.district_id,
        status_id: candidate.status_id,
        distance_m: distance === null ? null : Math.round(distance),
        score: round(score),
        semantic_score: round(candidate.semantic),
        spatial_score: round(spatial),
      };
    })
    .filter(
      (item) => item.score >= minScore && item.semantic_score >= minSemantic,
    )
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
};

const toObjectId = (id) => (id ? new mongoose.Types.ObjectId(id) : null);

export const findGeoFirst = async ({
  embedding,
  point,
  excludeId,
  excludeUserId,
  excludeStatuses = DEFAULT_EXCLUDED_STATUSES,
  alpha = DEFAULTS.alpha,
  radiusM = DEFAULTS.radiusM,
  limit = DEFAULTS.limit,
  minScore = 0,
  minSemantic = 0,
}) => {
  if (!point) throw new Error("geo-first search needs a query point");

  const query = {
    status_id: { $nin: excludeStatuses },
    embedding: { $exists: true },
  };
  if (excludeId) query._id = { $ne: toObjectId(excludeId) };
  if (excludeUserId) query.created_by = { $ne: toObjectId(excludeUserId) };

  const nearby = await Report.aggregate([
    {
      $geoNear: {
        near: { type: "Point", coordinates: [point.lng, point.lat] },
        distanceField: "distance_m",
        maxDistance: radiusM,
        spherical: true,
        key: "geo",
        query,
      },
    },
    { $limit: GEO_CANDIDATES },
    { $project: { ...PUBLIC_FIELDS, embedding: 1 } },
  ]);

  const candidates = nearby.map((report) => ({
    ...report,
    semantic: Math.min(1, Math.max(0, dotProduct(embedding, report.embedding))),
  }));

  return rankCandidates(candidates, {
    point,
    alpha,
    radiusM,
    limit,
    minScore,
    minSemantic,
  });
};

export const hasNearbyReports = async ({
  point,
  radiusM = DEFAULTS.radiusM,
  excludeUserId,
  excludeStatuses = DEFAULT_EXCLUDED_STATUSES,
}) => {
  const query = {
    geo: {
      $geoWithin: {
        $centerSphere: [[point.lng, point.lat], radiusM / EARTH_RADIUS_M],
      },
    },
    status_id: { $nin: excludeStatuses },
    embedding: { $exists: true },
  };
  if (excludeUserId) query.created_by = { $ne: toObjectId(excludeUserId) };
  return Boolean(await Report.exists(query));
};

export const findVectorFirst = async ({
  embedding,
  point = null,
  excludeId,
  alpha = DEFAULTS.alpha,
  radiusM = DEFAULTS.radiusM,
  limit = DEFAULTS.limit,
  minScore = 0,
  minSemantic = 0,
}) => {
  const found = await Report.aggregate([
    {
      $vectorSearch: {
        index: VECTOR_INDEX_NAME,
        path: "embedding",
        queryVector: embedding,
        numCandidates: VECTOR_NUM_CANDIDATES,
        limit: VECTOR_CANDIDATES,
        filter: { status_id: { $ne: "cancelled" } },
      },
    },
    {
      $project: {
        ...PUBLIC_FIELDS,
        atlas_score: { $meta: "vectorSearchScore" },
      },
    },
  ]);

  const candidates = found
    .filter((report) => !excludeId || String(report._id) !== String(excludeId))
    .map((report) => ({
      ...report,
      semantic: atlasScoreToCosine(report.atlas_score),
    }));

  return rankCandidates(candidates, {
    point,
    alpha,
    radiusM,
    limit,
    minScore,
    minSemantic,
  });
};

export const STRATEGIES = {
  geo: findGeoFirst,
  vector: findVectorFirst,
};

export const findSimilarReports = ({ strategy = "vector", ...params }) => {
  const find = STRATEGIES[strategy];
  if (!find) throw new Error(`Unknown strategy: ${strategy}`);
  return find(params);
};
