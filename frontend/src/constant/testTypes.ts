// Define test types as a readonly array
export const TEST_TYPES = [
  'SMOKE',
  'SANITY',
  'REGRESSION',
  'INTEGRATION',
  'SYSTEM',
  'SECURITY',
  'USABILITY',
  'COMPATIBILITY',
  'ACCESSIBILITY',
  'DATABASE',
  'FUNCTIONAL',
] as const;

// Export as a mutable array for cases where a mutable array is needed
export const MUTABLE_TEST_TYPES = [...TEST_TYPES];

// Export as a type
export type TestType = (typeof TEST_TYPES)[number];
