import { parseGazetteDate } from './time.mjs';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export function text(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (whole, e) => {
      if (/^#x/i.test(e)) return String.fromCodePoint(parseInt(e.slice(2), 16));
      if (e[0] === '#') return String.fromCodePoint(Number(e.slice(1)));
      return ENTITIES[e.toLowerCase()] ?? whole;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

// Class names carry a build hash ("KtJM9q_org"), so match only the stable suffix.
function all(html, tag, suffix) {
  const re = new RegExp(`<${tag}\\b[^>]*class="[^"]*_${suffix}(?:\\s[^"]*)?"[^>]*>([\\s\\S]*?)</${tag}>`, 'g');
  return [...html.matchAll(re)].map((m) => text(m[1]));
}

export function parseCount(html) {
  const m = /_count"[^>]*>\s*([\d,]+)(?:<!-- -->|\s)*vacanc(?:y|ies)/.exec(html);
  return m ? Number(m[1].replace(/,/g, '')) : null;
}

/** Facts only. Advert text belongs to the advertiser, so it is never stored. */
export function parseVacancies(html, today) {
  return [...html.matchAll(/<article\b[\s\S]*?<\/article>/g)].flatMap(([card]) => {
    const link = /data-reference="([\w-]+)"[^>]*>([\s\S]*?)<\/a>/.exec(card);
    if (!link) return [];
    const org = /<strong>([\s\S]*?)<\/strong>/.exec(card);
    const tags = all(card, 'span', 'tag');
    const terms = tags.flatMap((t) => t.split(' · '));
    const regions = (all(card, 'span', 'region')[0] ?? '').replace(/^·\s*/, '').split(/,\s*/).filter(Boolean);
    const role = all(card, 'span', 'detail')[0] ?? '';
    const closesText = (all(card, 'p', 'closeDate')[0] ?? '').replace(/^Closes\s*/i, '');
    return [{
      id: link[1],
      title: text(link[2]),
      org: org ? text(org[1]) : '',
      regions: regions.length ? regions : ['Unknown'],
      // Later details can hold free text from the advert; only the first is the role.
      role: role.length <= 60 ? role : null,
      hours: terms.find((t) => /^(full|part)-time/i.test(t)) ?? null,
      contract: terms.find((t) => /^(permanent|fixed-term|contract|long-term)/i.test(t)) ?? null,
      beginner: terms.some((t) => /beginning teachers/i.test(t)),
      listed: parseGazetteDate(all(card, 'p', 'listed')[0], today),
      closes: parseGazetteDate(closesText, today),
      closesText,
    }];
  });
}
