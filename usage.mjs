export function clean(input) {
  const seen = new Set();
  const rows = [],
    notes = [];
  for (const row of input) {
    const { date, service, region } = row;
    const label = date + " · " + service;
    const key = [date, service.toLowerCase(), region].join("/");
    if (seen.has(key)) {
      notes.push(
        label +
          " — " +
          (rows.some((r) => JSON.stringify(r) === JSON.stringify(row))
            ? "duplicate removed"
            : "conflicting later record excluded"),
      );
      continue;
    }
    seen.add(key);
    if (row.p95_ms == null) notes.push(label + " — latency unavailable");
    if (row.cost_usd < 0)
      notes.push(label + " — negative charge excluded pending review");
    rows.push({
      ...row,
      service: service.toLowerCase(),
      cost_usd: row.cost_usd < 0 ? null : row.cost_usd,
    });
  }
  for (const date of new Set(rows.map((r) => r.date)))
    for (const name of new Set(rows.map((r) => r.service)))
      if (!rows.some((r) => r.date === date && r.service === name))
        notes.push(date + " · " + name + " — missing day");
  return { rows, notes: notes.sort() };
}

export function totals(rows) {
  const sum = (fn) => rows.reduce((n, r) => n + fn(r), 0);
  const requests = sum((r) => r.requests),
    errors = sum((r) => r.errors);
  const priced = rows.filter((r) => r.cost_usd != null).length;
  return {
    requests,
    errors,
    rate: requests ? (100 * errors) / requests : null,
    priced,
    cost: priced ? sum((r) => Math.round(r.cost_usd * 100)) / 100 : null,
  };
}

export function change(rows, dates) {
  const n = Math.min(7, Math.floor(dates.length / 2));
  if (!n) return null;
  const windowRate = (days) => {
    const group = rows.filter((r) => days.includes(r.date));
    return new Set(group.map((r) => r.date)).size === n
      ? totals(group).rate
      : null;
  };
  const before = windowRate(dates.slice(-2 * n, -n)),
    after = windowRate(dates.slice(-n));
  return before == null || after == null
    ? null
    : { before, after, delta: after - before, n };
}
export function report(rows, all, start, end, service = "", query = "") {
  const dates = all.filter((d) => d >= start && d <= end);
  const matched = rows.filter(
    (r) =>
      (!service || r.service === service) &&
      (r.service + " " + r.region).includes(query.trim().toLowerCase()),
  );
  const names = [...new Set(matched.map((r) => r.service))];
  const selected = matched.filter((r) => dates.includes(r.date));
  const expected = dates.length * names.length;
  const daily = (data, count) =>
    dates.map((date) => {
      const day = data.filter((r) => r.date === date);
      const t = totals(day);
      return {
        ...t,
        date,
        requests: day.length ? t.requests : null,
        partial: day.length < count,
        unpriced: t.priced < count,
      };
    });
  const groups = names.map((name) => {
    const data = selected.filter((r) => r.service === name);
    const trend = change(data, dates);
    return {
      name,
      region: matched.find((r) => r.service === name).region,
      ...totals(data),
      days: data.length,
      trend,
      delta: trend?.delta,
      daily: daily(data, 1),
    };
  });
  const offset = all.indexOf(start);
  const prior = matched.filter((r) =>
    all.slice(Math.max(0, offset - dates.length), offset).includes(r.date),
  );
  return {
    dates,
    groups,
    expected,
    hasHistory: offset >= dates.length,
    total: totals(selected),
    count: selected.length,
    daily: daily(selected, names.length),
    previous:
      expected && prior.length === expected && selected.length === expected
        ? totals(prior)
        : null,
  };
}
