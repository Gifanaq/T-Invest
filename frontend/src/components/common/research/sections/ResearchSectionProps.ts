import type { ResearchFormErrors, ResearchFormValues } from '@/types';

export interface ResearchSectionProps {
  values: ResearchFormValues;
  errors: ResearchFormErrors;
  updateField: <K extends keyof ResearchFormValues>(field: K, value: ResearchFormValues[K]) => void;
}
