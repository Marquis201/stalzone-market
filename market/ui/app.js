'use strict';
const $ = (s) => document.getElementById(s),
  main = $('main'),
  modal = $('modal'),
  paths = {
    market: 'M3 19V5M3 19H21M6 14l5-5 4 3 6-7',
    calc: 'M5 2h14v20H5z M8 6h8v3H8z M9 13h.1m3 0h.1m3 0h.1M9 17h.1m3 0h.1m3 0h.1',
    star: 'M12 2l3 6.5 7 .9-5.2 5 1.4 7L12 18l-6.2 3.4 1.4-7-5.2-5 7-.9z',
    gear: 'M3 7l9-5 9 5-9 5z M3 7v10l9 5 9-5V7M12 12v10 M7.5 4.5l9 5',
    book: 'M5 3h15v18H5a2 2 0 010-4h15M3 19V5a2 2 0 012-2M8 8h7',
    money: 'M19 8V5H5a2 2 0 000 4h16v11H5a2 2 0 01-2-2V7 M21 13h-6v4h6',
    settings: 'M3 6h5m5 0h8M3 18h10m5 0h3M8 3h5v6H8zM13 15h5v6h-5z',
    refresh: 'M20 5v6h-6M4 19v-6h6M20 11a8 8 0 00-14-5M4 13a8 8 0 0014 5',
    search: 'M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-2 6 6 6',
    info: 'M22 12a10 10 0 11-20 0 10 10 0 0120 0zM12 11v5m0-9v.4',
    x: 'M6 6l12 12M18 6 6 18',
    plus: 'M12 4v16M4 12h16',
    down: 'M6 9l6 6 6-6',
    target:
      'M21 12a9 9 0 11-18 0 9 9 0 0118 0zM16 12a4 4 0 11-8 0 4 4 0 018 0zM12 1v4M12 19v4M1 12h4M19 12h4',
  };
const icon = (k, s = 18, fill = false) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`;
const num = (n, d = 0) => Number(n).toLocaleString('ru-RU', { maximumFractionDigits: d }),
  rub = (n) => num(n) + ' ₽',
  pct = (n) => (Math.abs(n) < 0.05 ? '0%' : (n > 0 ? '+' : '') + num(n, 1) + '%'),
  color = (n) => (n < 0 ? 'down' : n > 0 ? 'up' : 'muted'),
  signed = (n) => (n > 0 ? '+' : '') + rub(n),
  esc = (s) =>
    String(s)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;'),
  dt = (t) =>
    new Date(t).toLocaleString('ru-RU', {
      timeZone: 'Europe/Moscow',
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }),
  pic = (id, cl = '') =>
    Season.has(id)
      ? seasonIcon(id, cl)
      : get(id)?.img === 0
        ? `<span class="itempic ${cl}">${icon('gear', 26)}</span>`
        : `<img class="itempic ${cl}" src="${id}.webp" alt="">`;
function read(k, d) {
  try {
    return JSON.parse(localStorage.getItem('zm.' + k)) ?? d;
  } catch {
    return d;
  }
}
function save(k, d) {
  try {
    localStorage.setItem('zm.' + k, JSON.stringify(d));
  } catch {
    toast('Нет доступа к локальному хранилищу');
  }
}
let tm;
function toast(t) {
  clearTimeout(tm);
  $('toast').textContent = t;
  $('toast').style.display = 'block';
  tm = setTimeout(() => ($('toast').style.display = 'none'), 4400);
}
function motion(node, frames, duration = 175) {
  if (node?.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    node.animate(frames, { duration, easing: 'cubic-bezier(.22,.75,.3,1)' });
}
function reveal(node) {
  motion(node, [
    { opacity: 0.45, transform: 'translateY(5px)' },
    { opacity: 1, transform: 'translateY(0)' },
  ]);
}
function graphTransition() {
  motion(
    $('graph')?.querySelector('svg') || document.querySelector('.depth'),
    [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
    300,
  );
}
function setPeriod(value) {
  if (value === period) return;
  period = value;
  chart();
  graphTransition();
}
function start() {
  $('settings').innerHTML = icon('settings', 21);
  document.addEventListener('keydown', (e) => {
    if (
      tab ||
      modal.open ||
      e.key !== '/' ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      e.target.matches('input,select,textarea')
    )
      return;
    e.preventDefault();
    $('query').focus();
    $('query').select();
  });
  modal.addEventListener('click', (e) => {
    if (e.target !== modal) return;
    const r = modal.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) modal.close();
  });
  render();
  mobileStart();
  radarStart();
  setInterval(() => {
    if (tab === 2 && !document.hidden) renderBuildPrices();
    if (tab === 6 && !document.hidden) Donate.refresh();
    if (!tab && modal.open && $('quoteDetail')) detail(selectedDetail, false);
    if (!tab && !modal.open) {
      table();
      recommend();
      stamp();
      chart();
    }
  }, 60000);
}
function nav(n) {
  const previous = tab;
  tab = n;
  render();
  if (n !== previous)
    motion(
      main,
      [
        { opacity: 0.4, transform: 'translateX(' + Math.sign(n - previous) * 9 + 'px)' },
        { opacity: 1, transform: 'none' },
      ],
      210,
    );
  if (!tab) sync(true);
  if (tab === 5) Radar.sync();
  window.scrollTo(0, 0);
}
function render() {
  $('nav').innerHTML = [0, 5, 1, 6, 2, 3, 4]
    .map(
      (n) =>
        `<button class="${tab === n ? 'on' : ''}" onclick="nav(${n})">${icon(['market', 'calc', 'gear', 'book', 'info', 'pulse', 'dc'][n])}${['Аукцион', 'Перекуп', 'Сборки', 'Журнал', 'Советы', 'Аналитика', 'Донат'][n]}</button>`,
    )
    .join('');
  $('budget').innerHTML = icon('money', 20) + rub(account().free);
  [overview, calculator, build, logbook, guidePage, radarPage, Donate.render][tab]();
}
function syncState() {
  if ($('sync')) {
    $('sync').disabled = busy;
    $('sync').innerHTML = icon('refresh') + (busy ? 'Обновление…' : 'Обновить');
    if (busy) $('sync').firstChild.classList.add('spin');
  }
}
function star(id) {
  return `<button title="Избранное" aria-label="Избранное" aria-pressed="${fav.includes(id)}" class="square ${fav.includes(id) ? 'starred' : ''}" onclick="toggle('${id}')">${icon('star', 18, fav.includes(id))}</button>`;
}
function pointPath(vals, w, h, top = 0, x = 0) {
  let l = Math.min(...vals),
    span = Math.max(...vals) - l;
  return vals.map((v, j) => [
    x + (w * j) / Math.max(1, vals.length - 1),
    top + h * (span ? 1 - (v - l) / span : 0.5),
  ]);
}
const path = (pts) => pts.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(2) + ' ' + y.toFixed(2)).join('');
let visible = [],
  pageSize = 15,
  listPages = 1;
function toggleOverview(hide) {
  $('insights').hidden = hide;
  $('compact').setAttribute('aria-expanded', String(!hide));
  $('compact').innerHTML = icon('market', 16) + (hide ? 'Показать обзор' : 'Скрыть обзор');
  save('compact', hide);
  if (!hide) {
    chart();
    reveal($('insights'));
  }
}
function resetFilters() {
  search = group = filter = order = '';
  direction = -1;
  onlyFav = false;
  for (const id of ['query', 'group', 'filter', 'sortMobile']) $(id).value = '';
  resetList();
  $('query').focus();
}
function overview() {
  main.innerHTML = `<div class="title between"><div class="seasonHead"><h1>Аукцион</h1><button id="seasonSwitch" aria-pressed="${group === 'events'}" onclick="if(group==='events')resetFilters();else showEvents()">${icon('present', 17)} Ивенты</button></div><div class="flex"><span class="note" id="stamp"></span><button class="btn" aria-controls="insights" id="compact" onclick="toggleOverview(!$('insights').hidden)"></button><button class="btn" id="sync"  onclick="sync()"></button></div></div>
