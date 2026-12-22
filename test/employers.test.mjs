import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { accreditation } from '../site/employers.js';

const register = {
  recheckDays: 90,
  employers: [
    { orgs: ['Brand*'], status: 'accredited', legalName: 'BRAND LIMITED', checked: '2026-12-01' },
    { orgs: ['Brand North'], status: 'not-found', checked: '2026-12-01' },
  ],
};

test('matches brands and exact centres, and flags old checks', () => {
  assert.equal(accreditation(register, 'Brand South', '2026-12-23').status, 'accredited');
  assert.equal(accreditation(register, 'Brand South', '2026-12-23').stale, false);
  assert.equal(accreditation(register, 'Brand South', '2027-03-15').stale, true);
  assert.equal(accreditation(register, 'Brand North', '2026-12-23').status, 'not-found');
  assert.equal(accreditation(register, 'Other', '2026-12-23').status, 'unchecked');
});

test('the published register is valid', async () => {
  const { recheckDays, employers } = JSON.parse(await readFile(new URL('../site/data/employers.json', import.meta.url), 'utf8'));
  assert.ok(recheckDays > 0);
  for (const e of employers) {
    assert.ok(e.orgs.length && e.orgs.every((o) => o.replace('*', '').trim()), JSON.stringify(e));
    assert.ok(['accredited', 'not-found'].includes(e.status), JSON.stringify(e));
    assert.match(e.checked, /^\d{4}-\d{2}-\d{2}$/);
    if (e.status === 'accredited') assert.ok(e.legalName, `${e.orgs[0]} needs its legal name`);
  }
});
