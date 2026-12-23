import { describe, expect, it } from 'vitest';

import { DAY, HOUR } from './chart';
import { displayInterval, sampleSeries } from './sampleSeries';

it('restores minute detail as the visible time range shrinks', () => {
  const minute = HOUR / 60;
  expect([31 * DAY, 7 * DAY, DAY, 6 * HOUR].map((span) => displayInterval(span, minute))).toEqual([
    60 * minute,
    15 * minute,
    5 * minute,
    0,
  ]);
});

type Point = { time: number; value: number | null; id: string };

const time = (point: Point) => point.time;
const value = (point: Point) => point.value;
const ids = (points: Point[]) => points.map((point) => point.id);

describe('sampleSeries', () => {
  it('keeps the first point and the last point in each interval by default', () => {
    const points: Point[] = [
      { time: 1, value: 5, id: 'first' },
      { time: 2, value: 1, id: 'min' },
      { time: 3, value: 8, id: 'max' },
      { time: 4, value: 4, id: 'middle' },
      { time: 5, value: 6, id: 'last' },
    ];

    expect(ids(sampleSeries(points, 10, time, value))).toEqual(['first', 'last']);
  });

  it('starts a new interval at the exact time boundary', () => {
    const points: Point[] = [
      { time: 1, value: 2, id: 'a' },
      { time: 2, value: 4, id: 'b' },
      { time: 10, value: 3, id: 'boundary' },
      { time: 11, value: 5, id: 'next' },
    ];

    expect(ids(sampleSeries(points, 10, time, value))).toEqual(['a', 'b', 'next']);
  });

  it('supports selecting the point with the greatest absolute value', () => {
    const points: Point[] = [
      { time: 1, value: 5, id: 'first' },
      { time: 2, value: -9, id: 'peak' },
      { time: 3, value: 8, id: 'last' },
    ];

    expect(ids(sampleSeries(points, 10, time, value, 'peak'))).toEqual(['first', 'peak']);
  });

  it('supports aggregating each interval with its last point and mean value', () => {
    const points: Point[] = [
      { time: 1, value: 2, id: 'first' },
      { time: 2, value: 4, id: 'middle' },
      { time: 3, value: 6, id: 'last' },
    ];

    expect(
      sampleSeries(points, 10, time, value, (last, mean) => ({ ...last, value: mean })),
    ).toEqual([points[0], { ...points[2], value: 4 }]);
    expect(points[2]?.value).toBe(6);
  });

  it('keeps null-valued points as breaks and samples the surrounding groups', () => {
    const points: Point[] = [
      { time: 1, value: 2, id: 'before' },
      { time: 2, value: 1, id: 'before-min' },
      { time: 3, value: null, id: 'break' },
      { time: 4, value: 8, id: 'after' },
      { time: 5, value: 9, id: 'after-max' },
    ];

    expect(ids(sampleSeries(points, 10, time, value))).toEqual([
      'before',
      'before-min',
      'break',
      'after-max',
    ]);
  });

  it('returns all points unchanged when interval is zero', () => {
    const points: Point[] = [
      { time: 3, value: 2, id: 'a' },
      { time: 1, value: null, id: 'b' },
      { time: 2, value: 5, id: 'c' },
    ];

    expect(sampleSeries(points, 0, time, value)).toBe(points);
  });
});
