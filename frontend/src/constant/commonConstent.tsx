export const PREDEFINED_TAGS = [
  'Bug',
  'Feature',
  'Enhancement',
  'Documentation',
  'UI',
  'UX',
  'Performance',
  'Security',
  'Testing',
  'Refactoring',
  'Backend',
  'Frontend',
  'Database',
  'API',
  'Mobile',
  'Desktop',
  'Web',
];
export const CONFIGURATION_OPTIONS = [
  'Windows 10',
  'Windows 11',
  'macOS Monterey',
  'macOS Big Sur',
  'Ubuntu 20.04',
  'Ubuntu 22.04',
  'iOS 15',
  'iOS 16',
  'Android 11',
  'Android 12',
  'Chrome',
  'Firefox',
  'Safari',
  'Edge',
  'Opera',
];

export const OPERATING_SYSTEM_OPTIONS = [
  'Windows 10',
  'Windows 11',
  'macOS Monterey',
  'macOS Big Sur',
  'macOS Ventura',
  'macOS Sonoma',
  'Ubuntu 20.04',
  'Ubuntu 22.04',
  'iOS 15',
  'iOS 16',
  'iOS 17',
  'Android 11',
  'Android 12',
  'Android 13',
  'Android 14',
];

export const BROWSER_OPTIONS = [
  'Chrome',
  'Firefox',
  'Safari',
  'Edge',
  'Opera',
  'Brave',
  'Chromium',
];

export const BUILD_VERSION_OPTIONS = [
  'Release 0.1',
  'Release 0.2',
  'Release 1.0',
  'Release 1.1',
  'Release 1.2',
  'Release 2.0',
  'Release 2.1',
  'Milestone 1',
  'Milestone 2',
  'Build 1.0',
  'Build 1.1',
  'Build 2.0',
];

export const TESTRUNSTATE = ['active', 'new', 'closed', 'completed'];

// src/constant/commonConstent.tsx
export const BUG_TRACKING_TOOLS = ['Jira'];

export const TEMP_ASSIGN = ['Roshan Kr Routh', 'Shashi M'];

export const getTagColor = (index: number) => {
  const colorPairs = [
    { bg: 'bg-blue-100', text: 'text-blue-700' },
    { bg: 'bg-green-100', text: 'text-green-700' },
    { bg: 'bg-purple-100', text: 'text-purple-700' },
    { bg: 'bg-pink-100', text: 'text-pink-700' },
    { bg: 'bg-yellow-100', text: 'text-yellow-700' },
    { bg: 'bg-red-100', text: 'text-red-700' },
    { bg: 'bg-indigo-100', text: 'text-indigo-700' },
    { bg: 'bg-teal-100', text: 'text-teal-700' },
    { bg: 'bg-orange-100', text: 'text-orange-700' },
    { bg: 'bg-cyan-100', text: 'text-cyan-700' },
  ];

  const colorIndex = index % colorPairs.length;
  return colorPairs[colorIndex];
};

export const TEST_STATUS = [
  'passed',
  'failed',
  'blocked',
  'retest',
  'skipped',
  'untested',
  'inProgress',
  'ToDo',
];
export const TYPE_RUN = ['sanity', 'regression'];

// Test Case Types Mapping
export const TEST_CASE_TYPES_MAP = {
  SMOKE: 'Smoke',
  SANITY: 'Sanity',
  REGRESSION: 'Regression',
  INTEGRATION: 'Integration',
  SYSTEM: 'System',
  SECURITY: 'Security',
  USABILITY: 'Usability',
  COMPATIBILITY: 'Compatibility',
  ACCESSIBILITY: 'Accessibility',
  DATABASE: 'Database',
  FUNCTIONAL: 'Functional',
} as const;

// Helper function to get display value from backend value
export const getTestCaseTypeDisplayValue = (backendValue: string): string => {
  return (
    TEST_CASE_TYPES_MAP[backendValue as keyof typeof TEST_CASE_TYPES_MAP] ||
    backendValue
  );
};

// Test Case Types Array (for dropdowns)
export const TEST_CASE_TYPES = Object.keys(TEST_CASE_TYPES_MAP) as Array<
  keyof typeof TEST_CASE_TYPES_MAP
>;

// Test Case Types with Display Values (for dropdowns with labels)
export const TEST_CASE_TYPES_OPTIONS = Object.entries(TEST_CASE_TYPES_MAP).map(
  ([value, label]) => ({
    value,
    label,
  })
);
