export function getUserName(user) {
  if (!user) return "";
  return (
    user.name || [user.firstName, user.lastName].filter(Boolean).join(" ")
  ).trim();
}
