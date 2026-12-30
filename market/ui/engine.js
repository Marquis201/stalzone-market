'use strict';
const defaults = { money: 1500000, fee: 5, roi: 8, cap: 20, stress: 5, min: 50 };
let cfg = { ...defaults, ...read('options', {}) },
  fav = read('fav', []),
  journal = read('journal', []),
  tab = 0,
  period = 'month',
  chosen = '7l127',
  filter = '',
  search = '',
  order = '',
  direction = -1,
  busy = false,
  page = 0,
  group = '',
  onlyFav = false;
const groups = {
  events: 'Ивенты',
  resources: 'Ресурсы',
  repair: 'Ремонт',
  artefacts: 'Артефакты',
  weapons: 'Оружие',
  armor: 'Броня',
  ammo: 'Боеприпасы',
  attachments: 'Обвесы',
  consumables: 'Расходники',
  storage: 'Рюкзаки и контейнеры',
  plates: 'Пластины',
  grenades: 'Гранаты',
  devices: 'Устройства',
  weaponModules: 'Модули оружия',
  cosmetics: 'Внешний вид',
  hideout: 'Убежище',
  cases: 'Кейсы',
  tokens: 'Жетоны',
  uncategorized: 'Прочее',
};
const fold = (s) =>
  String(s)
    .toLowerCase()
    .replaceAll('ё', 'е')
    .replace(/[^a-zа-я0-9]/g, '');
const ranks = {
  NEWBIE: 'Новичок',
  STALKER: 'Сталкер',
  VETERAN: 'Ветеран',
  MASTER: 'Мастер',
  LEGEND: 'Легенда',
};
const rarities = ['Обычный', 'Необычный', 'Особый', 'Редкий', 'Исключительный', 'Легендарный', 'Уникальный'];
function rarityName(code) {
  return (Number.isInteger(code) && rarities[code]) || 'Редкость неизвестна';
}
const market = catalog.map(([id, n, group, en, listed, img, alt, rank]) => ({
    id,
    name: n.startsWith('item.') ? 'Без названия · ' + id : n,
    group,
    img,
    listed,
    rank,
    keys: fold([id, n, en, alt].join(' ')),
  })),
  byID = new Map(market.map((i) => [i.id, i])),
  get = (id) => byID.get(id);
const starter = seed.slice(0, 15).map((q) => q.id),
  variants = new Map(),
  detailed = new Map(),
  failed = new Set();
let indexTime = 0;
function received(q) {
  if (!q || !Number.isFinite(q.loaded) || q.loaded > Date.now() + 60000) return false;
  if (q.id === 'summary') {
    if (q.loaded < indexTime || !Array.isArray(q.rows) || !q.rows.length) return false;
    indexTime = q.loaded;
    market.forEach((i) => (i.idx = null));
    for (const [id, weekly, move, count, turnover] of q.rows)
      if (get(id)) get(id).idx = { weekly, move, count, turnover };
  } else {
    let i = get(q.id);
    if (
      !i ||
      i.q?.loaded > q.loaded ||
      (!q.absent &&
        (!Array.isArray(q.offers) || ['day', 'week', 'month'].some((k) => !Array.isArray(q[k]?.series))))
    )
      return false;
    i.q = q;
    detailed.delete(i.id);
    detailed.set(i.id, q);
    if (detailed.size > 120) {
      let id = [...detailed.keys()].find((k) => !starter.includes(k) && k !== chosen && k !== q.id);
      if (id) {
        detailed.delete(id);
        get(id).q = null;
      }
    }
  }
  failed.delete(q.id);
  return true;
}
seed.forEach(received);
received(read('index2', null));
for (const q of read('recent2', [])) received(q);
market.sort(
  (a, b) =>
    (starter.includes(a.id) ? starter.indexOf(a.id) : 16) -
      (starter.includes(b.id) ? starter.indexOf(b.id) : 16) ||
    b.listed - a.listed ||
    (b.idx?.count || 0) - (a.idx?.count || 0) ||
    a.name.localeCompare(b.name, 'ru'),
);
const ratio = (x, p, d, up = false) => Number((BigInt(x) * BigInt(p) + BigInt(up ? d - 1 : 0)) / BigInt(d));
const bp = (r) => Math.round(r * 100);
const fee = (sum, rate = cfg.fee) => ratio(sum, bp(rate), 10000, true),
  net = (sum, rate) => sum - fee(sum, rate),
  lossPrice = (sum, drop = cfg.stress) => ratio(sum, 10000 - bp(drop), 10000);
