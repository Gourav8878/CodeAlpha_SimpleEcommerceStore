export function sanitizeString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export function isValidPhone(phone: string): boolean {
  return /^[+\d\s().-]{7,20}$/.test(phone);
}

export function isPositiveInt(value: number): boolean {
  return Number.isInteger(value) && value > 0;
}
