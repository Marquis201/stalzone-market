'use strict';
const eventSeed = {
  j0gv7: {
    name: 'Огромный подарок',
    slug: 'ogromnyy-podarok--j0gv7',
    history: [
      ['2026-12-17 13:48', 13998],
      ['2026-12-21 09:13', 11000],
      ['2026-12-26 13:04', 10500],
      ['2026-12-26 22:27', 10500],
      ['2026-12-26 22:40', 10500],
      ['2026-12-27 11:21', 10500, 11898, 44356, 12998, 101931],
      ['2026-12-27 18:54', 10500],
      ['2026-12-27 23:09', 10500],
      ['2026-12-27 23:14', 10500],
      ['2026-12-28 00:04', 10500],
      ['2026-12-28 21:10', 9966],
      ['2026-12-28 23:12', 9966],
      ['2026-12-29 04:17', 9500],
      ['2026-12-29 04:18', 9500],
    ],
  },
  '96d6q': {
    name: 'Новогодний кейс 1-го уровня',
    slug: 'novogodniy-keys-1-go-urovnya--96d6q',
    history: [
      ['2026-12-17 13:48', 34999],
      ['2026-12-21 09:13', 85000],
      ['2026-12-26 13:04', 75000],
      ['2026-12-26 22:27', 75000],
      ['2026-12-26 22:40', 75000],
      ['2026-12-27 18:54', 74900],
      ['2026-12-27 23:09', 74900],
      ['2026-12-27 23:14', 74900],
      ['2026-12-28 00:04', 74900],
      ['2026-12-28 21:10', 74900],
      ['2026-12-28 23:12', 74900],
      ['2026-12-29 04:17', 74900, 145000, 28, 95000, 695],
      ['2026-12-29 04:18', 74900],
    ],
  },
  g4n4n: {
    name: 'Новогодний кейс 3-го уровня',
    slug: 'novogodniy-keys-3-go-urovnya--g4n4n',
    history: [
      ['2026-12-17 13:48', 1666666],
      ['2026-12-21 09:13', 63999],
      ['2026-12-26 13:04', 275000],
      ['2026-12-26 22:27', 195000],
      ['2026-12-26 22:40', 195000, 177777, 19, 99999, 483],
      ['2026-12-27 18:54', 155556],
      ['2026-12-27 23:09', 140000],
      ['2026-12-27 23:14', 140000],
      ['2026-12-28 00:04', 140000],
      ['2026-12-28 21:10', 140000],
      ['2026-12-28 23:12', 140000],
      ['2026-12-29 04:17', 140000],
      ['2026-12-29 04:18', 140000],
    ],
  },
  zz3zk: {
    name: 'Новогодний кейс 4-го уровня',
    slug: 'novogodniy-keys-4-go-urovnya--zz3zk',
    history: [
      ['2026-12-17 13:48', 182400],
      ['2026-12-21 09:13', 1000000],
      ['2026-12-26 13:04', 179999],
      ['2026-12-26 22:27', 179999],
      ['2026-12-26 22:40', 179999, 198999, 24, 182222, 173],
      ['2026-12-27 18:54', 179999],
      ['2026-12-27 23:09', 179999],
      ['2026-12-27 23:14', 179999],
      ['2026-12-28 00:04', 179999],
      ['2026-12-28 21:10', 198999],
      ['2026-12-28 23:12', 198999],
      ['2026-12-29 04:17', 198999],
      ['2026-12-29 04:18', 198999],
    ],
  },
  '5l5lo': {
    name: 'Новогодний кейс 5-го уровня',
    slug: 'novogodniy-keys-5-go-urovnya--5l5lo',
    history: [
      ['2026-12-17 13:48', 160000],
      ['2026-12-21 09:13', 200000],
      ['2026-12-26 13:04', 220000],
      ['2026-12-26 22:27', 220000],
      ['2026-12-26 22:40', 220000, 222222, 90, 198999, 551],
      ['2026-12-27 18:54', 210000],
      ['2026-12-27 23:09', 210000],
      ['2026-12-27 23:14', 210000],
      ['2026-12-28 00:04', 210000],
      ['2026-12-28 21:10', 210000],
      ['2026-12-28 23:12', 210000],
      ['2026-12-29 04:17', 210000],
      ['2026-12-29 04:18', 210000],
    ],
  },
  y3430: {
    name: 'Новогодний кейс 6-го уровня',
    slug: 'novogodniy-keys-6-go-urovnya--y3430',
    history: [
      ['2026-12-17 13:48', 250000],
      ['2026-12-21 09:13', 240000],
      ['2026-12-26 13:04', 280000],
      ['2026-12-26 22:27', 268000, 249999, 98, 299999, 731],
      ['2026-12-26 22:40', 268000],
      ['2026-12-27 18:54', 268000],
      ['2026-12-27 23:09', 268000],
      ['2026-12-27 23:14', 268000],
      ['2026-12-28 00:04', 268000],
      ['2026-12-28 21:10', 236667],
      ['2026-12-28 23:12', 245000],
      ['2026-12-29 04:17', 245000],
      ['2026-12-29 04:18', 245000],
    ],
  },
  wj3jz: {
    name: 'Новогодний кейс 7-го уровня',
    slug: 'novogodniy-keys-7-go-urovnya--wj3jz',
    history: [
      ['2026-12-17 13:48', 240000],
      ['2026-12-21 09:13', 225000],
      ['2026-12-26 13:04', 269900],
      ['2026-12-26 22:27', 255000],
      ['2026-12-26 22:40', 260000],
      ['2026-12-27 18:54', 265000],
      ['2026-12-27 23:09', 265000],
      ['2026-12-27 23:14', 265000],
      ['2026-12-28 00:04', 269000, 285000, 2405, 219999, 13271],
      ['2026-12-28 21:10', 290000],
      ['2026-12-28 23:12', 290000],
      ['2026-12-29 04:17', 289800, 289999, 2465, 220000, 13166],
      ['2026-12-29 04:18', 289800],
    ],
  },
  '1r9rr': {
    name: 'Новогодний кейс 2-го уровня',
    slug: 'novogodniy-keys-2-go-urovnya--1r9rr',
    history: [
      ['2026-12-17 13:48', 389012],
      ['2026-12-21 09:13', 200000, 188888, 11, 119999, 235],
      ['2026-12-26 13:04', 47777],
      ['2026-12-26 22:27', 300000],
      ['2026-12-26 22:40', 300000],
      ['2026-12-27 18:54', 46864],
      ['2026-12-27 23:09', 46864],
      ['2026-12-27 23:14', 46864],
      ['2026-12-28 00:04', 46864],
      ['2026-12-28 21:10', 398998],
      ['2026-12-28 23:12', 398998],
      ['2026-12-29 04:17', 390000],
      ['2026-12-29 04:18', 390000],
    ],
  },
  xeon7631: {
    name: 'Большой подарок',
    slug: 'bolshoy-podarok--xeon7631',
    history: [['2026-12-29 04:18', null, null, 0, null, 0]],
  },
  xeon31916: {
    name: 'Большой ящик с подарками',
    slug: 'bolshoy-yaschik-s-podarkami--xeon31916',
    history: [
      ['2026-12-26 13:04', null, null, 0, null, 0],
      ['2026-12-27 18:54', null, null, 0, null, 0],
    ],
  },
  xeon7629: {
    name: 'Маленький подарок',
    slug: 'malenkiy-podarok--xeon7629',
    history: [['2026-12-28 21:10', null, null, 0, null, 0]],
  },
  xeon31915: {
    name: 'Маленький ящик с подарками',
    slug: 'malenkiy-yaschik-s-podarkami--xeon31915',
    history: [['2026-12-29 04:18', null, null, 0, null, 0]],
  },
  xeon27720: {
    name: 'Мешок для подарков',
    slug: 'meshok-dlya-podarkov--xeon27720',
    history: [['2026-12-29 04:18', null, null, 0, null, 0]],
  },
  xeon7630: {
    name: 'Обычный подарок',
    slug: 'obychnyy-podarok--xeon7630',
    history: [['2026-12-28 21:10', null, null, 0, null, 0]],
  },
};

