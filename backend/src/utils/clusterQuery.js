import { DISTRICT_IDS } from "./districts.js";

const STATUS_FILTERS = {
  open: "active",
  resolved: "resolved",
  closed: "closed",
};

export const parseClusterQuery = ({ district_id, status = "open" } = {}) => {
  const filter = {};

  if (district_id && district_id !== "all") {
    if (!DISTRICT_IDS.includes(district_id)) {
      return { error: "Unknown district_id" };
    }
    filter.district_id = district_id;
  }

  if (status !== "all") {
    if (!(status in STATUS_FILTERS)) {
      return { error: "status must be open, resolved, closed or all" };
    }
    filter.status = STATUS_FILTERS[status];
  }

  return { filter };
};
