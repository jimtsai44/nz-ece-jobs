import { accreditation } from './employers.js';

const INZ = 'https://www.immigration.govt.nz/work/requirements-for-work-visas/approved-employers/accredited-employer-list/';
const REGIONS = {
  Northland: '北地', Auckland: '奧克蘭', Waikato: '懷卡托', 'Bay of Plenty': '豐盛灣', Gisborne: '吉斯本',
  "Hawke's Bay": '霍克斯灣', Taranaki: '塔拉納基', 'Manawatu/Whanganui': '馬納瓦圖／旺加努伊', Wellington: '威靈頓',
  'Tasman/Nelson': '塔斯曼／尼爾森', Marlborough: '馬爾堡', 'West Coast': '西海岸', Canterbury: '坎特伯雷',
  Otago: '奧塔哥', Southland: '南地', Unknown: '未註明地區',
};
const ROLES = {
  'Certificated teacher': '持證教師', 'Unqualified teacher': '無資格教師', 'In-training teacher': '在訓教師',
  'Head teacher': '主任教師', 'Centre manager': '中心經理', 'Centre Coordinator': '中心協調員',
  Kaimahi: '工作人員（Kaimahi）', Kaiako: '教師（Kaiako）', 'Home-based visiting teacher': '居家托育訪視教師', Other: '其他',
};
const CONTRACTS = { Permanent: '永久職', 'Fixed-term': '定期約', Contract: '合約' };
const $ = (id) => document.getElementById(id);
const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'");
const zhRegion = (r) => REGIONS[plain(r)] ?? r;

const el = (tag, cls, ...children) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  n.append(...children.filter((c) => c != null));
  return n;
};
const nzToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Auckland' }).format(new Date());
const daysUntil = (d, today) => Math.round((Date.parse(d) - Date.parse(today)) / 864e5);
const shortDate = (d) => {
  const x = new Date(`${d}T00:00:00Z`);
  return `${x.getUTCMonth() + 1}/${x.getUTCDate()}（${'日一二三四五六'[x.getUTCDay()]}）`;
};
const nzTime = (iso) => new Intl.DateTimeFormat('zh-TW', {
  timeZone: 'Pacific/Auckland', year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
}).format(new Date(iso));

let store;
let register;
let region = null;
const active = new Set();
const today = nzToday();
const isNew = (j) => !j.removed && j.firstSeen === store.meta.latestDate;
const TESTS = {
  fresh: isNew,
  certificated: (j) => j.role === 'Certificated teacher',
  beginner: (j) => j.beginner,
  full: (j) => /^full/i.test(j.hours ?? ''),
  part: (j) => /^part/i.test(j.hours ?? ''),
  accredited: (j) => {
    const a = register && accreditation(register, j.org, today);
    return a?.status === 'accredited' && !a.stale;
  },
  soon: (j) => j.closes && daysUntil(j.closes, today) >= 0 && daysUntil(j.closes, today) <= 7,
};

const inView = (j) => Boolean(j.removed) === active.has('removed');

function regionButton(name, jobs) {
  const fresh = jobs.filter(isNew).length;
  const label = el('span', '', name ? zhRegion(name) : '全部地區');
  if (name && zhRegion(name) !== name) label.append(el('small', '', name));
  const b = el('button', 'region', label, el('b', '', String(jobs.length)), el('span', 'plus', fresh ? `+${fresh} 新` : ''));
  b.type = 'button';
  b.setAttribute('aria-pressed', String(region === name));
  b.addEventListener('click', () => {
    region = name;
    render();
    [...$('regions').children].find((x) => x.getAttribute('aria-pressed') === 'true')?.focus({ preventScroll: true });
  });
  return b;
}

function employerRow(j) {
  if (!register || j.removed) return null;
  const a = accreditation(register, j.org, today);
  const known = a.status !== 'unchecked';
  const label = {
    accredited: a.stale ? '認證需重新確認' : '已查到認證',
    'not-found': '名單未查到',
    unchecked: '尚未查核',
  }[a.status];
  const row = el('p', 'employer', el('span', `tag ${a.stale ? 'stale' : a.status}`, `認證雇主：${label}`),
    known ? el('span', '', [a.legalName, `查核於 ${a.checked.replaceAll('-', '/')}`].filter(Boolean).join(' · ')) : null);
  if (a.status !== 'accredited' || a.stale) {
    const check = el('a', '', '複製園名並前往查核');
    check.href = INZ;
    check.target = '_blank';
    check.rel = 'noopener';
    check.setAttribute('aria-label', `複製 ${j.org} 並前往移民局網站查核`);
    check.addEventListener('click', () => {
      navigator.clipboard?.writeText(j.org).then(() => { check.textContent = '已複製園名，再次前往查核'; }, () => {});
    });
    row.append(check);
  }
  return row;
}

