import { makeRunDetail } from '../../../tests/apiFixtures';
import { compareRuns } from './compareRuns';

it('confirms equivalent report data regardless of object key order or decimal scale', () => {
  const original = makeRunDetail();
  if (!original.report_data) throw new Error('Missing fixture');
  const repeat = makeRunDetail({
    id: 'different-id',
    created_at: '2026-12-01T10:00:00Z',
    report_data: {
      ...original.report_data,
      equity_curve: original.report_data.equity_curve.map((point) => ({
        ...point,
        equity: `${Number(point.equity).toFixed(2)}`,
      })),
    },
  });
  expect(compareRuns(original, repeat)).toBe('Повторный запуск полностью совпадает с исходным.');
});

it('reports data and configuration mismatches', () => {
  const original = makeRunDetail();
  expect(compareRuns(original, makeRunDetail({ dataset_version: 'other' }))).toMatch(
    /других данных/,
  );
  expect(
    compareRuns(
      original,
      makeRunDetail({ passport_config: { ...original.passport_config, seed: 8 } }),
    ),
  ).toMatch(/Параметры/);
  expect(compareRuns(original, makeRunDetail({ final_equity: '900000' }))).toMatch(/Метрики/);
});

it('does not claim equality when either report is missing', () => {
  const original = makeRunDetail();
  expect(compareRuns(original, makeRunDetail({ report_data: null }))).toMatch(
    /Недостаточно данных/,
  );
});
