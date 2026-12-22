import type { Result } from '@/types';
import fixtures from './results.json';
export const results: Result[] = fixtures;
import type { DataVersion, ResearchRunState } from '@/types';

import dataLoad from './dataLoad.json';
import dataVersions from './dataVersions.json';
import researchRuns from './researchRuns.json';

// Присваивание типу DataVersion[] проверяет, что в JSON есть все нужные поля.
export const mockDataVersions: DataVersion[] = dataVersions;
export const mockDataLoad = dataLoad;
export const mockResearchRuns: ResearchRunState[] = researchRuns as ResearchRunState[];
