// Does the report category (type) help similar-report search? Compares
// Precision@5 of the content+place method with variants that use the category:
//   - place + category: same type within the radius, nearest first
//     (how FixMyStreet Pro suggests duplicates);
//   - content + category: same type anywhere in the city, by text similarity;
//   - content + place + category: the combined score among same-type reports.
// Every variant is computed the same way (exact search over the stored
// vectors in memory), so the numbers are comparable with each other.
// No Gemini requests.
//
// The labelled set always has the correct type, so category variants also run
// with simulated mistakes: with probability p the query gets a random other
// type, as when a resident picks the wrong category in the form.
//
// Usage (from the backend directory):
//   npm run eval:category                          # test split, 5000 resamples
//   npm run eval:category -- --split tune --noise 0.1,0.2
import dotenv from "dotenv";
import mongoose from "mongoose";
import Report from "../src/models/Report.js";
import {
  combineScores,
  distanceMeters,
  dotProduct,
  spatialScore,
} from "../src/utils/geoMath.js";
import { geoToLatLng } from "../src/utils/geo.js";
import { filterBySplit } from "../src/utils/evalSplit.js";

dotenv.config();

const DB_NAME = process.env.EXPERIMENT_DB_NAME || "urbanlviv_experiments";
const K = 5;
const RADIUS_M = 500;
const ALPHA = 0.8;

const arg = (name, fallback) => {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? fallback : process.argv[index + 1];
};

// Small seeded generator so results are the same on every run.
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

// Scores every candidate for one query and returns the ids of the top K.
// mode: "text" | "place" | "hybrid"; withinRadius limits to the radius;
// type limits to one category (null = any).
const topK = (query, pool, { mode, withinRadius, type }) => {
  const scored = [];
  for (const c of pool) {
    if (c.id === query.id) continue;
    if (type !== null && c.type !== type) continue;
    const distance =
      query.point && c.point ? distanceMeters(query.point, c.point) : null;
    if (withinRadius && (distance === null || distance > RADIUS_M)) continue;
    const semantic = Math.min(1, Math.max(0, dotProduct(query.vec, c.vec)));
    const spatial = spatialScore(distance, RADIUS_M);
    const score =
      mode === "text"
        ? semantic
        : mode === "place"
          ? spatial
          : combineScores(semantic, spatial, ALPHA);
    scored.push({ id: c.id, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, K).map((s) => s.id);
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
  const noiseLevels = String(arg("noise", "0.1,0.2"))
    .split(",")
    .map(Number)
    .filter((p) => p > 0);

  const all = await Report.find({
    embedding: { $exists: true },
    status_id: { $ne: "cancelled" },
  })
    .select("+embedding type_id geo status_id")
    .lean();
  const pool = all.map((r) => ({
    id: String(r._id),
    type: String(r.type_id),
    point: geoToLatLng(r.geo),
    vec: r.embedding,
  }));
  const types = [...new Set(pool.map((c) => c.type))];
  const byId = new Map(pool.map((c) => [c.id, c]));
  const queries = filterBySplit(
    all.filter((r) => groupOf.has(String(r._id))),
    groupOf,
    split,
  ).map((r) => byId.get(String(r._id)));

  const groups = new Map();
  for (const q of queries) {
    const g = groupOf.get(q.id);
    groups.set(g, [...(groups.get(g) ?? []), q.id]);
  }
  const groupIds = [...groups.keys()];
  console.log(
    `Split ${split}: ${queries.length} queries in ${groupIds.length} groups; pool ${pool.length} reports, ${types.length} types; radius ${RADIUS_M} m, alpha ${ALPHA}\n`,
  );

  // Type the query is searched with: correct, or with probability p a random
  // other type (seeded per noise level, same draw for every variant).
  const queryTypes = (p) => {
    const random = seededRandom(Math.round(p * 1000) + 7);
    return new Map(
      queries.map((q) => {
        if (random() >= p) return [q.id, q.type];
        const others = types.filter((t) => t !== q.type);
        return [q.id, others[Math.floor(random() * others.length)]];
      }),
    );
  };

  const precisionOf = (variant, typeOf) => {
    const result = new Map();
    for (const q of queries) {
      const ids = topK(q, pool, {
        ...variant,
        type: variant.useType ? typeOf.get(q.id) : null,
      });
      const g = groupOf.get(q.id);
      result.set(q.id, ids.filter((id) => groupOf.get(id) === g).length / K);
    }
    return result;
  };

  const BASE = [
    { name: "text only (city)", mode: "text", withinRadius: false },
    { name: "place only (500 m)", mode: "place", withinRadius: true },
    { name: "text + place (a=0.8)", mode: "hybrid", withinRadius: false },
  ];
  const WITH_TYPE = [
    {
      name: "place + category",
      mode: "place",
      withinRadius: true,
      useType: true,
    },
    {
      name: "text + category",
      mode: "text",
      withinRadius: false,
      useType: true,
    },
    {
      name: "text + place + category",
      mode: "hybrid",
      withinRadius: false,
      useType: true,
    },
  ];

  const exact = queryTypes(0);
  const precision = new Map();
  for (const v of [...BASE, ...WITH_TYPE]) {
    precision.set(v.name, precisionOf(v, exact));
  }
  for (const p of noiseLevels) {
    const noisy = queryTypes(p);
    for (const v of WITH_TYPE) {
      precision.set(`${v.name}, ${p * 100}% wrong`, precisionOf(v, noisy));
    }
  }

  const random = seededRandom(42);
  const samples = Array.from({ length: resamples }, () =>
    groupIds.map(() => groupIds[Math.floor(random() * groupIds.length)]),
  );
  const meanOver = (values, sample) => {
    let sum = 0;
    let count = 0;
    for (const g of sample) {
      for (const id of groups.get(g)) {
        sum += values.get(id);
        count += 1;
      }
    }
    return sum / count;
  };
  const pointEstimate = (values) =>
    [...values.values()].reduce((a, b) => a + b, 0) / values.size;
  const interval = (values) => {
    const sorted = [...values].sort((a, b) => a - b);
    const q = (x) => {
      const pos = (sorted.length - 1) * x;
      const lo = Math.floor(pos);
      const hi = Math.ceil(pos);
      return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
    };
    return [q(0.025), q(0.975)];
  };

  console.log(`Precision@${K}                              point   95% interval`);
  for (const [name, values] of precision) {
    const [lo, hi] = interval(samples.map((s) => meanOver(values, s)));
    console.log(
      `${name.padEnd(40)} ${pointEstimate(values).toFixed(3)}   ${lo.toFixed(3)}..${hi.toFixed(3)}`,
    );
  }

  const ref = "text + place (a=0.8)";
  console.log(`\nDifference vs "${ref}" (paired)            point    95% interval`);
  for (const [name, values] of precision) {
    if (name === ref) continue;
    const base = precision.get(ref);
    const diffs = samples.map((s) => meanOver(base, s) - meanOver(values, s));
    const [lo, hi] = interval(diffs);
    const verdict = lo > 0 || hi < 0 ? "significant" : "within noise";
    console.log(
      `${name.padEnd(40)} ${(pointEstimate(base) - pointEstimate(values)).toFixed(3).padStart(6)}   ${lo.toFixed(3)}..${hi.toFixed(3)}  ${verdict}`,
    );
  }
};

run()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
