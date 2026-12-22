import assert from 'node:assert/strict';
import test from 'node:test';
import { parseCount, parseVacancies } from '../scripts/parse.mjs';
import { emptyStore, merge, recordFailure } from '../scripts/store.mjs';
import { isDue, parseGazetteDate } from '../scripts/time.mjs';

const card = `<p class="x_count">1,202 vacancies<span class="x_verb"> match</span></p>
<article class="a_row "><h3 class="a_title"><span class="visually-hidden">Vacancy:</span> <a class="a_link" data-reference="1HB2A_" href="/vacancies/1HB2A_">Kaiako &amp; Teacher</a></h3>
<p class="a_org"><strong>Busy C&#x27;s</strong><span class="a_region"> · <!-- -->Canterbury, Otago</span></p>
<p class="a_details"><span class="a_detail">Certificated teacher</span><span class="a_detail">Great perks</span></p><p>Advert text</p>
<p class="a_tags"><span class="b_tag b_plain">Part-time (0.6 FTTE) · Permanent</span><span class="b_tag b_teal">Suitable for beginning teachers</span></p>
<p class="a_closeDate"><span class="a_closesWord">Closes </span>Fri 29 Jan, 4pm</p><p class="a_listed">Listed <!-- -->Wed 23 Dec</p></article>`;

test('reads a vacancy card without the advert text', () => {
  assert.equal(parseCount(card), 1202);
  assert.deepEqual(parseVacancies(card, '2026-12-23'), [{
    id: '1HB2A_', title: 'Kaiako & Teacher', org: "Busy C's", regions: ['Canterbury', 'Otago'],
    role: 'Certificated teacher', hours: 'Part-time (0.6 FTTE)', contract: 'Permanent', beginner: true,
    listed: '2026-12-23', closes: '2027-01-29', closesText: 'Fri 29 Jan, 4pm',
  }]);
});

test('infers the year across New Year', () => {
  assert.equal(parseGazetteDate('Listed Wed 23 Dec', '2027-01-05'), '2026-12-23');
  assert.equal(parseGazetteDate('Fri 22 Jan, 4pm', '2026-12-23'), '2027-01-22');
  assert.equal(parseGazetteDate('Open until filled', '2026-12-23'), null);
});

test('is due once after noon, in summer and winter time', () => {
  assert.equal(isDue(new Date('2026-12-22T22:59:00Z'), null), false);
  assert.equal(isDue(new Date('2026-12-22T23:03:00Z'), null), true);
  assert.equal(isDue(new Date('2026-07-01T23:03:00Z'), null), false);
  assert.equal(isDue(new Date('2026-07-02T00:03:00Z'), null), true);
  assert.equal(isDue(new Date('2026-12-23T00:03:00Z'), '2026-12-22T23:04:00Z'), false);
  assert.equal(isDue(new Date('2026-12-22T23:03:00Z'), '2026-12-22T20:00:00Z'), true);
});

const job = (id, listed) => ({ id, listed, title: id, org: 'x' });

test('tracks new, removed and returning vacancies', () => {
  let s = merge(emptyStore(), [job('A', '2026-12-01'), job('B', '2026-12-23')], 't1', '2026-12-23');
  assert.equal(s.history[0].added, 1);
  s = merge(s, [job('B', '2026-12-23'), job('C', '2026-12-23')], 't2', '2026-12-24');
  assert.deepEqual(s.history[1], { date: '2026-12-24', open: 2, added: 1, removed: 1 });
  s = merge(s, [job('B', '2026-12-23'), job('C', '2026-12-23')], 't3', '2026-12-24');
  assert.equal(s.history.length, 2);
  assert.equal(s.history[1].added, 1);
  s = merge(s, [job('A', '2026-12-01')], 't4', '2026-12-25');
  assert.equal(s.history[2].added, 0);
  assert.equal(s.jobs.find((j) => j.id === 'A').removed, null);
});

test('a failure keeps the existing data', () => {
  const s = merge(emptyStore(), [job('A', '2026-12-23')], 't1', '2026-12-23');
  const f = recordFailure(s, 't2', 'boom');
  assert.deepEqual(f.jobs, s.jobs);
  assert.equal(f.meta.lastSuccess, 't1');
  assert.equal(f.meta.error, 'boom');
});
