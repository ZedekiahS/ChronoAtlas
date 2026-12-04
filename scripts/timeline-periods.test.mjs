import assert from 'node:assert/strict';
import test from 'node:test';
import {
  chinaMapTimelinePeriods as periods,
  stepTimelineYear,
  timelinePeriodForYear,
  timelineRange,
  timelineTickOffset,
} from '../src/reader/timelinePeriods.ts';

test('China map periods cover one continuous 184–317 timeline and share 280', () => {
  assert.deepEqual(timelineRange(periods), [184, 317]);
  for (let index = 1; index < periods.length; index += 1) {
    assert.equal(periods[index].startYear, periods[index - 1].endYear);
  }
});

test('the active period follows the year but keeps the reader on the shared year', () => {
  assert.equal(timelinePeriodForYear(periods, 233).id, 'late-han-three-kingdoms');
  assert.equal(timelinePeriodForYear(periods, 300).id, 'western-jin');
  assert.equal(timelinePeriodForYear(periods, 280, 'late-han-three-kingdoms').id, 'late-han-three-kingdoms');
  assert.equal(timelinePeriodForYear(periods, 280, 'western-jin').id, 'western-jin');
  assert.equal(timelinePeriodForYear(periods, 281, 'late-han-three-kingdoms').id, 'western-jin');
  assert.equal(timelinePeriodForYear(periods, 279, 'western-jin').id, 'late-han-three-kingdoms');
  assert.equal(timelinePeriodForYear(periods, 120).id, 'late-han-three-kingdoms');
  assert.equal(timelinePeriodForYear(periods, 400).id, 'western-jin');
});

test('arrow steps move one year and cross the period boundary', () => {
  assert.equal(stepTimelineYear(periods, 280, 1), 281);
  assert.equal(stepTimelineYear(periods, 281, -1), 280);
  assert.equal(stepTimelineYear(periods, 184, -1), 184);
  assert.equal(stepTimelineYear(periods, 317, 1), 317);
});

test('key-year ticks sit inside their period in order', () => {
  for (const period of periods) {
    const offsets = period.ticks.map(tick => timelineTickOffset(period, tick.year));
    assert.ok(offsets.every(offset => offset >= 0 && offset <= 100), period.id);
    assert.deepEqual([...offsets].sort((a, b) => a - b), offsets, period.id);
  }
  assert.equal(timelineTickOffset(periods[0], 184), 0);
  assert.equal(timelineTickOffset(periods[0], 280), 100);
});
