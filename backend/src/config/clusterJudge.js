export const getJudgeSettings = (env = process.env) => ({
  enabled: env.CLUSTER_JUDGE !== "off" && Boolean(env.GEMINI_API_KEY),
  model: env.CLUSTER_JUDGE_MODEL || "gemini-3.5-flash-lite",
  low: 0.83,
  high: 0.9,
  k: 3,
  vote: "any",
  spacingMs: 4500,
});
