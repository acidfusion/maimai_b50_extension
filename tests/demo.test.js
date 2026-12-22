import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildDemo } from '../src/lib/demo.js';
import { chartRating } from '../src/lib/rating.js';

test('15325 is the sum of 50 distinct charts with no official rating override', () => {
  const demo = buildDemo();
  assert.equal(demo.source, 'demo');
  assert.equal(demo.player.rating, null);
  assert.deepEqual(demo.warnings, []);
  assert.deepEqual(demo.sections.map((s) => [s.charts.length, s.total]), [[15, 4500], [35, 10825]]);
  const top = demo.sections[1].charts[0];
  assert.deepEqual([top.constant, top.fc, top.rating], [14.4, 'ap', 325]);
  const covers = new Set();
  for (const section of demo.sections) {
    let previous = Infinity;
    let total = 0;
    for (const chart of section.charts) {
      assert.ok(chart.rating <= previous);
      assert.ok(chart.dxScore > 0 && chart.dxScore <= chart.dxScoreMax);
      assert.equal(chart.isNew, section.key === 'newCharts');
      assert.match(chart.cover, /^[a-f0-9]{64}\.png$/);
      covers.add(chart.cover);
      previous = chart.rating;
      total += chartRating(chart.constant, chart.achievement, chart.fc);
    }
    assert.equal(total, section.total);
  }
  assert.equal(covers.size, 50);
  assert.equal(demo.total, 15325);
});