function limit(sum, worst = lossPrice(sum)) {
  return Math.max(0, Math.min(ratio(net(sum), 10000, 10000 + bp(cfg.roi)), net(worst) - 1));
}
const breakEven = (cost) => ratio(cost, 10000, 10000 - bp(cfg.fee), true);
function ledger(t) {
  const sales = t.sales ?? (t.actual != null ? [{ n: t.n, sum: t.actual, rate: t.rate, at: t.at }] : []);
  let units = 0,
    gross = 0,
    paid = 0;
  for (let s of sales) {
    units += s.n;
    gross += s.sum;
    paid += net(s.sum, s.rate);
  }
  const total = t.buy + t.extra,
    cost = ratio(total, units, t.n);
  return {
    sales,
    units,
    gross,
    paid,
    cost,
    remaining: t.n - units,
    held: total - cost,
    gain: paid - cost,
  };
}
function account() {
  let held = 0,
    gain = 0,
    cost = 0;
  for (const t of journal) {
    const l = ledger(t);
    held += l.held;
    gain += l.gain;
    cost += l.cost;
  }
  const free = cfg.money + gain - held;
  return {
    held,
    gain,
    cost,
    free,
    max: Math.max(0, Math.min(free, ratio(Math.max(0, cfg.money + gain), bp(cfg.cap), 10000))),
  };
}
const hour = 3600000,
  dayMs = 24 * hour,
  midnight = (t) => Math.floor(t / dayMs) * dayMs;