function jobCard(j) {
  const link = el('a', '', j.title);
  link.href = `https://gazette.education.govt.nz/vacancies/${encodeURIComponent(j.id)}`;
  link.target = '_blank';
  link.rel = 'noopener';
  const hours = (j.hours ?? '').replace(/^Full-time/i, '全職').replace(/^Part-time/i, '兼職');
  const facts = [ROLES[j.role] ?? j.role, hours, CONTRACTS[j.contract] ?? j.contract, j.beginner ? '適合新手' : null];
  const left = j.closes ? daysUntil(j.closes, today) : null;
  const closing = el('p', !j.removed && left !== null && left >= 0 && left <= 7 ? 'urgent' : '',
    j.closes ? `截止 ${shortDate(j.closes)}` : `截止 ${j.closesText || '未註明'}`);
  return el('li', isNew(j) ? 'job new' : 'job',
    el('div', '',
      el('h3', '', isNew(j) ? el('span', 'badge', 'NEW') : null, link),
      el('p', 'org', `${j.org} · ${j.regions.length > 3 ? `${j.regions.length} 個地區` : j.regions.map(zhRegion).join('、')}`),
      el('p', 'facts', facts.filter(Boolean).join(' · ')),
      employerRow(j)),
    el('div', 'dates', closing,
      j.listed ? el('p', '', `刊登 ${shortDate(j.listed)}`) : null,
      j.removed ? el('p', '', `下架 ${shortDate(j.removed)}`) : null));
}

function render() {
  const pool = store.jobs.filter(inView);
  const groups = new Map();
  for (const j of pool) for (const r of j.regions) groups.set(r, [...(groups.get(r) ?? []), j]);
  const names = [...groups.keys()].sort((a, b) => groups.get(b).length - groups.get(a).length || a.localeCompare(b));
  if (region && !groups.has(region)) names.push(region);
  $('regions').replaceChildren(regionButton(null, pool), ...names.map((n) => regionButton(n, groups.get(n) ?? [])));

  const tests = [...active].filter((f) => TESTS[f]).map((f) => TESTS[f]);
  const list = pool.filter((j) => (!region || j.regions.includes(region)) && tests.every((t) => t(j)));
  list.sort((a, b) => isNew(b) - isNew(a));
  $('jobs-h').textContent = region ? zhRegion(region) : '全部地區';
  $('result').textContent = `${list.length} 筆`;
  $('clear').hidden = !region && !active.size;
  $('jobs').replaceChildren(...(list.length ? list.map(jobCard) : [el('li', 'empty', '沒有符合條件的職缺。')]));
  for (const b of $('filters').children) b.setAttribute('aria-pressed', String(active.has(b.dataset.filter)));
}

function showStatus() {
  const { meta, jobs } = store;
  const last = meta.lastSuccess;
  $('updated').textContent = last ? `更新於 ${nzTime(last)}（紐西蘭時間）` : '尚未收集資料';
  // Covers a failed run and also a schedule that never started.
  const stale = !last || Date.now() - Date.parse(last) > 27 * 36e5;
  if (meta.error || stale) {
    $('warning').hidden = false;
    $('warning').textContent = `資料未更新：最近一次收集沒有成功。以下是${last ? ` ${nzTime(last)} ` : '先前'}的資料，可能漏掉之後的新職缺。`;
  }
  $('n-new').textContent = jobs.filter(isNew).length;
  $('n-open').textContent = jobs.filter((j) => !j.removed).length;
  $('n-total').textContent = jobs.length;
  if (meta.latestDate && meta.latestDate !== today) $('new-label').textContent = `${shortDate(meta.latestDate)}新增`;
  if (meta.started) $('total-label').textContent = `${meta.started.replaceAll('-', '/')} 起累計`;
}

$('filters').addEventListener('click', (e) => {
  const f = e.target.dataset.filter;
  if (!f) return;
  const on = !active.has(f);
  if (on) active.add(f); else active.delete(f);
  const conflicts = { full: ['part'], part: ['full'], removed: ['fresh', 'soon', 'accredited'], fresh: ['removed'], soon: ['removed'], accredited: ['removed'] };
  if (on) for (const other of conflicts[f] ?? []) active.delete(other);
  render();
});
$('clear').addEventListener('click', () => { region = null; active.clear(); render(); });

try {
  const load = async (path) => {
    const res = await fetch(path, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
    return res.json();
  };
  // Vacancies still work without the register; labels are hidden rather than wrong.
  [store, register] = await Promise.all([
    load('data/jobs.json'),
    load('data/employers.json').catch((err) => { console.error(err); return null; }),
  ]);
  showStatus();
  render();
} catch (err) {
  console.error(err);
  $('updated').textContent = '';
  $('warning').hidden = false;
  $('warning').textContent = '無法載入職缺資料，請稍後重新整理。';
}
