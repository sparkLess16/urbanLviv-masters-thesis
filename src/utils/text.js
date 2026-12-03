export const stripLeadingEmoji = (text = "") =>
  text.replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, "");