const median = (a) => {
  let b = [...a].sort((a, b) => a - b);
  return b.length ? (b[(b.length - 1) >> 1] + b[b.length >> 1]) / 2 : null;
};
function finished(q, k) {
  const step = k === 'day' ? hour : dayMs,
    end = Math.floor(q.loaded / step) * step;
  return q[k].series.filter(
    (v) => Date.parse(v[0]) < end && Date.parse(v[0]) >= end - step * { day: 24, week: 7, month: 30 }[k],
  );
}
function trendOf(series) {
  if (series.length < 2) return null;
  const n = Math.min(3, Math.floor(series.length / 2)),
    m = (a) => median(a.map((p) => p[1]));
  return 100 * (m(series.slice(-n)) / m(series.slice(0, n)) - 1);
}
function variant(o) {
  return (o[4] ?? '-') + '/' + (o[5] ?? '-');
}
function variantTitle(o) {
  return (
    [o[4] != null ? rarityName(o[4]) : '', o[5] != null ? '+' + o[5] : ''].filter(Boolean).join(' · ') ||
    'Без уточнения'
  );
}
const fresh = (time, ttl, now) => Number.isFinite(time) && now - time <= ttl && time <= now + 60000;
function analyze(i, now = Date.now(), budget = account().max) {
  const q = i.q,
    x = {
      ...i,
      amount: 1,
      trend: null,
      series: [],
      buy: 0,
      profit: null,
      stale: true,
      offersStale: true,
      ok: false,
      cap: null,
      ask: null,
      sales: null,
      variants: [],
      risk: failed.has(i.id) ? 'Сбой загрузки' : i.idx || i.listed ? 'Проверить цену' : 'Нет сводки',
    };
  if (!q) return x;
  if (q.absent) return { ...x, risk: 'Вне сводки' };
  const offersStale = !fresh(q.loaded, 1800000, now) || failed.has(i.id);
  const stale = offersStale || !fresh(Date.parse(q.scan), 7200000, now);
  const series = finished(q, period),
    weekly = finished(q, 'week'),
    history = finished(q, 'month').filter((p) => Date.parse(p[0]) >= midnight(q.loaded) - 14 * dayMs);
  const reliable = weekly.filter((p) => p[2] >= 3),
    daily = reliable.map((p) => p[1]),
    last = reliable.at(-1),
    weekMove = trendOf(reliable);
  const active = q.offers.filter((o) => o[2] > now);
  const first = new Map();
  for (const offer of active) if (!first.has(variant(offer))) first.set(variant(offer), offer);
  const types = [...first.values()];
  const wanted = variants.get(i.id);
  const selected = wanted ? first.get(wanted) : types[0];
  const restricted =
    q.kind !== 'general' ||
    q.cell != null ||
    ['weapons', 'armor', 'artefacts', 'storage', 'devices'].includes(i.group) ||
    q.offers.some((o) => o[4] != null || o[5] > 0);
  const lots = restricted ? active.filter((o) => selected && variant(o) === variant(selected)) : active;
  Object.assign(x, {
    series,
    trend: trendOf(series),
    sales: q.sales,
    weekMove,
    stale,
    offersStale,
    restricted,
    selected,
    variants: types,
    active: lots,
    median: q.median,
    weekPrice: q.weekPrice,
  });
  if (!lots.length) return { ...x, risk: wanted ? 'Вариант продан или снят' : 'Нет выкупа' };
  let best = lots.find((o) => o[0] <= budget) || lots[0];
  Object.assign(x, { amount: best[1], buy: best[0], ask: best[0] / best[1], o: best });
  if (offersStale) return { ...x, risk: failed.has(i.id) ? 'Сбой загрузки' : 'Старая цена' };
  if (restricted) return { ...x, risk: 'Сверить вариант' };
  if (stale) return { ...x, risk: 'Старая история' };
  if (
    !q.median ||
    !q.weekPrice ||
    !q.sales ||
    reliable.length < 4 ||
    Date.parse(last[0]) < midnight(q.loaded) - 2 * dayMs
  )
    return { ...x, risk: 'Мало данных' };
  const prices = history
    .filter((p) => p[2] >= 3)
    .map((p) => p[1])
    .sort((a, b) => a - b);
  const low = prices[Math.floor(0.2 * (prices.length - 1))] ?? Math.min(...daily);
  const base = Math.min(q.median, q.weekPrice, median(daily.slice(-3)), last[1]);
  const slump = q.sales < median(reliable.map((p) => p[2])) * 0.5;
  const crash = weekMove <= -12 || q.median <= q.weekPrice * 0.88;
  let picked;
  for (const o of lots) {
    const [buy, amount, end, copies] = o;
    const other = o === lots[0] && copies === 1 ? lots[1] : lots[0];
    const comparable = (q.recent || []).filter(([n]) => n * 2 >= amount && n <= amount * 2);
    const recentMedian = comparable.length >= 3 ? median(comparable.map(([n, v]) => v / n)) : null;
    const sum = Math.min(
      Math.floor(Math.min(base, recentMedian ?? Infinity) * amount + 1e-7),
      other ? ratio(other[0], amount, other[1], true) - 1 : Infinity,
    );
    if (sum < 1) continue;
    const worst = Math.min(lossPrice(sum), Math.floor(low * amount + 1e-7));
    const profit = net(sum) - buy,
      stress = net(worst) - buy,
      cap = Math.min(budget, limit(sum, worst));
    const risk = stale
      ? 'Старая цена'
      : q.sales < cfg.min
        ? 'Мало продаж'
        : crash
          ? 'Цена падает'
          : slump
            ? 'Спрос упал'
            : buy > budget
              ? 'Выше лимита'
              : !other
                ? 'Нет сравнения'
                : end - now < 120000
                  ? 'Лот истекает'
                  : buy > cap
                    ? 'Ждать'
                    : !comparable.length
                      ? 'Сверить объём'
                      : 'Проверить лот';
    const ok = risk === 'Проверить лот';
    const rank = ok ? 4 : buy <= budget && other && end - now >= 120000 ? 3 : buy <= budget ? 2 : 1;
    const candidate = {
      amount,
      buy,
      ask: buy / amount,
      sum,
      sell: sum / amount,
      base,
      profit,
      stress,
      worst,
      cap,
      risk,
      ok,
      roi: (profit / buy) * 100,
      rank,
      o,
      other,
      low,
      similar: comparable.length,
      recentMedian,
    };
    if (!picked || rank > picked.rank || (rank === picked.rank && stress > picked.stress)) picked = candidate;
  }
  return picked ? { ...x, ...picked } : { ...x, risk: 'Нет запаса' };
}
function rows() {
  let now = Date.now(),
    max = account().max;
  return market.map((i) => analyze(i, now, max));
}
