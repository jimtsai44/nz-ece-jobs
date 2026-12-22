const NZ = 'Pacific/Auckland';
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

export function nzParts(now) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: NZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23',
    }).formatToParts(now).map((x) => [x.type, x.value]),
  );
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}

/** Due when it is past noon in NZ and nothing has been collected since today's noon. */
export function isDue(now, lastSuccess) {
  const n = nzParts(now);
  if (n.hour < 12) return false;
  if (!lastSuccess) return true;
  const last = nzParts(new Date(lastSuccess));
  return !(last.date === n.date && last.hour >= 12);
}

/**
 * The Gazette prints dates without a year ("Fri 22 Jan, 4pm"). The weekday
 * identifies the year; without a match, use the year closest to today.
 */
export function parseGazetteDate(text, today) {
  const m = /(?:\b(sun|mon|tue|wed|thu|fri|sat)\w*\s+)?(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*(?:\s+(\d{4}))?/i.exec(text ?? '');
  if (!m) return null;
  const month = MONTHS.indexOf(m[3].toLowerCase());
  const day = Number(m[2]);
  const base = new Date(`${today}T00:00:00Z`);
  const y = base.getUTCFullYear();
  const options = (m[4] ? [Number(m[4])] : [y - 1, y, y + 1])
    .map((year) => new Date(Date.UTC(year, month, day)))
    .filter((d) => d.getUTCDate() === day);
  if (!options.length) return null;
  const onWeekday = m[1] ? options.filter((d) => d.getUTCDay() === DAYS.indexOf(m[1].toLowerCase())) : [];
  const pool = onWeekday.length ? onWeekday : options;
  pool.sort((a, b) => Math.abs(a - base) - Math.abs(b - base));
  return pool[0].toISOString().slice(0, 10);
}
