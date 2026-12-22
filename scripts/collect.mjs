import { appendFile, readFile, rename, writeFile } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { parseCount, parseVacancies } from './parse.mjs';
import { emptyStore, merge, recordFailure } from './store.mjs';
import { isDue, nzParts } from './time.mjs';

const SOURCE = 'https://gazette.education.govt.nz/vacancies?sector=early-learning';
const FILE = new URL('../site/data/jobs.json', import.meta.url);
const TEMP = new URL('../site/data/jobs.json.tmp', import.meta.url);

async function page(n) {
  const res = await fetch(n === 1 ? SOURCE : `${SOURCE}&page=${n}`, {
    headers: { 'user-agent': 'nz-ece-jobs/1.0 (daily vacancy index)' },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`Gazette returned HTTP ${res.status} on page ${n}`);
  return res.text();
}

async function collectAll(today) {
  const found = new Map();
  let html = await page(1);
  const count = parseCount(html);
  if (!count) throw new Error('Could not read the vacancy count; the page layout may have changed');
  for (let n = 1; ; n++) {
    const before = found.size;
    for (const job of parseVacancies(html, today)) found.set(job.id, job);
    if (found.size >= count || found.size === before) break;
    await sleep(1500);
    html = await page(n + 1);
  }
  // A partial read would wrongly mark live vacancies as removed.
  if (found.size !== count) throw new Error(`Read ${found.size} of ${count} vacancies`);
  const broken = [...found.values()].filter((j) => !j.title || !j.org);
  if (broken.length) throw new Error(`${broken.length} vacancies are missing a title or organisation`);
  return [...found.values()];
}

async function withRetries(fn, tries = 3) {
  for (let i = 1; ; i++) {
    try { return await fn(); } catch (err) {
      console.warn(`Attempt ${i}: ${err.message}`);
      if (i === tries) throw err;
      await sleep(20_000);
    }
  }
}

async function load() {
  try { return JSON.parse(await readFile(FILE, 'utf8')); } catch (err) {
    if (err.code === 'ENOENT') return emptyStore();
    throw err;
  }
}

async function save(store) {
  await writeFile(TEMP, JSON.stringify(store, null, 1) + '\n');
  await rename(TEMP, FILE);
}

const store = await load();
const now = new Date();
if (process.argv.includes('--if-due') && !isDue(now, store.meta.lastSuccess)) {
  console.log('Not due: before noon in New Zealand, or already collected today.');
} else {
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, 'ran=true\n');
  const today = nzParts(now).date;
  try {
    const next = merge(store, await withRetries(() => collectAll(today)), now.toISOString(), today);
    await save(next);
    console.log(next.history.at(-1));
  } catch (err) {
    await save(recordFailure(store, now.toISOString(), err.message));
    console.error(`Collection failed: ${err.message}`);
    process.exitCode = 1;
  }
}
