import { chartScale } from './chartScale';

it('keeps the nearest round bounds when the curve has room', () => {
  const { scale, labels } = chartScale(725000, 1130000, '₽');
  expect(scale(700000)).toBeCloseTo(300);
  expect(scale(1200000)).toBeCloseTo(0);
  expect(labels).toHaveLength(6);
});

it('adds a tick only at the crowded edge', () => {
  const { scale } = chartScale(705000, 1130000, '₽');
  expect(scale(600000)).toBeCloseTo(300);
  expect(scale(1200000)).toBeCloseTo(0);
});

it('leaves room on both sides of a flat percentage curve', () => {
  expect(chartScale(0, 0, '%').scale(0)).toBeCloseTo(150);
});
