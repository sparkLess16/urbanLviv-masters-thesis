export const PRIORITY_WEIGHT = { critical: 40, high: 30, medium: 20, low: 10 };

export const SUPPORT_WEIGHT = 3;

export const computeTopScore = ({
  priorityId,
  likes = 0,
  dislikes = 0,
  comments = 0,
  supports = 0,
}) =>
  (PRIORITY_WEIGHT[priorityId] || 0) +
  likes * 2 -
  dislikes +
  comments +
  supports * SUPPORT_WEIGHT;
