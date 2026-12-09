export function parseRollNumber(input: string) {
  const rollNo = input.trim().toUpperCase();
  const match = /^(\d{2})([A-Z]+)(\d+)$/.exec(rollNo);

  return match ? { rollNo, branch: match[2] } : null;
}
