function normalizeQuote(id, p) {
  const positive = (n) => Number.isFinite(n) && n > 0,
    whole = (n) => Number.isSafeInteger(n) && n > 0;
  if (id === 'summary') {
    const d = p?.data,
      loaded = Date.parse(d?.pulse?.generated_at);
    if (!loaded || !Array.isArray(d.rows) || !d.rows.length) throw Error('Missing index');
    return {
      id,
      loaded,
      rows: d.rows
        .filter((r) => Array.isArray(r) && /^[a-z0-9]+$/.test(r[0]) && positive(r[2]) && whole(r[5]))
        .map((r) => [r[0], r[2], Number.isFinite(r[3]) ? 100 * r[3] : null, r[5], r[4]]),
    };
  }
  const a = p?.initialAuction,
    s = a?.stats,
    item = p?.initialItem;
  if (item?.id !== id) throw Error('Unexpected item');
  if (!a && item.on_auction === false) return { id, loaded: Date.now(), absent: true };
  if (s?.item_id !== id || !whole(a.loadedAt)) throw Error('No matching statistics');
  let med = s.medians,
    day = med?.day,
    week = med?.week;
  const data = {
    id,
    median: positive(day?.avg_price) ? day.avg_price : null,
    weekPrice: positive(week?.avg_price) ? week.avg_price : null,
    loaded: a.loadedAt,
    scan: s.last_scan_at,
    sales: whole(day?.lots) ? day.lots : null,
    kind: s.kind,
    cell: a.cell,
    chartQuality: Number.isInteger(a.chart?.qlt) ? a.chart.qlt : null,
    stack: a.market?.stack,
  };
  if (s.kind === 'artefact') {
    data.artGroups = {};
    for (let grade = 0; grade <= 6; grade++) {
      for (const bucket of ['0-4', '5-9', '10-14', '15']) {
        const cell = s.averages?.[grade]?.[bucket];
        if (!positive(cell?.avg_price) || cell.avg_price > 1e12 || !whole(cell.lots_used)) continue;
        (data.artGroups[grade] ??= {})[bucket] = [Math.round(cell.avg_price), cell.lots_used];
      }
    }
    data.artSales = (s.recent_lots || [])
      .filter(
        (r) =>
          r.amount === 1 &&
          whole(r.price) &&
          Number.isInteger(r.qlt) &&
          Number.isInteger(r.ptn) &&
          Date.parse(r.t) <= data.loaded &&
          Date.parse(r.t) > data.loaded - 86400000,
      )
      .map((r) => [r.qlt, r.ptn, Date.parse(r.t), r.price]);
  }
  for (const k of ['day', 'week', 'month']) {
    const points = a.chart?.aggregation === 'median_unit' ? a.chart.series?.[k]?.points || [] : [];
    data[k] = {
      series: points
        .filter((v) => Date.parse(v.t) <= data.loaded && positive(v.price) && whole(v.lots))
        .map((v) => [v.t, v.price, v.lots])
        .sort((a, b) => Date.parse(a[0]) - Date.parse(b[0])),
    };
  }
  data.recent = (s.recent_lots || [])
    .filter(
      (r) =>
        whole(r.amount) &&
        whole(r.price) &&
        Date.parse(r.t) <= data.loaded &&
        Date.parse(r.t) > data.loaded - 86400000,
    )
    .map((r) => [r.amount, r.price]);
  data.offers = (a.lots || [])
    .filter(
      (l) =>
        Date.parse(l.end_time) > data.loaded &&
        whole(l.buyout_price) &&
        l.buyout_price <= 1e12 &&
        whole(l.amount) &&
        l.amount <= 1e6 &&
        (!l.start_time || Date.parse(l.start_time) <= data.loaded),
    )
    .map((l) => [
      l.buyout_price,
      l.amount,
      Date.parse(l.end_time),
      whole(l.copies) ? l.copies : 1,
      Number.isInteger(l.additional?.qlt) ? l.additional.qlt : Number.isInteger(l.qlt) ? l.qlt : null,
      Number.isInteger(l.lvl) ? l.lvl : Number.isInteger(l.additional?.ptn) ? l.additional.ptn : null,
    ])
    .sort((a, b) => a[0] / a[1] - b[0] / b[1]);
  return data;
}
