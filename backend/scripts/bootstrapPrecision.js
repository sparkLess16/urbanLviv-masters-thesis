// 95% bootstrap confidence intervals for Precision@5 on the evaluation set.
// Queries are grouped by their ground-truth group and whole groups are
// resampled with replacement, because reports of one group are not
// independent. Differences between configurations are computed on the same
// resamples (paired), so an interval that does not contain 0 means the
// difference is unlikely to be chance. Uses stored vectors: no Gemini requests.
//
// Usage (from the backend directory):
//   npm run eval:bootstrap                       # test split, 5000 resamples
//   npm run eval:bootstrap -- --split tune --resamples 2000
import dotenv from "dotenv";
import mongoose from "mongoose";
import Report from "../src/models/Report.js";
import { findSimilarReports } from "../src/services/similarityService.js";
import { geoToLatLng } from "../src/utils/geo.js";
import { filterBySplit } from "../src/utils/evalSplit.js";

dotenv.config();

const DB_NAME = process.env.EXPERIMENT_DB_NAME || "urbanlviv_experiments";
const K = 5;
const RADIUS_M = 500;

const arg = (name, fallback) => {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? fallback : process.argv[index + 1];
};

const CONFIGS = [
  { name: "text only (vector, a=1)", strategy: "vector", alpha: 1 },
  { name: "text in 500 m (geo, a=1)", strategy: "geo", alpha: 1 },
  { name: "place only (geo, a=0)", strategy: "geo", alpha: 0 },
  { name: "hybrid a=0.7", strategy: "vector", alpha: 0.7 },
  { name: "hybrid a=0.8", strategy: "vector", alpha: 0.8 },
  { name: "hybrid a=0.9", strategy: "vector", alpha: 0.9 },
];

const PAIRS = [
  ["hybrid a=0.8", "text only (vector, a=1)"],
  ["hybrid a=0.8", "place only (geo, a=0)"],
  ["hybrid a=0.8", "text in 500 m (geo, a=1)"],
  ["hybrid a=0.8", "hybrid a=0.7"],
  ["hybrid a=0.9", "hybrid a=0.8"],
];

// Small seeded generator so the intervals are the same on every run.
const seededRandom = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// Precision@K of every query, keyed by query id.
const perQueryPrecision = async (queries, groupOf, options) => {
  const result = new Map();
  for (const query of queries) {
    const items = await findSimilarReports({
      ...options,
      radiusM: RADIUS_M,
      embedding: query.embedding,
      point: geoToLatLng(query.geo),
      excludeId: query._id,
      limit: K,
    });
    const group = groupOf.get(String(query._id));
    const relevant = items.filter(
      (item) => groupOf.get(String(item.reportId)) === group,
    ).length;
    result.set(String(query._id), relevant / K);
  }
  return result;
};

const quantile = (sorted, q) => {
  const pos = (sorted.length - 1) * q;
  const low = Math.floor(pos);
  const high = Math.ceil(pos);
  return sorted[low] + (sorted[high] - sorted[low]) * (pos - low);
};

const interval = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  return [quantile(sorted, 0.025), quantile(sorted, 0.975)];
};

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI, { dbName: DB_NAME });
  const labels = await mongoose.connection
    .collection("eval_labels")
    .find()
    .toArray();
  const groupOf = new Map(labels.map((l) => [String(l.report_id), l.group_id]));
  const split = arg("split", "test");
  const resamples = Number(arg("resamples", 5000));
  const queries = filterBySplit(
    await Report.find({ _id: { $in: [...groupOf.keys()] } }).select(
      "+embedding",
    ),
    groupOf,
    split,
  );

  const groups = new Map();
  for (const query of queries) {
    const group = groupOf.get(String(query._id));
    groups.set(group, [...(groups.get(group) ?? []), String(query._id)]);
  }
  const groupIds = [...groups.keys()];
  console.log(
    `Split ${split}: ${queries.length} queries in ${groupIds.length} groups, ${resamples} resamples\n`,
  );

  const precision = new Map();
  for (const config of CONFIGS) {
    precision.set(
      config.name,
      await perQueryPrecision(queries, groupOf, config),
    );
  }

  // One list of resampled groups, shared by all configurations (paired).
  const random = seededRandom(42);
  const samples = Array.from({ length: resamples }, () =>
    groupIds.map(() => groupIds[Math.floor(random() * groupIds.length)]),
  );
  const meanOver = (values, sample) => {
    let sum = 0;
    let count = 0;
    for (const group of sample) {
      for (const id of groups.get(group)) {
        sum += values.get(id);
        count += 1;
      }
    }
    return sum / count;
  };
  const point = (values) =>
    [...values.values()].reduce((a, b) => a + b, 0) / values.size;

  console.log(`Precision@${K}            point   95% interval`);
  for (const config of CONFIGS) {
    const values = precision.get(config.name);
    const [low, high] = interval(samples.map((s) => meanOver(values, s)));
    console.log(
      `${config.name.padEnd(26)} ${point(values).toFixed(3)}   ${low.toFixed(3)}..${high.toFixed(3)}`,
    );
  }

  console.log(
    `\nDifference (paired)                         point    95% interval`,
  );
  for (const [a, b] of PAIRS) {
    const va = precision.get(a);
    const vb = precision.get(b);
    const diffs = samples.map((s) => meanOver(va, s) - meanOver(vb, s));
    const [low, high] = interval(diffs);
    const verdict = low > 0 || high < 0 ? "significant" : "within noise";
    console.log(
      `${`${a} - ${b}`.padEnd(43)} ${(point(va) - point(vb)).toFixed(3).padStart(6)}   ${low.toFixed(3)}..${high.toFixed(3)}  ${verdict}`,
    );
  }
};

run()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
