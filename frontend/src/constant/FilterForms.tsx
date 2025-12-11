import { TEST_TYPES } from './testTypes';

export interface Option {
  label: string;
  value: string;
}

export const timeRanges: Option[] = [
  { value: '24h', label: 'Last 24 hours' },
  { value: '1w', label: 'Last week' },
  { value: '1m', label: 'Last month' },
  { value: '3m', label: 'Last 3 months' },
  { value: '6m', label: 'Last 6 months' },
  { value: '1y', label: 'Last 1 Year' },
  // { value: 'custom', label: 'Custom Date Range' },
];

export const priorityOptions = ['low', 'medium', 'high'];

export const typeOfTestCase = [...TEST_TYPES];