const passSeed = {
  g49mp: {
    name: 'Сезонный пропуск',
    slug: 'sezonnyy-propusk--g49mp',
    history: [['2026-12-30 13:41', 4949999, 5909999, 9374, 6200000, 36058]],
  },
  zz02n: {
    name: 'Сезонный пропуск + 20 уровней',
    slug: 'sezonnyy-propusk-20-urovney--zz02n',
    history: [['2026-12-30 12:41', 7299999, 7500000, 51, 8500000, 177]],
  },
  '5l6n0': {
    name: 'Сезонный пропуск + 50 уровней',
    slug: 'sezonnyy-propusk-50-urovney--5l6n0',
    history: [['2026-12-30 12:41', 11998000, 10500000, 410, 13099999, 1912]],
  },
};
const isPass = (id) => Object.hasOwn(passSeed, id);
const Season = (() => {
  const archive = read('season301', {}),
    items = {},
    catalogKey = 'eventlist',
    cache = {},
    missing = new Set();
  const epochs = (s) => Date.parse(s.replace(' ', 'T') + ':00Z'),
    fmt = (s) => s.slice(8, 10) + '.' + s.slice(5, 7) + ' ' + s.slice(11),
    slugID = (slug) =>
      typeof slug === 'string' &&
      slug.length <= 148 &&
      /^[a-z0-9]+(?:-[a-z0-9]+)*--[a-z0-9]{3,16}$/.test(slug)
        ? slug.split('--').at(-1)
        : '';
  const cash = (val) => (val > 0 ? rub(val) : '—');
  function install(entry) {
    const id = slugID(entry?.slug);
    if (
      !id ||
      id === 'summary' ||
      id === catalogKey ||
      typeof entry.name !== 'string' ||
      !entry.name.trim() ||
      entry.name.length > 150 ||
      Object.hasOwn(Object.prototype, id) ||
      Object.hasOwn(items, id) ||
      get(id)
    )
      return false;
    const alias = isPass(id)
      ? 'боевой пропуск бп battle pass сезонный пропуск донат'
      : id === 'j0gv7'
        ? 'огромные подарки огромных подарков гигантский подарок подарок подарок огромный ёлка елочка huge gift'
        : entry.name.includes('кейс')
          ? 'кейс елки ёлочка кейс ' + entry.name.match(/\d+/)?.[0] + ' уровня новогодние кейсы'
          : 'новый год новогодние подарки';
    const item = {
      id,
      name: entry.name,
      group: isPass(id) ? 'tokens' : 'events',
      listed: 1,
      img: 0,
      keys: fold([entry.name, id, isPass(id) ? 'пропуск' : 'ивенты', alias].join(' ')),
    };
    byID.set(id, item);
    market.push(item);
    catalog.push([id, item.name, item.group, '', 1, 0, alias]);
    items[id] = { name: entry.name, slug: entry.slug, history: [], updated: 0 };
    return true;
  }
  function merge(id, row) {
    const s = items[id];
    if (
      !s ||
      !Array.isArray(row) ||
      ![2, 6].includes(row.length) ||
      typeof row[0] !== 'string' ||
      !/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(row[0]) ||
      !Number.isFinite(epochs(row[0])) ||
      !row.slice(1).every((n) => n === null || (Number.isSafeInteger(n) && n >= 0 && n <= 1e12))
    )
      return false;
    const ix = s.history.findIndex((x) => x[0] === row[0]);
    if (ix >= 0) {
      if (s.history[ix].length <= row.length) s.history[ix] = row;
    } else s.history.push(row);
    s.history.sort((a, b) => a[0].localeCompare(b[0]));
    if (s.history.length > 960) {
      const buckets = new Map();
      for (const point of s.history) buckets.set(point[0].slice(0, 13), point);
      s.history = [...buckets.values()].slice(-768);
    }
    return true;
  }
  for (const [id, item] of Object.entries({ ...eventSeed, ...passSeed })) {
    install(item);
    for (const r of item.history) merge(id, r);
  }
  for (const [id, item] of Object.entries(archive).slice(0, 150)) {
    if (slugID(item?.slug) !== id) continue;
    install(item);
    if (!Object.hasOwn(items, id) || items[id].slug !== item.slug) continue;
    if (Array.isArray(item.history)) for (const r of item.history) merge(id, r);
    items[id].updated = Number(item.updated) || 0;
  }
  function textOnly(html) {
    return html
      .replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<[^>]{1,2048}>/g, ' ')
      .replace(/&(?:nbsp|thinsp|#160|#8239|#xA0|#x202F);/gi, ' ')
      .replace(/&#8381;|&#x20bd;/gi, '₽')
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ')
      .trim();
  }
  const number = (s) => (s && s !== '—' ? Number(s.replace(/\D/g, '')) : null);
  function parseQuote(html) {
    const plain = textOnly(html),
      date = plain.match(/Данные на\s+(\d\d)\.(\d\d)\.(\d{4})\s+(\d\d:\d\d)/i),
      price = plain.match(/Лучшая цена\s*:\s*([\d ]+)\s*₽/i);
    if (!date || (!price && !/Активных лотов нет/i.test(plain))) return;
    const stats = plain.match(
      /Статистика продаж(.*?)(?:Цены по редкостям|Цены по заточке|Похожие товары|Данные на)/i,
    )?.[1];
    if (!stats) return;
    const r = [date[3] + '-' + date[2] + '-' + date[1] + ' ' + date[4], number(price?.[1])];
    for (const n of [7, 30]) {
      const m = stats.match(
        new RegExp('За ' + n + ' дней\\s*(?:([\\d ]+)\\s*₽|—)\\s*(?:[\\d ]+\\s*₽|—)\\s*([\\d ]+)', 'i'),
      );
      if (!m) return;
      const med = number(m[1]),
        count = number(m[2]);
      if (!med && count > 0) return;
      r.push(med, count);
    }
    return r;
  }
  function discover(html, time) {
    let readCount = 0;
    for (const a of html.matchAll(
      /<a\b[^>]*\bhref=["'](?:https:\/\/stalcash\.ru)?\/item\/([a-z0-9-]+)\/?["'][^>]*>([\s\S]*?)<\/a>/gi,
    )) {
      const slug = a[1],
        name = textOnly(a[2])
          .replace(/\s*(?:[\d\s]+₽|нет лотов|🎄.*)$/i, '')
          .trim();
      if (!slugID(slug) || !name || name.length > 150) continue;
      readCount++;
      if (time) {
        const id = slugID(slug),
          amount = number(textOnly(a[2]).match(/([\d ]+)\s*₽$/)?.[1]);
        if (
          amount &&
          Object.hasOwn(items, id) &&
          items[id].slug === slug &&
          fold(items[id].name) === fold(name)
        )
          merge(id, [time, amount]);
      } else if (Object.keys(items).length < 150) install({ slug, name });
    }
    return readCount;
  }
  function receive(route, p) {
    const html = p?.season;
    if (typeof html !== 'string' || html.length > 2000000) return;
    if (route === catalogKey) {
      if (!discover(html)) return;
      missing.delete(catalogKey);
      cache.index = Date.now();
      save('season301', items);
      return route;
    }
    if (!route.startsWith('event:')) return;
    const slug = route.slice(6),
      id = slugID(slug);
    if (!id || !Object.hasOwn(items, id) || items[id].slug !== slug) return;
    const row = parseQuote(html);
    if (!row || !merge(id, row)) return;
    discover(html, row[0]);
    items[id].updated = Date.now();
    save('season301', items);
    failed.delete(id);
    return id;
  }
  function info(id, days = 7) {
    const item = items[id],
      last = item.history.at(-1),
      stats = item.history.findLast((r) => r.length === 6),
      cut = last ? epochs(last[0]) - days * dayMs : 0;
    const points = item.history.filter((r) => r[1] > 0 && epochs(r[0]) >= cut);
    const move = points.length >= 2 && last[1] ? (points.at(-1)[1] / points[0][1] - 1) * 100 : null;
    return { item, last, stats, points, move, weekly: stats?.[2], count: stats?.[3], minimum: last?.[1] };
  }
  const has = (id) => Object.hasOwn(items, id);
  const matches = (i) =>
    (has(i.id) && !isPass(i.id)) ||
    /новогодн|рождественск|хэллоуин|«с новым счастьем|«снежок»|праздничный пунш|аномальный мандарин/i.test(
      i.name,
    );
  function route(id) {
    return has(id) ? 'event:' + items[id].slug : id;
  }
  function requested(id) {
    return id === catalogKey ? cache.index : items[id]?.updated;
  }
  function failure(id) {
    if (id === catalogKey) missing.add(id);
  }
  function status(id) {
    if (batch.includes(id) || pending.includes(id)) return 'Обновление…';
    if (failed.has(id) && items[id].history.at(-1)?.length === 2) return 'Сводка похожих товаров · сохранено';
    if (failed.has(id))
      return items[id].history.length ? 'Карточка недоступна · сохранённые цены' : 'Карточка недоступна';
    const s = items[id];
    if (!s.history.length) return 'Нет данных';
    if (s.history.at(-1).length === 2 && s.updated && !window.marketDemo) return 'Сводка похожих товаров';
    return window.marketDemo || !s.updated ? 'Архив' : 'Проверено ' + dt(s.updated);
  }
  return {
    info,
    has,
    matches,
    route,
    requested,
    receive,
    parseQuote,
    slugID,
    install,
    catalogKey,
    failure,
    status,
    items,
    missing,
  };
})();
let seasonDays = 7;
function seasonIcon(id, cl) {
  if (isPass(id)) return `<span class="itempic winterIcon ${cl}">${icon('passCard', 26)}</span>`;
  const gift = !Season.items[id].name.includes('кейс');
  const level = Season.items[id].name.match(/\d+/)?.[0] || '';
  return `<span class="itempic winterIcon ${gift ? 'gift' : ''} ${cl}" aria-hidden="true">${icon(gift ? 'present' : 'crate', 26)}${level ? `<b>${level}</b>` : ''}</span>`;
}
Object.assign(paths, {
  passCard: 'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4z M14 5v3m0 3v2m0 3v3 M7 12l2 2 3-4',
  present: 'M3 9h18v4H3z M5 13v8h14v-8 M12 9v12 M12 9C10-2 0 5 7 9 M12 9C14-2 24 5 17 9',
  crate: 'M3 7l9-4 9 4v11l-9 4-9-4z M3 7l9 4 9-4M12 11v11M7 5l10 4v5',
});
function seasonRow(i) {
  const v = Season.info(i.id),
    active = v.minimum > 0;
  return `<tr class="${i.id === chosen ? 'select' : ''}"><td><div class="flex">${star(i.id)}<button class="item" onclick="detail('${i.id}')">${pic(i.id)}<div><b>${esc(i.name)}</b><small>${isPass(i.id) ? 'Пропуски' : 'Ивенты'} · ${i.id}</small></div></button></div></td>
<td>${moneyUnit(v.weekly)}</td><td class="${color(v.move)}"><span class="value">${v.move == null ? '—' : pct(v.move)}</span><small class="seasonTag">по минимумам</small></td>
<td>${v.count == null ? '—' : num(v.count)}</td><td><button class="askPrice" onclick="detail('${i.id}')"><b>${active ? rub(v.minimum) : '—'}</b><small>${v.last ? 'Снимок ' + v.last[0].slice(8, 10) + '.' + v.last[0].slice(5, 7) : 'Нет данных'}</small></button></td>
<td>—</td><td><div class="actions"><button class="chip" onclick="detail('${i.id}')">${batch.includes(i.id) ? 'Загрузка…' : active ? 'Динамика' : v.last ? 'Без лотов' : 'Проверить'}</button><button class="square" title="Показать график" onclick="focusItem('${i.id}')">${icon('market')}</button></div></td></tr>`;
}
function seasonGraph(points) {
  if (points.length < 2)
    return '<div class="seasonEmpty">Для графика нужно хотя бы два снимка с ценой за выбранный период.</div>';
  const times = points.map((r) => Date.parse(r[0].replace(' ', 'T') + ':00Z')),
    price = points.map((r) => r[1]),
    low = Math.min(...price),
    high = Math.max(...price),
    span = high - low;
  const pts = points.map((r, j) => [
    8 + ((times[j] - times[0]) / (times.at(-1) - times[0])) * 496,
    span ? 121 - ((r[1] - low) / span) * 107 : 67,
  ]);
  return `<div class="seasonPlot"><svg viewBox="0 0 520 140" aria-label="Минимальные цены предложений по снимкам" role="img">
${[14, 67, 121].map((y) => `<path d="M8 ${y}H505" stroke="#413951" stroke-dasharray="4 5"/>`).join('')}
<path d="${path(pts)} L504 133 H8 Z" fill="#ad76ff16"/><path d="${path(pts)}" fill="none" stroke="#c09aff" stroke-width="2.7" stroke-linejoin="round"/>
${pts.map(([x, y], j) => `<circle cx="${x}" cy="${y}" r="4" fill="#d5bcff" stroke="#4b365f" onpointerenter="seasonTip(this,${j})"><title>${points[j][0]} · ${rub(price[j])}</title></circle>`).join('')}</svg>
<div class="between"><small>${points[0][0].slice(8, 10) + '.' + points[0][0].slice(5, 7) + ' ' + points[0][0].slice(11)}</small><small>${points.at(-1)[0].slice(8, 10) + '.' + points.at(-1)[0].slice(5, 7) + ' ' + points.at(-1)[0].slice(11)}</small></div><div class="seasonTip">${points.length} снимков · ${rub(low)} – ${rub(high)}</div></div>`;
}
function seasonTip(node, j) {
  node.closest('.seasonPlot').querySelector('.seasonTip').textContent =
    node.querySelector('title').textContent;
}
function seasonCard(id, mode = 'chart') {
  const { item, stats, minimum, last, points, move } = Season.info(id, seasonDays);
  const spread = stats?.[2] && stats?.[4] ? 100 * (stats[2] / stats[4] - 1) : null;
  return `<div class="seasonCard" data-event="${id}" data-mode="${mode}">
<div class="between"><div class="flex">${pic(id)}<div><b>${esc(item.name)}</b><small>${isPass(id) ? 'Пропуски' : 'Ивенты'} · STALCASH</small></div></div><div class="rSeg">${[1, 7, 30].map((n) => `<button aria-pressed="${n === seasonDays}" onclick="setSeasonDays(${n})">${n === 1 ? '24 ч' : n + ' д.'}</button>`).join('')}</div></div>
<div class="seasonPrice"><strong>${minimum ? rub(minimum) : last ? 'Нет лотов' : 'Нет цены'}</strong> ${move == null ? '' : radarBadge(pct(move), color(move))}</div>
<small>Минимум предложений${last ? ' · ' + last[0] : ''} · ${Season.status(id)}</small>
${seasonGraph(points)}
<div class="seasonSummary">${[7, 30].map((n, j) => `<div><small>Медиана · ${n} д.</small><b>${moneyUnit(stats?.[2 + j * 2])}</b><small>${stats ? 'Сделок · ' + num(stats[3 + j * 2]) : 'Нет сводки'}</small></div>`).join('')}<div><small>7 д. к 30 д.</small><b>${spread == null ? '—' : radarPct(spread)}</b><small>по медианам</small></div></div>
<small>${stats ? 'Сводка продаж · ' + stats[0] : 'Статистика продаж недоступна'}</small>
${
  mode === 'detail'
    ? `<details class="seasonHistory"><summary>Все снимки · ${item.history.length}</summary>${item.history
        .slice()
        .reverse()
        .map((r) => line(r[0], r[1] ? rub(r[1]) : 'Нет лотов'))
        .join(
          '',
        )}</details><p>Тренд сравнивает первый и последний доступные минимумы в выбранном окне до даты последнего снимка. Медианы сделок показаны отдельно. Минимумы берутся из карточки и блока похожих товаров STALCASH. Сверьте размер лота в игре. Автоподбор перепродажи для этих сводок отключён.</p><input aria-label="Источник" readonly value="https://stalcash.ru/item/${item.slug}" onclick="this.select()">`
    : ''
}
<div class="seasonActions">${mode !== 'detail' ? `<button class="link" onclick="detail('${id}')">История →</button>` : `<button class="btn" onclick="if(Radar.watch.includes('${id}')||Radar.watch.length<16){Radar.toggle('${id}');refreshSeason()}else toast('Лимит наблюдения — 16')">${Radar.watch.includes(id) ? 'Убрать из наблюдения' : 'Наблюдать'}</button>`}
${!window.marketDemo ? `<button class="link" onclick="enqueue(['${id}'],true);refreshSeason()">${icon('refresh', 15)} Обновить</button>` : ''}</div></div>`;
}
function refreshSeason() {
  for (const el of document.querySelectorAll('.seasonCard[data-event]')) {
    const expanded = el.querySelector('details')?.open;
    const mode = el.dataset.mode,
      id = el.dataset.event;
    const updated = seasonCard(id, mode);
    if (el.seasonView === updated) return;
    const next = document.createElement('template');
    next.innerHTML = updated;
    const newCard = next.content.firstElementChild;
    newCard.seasonView = updated;
    el.replaceWith(newCard);
    if (expanded && mode === 'detail' && modal.open) modal.querySelector('.seasonHistory').open = true;
  }
}
function setSeasonDays(n) {
  seasonDays = n;
  refreshSeason();
  if (!tab && group === 'events') recommend();
  for (const el of document.querySelectorAll('.seasonPlot svg'))
    motion(el, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], 270);
}
function eventDetail(id, refresh) {
  selectedDetail = id;
  if (refresh) enqueue([id]);
  popup('Динамика цен', seasonCard(id, 'detail'));
}
function showEvents() {
  if (tab !== 0) nav(0);
  search = filter = order = '';
  group = 'events';
  chosen = 'j0gv7';
  onlyFav = false;
  page = 0;
  direction = -1;
  save('compact', false);
  overview();
  requestPage();
  window.scrollTo(0, 0);
  reveal($('panel'));
}

function seasonRank(id) {
  if (id === 'j0gv7') return -1;
  if (!Season.has(id)) return 20;
  const s = Season.info(id);
  return s.minimum ? Number(s.item.name.match(/\d+/)?.[0] || 0) : 30;
}
function addSeasonItem() {
  popup(
    'Добавить предмет ивента',
    `<form class="stack" id="seasonForm"><p class="note">Вставьте ссылку на карточку предмета STALCASH. При отсутствии продаж в истории будут прочерки.</p><label class="field">Ссылка<input type="url" required id="seasonUrl" maxlength="225" placeholder="https://stalcash.ru/item/…"></label><label class="field">Название<input id="seasonName" required maxlength="100"></label><small class="down" id="seasonError"></small><button class="primary">Добавить в ивенты</button></form>`,
  );
  $('seasonForm').onsubmit = (e) => {
    e.preventDefault();
    const slug = $('seasonUrl')
        .value.trim()
        .match(/^https:\/\/stalcash\.ru\/item\/([a-z0-9-]+)\/?$/)?.[1],
      id = Season.slugID(slug),
      name = $('seasonName').value.trim();
    if (!id || !name) {
      $('seasonError').textContent = 'Укажите название и прямую ссылку на карточку STALCASH';
      return;
    }
    if (Season.has(id) && Season.items[id].slug !== slug) {
      $('seasonError').textContent = 'Этот ID уже занят другой карточкой';
      return;
    }
    if (get(id) && !Season.has(id)) {
      $('seasonError').textContent = 'Этот предмет есть в основном каталоге · ' + get(id).name;
      return;
    }
    if (!get(id)) {
      if (Object.keys(Season.items).length >= 150 || !Season.install({ slug, name })) {
        $('seasonError').textContent = 'Не удалось добавить карточку';
        return;
      }
      Season.items[id].manual = true;
      save('season301', Season.items);
    }
    modal.close();
    chosen = id;
    search = id;
    group = 'events';
    filter = order = '';
    page = 0;
    onlyFav = false;
    overview();
    toggleOverview(false);
    enqueue([id]);
    if (window.marketDemo) toast('Сетевые карточки загружаются в Windows');
  };
}

function seasonWatch() {
  const rows = Object.keys(Season.items)
    .filter((id) => !isPass(id))
    .map((id) => ({ id, ...Season.info(id, seasonDays) }))
    .filter((x) => x.move != null)
    .sort((a, b) => Math.abs(b.move) - Math.abs(a.move))
    .slice(0, 5);
  return `<div class="between"><div class="flex"><span class="accent flex">${icon('market', 21)}</span><h2>Движение цен</h2></div><small>${seasonDays === 1 ? '24 ч' : seasonDays + ' д.'}</small></div>
<p class="note">Самые заметные изменения минимума за доступный период</p>
${rows.map(({ id, item, move, minimum, points }) => `<button class="recommend seasonPick" onclick="focusItem('${id}')" aria-pressed="${chosen === id}"><div class="flex">${pic(id)}<div><b>${esc(item.name)}</b><small>${points[0][0].slice(8, 10)}.${points[0][0].slice(5, 7)} – ${points.at(-1)[0].slice(8, 10)}.${points.at(-1)[0].slice(5, 7)}</small></div></div><div class="right"><b class="${color(move)}">${pct(move)}</b><small>${rub(minimum)}</small></div></button>`).join('') || '<p class="note">За выбранный период у каждого предмета меньше двух цен.</p>'}
<p class="note">Изменение цены предложения не гарантирует продажу. Выберите строку для просмотра графика.</p>`;
}