<div class="grid" id="insights"><section id="chart" class="card pad"></section><section id="watch" class="card pad mist"></section></div>
<section class="card panel" id="panel"><div class="bar"><div class="search">${icon('search')}<input type="search" id="query" placeholder="Название или ID" aria-label="Поиск" oninput="search=this.value;resetList()" onkeydown="if(event.key==='Enter'&&visible.length){event.preventDefault();detail(visible[0])}" ></div>
<select aria-label="Категория" id="group" onchange="group=this.value;resetList()"><option value="">Все категории</option>${Object.entries(
    groups,
  )
    .map(([k, v]) => `<option value="${k}">${v}</option>`)
    .join('')}</select>
<select aria-label="Фильтр" id="filter" onchange="filter=this.value;resetList()"><option value="">Все предметы</option><option value="traded">Были сделки за 7 д</option><option value="deals">Прошли отбор</option><option value="afford">По бюджету</option><option value="grow">Растут за 7 д</option><option value="fall">Падают за 7 д</option><option value="tools">Улучшение</option></select><button class="btn" id="fav" onclick="onlyFav=!onlyFav;resetList()">${icon('star', 17)} Избранное</button><button class="btn" id="reset" onclick="resetFilters()">Сбросить</button></div>
<div id="seasonNotice" hidden></div><div id="paging" class="between"></div>
<select id="sortMobile" aria-label="Сортировка" onchange="order=this.value;direction=['ask','weekly'].includes(order)?1:-1;resetList()"><option value="">По умолчанию</option><option value="profit">По прибыли</option><option value="count">По числу сделок</option><option value="move">По росту</option><option value="weekly">По цене за неделю</option><option value="ask">По выкупу за штуку</option></select><div class="scroller" id="table"></div><div id="more" class="between"></div></section>`;
  toggleOverview(read('compact', false));
  $('query').value = search;
  $('group').value = group;
  $('filter').value = filter;
  $('sortMobile').value = order;
  syncState();
  stamp();
  chart();
  recommend();
  table();
}
function stamp() {
  if (group === 'events') {
    $('stamp').textContent = window.marketDemo ? 'Архив ивентов · декабрь 2026' : 'Цены ивентов · STALCASH';
    return;
  }
  if (!indexTime) {
    $('stamp').textContent = 'Нет сводки';
    return;
  }
  $('stamp').textContent =
    (failed.has('summary') || !fresh(indexTime, 1800000, Date.now()) ? 'Архив · ' : 'Сводка · ') +
    dt(indexTime) +
    ' МСК';
}
function resetList() {
  page = 0;
  if (group === 'events' && !search && !Season.matches(get(chosen))) {
    chosen = 'j0gv7';
    toggleOverview(false);
  }
  table();
  if (document.activeElement !== $('query')) reveal($('table'));
  requestPage();
}
function requestPage() {
  clearTimeout(lookupTimer);
  lookupTimer = setTimeout(() => {
    if (!tab && filter !== 'deals')
      enqueue([
        ...(group === 'events' ? [Season.catalogKey] : []),
        ...visible.filter((id) => get(id).listed || get(id).idx || visible.length === 1),
      ]);
  }, 550);
}
function jump(n) {
  page = Math.max(0, Math.min(listPages - 1, n));
  table();
  requestPage();
  reveal($('table'));
  $('panel').scrollIntoView({ block: 'start' });
}
function toggle(id) {
  fav = fav.includes(id) ? fav.filter((x) => x !== id) : [...fav, id];
  save('fav', fav);
  table();
  chart();
}
function focusItem(id) {
  chosen = id;
  historyOnly = false;
  toggleOverview(false);
  table();
  enqueue([id]);
  graphTransition();
  $('chart').scrollIntoView({
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    block: 'center',
  });
}
function recommend() {
  $('watch').dataset.season = String(group === 'events');
  if (group === 'events') {
    $('watch').innerHTML = seasonWatch();
    return;
  }
  const set = [...detailed.keys()].map((id) => analyze(get(id)));
  const picks = set.filter((i) => i.ok).sort((a, b) => b.stress - a.stress || b.sales - a.sales);
  const list = (
    picks.length
      ? picks
      : set
          .filter(
            (i) => !i.stale && i.cap > 0 && i.similar && i.sales >= cfg.min && i.other && i.risk === 'Ждать',
          )
          .sort((a, b) => b.sales - a.sales)
  ).slice(0, 3);
  $('watch').innerHTML =
    `<div class="between"><div class="flex"><span class="accent flex">${icon('target', 22)}</span><h2>${picks.length ? 'К проверке' : 'Наблюдение'}</h2></div><button class="square" title="Принцип подбора" onclick="guide()">${icon('info')}</button></div>
 <p style="margin:5px 0 8px">${picks.length ? 'Прибыль при снижении цены' : 'Нет подходящих лотов. ' + (list.length ? 'Цели выкупа за пачку' : 'Проверь свежесть и лимиты')} · проверено ${set.filter((i) => !i.stale).length}</p>
 ${list.map((i) => `<button class="recommend" onclick="detail('${i.id}')"><div class="flex">${pic(i.id)}<div><b>${esc(i.name)}</b><small>${num(i.amount)} шт. · ${num(i.sales)} сделок/сут.</small></div></div><div class="right"><b class="money ${i.ok ? 'up' : 'accent'}">${i.ok ? signed(i.stress) : 'до ' + rub(i.cap)}</b><small>${i.ok ? 'Выкуп ' + rub(i.buy) : 'Ждать'}</small></div></button>`).join('') || `<div class="tile sp">Для начала открой «Ресурсы» и выбери предмет с частыми продажами. Проверь размер пачки и время обновления.</div>`}
 <div class="between sp"><span class="dim">Лимит на лот</span><button class="link" onclick="settings()">${rub(account().max)}</button></div><button class="btn sp" style="width:100%" onclick="scanPopular()" ${busy ? 'disabled' : ''}>${busy ? 'Осталось запросов · ' + (batch.length + pending.length) : 'Проверить 30 ходовых позиций'}</button>`;
}
function scanPopular() {
  const ids = market
    .filter(
      (i) => i.idx && ['resources', 'consumables', 'ammo', 'repair', 'grenades', 'plates'].includes(i.group),
    )
    .sort((a, b) => b.idx.count - a.idx.count)
    .slice(0, 30)
    .map((i) => i.id);
  if (!ids.length) return toast('Обнови сводку аукциона');
  enqueue(ids, true);
  recommend();
}
function sortBy(k) {
  direction = order === k ? -direction : k === 'ask' || k === 'weekly' ? 1 : -1;
  order = k;
  $('sortMobile').value = order;
  resetList();
}
const moneyUnit = (v) => (v == null ? '—' : num(v, 2) + ' ₽');
function table() {
  if ($('watch').dataset.season !== String(group === 'events')) stamp();
  if ($('watch').dataset.season !== String(group === 'events') || group === 'events') recommend();
  $('seasonSwitch').setAttribute('aria-pressed', String(group === 'events'));
  $('seasonNotice').hidden = group !== 'events';
  if (group === 'events')
    $('seasonNotice').innerHTML =
      `<span>STALCASH · Для подарков и кейсов тренд показан по минимумам за доступную часть недели. Нажмите на предмет, чтобы посмотреть даты и медианы продаж.${Season.missing.has(Season.catalogKey) ? ' Список не обновился. Показаны сохранённые предметы.' : ''}</span><button class="link" onclick="addSeasonItem()">+ По ссылке</button>`;

  let key = fold(search),
    t = Date.now(),
    max = account().max;
  let list = market.filter(
    (i) =>
      (!key || i.keys.includes(key)) &&
      (!group || (group === 'events' ? Season.matches(i) : group === i.group)) &&
      (!onlyFav || fav.includes(i.id)) &&
      (!filter ||
        {
          traded: Season.has(i.id) ? Season.info(i.id).count > 0 : !!i.idx,
          grow: (Season.has(i.id) ? Season.info(i.id).move : i.idx?.move) > 0,
          fall: (Season.has(i.id) ? Season.info(i.id).move : i.idx?.move) < 0,
          afford: !!i.q,
          deals: !!i.q,
          tools: /инструмент|запчаст/.test(i.keys),
        }[filter]),
  );
  const cache = new Map(),
    analysis = (i) => {
      if (!cache.has(i.id)) cache.set(i.id, analyze(i, t, max));
      return cache.get(i.id);
    };
  if (filter === 'deals')
    list = list.filter((i) => analysis(i).ok).sort((a, b) => analysis(b).stress - analysis(a).stress);
  if (filter === 'afford')
    list = list.filter((i) => !analysis(i).offersStale && analysis(i).buy && analysis(i).buy <= max);
  if (order) {
    const value = (i) =>
      Season.has(i.id)
        ? Season.info(i.id)[order === 'ask' ? 'minimum' : order]
        : ['ask', 'profit'].includes(order)
          ? i.q && !analysis(i).offersStale
            ? analysis(i)[order]
            : null
          : i.idx?.[order];
    list.sort((a, b) => {
      let x = value(a),
        y = value(b);
      return x == null || y == null ? Number(x == null) - Number(y == null) : direction * (x - y);
    });
  }
  if (group === 'events' && !order && !key) list.sort((a, b) => seasonRank(a.id) - seasonRank(b.id));
  if (key && !order) {
    const priority = (i) =>
      i.id === key ? 0 : fold(i.name) === key ? 1 : fold(i.name).startsWith(key) ? 2 : 3;
    list.sort((a, b) => priority(a) - priority(b));
  }
  listPages = Math.max(1, Math.ceil(list.length / pageSize));
  page = Math.min(page, listPages - 1);
  const part = list.slice(page * pageSize, (page + 1) * pageSize).map(analysis);
  visible = part.map((i) => i.id);
  $('reset').disabled = !(search || group || filter || onlyFav || order);
  $('fav').setAttribute('aria-pressed', String(onlyFav));
  $('fav').classList.toggle('active', onlyFav);
  const buttons = `<div class="flex pager"><button class="btn" aria-label="Назад" onclick="jump(page-1)" ${page ? '' : 'disabled'}>‹</button><span>${page + 1} / ${listPages}</span><button class="btn" aria-label="Дальше" onclick="jump(page+1)" ${page + 1 < listPages ? '' : 'disabled'}>›</button></div>`;
  const seasonalPage = part.some((i) => Season.has(i.id));
  $('paging').innerHTML =
    `<span class="note"><b id="count">${list.length ? num(page * pageSize + 1) + '–' + num(page * pageSize + part.length) : '0'} из ${num(list.length)}</b> · ${filter === 'deals' || filter === 'afford' || ['ask', 'profit'].includes(order) ? 'По загруженным лотам' : seasonalPage ? 'Минимумы и медианы ивентов по данным STALCASH' : 'Цены за штуку'}</span>` +
    buttons;
  $('more').innerHTML =
    listPages > 1 ? `<button class="link" onclick="jump(0)">В начало</button>` + buttons : '';
  const markup = list.length
    ? `<table><thead><tr><th>Предмет</th>${[
        ['weekly', 'Цена / 7 д'],
        ['move', 'Тренд / 7 д'],
        ['count', 'Сделки / 7 д'],
        ['ask', seasonalPage ? 'Мин. цена' : 'Выкуп / шт.'],
        ['profit', 'Прогноз / лот'],
      ]
        .map(
          ([k, t]) =>
            `<th><button onclick="sortBy('${k}')">${t}${order === k ? (direction > 0 ? ' ↑' : ' ↓') : ''}</button></th>`,
        )
        .join('')}<th>Лоты</th></tr></thead><tbody>${part.map(marketRow).join('')}</tbody></table>`
    : `<div class="empty">${onlyFav && !fav.length ? 'Нажми на звезду рядом с предметом, чтобы добавить его в избранное.' : filter === 'deals' || filter === 'afford' ? 'Среди загруженных лотов нет подходящих.' : 'По этим условиям ничего не найдено.'}<br><button class="link sp" onclick="resetFilters()">Сбросить фильтры</button></div>`;
  if ($('table').lastMarkup !== markup) {
    $('table').innerHTML = markup;
    $('table').lastMarkup = markup;
    cardLabels();
  }
}
function badge(code, text = rarityName(code)) {
  return `<span class="grade grade-${Number.isInteger(code) && rarities[code] ? code : 'unknown'}">${esc(text)}</span>`;
}
function itemRank(i) {
  return i.rank && ranks[i.rank]
    ? badge(['', 'NEWBIE', 'STALKER', 'VETERAN', 'MASTER', 'LEGEND'].indexOf(i.rank), ranks[i.rank])
    : '';
}
function offerLabel(i) {
  if (!i.restricted || !i.selected) return '';
  const o = i.selected;
  if (o[4] == null && i.group !== 'artefacts') return o[5] > 0 ? '+' + o[5] : '';
  return badge(o[4], rarityName(o[4]) + (o[5] != null ? ' +' + o[5] : ''));
}
function marketRow(i) {
  if (Season.has(i.id)) return seasonRow(i);
  const loading = batch.includes(i.id) || pending.includes(i.id);
  const hasOffer = !i.offersStale && i.buy;
  const state = loading ? 'Загрузка…' : i.offersStale ? i.risk : i.restricted && i.buy ? 'Варианты' : i.risk;
  const profit = !i.stale && i.profit != null;
  return `<tr class="${i.id === chosen ? 'select' : ''}"><td><div class="flex">${star(i.id)}<button class="item" title="Открыть лоты" onclick="detail('${i.id}')">${pic(i.id)}<div><b>${esc(i.name)}</b><small>${groups[i.group]} · ${i.id} ${itemRank(i)}</small></div></button></div></td>
  <td>${moneyUnit(i.idx?.weekly)}</td>
  <td class="${color(i.idx?.move)}"><span class="value">${i.idx?.move != null ? pct(i.idx.move) : '—'}</span></td>
  <td>${i.idx ? num(i.idx.count) : '—'}</td>
  <td><button class="askPrice" onclick="detail('${i.id}')"><b>${hasOffer ? moneyUnit(i.ask) : '—'}</b><small>${hasOffer ? offerLabel(i) || (i.amount > 1 ? num(i.amount) + ' шт. · ' + rub(i.buy) : '') : ''}</small></button></td>
  <td class="${profit && (i.ok || i.profit < 0) ? color(i.profit) : ''}">${profit ? signed(i.profit) : '—'}</td>
  <td><div class="actions"><button class="chip ${i.ok ? 'up' : ''}" onclick="detail('${i.id}')">${state}</button><button class="square" title="Показать график" aria-label="График · ${esc(i.name)}" onclick="focusItem('${i.id}')">${icon('market', 16)}</button></div></td></tr>`;
}
function chooseMarket(calc = false) {
  popup(
    'Выбери предмет',
    `<input type="search" id="pick" placeholder="Название или ID" style="width:100%"><div id="choices" class="picker sp"></div>`,
    true,
  );
  const update = () => {
    $('choices').innerHTML =
      market
        .filter((i) => i.keys.includes(fold($('pick').value)))
        .slice(0, 60)
        .map(
          (i) =>
            `<button onclick="modal.close();${calc ? 'openCalc' : 'focusItem'}('${i.id}')">${pic(i.id)}<span>${esc(i.name)}<br><small>${i.id}</small></span></button>`,
        )
        .join('') || 'Ничего не найдено';
  };
  $('pick').oninput = update;
  update();
  $('pick').focus();
}

let historyOnly = false;
function priceLevels(i, historyLabel) {
  const levels = i.variants.filter((o) => o[4] === i.selected[4]).sort((a, b) => a[5] - b[5]);
  const top = Math.max(...levels.map((o) => o[0] / o[1]));
  $('chart').innerHTML =
    `<div class="between"><div class="flex">${pic(i.id, 'leadpic')}<div><button onclick="chooseMarket()"><h3>${esc(i.name)}</h3>${icon('down', 16)}</button><div class="dim">Минимальный выкуп · ${offerLabel(i)}</div></div></div>${star(i.id)}</div>
  <div class="flex sp"><span class="big">${moneyUnit(i.ask)}</span><button class="btn chartLots" onclick="detail('${i.id}')">Лоты</button></div>
  <div class="depth">${levels.map((o) => `<button aria-pressed="${o === i.selected}" onclick="variants.set('${i.id}','${variant(o)}');chart();table();reveal(document.querySelector('#chart .big'))"><span>${o[5] == null ? '—' : '+' + o[5]}</span><span class="track"><span style="width:${(100 * o[0]) / o[1] / top}%"></span></span><b>${moneyUnit(o[0] / o[1])}</b></button>`).join('')}</div>
  <div class="dim">Цены по заточке. Для выбранного варианта нет отдельной истории.</div>
  ${i.series.length ? `<button class="link sourceHistory" onclick="historyOnly=true;chart()">${historyLabel} →</button>` : ''}`;
}
function chart() {
  if ($('insights').hidden) return;
  if (Season.has(chosen)) {
    const node = $('chart').querySelector('.seasonCard');
    const markup = seasonCard(chosen);
    if (node?.seasonView !== markup) {
      $('chart').innerHTML = markup;
      $('chart').firstElementChild.seasonView = markup;
    }
    return;
  }
  const i = analyze(get(chosen)),
    s = i.series,
    vals = s.map((e) => e[1]),
    last = s.at(-1),
    delta = i.trend;
  const cell = i.q?.cell,
    quality = i.q?.chartQuality ?? cell?.qlt;
  const bucket = String(cell?.bucket ?? '').match(/^([0-9]+)(?:-([0-9]+))?$/);
  let labelText =
    quality != null
      ? 'История · ' +
        badge(quality) +
        (bucket ? ' · +' + bucket[1] + (bucket[2] ? '…+' + bucket[2] : '') : '')
      : i.restricted
        ? 'История всех вариантов'
        : 'Медиана за штуку';
  if (i.q && i.stale) labelText += ' · архив';
  const differs =
    i.selected &&
    quality != null &&
    (i.selected[4] !== quality ||
      (bucket && (i.selected[5] < +bucket[1] || i.selected[5] > +(bucket[2] ?? bucket[1]))));
  if (differs && !i.offersStale && !historyOnly) return priceLevels(i, labelText);
  if (differs && !i.offersStale)
    labelText += `<div><button class="link" onclick="historyOnly=false;chart()">← Выкуп · ${offerLabel(i)}</button></div>`;
  $('chart').innerHTML =
    `<div class="between"><div class="flex">${pic(i.id, 'leadpic')}<div><button onclick="chooseMarket()"><h3>${esc(i.name)}</h3>${icon('down', 16)}</button><div class="dim">${labelText}</div></div></div><div class="seg">${['day', 'week', 'month'].map((k, j) => `<button onclick="setPeriod('${k}')" class="${period === k ? 'on' : ''}">${['24 ч', '7 д', '30 д'][j]}</button>`).join('')}</div></div><div class="flex" style="margin:15px 0 6px"><span class="big">${last ? moneyUnit(last[1]) : '—'}</span><span class="chip ${color(delta)}">${delta == null ? '—' : pct(delta)}</span>${star(chosen)}<button class="btn chartLots" onclick="detail('${i.id}')">Лоты</button></div><div class="chart" id="graph"></div>`;

  if (!s.length) {
    $('graph').innerHTML =
      `<div class="empty">${pending.includes(i.id) || batch.includes(i.id) ? 'Загружаю график…' : failed.has(i.id) ? 'Не удалось загрузить историю.' : i.q?.absent ? 'Предмет вне аукциона.' : 'Нет завершённых сделок за период.'}<br><button class="link sp" onclick="detail('${i.id}')">Открыть карточку</button></div>`;
    return;
  }
  const g = $('graph'),
    w = Math.max(270, g.clientWidth),
    h = 206,
    l = 7,
    r = w - (Math.max(...vals) > 999999 ? 87 : 65),
    b = 169,
    pts = pointPath(vals, r - l, b - 16, 9, l),
    max = Math.max(...vals),
    min = Math.min(...vals);

  const times = s.map((p) => Date.parse(p[0])),
    duration = times.at(-1) - times[0];
  pts.forEach((v, j) => (v[0] = duration ? l + ((r - l) * (times[j] - times[0])) / duration : (r + l) / 2));
  const line = path(pts);
  const label = (t) =>
    period === 'day'
      ? new Date(t).toLocaleTimeString('ru-RU', {
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'Europe/Moscow',
        })
      : new Date(t)
          .toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', timeZone: 'Europe/Moscow' })
          .replace('.', '');
  g.innerHTML = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><defs><linearGradient id="wash" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#a66cff" stop-opacity=".24"/><stop offset="1" stop-color="#a66cff" stop-opacity="0"/></linearGradient></defs>
 ${(max === min ? [2] : [0, 1, 2, 3, 4]).map((j) => `<path d="M${l} ${9 + j * 38.25}H${r}" stroke="#383044" stroke-dasharray="4 5"/><text x="${w}" y="${13 + j * 38.25}" text-anchor="end">${num(max - ((max - min) * j) / 4, max < 1000 ? 1 : 0)}</text>`).join('')}
 ${s.length > 1 ? `<path fill="url(#wash)" d="${line} L${r} ${b + 6} H${l}Z"/>` : ''}<path d="${line}" fill="none" stroke="#b989ff" stroke-linejoin="round" stroke-width="2.6"/>
 ${(s.length === 1 ? [2] : s.length < 5 ? [0, 4] : w < 410 ? [0, 2, 4] : [0, 1, 2, 3, 4])
   .map((j) => {
     let k = Math.round(((s.length - 1) * j) / 4);
     return `<text x="${pts[k][0]}" y="200" text-anchor="${j === 0 ? 'start' : j === 4 ? 'end' : 'middle'}">${label(s[k][0])}</text>`;
   })
   .join('')}
 <circle cx="${pts.at(-1)[0]}" cy="${pts.at(-1)[1]}" r="8" fill="#b989ff40"/><circle cx="${pts.at(-1)[0]}" cy="${pts.at(-1)[1]}" r="4" fill="#b989ff"/><g id="mark"></g></svg><div class="tip" id="tip" hidden></div>`;
  let pointIndex = s.length - 1;
  g.tabIndex = 0;
  g.setAttribute('aria-label', 'История цен. Используй стрелки влево и вправо, чтобы посмотреть сделки.');
  g.onkeydown = (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    pointIndex =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? s.length - 1
          : Math.max(0, Math.min(s.length - 1, pointIndex + (e.key === 'ArrowRight' ? 1 : -1)));
    const rect = g.getBoundingClientRect();
    g.onpointermove({ clientX: rect.left + (pts[pointIndex][0] * rect.width) / w });
  };
  g.onpointermove = (e) => {
    let px = ((e.clientX - g.getBoundingClientRect().left) * w) / g.getBoundingClientRect().width,
      k = pts.reduce((a, p, j) => (Math.abs(p[0] - px) < Math.abs(pts[a][0] - px) ? j : a), 0),
      [x, y] = pts[k],
      v = s[k];
    pointIndex = k;
    $('mark').innerHTML =
      `<path d="M${x} 3V${b}" stroke="#beaed6" stroke-dasharray="3 4"/><circle cx="${x}" cy="${y}" r="5" fill="#c6a0ff"/>`;
    let t = $('tip');
    t.hidden = false;
    t.innerHTML = `<small>${dt(v[0])} МСК</small><br><b>${num(v[1], 2)} ₽</b> · ${num(v[2])} сделок`;
    t.style.left = (x > w / 2 ? Math.max(0, x - t.offsetWidth - 12) : x + 12) + 'px';
  };
  g.onpointercancel = () => {
    if ($('tip')) $('tip').hidden = true;
  };
  g.onblur = g.onpointerleave = () => {
    $('mark').innerHTML = '';
    $('tip').hidden = true;
  };
}
window.onresize = () => {
  if (!tab) chart();
};
function popup(title, body, wide = false) {
  modal.className = wide ? 'wide' : '';
  modal.innerHTML = `<div class="between"><h2>${title}</h2><button class="square" title="Закрыть" onclick="modal.close()">${icon('x', 22)}</button></div><div class="sp">${body}</div>`;
  if (!modal.open) {
    modal.showModal();
    motion(
      modal,
      [
        { opacity: 0, transform: 'translateY(9px) scale(.985)' },
        { opacity: 1, transform: 'none' },
      ],
      190,
    );
  }
  modal.scrollTop = 0;
}
function field(key, label, val, min = 0, max = 1e11, step = 1) {
  return `<label class="field">${label}<input required inputmode="${step === 1 ? 'numeric' : 'decimal'}" type="number" id="${key}" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
}
const line = (label, val, cl = '') =>
    `<div class="line"><span>${label}</span><b class="${cl}">${val}</b></div>`,
  box = (label, val, cl = '') => `<div><small>${label}</small><b class="${cl}">${val}</b></div>`;
function settings() {
  popup(
    'Параметры торговли',
    `<form id="options" class="stack"><div class="two">${field('money', 'Стартовый капитал, ₽', cfg.money, 1)}${field('cap', 'На один лот, %', cfg.cap, 1, 100)}${field('fee', 'Комиссия, %', cfg.fee, 0, 99, 0.01)}${field('roi', 'Целевая доходность, %', cfg.roi, 0, 1000, 0.01)}${field('stress', 'Падение для проверки, %', cfg.stress, 0, 99, 0.01)}${field('min', 'Мин. сделок за сутки', cfg.min, 1, 10000000)}</div><p>Укажи капитал до покупок из журнала. Свободно = старт + прибыль от продаж − стоимость остатков. Комиссию проверь в окне выставления лота.</p><button class="primary">Сохранить</button></form>`,
  );
  $('options').onsubmit = (e) => {
    e.preventDefault();
    for (let key in defaults) cfg[key] = Number($(key).value);
    save('options', cfg);
    modal.close();
    if (tab === 1) {
      $('budget').innerHTML = icon('money', 20) + rub(account().free);
      main.querySelector('.title .btn').innerHTML = icon('settings') + ' Комиссия ' + cfg.fee + '%';
      recalculate();
    } else render();
  };
}
const title = (t, extra = '') => `<div class="between title"><h1>${t}</h1>${extra}</div>`;
function chooseVariant(id, key) {
  if (chosen === id) historyOnly = false;
  variants.set(id, key);
  detail(id, false);
  reveal(document.querySelector('.buyBox'));
  table();
  if (chosen === id) chart();
}
function variantPicker(i) {
  if (!i.restricted || !i.variants.length) return '';
  const choices = new Map();
  for (const o of i.variants) if (!choices.has(o[4])) choices.set(o[4], o);
  const levels = i.variants.filter((o) => i.selected && o[4] === i.selected[4]).sort((a, b) => a[5] - b[5]);
  const showGrade = i.group === 'artefacts' || !choices.has(null) || choices.size > 1;
  return `<section class="variants">
  ${!i.selected ? '<div class="note">Выбранный вариант закончился. Выбери другой.</div>' : ''}
  ${
    showGrade
      ? `<h3>Редкость</h3><div class="rarities">${[...choices.values()]
          .sort((a, b) => (a[4] ?? 999) - (b[4] ?? 999))
          .map(
            (o) =>
              `<button aria-pressed="${i.selected?.[4] === o[4]}" onclick="chooseVariant('${i.id}','${variant(o)}')">${badge(o[4])}<small>от ${moneyUnit(o[0] / o[1])}</small></button>`,
          )
          .join('')}</div>`
      : ''
  }
  ${levels.length || !showGrade ? `<label class="field">Заточка и минимальный выкуп за штуку<select id="level" onchange="chooseVariant('${i.id}',this.value)">${!i.selected ? '<option disabled selected>Выбери уровень</option>' : ''}${(showGrade ? levels : i.variants).map((o) => `<option value="${variant(o)}" ${o === i.selected ? 'selected' : ''}>${o[5] == null ? 'Уровень неизвестен' : '+' + o[5]} · ${moneyUnit(o[0] / o[1])}</option>`).join('')}</select></label>` : ''}
  </section>`;
}
function updateDetail(id) {
  enqueue([id], true);
  if (batch.includes(id) || pending.includes(id)) $('quoteStatus').textContent = 'Обновляю лоты…';
}
function detail(id, refresh = true) {
  if (Season.has(id)) return eventDetail(id, refresh);
  selectedDetail = id;
  if (refresh) enqueue([id]);
  let i = analyze(get(id)),
    q = i.q,
    ready = q && !q.absent;
  const waiting = batch.includes(id) || pending.includes(id);
  const desc = !ready
    ? waiting && !successes.has(id)
      ? 'Запрашиваю лоты…'
      : failed.has(id)
        ? 'Источник не ответил. Повтори через минуту.'
        : 'У источника нет сводки по этому предмету.'
    : i.offersStale
      ? 'Архив лотов. Обнови цены перед покупкой.'
      : !i.buy
        ? 'Нет активных лотов с выкупом для этого варианта.'
        : i.restricted
          ? 'Сверь свойства в игре. Автоподбор для вариантов отключён.'
          : i.stale
            ? 'История устарела. Прогноз временно недоступен.'
            : i.risk;
  const position = refresh ? 0 : modal.scrollTop;
  const expanded = !refresh && $('allOffers')?.open;
  popup(
    esc(i.name),
    `<div id="quoteDetail" class="flex">${pic(id, 'leadpic')}<div><div>${groups[i.group]} · ${id} ${itemRank(i)}</div><div class="note" role="status" id="quoteStatus">${desc}</div></div></div>
 ${variantPicker(i)}
 ${db[id]?.t === 'artefact' ? `<button class="btn sp" onclick="inspectArtifact('${id}')">${icon('gear')} Свойства артефакта</button>` : !i.restricted && ready ? `<button class="btn sp" onclick="modal.close();radarId='${id}';radarTab=0;nav(5)">${icon('pulse')} Прогноз цены</button>` : ''}
 ${i.buy ? `<div class="buyBox"><div><small>${i.offersStale ? 'Архив · ' : ''}Выкуп · ${num(i.amount)} шт.</small><b>${rub(i.buy)}</b></div><div class="right">${offerLabel(i)}<div>${moneyUnit(i.ask)} / шт.</div></div></div>` : ''}
 <div class="lotActions"><button class="btn" onclick="modal.close();focusItem('${id}')">График</button><button class="btn" onclick="updateDetail('${id}')">Обновить</button><button class="primary" onclick="modal.close();openCalc('${id}')">В калькулятор</button></div>
 ${
   i.buy
     ? `<details id="allOffers" ${expanded ? 'open' : ''}><summary>Лоты по цене за штуку · ${num(i.active.reduce((n, o) => n + o[3], 0))}</summary><div class="offers">${i.active
         .map((o) =>
           line(
             num(o[1]) + ' шт. × ' + num(o[3]) + ' лот.',
             rub(o[0]) + ' · ' + moneyUnit(o[0] / o[1]) + '/шт.',
           ),
         )
         .join('')}</div></details>`
     : ''
 }
 ${line('Цена за 7 д' + (i.restricted ? ' · все варианты' : ''), moneyUnit(i.idx?.weekly))}${line('Сделок за 7 д', i.idx ? num(i.idx.count) : '—')}
 ${
   ready
     ? `${line('Сводка лотов', dt(q.loaded) + ' МСК')}${line('Сканирование сделок', Date.parse(q.scan) ? dt(q.scan) + ' МСК' : '—')}
 ${i.restricted ? '' : `${line('Сделок за 24 часа', i.sales ? num(i.sales) : '—')}${line('Медианы за сутки / неделю', moneyUnit(i.median) + ' / ' + moneyUnit(i.weekPrice))}`}
 ${
   i.buy
     ? `${line('Окончание лота', dt(i.o[2]) + ' МСК')}
 ${
   i.profit != null && !i.stale
     ? `${line('Ориентир по сделкам за шт.', moneyUnit(i.base))}${line('Другой лот за шт.', i.other ? moneyUnit(i.other[0] / i.other[1]) : 'Нет')}
 ${line('Похожих пачек среди недавних продаж', i.similar + ' из ' + (q.recent || []).length)}
 ${i.recentMedian ? line('Медиана похожих пачек за шт.', moneyUnit(i.recentMedian)) : ''}
 ${i.similar === 0 ? '<p>Недавние сделки не подтверждают спрос на этот размер пачки. Проверь цену меньших лотов. При разделении учти комиссию с каждой продажи.</p>' : ''}
 ${line('Продажа пачки', rub(i.sum))}${line('Комиссия', rub(fee(i.sum)))}${line('Продажа в ноль', rub(breakEven(i.buy)))}
 ${line('Прогноз · ' + pct(i.roi), signed(i.profit), color(i.profit))}${line('При продаже за ' + rub(i.worst), signed(i.stress), color(i.stress))}
 ${line('Предел выкупа с учётом бюджета', rub(i.cap))}`
     : ''
 }
 `
     : ''
 }`
     : ''
 }`,
  );
  modal.scrollTop = position;
}
let calcId = '7l127',
  recalculate;
function openCalc(id) {
  calcId = id;
  nav(1);
}
function calculator() {
  let i = analyze(get(calcId)),
    sum = i.stale ? '' : i.sum || '';
  main.innerHTML =
    title(
      'Калькулятор перекупа',
      `<button class="btn" onclick="settings()">${icon('settings')} Комиссия ${cfg.fee}%</button>`,
    ) +
    `<div class="grid build" style="grid-template-columns:repeat(auto-fit,minmax(min(420px,100%),1fr))"><div class="card pad"><form class="stack" id="calc">
 <button class="item" type="button" onclick="chooseMarket(true)">${pic(i.id, 'leadpic')} Выбрать предмет ${icon('down')}</button>
 <label class="field">Название<input id="custom" required maxlength="150" value="${esc(i.name + (i.restricted && i.selected ? ' · ' + variantTitle(i.selected) : ''))}"></label>
 <div class="two">${field('qty', 'Штук в пачке', i.buy && !i.offersStale ? i.amount : 1, 1, 1e6)}${field('cost', 'Выкуп всей пачки, ₽', (!i.offersStale && i.buy) || '', 1)}</div>
 <div class="two">${field('extra', 'Расходы на покупку, ₽', 0)}${field('total', 'Продажа всей пачки, ₽', sum, 1, 1e12)}</div>
 <details><summary>Рассчитать продажу по цене за штуку</summary>
 <div class="pair sp"><label class="field">Цена за 1 шт., ₽<input type="number" step="0.01" min="0.01" max="1000000000" inputmode="decimal" id="unit"></label><button class="btn" type="button" id="unitApply">Применить</button></div><p>Общая сумма округлится вниз. После изменения количества нажми «Применить» ещё раз.</p></details>
 <div class="note" id="unitHint"></div><p>Записывай покупку после выкупа. Сумма продажи здесь плановая. Фактическую выручку укажи в журнале.</p><button class="primary">${icon('plus')} Записать покупку</button></form></div><div id="result" class="card pad mist"></div></div>`;
  recalculate = () => {
    const n = +$('qty').value,
      buy = +$('cost').value,
      extra = +$('extra').value,
      sum = +$('total').value,
      c = buy + extra;
    $('unitHint').textContent = n && sum ? 'Продажа за штуку ≈ ' + moneyUnit(sum / n) : '';
    if (!$('calc').checkValidity()) {
      $('result').innerHTML =
        '<h2>Расчётная прибыль</h2><p>Введи полную стоимость покупки и продажи. Если лот устарел или требуется сверка варианта, цены нужно указать вручную.</p>';
      return;
    }
    let f = fee(sum),
      profit = sum - f - c,
      stress = net(lossPrice(sum)) - c,
      budget = account().max,
      target = Math.max(0, Math.min(limit(sum), budget) - extra),
      even = breakEven(c);
    $('result').innerHTML =
      `<div class="between"><h2>Расчётная прибыль</h2><span class="chip ${color(profit)}">${pct((profit / c) * 100)}</span></div><div class="big sp ${color(profit)}">${signed(profit)}</div><div class="sp">${line('Себестоимость за штуку', moneyUnit(c / n))}${line('Комиссия ' + cfg.fee + '%', rub(f))}${line('На руки', rub(sum - f))}${line('Продажа в ноль', rub(even))}${line('При падении на ' + cfg.stress + '%', signed(stress), color(stress))}</div><div class="divider"></div>${line('Лимит расходов на лот', rub(budget))}${line('Предел выкупа', rub(target))}<div class="tile sp">${buy <= target ? 'Условия по введённым ценам выполнены. Здесь нет проверки рынка и исторических просадок.' : c > budget ? 'Покупка превышает лимит расходов.' : 'Доходность ниже цели или при падении цены исчезнет прибыль.'}</div>`;
    return { name: $('custom').value.trim(), n, buy, extra, sum, rate: cfg.fee, at: Date.now() };
  };
  $('unitApply').onclick = () => {
    if (!$('qty').checkValidity() || !$('unit').value || !$('unit').checkValidity())
      return toast('Проверь цену и количество');
    $('total').value = ratio(Math.round(100 * +$('unit').value), +$('qty').value, 100);
    $('unit').value = '';
    recalculate();
  };
  $('calc').oninput = recalculate;
  $('calc').onsubmit = (e) => {
    e.preventDefault();
    if ($('unit').value) return toast('Сначала примени или очисти цену за штуку');
    const trade = recalculate();
    if (!trade?.name) return toast('Укажи название');
    journal.unshift(trade);
    save('journal', journal);
    nav(3);
  };
  recalculate();
}
function logbook() {
  let { held, cost, gain, free } = account();
  main.innerHTML =
    title('Журнал сделок', `<button class="primary" onclick="nav(1)">${icon('plus')} Покупка</button>`) +
    `<section class="summary">${box('Прибыль по продажам', signed(gain), color(gain))}${box('Доходность проданного', cost ? pct((gain / cost) * 100) : '—')}${box('В остатках', rub(held))}</section><p>Свободно ${rub(free)} из стартовых ${rub(cfg.money)} с учётом сделок. Изменить стартовый капитал можно в настройках.</p><section class="card panel scroller log">${
      !journal.length
        ? '<div class="empty">Добавь первую покупку через калькулятор. После продажи укажи фактическую выручку.</div>'
        : `<table><thead><tr><th>Покупка</th><th>В остатке</th><th>На руки</th><th>Прибыль</th><th></th></tr></thead><tbody>${journal
            .map((t, j) => {
              let l = ledger(t);
              return `<tr><td>${esc(t.name)} × ${num(t.n)}<br><small>${dt(t.at)} МСК · ${rub(t.buy + t.extra)}</small></td><td>${l.remaining} шт. · ${rub(l.held)}</td><td>${l.units ? rub(l.paid) : '—'}</td><td><span class="${color(l.gain)}">${l.units ? signed(l.gain) : '—'}</span></td><td><button class="btn" onclick="closeTrade(${j})">${l.remaining ? 'Продажа' : 'Подробно'}</button> <button class="square" title="Удалить" onclick="deleteTrade(${j})">${icon('x')}</button></td></tr>`;
            })
            .join('')}</tbody></table>`
    }</section>`;
  cardLabels();
}
function closeTrade(j) {
  let t = journal[j],
    l = ledger(t);
  popup(
    'Фактическая продажа',
    `<h3>${esc(t.name)}</h3>${line('План за всю покупку', rub(t.sum))}${line('Осталось', l.remaining + ' шт.')}
 ${l.sales.map((s, k) => line(s.n + ' шт. · ' + s.rate + '%', rub(s.sum) + ` <button class="link" onclick="undoSale(${j},${k})">Отменить</button>`)).join('')}
 ${l.remaining ? `<form id="close" class="stack sp">${field('sold', 'Продано, шт.', l.remaining, 1, l.remaining)}${field('actual', 'Выручка до комиссии, ₽', '', 0, 1e12)}${field('rate', 'Комиссия, %', t.rate, 0, 99, 0.01)}<button class="primary">Сохранить продажу</button></form>` : ''}`,
  );
  if (l.remaining)
    $('close').onsubmit = (e) => {
      e.preventDefault();
      t.sales = [
        ...l.sales,
        { n: +$('sold').value, sum: +$('actual').value, rate: +$('rate').value, at: Date.now() },
      ];
      save('journal', journal);
      modal.close();
      render();
    };
}
function undoSale(j, k) {
  popup(
    'Отменить эту продажу?',
    `<button class="btn" onclick="journal[${j}].sales=ledger(journal[${j}]).sales.filter((s,k)=>k!==${k});save('journal',journal);modal.close();render()">Подтвердить</button>`,
  );
}
function explain() {
  return `<div class="stack">
<p>Каталог объединяет EXBO и SC Tools. Цена за 7 дней, изменение к предыдущей неделе и число завершённых сделок взяты из sctools.tech/auction. Прочерк означает отсутствие данных. Метка «Вне сводки» не доказывает, что торговля невозможна.</p>
<p>Кнопка «Обновить» запрашивает сводку, текущую страницу, выбранный предмет и первые 10 избранных. Автообновление раз в 15 минут на активной вкладке рынка. Поиск работает по всему каталогу. Лоты и фильтр сделок доступны по загруженным карточкам. Кнопка проверки 30 позиций выбирает лидеров по числу сделок среди ресурсов, патронов, расходников, ремонта, гранат и пластин. Результаты всех загруженных предметов попадают в общий отбор. Подробности берутся с sctools.tech/items/ID.</p>
<p>График показывает медиану за штуку за завершённые часы или дни UTC. Время подписано по Москве. Пропуски соединены линией. Процент на графике сравнивает медианы первых и последних 1–3 точек. Для артефактов указан диапазон источника.</p>
<p>Для лота берём меньшую из медиан за сутки, неделю, последний надёжный день и последние три таких дня. Ограничиваем всю пачку ценой чуть ниже следующего предложения за тот же объём. Сохранившиеся копии тоже конкурируют. Среди последних сделок за сутки ищем пачки объёмом от половины до двух размеров лота. Если их нет, рекомендацию не даём. При трёх и более дополнительно ограничиваем цену их медианой. Сводка может быть неполной.</p>
<p>Из выручки вычитаем комиссию с округлением вверх. Порог затрат учитывает цель по доходности и минимум 1 ₽ прибыли в худшем из двух сценариев — падение по настройке или нижний 20-й процентиль дневных медиан за 14 дней. Личные расходы добавь в «Перекупе».</p>
<p>Нужны свежие лоты (30 мин), сканирование сделок за 2 часа, хотя бы четыре дня с 3+ сделками за неделю и последняя такая точка за два дня. Пропускаем падение цены от 12%, спрос ниже половины обычного, недостаток сделок, отсутствие конкурента и лоты с остатком менее двух минут. Кандидаты сортируются по прибыли в стресс-сценарии. Это оценка, срок продажи и прибыль неизвестны.</p>
<p>Иконки и параметры © EXBO-Studio, stalzone-database. Изображения уменьшены и преобразованы в WebP. Независимый инструмент.</p><button class="link" onclick="licenseInfo()">Лицензия Apache 2.0</button>
${
  window.marketVersion
    ? `<button class="link" onclick="showLicense(false)">Условия использования STALZONE Market</button>
<button class="link" onclick="showLicense(true)">Сторонние компоненты</button>`
    : ''
}
</div>`;
}

async function showLicense(thirdParty) {
  const title = thirdParty ? 'Сторонние компоненты' : 'Условия использования STALZONE Market';
  const file = thirdParty ? 'THIRD-PARTY-NOTICES.txt' : 'LICENSE.txt';
  popup(
    title,
    '<pre id="licenseText" style="white-space:pre-wrap;overflow-wrap:anywhere">Загрузка…</pre>',
    true,
  );
  const target = $('licenseText');
  try {
    const response = await fetch(file);
    if (!response.ok) throw new Error();
    target.textContent = await response.text();
  } catch {
    target.textContent =
      'Не удалось прочитать документ. Открой файл ' + (thirdParty ? file : 'LICENSE') + ' в папке установки.';
  }
}

function deleteTrade(j) {
  popup(
    'Удалить запись о сделке?',
    `<button class="btn" onclick="journal.splice(${j},1);save('journal',journal);modal.close();render()">Удалить</button>`,
  );
}
function guide() {
  popup('Как считаются цены', explain(), true);
}
function guidePage() {
  main.innerHTML =
    title('Как торговать') +
    `<div class="grid build"><div class="card pad stack"><h2>Первая перепродажа</h2><h3>Выбери расходник с частыми продажами</h3><p>Начни с небольших пачек пыли, запчастей или инструментов. Проверь графики за неделю и месяц. Если цена резко взлетела после события, посмотри, сколько предмет стоил до него.</p><h3>Сравни пачки одинакового размера</h3><p>Раздели выкуп на количество. Сверь цену с соседними лотами и последними сделками. Выгодная цена за штуку может потребовать слишком большой покупки. Сначала проверь спрос одной пачкой.</p><h3>Проверь запас прибыли</h3><p>При выкупе за 90 000 ₽ и продаже за 100 000 ₽ при комиссии 5% останется 5 000 ₽ прибыли. Если продать за 95 000 ₽, останется всего 250 ₽. При цели 8% первую покупку стоит пропустить.</p><h3>Учитывай, сколько денег занято</h3><p>Не вкладывай весь бюджет в один вид товара. Внеси покупку в журнал и после продажи укажи реальную сумму. Если товар долго не продаётся, пересчитай цену выхода и не увеличивай позицию вслепую.</p><button class="primary" onclick="nav(1)">Рассчитать сделку</button></div><div class="card pad"><h2>Методика и источники</h2><div class="sp">${explain()}</div></div></div>`;
}
