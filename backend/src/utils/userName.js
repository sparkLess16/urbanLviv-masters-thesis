export function mergeName({ firstName, lastName } = {}) {
  return [firstName, lastName]
    .map((part) => (part || "").trim())
    .filter(Boolean)
    .join(" ");
}
