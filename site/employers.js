const matches = (pattern, org) => (pattern.endsWith('*') ? org.startsWith(pattern.slice(0, -1)) : pattern === org);

/** Accreditation of an advertised organisation, from the hand-checked register. */
export function accreditation(register, org, today) {
  // An exact centre name wins over a "Brand*" pattern: branches can have different owners.
  const entry = register.employers.find((e) => e.orgs.includes(org))
    ?? register.employers.find((e) => e.orgs.some((p) => matches(p, org)));
  if (!entry) return { status: 'unchecked' };
  const age = (Date.parse(today) - Date.parse(entry.checked)) / 864e5;
  return { status: entry.status, legalName: entry.legalName, checked: entry.checked, stale: age > register.recheckDays };
}
