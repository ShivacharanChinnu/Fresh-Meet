export const PINCODE_REGEX = /^[1-9]\d{5}$/;

export function isValidPincode(value: string): boolean {
  return PINCODE_REGEX.test(value);
}
