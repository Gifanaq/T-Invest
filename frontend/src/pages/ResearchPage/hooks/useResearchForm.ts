import { useEffect, useMemo, useRef, useState, type SubmitEvent } from 'react';
import { generatePath, useLocation, useNavigate } from 'react-router';

import {
  createDefaultResearchValues,
  RESEARCH_LIMITS,
  RESEARCH_PERIOD_MAX,
  RESEARCH_PERIOD_MIN,
} from '@/config/research';
import { ROUTES } from '@/config/routes';
import { createRun } from '@/services/api';
import { ApiError } from '@/services/api/errors';
import { useDatasetStore } from '@/stores';
import type { ResearchFormErrors, ResearchFormValues, SimulationPassportResponse } from '@/types';
import { toDataVersion } from '@/utils/mappers';

import { buildPassportFields } from '../utils/buildPassportFields';
import { fitDateRange, mapIssues } from '../utils/formHelpers';
import { fromPassport } from '../utils/fromPassport';
import { toRunRequest } from '../utils/toRunRequest';
import { validateResearchForm } from '../utils/validation';

export function useResearchForm() {
  const navigate = useNavigate();
  const { state } = useLocation() as {
    state: { passport: SimulationPassportResponse; originalId: string } | null;
  };
  const passport = state?.passport;
  const {
    datasets,
    selectedId,
    securities,
    status,
    error,
    securitiesStatus,
    securitiesError,
    selectDataset,
    loadDatasets,
    loadSecurities,
  } = useDatasetStore();
  const versions = useMemo(
    () =>
      datasets
        .filter((dataset) => dataset.status === 'ready')
        .map((dataset) => toDataVersion(dataset, selectedId)),
    [datasets, selectedId],
  );
  const selectedVersion = versions.find((version) => version.id === selectedId);
  const timeframe = selectedVersion?.timeframe;
  const availableTickers = useMemo(
    () =>
      securities
        .filter((security) => security.is_tradable && security.ticker !== 'IMOEX')
        .map((security) => security.ticker),
    [securities],
  );
  const [draft, setValues] = useState<ResearchFormValues>(() => {
    if (passport) return fromPassport(passport);
    const defaults = createDefaultResearchValues(selectedVersion?.id ?? '');
    return selectedVersion
      ? {
          ...defaults,
          ...fitDateRange(defaults, selectedVersion.periodFrom, selectedVersion.periodTo),
        }
      : defaults;
  });
  const [instrumentsEdited, setInstrumentsEdited] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const pending = useRef(false);
  const [serverErrors, setServerErrors] = useState<ResearchFormErrors>({});
  const [failure, setFailure] = useState<string>();
  const clearFailure = () => {
    setServerErrors({});
    setFailure(undefined);
  };
  const selectedName = selectedVersion?.name;
  const periodMin = selectedVersion?.periodFrom ?? RESEARCH_PERIOD_MIN;
  const periodMax = selectedVersion?.periodTo ?? RESEARCH_PERIOD_MAX;
  const missingSource =
    !!passport &&
    status === 'ready' &&
    !versions.some((version) => version.id === passport.dataset_id);
  useEffect(() => {
    if (passport && status === 'ready' && !missingSource) selectDataset(passport.dataset_id);
  }, [passport, status, missingSource, selectDataset]);

  const ready =
    (!passport || passport.dataset_id === selectedId) &&
    !missingSource &&
    status === 'ready' &&
    !!selectedVersion &&
    securitiesStatus === 'ready' &&
    availableTickers.length > 0;
  const instruments =
    passport || instrumentsEdited
      ? draft.instruments
      : availableTickers.slice(0, RESEARCH_LIMITS.maxInstruments).join(', ');
  const values = useMemo(
    () => ({ ...draft, instruments, dataVersionId: selectedId ?? '' }),
    [draft, instruments, selectedId],
  );

  if (!passport && selectedVersion && draft.dataVersionId !== selectedVersion.id) {
    setInstrumentsEdited(false);
    const next = draft.dataVersionId
      ? { ...draft, dateFrom: periodMin, dateTo: periodMax }
      : draft;
    setValues({
      ...next,
      ...fitDateRange(next, periodMin, periodMax),
      dataVersionId: selectedVersion.id,
    });
  }

  const localErrors = useMemo(
    () => (submitted ? validateResearchForm(values, versions, availableTickers, timeframe) : {}),
    [submitted, values, versions, availableTickers, timeframe],
  );
  const errors = { ...serverErrors, ...localErrors };
  const errorCount = Object.keys(errors).length;

  const passportFields = useMemo(
    () => buildPassportFields(values, selectedName, timeframe),
    [values, selectedName, timeframe],
  );

  const updateField = <K extends keyof ResearchFormValues>(
    field: K,
    value: ResearchFormValues[K],
  ) => {
    clearFailure();
    if (field === 'instruments') setInstrumentsEdited(true);
    setValues((previous) => ({ ...previous, [field]: value }));
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending.current) return;
    setSubmitted(true);

    if (!ready) return;
    const validationErrors = validateResearchForm(values, versions, availableTickers, timeframe);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    pending.current = true;
    setSending(true);
    clearFailure();
    try {
      const run = await createRun(toRunRequest(values));
      navigate(generatePath(ROUTES.researchStatus, { id: run.id }), {
        state: passport ? { originalId: state?.originalId } : null,
      });
    } catch (error) {
      if (error instanceof ApiError) {
        setServerErrors(mapIssues(error, values));
      }
      setFailure(error instanceof Error ? error.message : 'Не удалось запустить исследование');
    } finally {
      pending.current = false;
      setSending(false);
    }
  };

  const changeDataset = (id: string) => {
    clearFailure();
    selectDataset(id);
  };
  const formError =
    failure ?? (errorCount > 0 ? `Проверьте заполнение полей (${errorCount})` : undefined);

  return {
    handleSubmit,
    sending,
    timeframe,
    passportFields,
    formError,
    fields: { values, errors, updateField },
    dataset: {
      status,
      error,
      loadDatasets,
      versions,
      selectedVersion,
      securitiesStatus,
      availableTickers,
      securitiesError,
      loadSecurities,
      changeDataset,
      periodMin,
      periodMax,
      passport,
      missingSource,
      ready,
    },
  };
}
