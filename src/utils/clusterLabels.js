export const STATUS_FILTERS = [
  { value: "open", label: "Open" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
  { value: "all", label: "All statuses" },
];

export const CLUSTER_STATUS_LABELS = {
  active: "Open",
  resolved: "Resolved",
  closed: "Closed",
};

export const REPORT_STATUS_LABELS = {
  new: "New",
  in_progress: "In progress",
  resolved: "Resolved",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

export const plainDistrictName = (name = "") =>
  name.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, "");

export const reportsLabel = (count) =>
  `${count} ${count === 1 ? "report" : "reports"}`;

export const markerSize = (count) => 30 + Math.min(count, 10) * 3;
