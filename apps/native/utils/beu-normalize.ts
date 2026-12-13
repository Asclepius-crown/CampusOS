export function normalizeBeuCode(code: string): string {
  return code.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function normalizeBeuTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
