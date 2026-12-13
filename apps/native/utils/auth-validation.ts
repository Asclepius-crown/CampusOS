export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const ROLL_NO_REGEX = /^\d{2}[A-Z]+\d+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

export function normalizeRollNo(rollNo: string): string {
  return rollNo.trim().toUpperCase();
}

export function isValidRollNo(rollNo: string): boolean {
  return ROLL_NO_REGEX.test(normalizeRollNo(rollNo));
}
