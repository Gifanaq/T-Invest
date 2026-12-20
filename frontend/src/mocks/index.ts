import type { Result } from '@/types';
import fixtures from './results.json';
export const results: Result[] = fixtures;
import type { DataVersion } from '@/types';

import dataLoad from './dataLoad.json';
import dataVersions from './dataVersions.json';

// Присваивание типу DataVersion[] проверяет, что в JSON есть все нужные поля.
export const mockDataVersions: DataVersion[] = dataVersions;
export const mockDataLoad = dataLoad;
