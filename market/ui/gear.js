const equipment = Object.values(db).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
const emptySlot = () => ({ id: '', q: 100, l: 0, price: 0, manual: {} });
const example = () => ({
  bag: 'v667',
  armor: 'wj4lp',
  level: 0,
  slots: ['jky6', 'kqgy', 'kqr0'].map((id) => ({ ...emptySlot(), id, q: 131, l: 10 })),
  name: 'Тюк · скорость',
});
let gear = read('gear', example()),
  presets = read('presets', []);
const safe = (n) => (Math.abs(n) < 0.00001 ? 0 : n),
  format = (k, v) => (safe(v) > 0 ? '+' : '') + num(safe(v), 2) + (units.includes(k) ? '%' : '');
const qtyBag = () => db[gear.bag].s['Вместимость'];
function statsArt(slot) {
  let stats = {};
  if (!slot.id) return stats;
  let frac = slot.q <= 100 ? (slot.q - 85) / 15 : ((slot.q - 101) % 15) / 14;
  for (let [k, [a, b, good]] of Object.entries(db[slot.id].s)) {
    let best = Math.abs(a) > Math.abs(b) ? a : b,
      worst = best === a ? b : a;
    let v = good ? best * (slot.q / 100) * (1 + slot.l * 0.02) : worst + (best - worst) * frac;
    stats[k] = slot.manual?.[k] ?? v;
  }
  for (const [k, v] of Object.entries(currentExtras(slot))) stats[k] = (stats[k] || 0) + v;
  return stats;
}
function artGrade(q) {
  return Number.isInteger(q) && q >= 85 && q <= 175 ? Math.max(0, Math.ceil((q - 100) / 15)) : null;
}
function artPricing(slots, now = Date.now()) {
  const pools = new Map(),
    rows = [];
  const valid = (n) => Number.isSafeInteger(n) && n > 0 && n <= 1e12;
  slots.forEach(({ id, q, l, price }, index) => {
    if (!id) return;
    const grade = artGrade(q),
      quote = get(id)?.q;
    const row = { id, index, q, l, grade, estimate: null, buy: null, source: 'Нет данных' };
    rows.push(row);
    if (valid(price)) {
      row.estimate = price;
      row.manual = true;
      row.source = 'Вручную';
    }
    if (grade == null || !Number.isInteger(l) || l < 0 || l > 15) return;
    if (failed.has(id) || !quote || !fresh(quote.loaded, 30 * 60000, now) || quote.absent) {
      if (!row.manual)
        row.source = failed.has(id)
          ? 'Сбой загрузки'
          : quote?.absent
            ? 'Вне аукциона'
            : quote
              ? 'Данные устарели'
              : 'Нет данных';
      return;
    }
    row.loaded = quote.loaded;
    const key = [id, grade, l].join('/');
    if (!pools.has(key)) {
      const offers = quote.offers
        .filter(
          ([sum, n, end, copies, g, level]) =>
            n === 1 &&
            valid(sum) &&
            Number.isFinite(end) &&
            end > now &&
            g === grade &&
            level === l &&
            Number.isSafeInteger(copies) &&
            copies > 0,
        )
        .sort((a, b) => a[0] - b[0])
        .map((o) => ({ sum: o[0], left: o[3] }));
      pools.set(key, offers);
    }
    const offer = pools.get(key).find((o) => o.left > 0);
    if (offer) {
      row.buy = offer.sum;
      offer.left--;
    }
    if (row.manual) return;
    if (!fresh(Date.parse(quote.scan), 2 * hour, now)) {
      row.source = 'Нет свежей истории';
      return;
    }
    const sales = (quote.artSales || [])
      .filter(([g, level, t, sum]) => g === grade && level === l && valid(sum) && t <= now && t > now - dayMs)
      .map((v) => v[3]);
    if (sales.length >= 3) {
      row.estimate = Math.round(median(sales));
      row.source = 'Медиана за 24 ч · +' + l + ' · ' + sales.length + ' шт.';
      return;
    }
    const bucket = ['0-4', '5-9', '10-14', '15'][Math.floor(l / 5)];
    const cell = quote.artGroups?.[grade]?.[bucket];
    if (cell && valid(cell[0]) && Number.isSafeInteger(cell[1]) && cell[1] >= 3) {
      row.estimate = cell[0];
      row.source = 'Средняя · +' + bucket.replace('-', '…+') + ' · ' + num(cell[1]) + ' шт.';
    } else row.source = 'Мало сделок';
  });
  const total = (field) => rows.reduce((acc, r) => acc + (r[field] || 0), 0);
  return {
    rows,
    price: total('estimate'),
    buy: total('buy'),
    missing: rows.filter((r) => !r.estimate).length,
    unavailable: rows.filter((r) => !r.buy).length,
  };
}
function buildSlots() {
  return gear.slots.slice(0, qtyBag());
}
function requestBuildPrices(force = false) {
  const ids = buildSlots()
    .map((s) => s.id)
    .filter(Boolean);
  if (ids.length) enqueue(ids, force);
  renderBuildPrices();
}
function priceWaiting(id) {
  return pending.includes(id) || (batch.includes(id) && !successes.has(id));
}
function artAmount(sum, missing, n, estimate) {
  if (!sum) return '—';
  return (estimate ? '≈ ' : '') + rub(sum) + (missing ? ' · ' + (n - missing) + ' из ' + n : '');
}
function priceSummary(p, animate = false) {
  function total(key, value, missing, estimate) {
    const label = artAmount(value, missing, p.rows.length, estimate);
    if (!value || !animate) return label;
    return label.replace(
      num(value),
      gearAnimation.number('cost:' + key + ':' + missing + ':' + p.rows.length, value, 0),
    );
  }
  const n = p.rows.length;
  const manual = p.rows.filter((r) => r.manual).length;
  return (
    line(
      p.missing ? 'Частичная оценка' : 'Оценка артефактов',
      total('estimate', p.price, p.missing, manual < n - p.missing),
    ) +
    line(p.unavailable ? 'Доступно к выкупу' : 'Выкуп по лотам', total('buy', p.buy, p.unavailable, false)) +
    (p.missing || p.unavailable
      ? '<p class="note">Без оценки · ' + p.missing + ' &nbsp; Без лота · ' + p.unavailable + '</p>'
      : '')
  );
}
function renderBuildPrices() {
  const block = $('buildPrices');
  if (!block) return;
  const p = artPricing(buildSlots()),
    waiting = p.rows.some((r) => priceWaiting(r.id));
  block.hidden = !p.rows.length;
  const update = $('refreshArts');
  update.disabled = waiting;
  update.innerHTML = icon('refresh', 15) + (waiting ? 'Обновление…' : 'Обновить цены');
  if (waiting) update.firstChild.classList.add('spin');
  const summary = priceSummary(p, true);
  if ($('artTotal').previousSummary !== summary) {
    const previous = gearAnimation.read($('artTotal'));
    $('artTotal').previousSummary = summary;
    $('artTotal').innerHTML = summary;
    gearAnimation.count($('artTotal'), previous);
  }
  if (modal.open && $('priceLines')) {
    const details =
      p.rows
        .map(
          (r) =>
            `<button class="costRow" onclick="editSlot(${r.index})">${pic(r.id)}<span><b>${esc(db[r.id].name)} +${r.l}</b> · ${r.q}%<br>${badge(r.grade)}</span><span class="costValue"><b>${r.estimate ? (r.manual ? '' : '≈ ') + rub(r.estimate) : '—'}</b><small>${!r.manual && priceWaiting(r.id) ? 'Обновление…' : r.source}</small></span><small class="costStamp">${r.loaded ? dt(r.loaded) + ' МСК' : ''}</small><small class="costBuy">${r.buy ? 'Выкуп · ' + rub(r.buy) : 'Нет лота'}</small></button>`,
        )
        .join('') + priceSummary(p);
    if ($('priceLines').previousDetails !== details) {
      $('priceLines').previousDetails = details;
      $('priceLines').innerHTML = details;
    }
  }
  if (modal.open && $('artPreview')) $('artPreview').refreshPrice();
}
function showArtPrices() {
  popup(
    'Стоимость артефактов',
    `<div id="priceLines"></div><p class="note sp">Нажми на артефакт, чтобы изменить цену. Оценка учитывает редкость и уровень или диапазон заточки. Выкуп считается по отдельным лотам той же редкости и заточки. Точный процент качества и дополнительные свойства могут отличаться.</p><p class="note sp">Источник · SC Tools, RU. Броня и контейнер не входят в сумму.</p>`,
    true,
  );
  requestBuildPrices();
}
function calculateBuild() {
  let bag = db[gear.bag],
    armor = db[gear.armor],
    s = {},
    raw = {},
    danger = [],
    eff = bag.s['Эффективность'] / 100;
  const add = (o, k, v) => (o[k] = (o[k] || 0) + v);
  let slots = buildSlots();
  for (let a of slots.filter((s) => !s.disabled))
    for (let [k, v] of Object.entries(statsArt(a))) {
      if (k in bag.limits) add(raw, k, v);
      else add(s, k, db[a.id].s[k]?.[2] !== false ? v * eff : v);
    }
  for (let [k, v] of Object.entries(bag.s))
    if (!['Вместимость', 'Эффективность', 'Внутренняя защита'].includes(k) && !(k in bag.limits))
      add(s, k, v);
  if (armor) {
    for (let [k, v] of Object.entries(armor.s)) add(s, k, v);
    let progress = [0, 1, 2, 3, 4, 7, 8.5, 10, 11.5, 13, 17.4, 19.6, 21.8, 24, 26.2, 32.8];
    add(s, 'Пулестойкость', ((armor.max - armor.s['Пулестойкость']) * progress[gear.level]) / 32.8);
  }
  for (const id of gear.buffs || []) for (const [k, v] of Object.entries(boosts[id][2])) add(s, k, v);
  for (let [k, max] of Object.entries(bag.limits)) if ((raw[k] || 0) > max + 0.0001) danger.push(k);
  return {
    s,
    raw,
    danger,
    ...artPricing(slots),
  };
}
const boosts = {
  '964ow': [
    'Энергетик «Батарейка»',
    'Стимулятор',
    {
      Отравление: 15.0,
      Выносливость: 11.4,
      'Скорость передвижения': 0.85,
      'Скорость бега': 0.85,
      'Восстановление выносливости': 3.0,
    },
  ],
  '1r2yq': [
    'Силовой стимулятор',
    'Стимулятор',
    {
      Отравление: 20.0,
      Выносливость: 13.7,
      'Скорость передвижения': 0.85,
      'Скорость бега': 0.85,
      'Переносимый вес': 18.7,
      'Восстановление выносливости': 2.4,
    },
  ],
  '7lyd3': [
    'Анаболик «STARK»',
    'Стимулятор',
    {
      Отравление: 15.0,
      Выносливость: 19.6,
      'Скорость передвижения': 0.7,
      'Скорость бега': 0.7,
      'Переносимый вес': 15.9,
      'Восстановление выносливости': 2.4,
      'Защита от холода': 5.0,
    },
  ],
  zzqo2: [
    'Анаболик «SALT»',
    'Стимулятор',
    {
      Отравление: 15.0,
      Выносливость: 10.8,
      'Скорость передвижения': 0.85,
      'Скорость бега': 0.85,
      'Переносимый вес': 13.1,
      'Восстановление выносливости': 4.3,
    },
  ],
  '9m7w': [
    'Сгущенка',
    'Еда',
    {
      Выносливость: 13.1,
      'Скорость передвижения': 0.25,
      'Скорость бега': 0.25,
      'Восстановление выносливости': 2.4,
    },
  ],
  '0rdjd': [
    'Шоколадный пломбир',
    'Еда',
    {
      Выносливость: 6.1,
      'Скорость передвижения': 0.65,
      'Скорость бега': 0.65,
      'Восстановление выносливости': 3.3,
    },
  ],
  p62o6: [
    'Эскимо',
    'Еда',
    {
      Выносливость: 14.8,
      'Скорость передвижения': 0.9,
      'Скорость бега': 0.9,
      'Восстановление выносливости': 2.7,
    },
  ],
  qj9n6: [
    'Пломбир',
    'Еда',
    {
      Выносливость: 5.7,
      'Скорость передвижения': 0.6,
      'Скорость бега': 0.6,
      'Восстановление выносливости': 3.1,
    },
  ],
  g4lp0: [
    'Измененный сидр',
    'Напиток',
    {
      Отравление: 20.0,
      Выносливость: 14.5,
      'Скорость передвижения': 1.7,
      'Скорость бега': 1.7,
      'Восстановление выносливости': 3.9,
    },
  ],
  '2o9w0': [
    'Грог',
    'Напиток',
    {
      Отравление: 15.0,
      Выносливость: 13.7,
      'Скорость передвижения': 1.0,
      'Скорость бега': 1.0,
      'Переносимый вес': 10.3,
      'Восстановление выносливости': 3.6,
      'Защита от холода': 5.0,
    },
  ],
  '6w5jj': [
    'Брусничная водка',
    'Напиток',
    {
      Отравление: 20.0,
      Выносливость: 12.8,
      'Скорость передвижения': 1.65,
      'Скорость бега': 1.65,
      'Восстановление выносливости': 3.6,
      'Эффективность лечения': 17.5,
      'Защита от холода': 5.0,
    },
  ],
  '7lyo3': [
    '«Алкобык»',
    'Напиток',
    {
      Отравление: 20.0,
      Выносливость: 19.8,
      'Скорость передвижения': 1.35,
      'Скорость бега': 1.35,
      'Переносимый вес': 31.2,
      Отдача: -4.0,
    },
  ],
};
Object.assign(paths, {
  save: 'M4 3H16L21 8V21H3V3Z M7 3V10H16V3 M7 21V14H17V21',
  undo: 'M9 5L3 11L9 17M3 11H15Q21 11 21 18',
  redo: 'M15 5L21 11L15 17M21 11H9Q3 11 3 18',
  bin: 'M3 6H21M9 6V3H15V6M5 6L6 21H18L19 6M10 10V17M14 10V17',
  copy: 'M9 9H21V21H9ZM5 15H3V3H15V5',
  eye: 'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12',
  off: 'M3 3L21 21M2 12Q12 -3 22 12Q12 27 2 12',
  shield: 'M12 2L21 6V12Q20 18 12 22Q4 18 3 12V6Z',
  bolt: 'M14 2L4 14H11L10 22L20 9H13Z',
  pulse: 'M2 12H7L10 4L14 20L17 12H22',
  folder: 'M2 5H10L12 8H22V20H2Z',
  drop: 'M12 2Q19 11 19 15A7 7 0 0 1 5 15Q5 11 12 2Z',
  tune: 'M3 6H8M12 6H21M3 12H14M18 12H21M3 18H6M10 18H21 M8 4H12V8H8ZM14 10H18V14H14ZM6 16H10V20H6Z',
  coin: 'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M10 18V6H14A3 3 0 0 1 14 12H8M8 15H14',
  link: 'M10 13Q13 16 17 12L21 8Q23 3 17 2L12 6M14 11Q11 8 7 12L3 16Q1 21 7 22L12 18',
});
const act = (ico, label, call, text = false, disabled = false) =>
  `<button class="gAction g-${ico}" title="${label}" aria-label="${label}" onclick="${call}" ${disabled ? 'disabled' : ''}>${icon(ico, 16)}${text ? '<span>' + label + '</span>' : ''}</button>`;
const fmtG = (key, v) =>
  Number(safe(v)).toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) +
  (units.includes(key) ? '%' : '');

const currentExtras = (slot) => (slot.l >= 5 ? slot.extra || {} : {});
let position = 0,
  activeBuild = 0,
  lastValues = {},
  lastArt = '',
  cancelGearDrag;
const gearAnimation = (() => {
  const decimals = [0, 1, 2].map(
    (n) =>
      new Intl.NumberFormat('ru-RU', {
        minimumFractionDigits: n,
        maximumFractionDigits: n,
      }),
  );
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const number = (id, value, digits = 2) =>
    '<span data-count="' +
    esc(id) +
    '" data-amount="' +
    value +
    '" data-digits="' +
    digits +
    '">' +
    decimals[digits].format(safe(value)) +
    '</span>';
  function read(root) {
    const values = new Map();
    if (root && !reduced())
      for (const el of root.querySelectorAll('[data-count]'))
        values.set(el.dataset.count, Number(el.dataset.amount));
    return values;
  }
  function count(root, previous) {
    if (!previous.size || reduced()) return;
    const changes = [];
    for (const node of root.querySelectorAll('[data-count]')) {
      const { count, amount, digits } = node.dataset,
        start = previous.get(count),
        end = Number(amount);
      if (!Number.isFinite(start) || !Number.isFinite(end) || Math.abs(end - start) < 0.5 * 10 ** -digits)
        continue;
      changes.push({ node, start, end, format: decimals[digits] });
    }
    if (!changes.length) return;
    const begin = performance.now();
    function draw(t) {
      if (!root.isConnected) return;

      for (const { node, start, end, format } of changes) {
        if (!node.isConnected) continue;
        const value = t === 1 ? end : end + (start - end) * (1 - t) ** 3;
        node.dataset.amount = value;
        const text = format.format(safe(value));
        if (node.textContent !== text) node.textContent = text;
      }
      if (t < 1) requestAnimationFrame(tick);
    }
    function tick() {
      draw(reduced() ? 1 : Math.min(1, (performance.now() - begin) / 310));
    }
    draw(0);
  }
  function snapshot() {
    const desk = main.querySelector('.gDesk');
    if (!desk) return null;
    const tabs = $('gTabs');
    return {
      index: Number(desk.dataset.page),
      scroll: tabs.scrollLeft,
      active: tabs.querySelector('.selected').getBoundingClientRect(),
      values: read(desk),
      slots: [...desk.querySelectorAll('.gearSlots > *')].map((node) => ({
        rect: node.getBoundingClientRect(),
        item: node.dataset.item,
      })),
    };
  }
  function transition(before, action = {}) {
    const tabs = $('gTabs'),
      selected = tabs.querySelector('.selected');
    if (!before) {
      reveal(document.querySelector('.gDetail'));
      return;
    }
    tabs.scrollLeft = before.scroll;
    const direction = Math.sign(activeBuild - before.index) || action.direction;
    if (direction) {
      selected.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
      const rect = selected.getBoundingClientRect();
      motion(
        selected.querySelector('.gMarker'),
        [
          {
            transform:
              'translateX(' +
              (before.active.left - rect.left) +
              'px) scaleX(' +
              before.active.width / rect.width +
              ')',
          },
          { transform: 'none' },
        ],
        255,
      );
      motion(
        document.querySelector('.gLayout'),
        [
          { opacity: 0.25, transform: 'translateX(' + direction * 20 + 'px)' },
          { opacity: 1, transform: 'none' },
        ],
        245,
      );
      return;
    }
    if (action.newArt) reveal(document.querySelector('.gDetail,.gNone'));
    count(main.querySelector('.gDesk'), before.values);
    const slots = [...main.querySelectorAll('.gearSlots > *')];
    slots.forEach((node, index) => {
      const prev = before.slots[index];
      const origin = action.from?.[index];
      if (origin) {
        const dest = node.getBoundingClientRect();
        const dx = origin.left - dest.left,
          dy = origin.top - dest.top;
        motion(
          node,
          [
            {
              transform: 'translate(' + dx + 'px,' + dy + 'px) scale(1.015)',
              opacity: 0.82,
              boxShadow: '0 6px 20px #0005',
            },
            { transform: 'translate(0,0) scale(1)', opacity: 1, boxShadow: '0 0 0 transparent' },
          ],
          255,
        );
      } else if (node.dataset.item !== prev?.item) {
        motion(
          node,
          [
            { transform: 'translateY(6px) scale(.978)', opacity: 0.25 },
            { transform: 'none', opacity: 1 },
          ],
          215,
        );
      }
    });
  }
  return { number, read, count, snapshot, transition, reduced };
})();
const rollStat = (area, k, value) => gearAnimation.number(area + k, value) + (units.includes(k) ? '%' : '');
function moveGear(from, to, origins) {
  if (from === to || from < 0 || to < 0 || from >= qtyBag() || to >= qtyBag() || !gear.slots[from].id) return;
  updateGear(
    () => {
      [gear.slots[from], gear.slots[to]] = [gear.slots[to], gear.slots[from]];
      position = to;
    },
    { swap: [from, to], from: origins },
  );
}
function bindGearDrag() {
  const list = main.querySelector('.gearSlots'),
    rows = [...list.children];
  let drag = null;
  list.addEventListener('keydown', (e) => {
    if (!e.altKey || !['ArrowUp', 'ArrowDown'].includes(e.key) || !e.target.matches('.gSelect')) return;
    e.preventDefault();
    const from = rows.indexOf(e.target.closest('.gearSlot')),
      to = from + (e.key === 'ArrowDown' ? 1 : -1);
    if (to < 0 || to >= rows.length) return;
    moveGear(from, to);
    main.querySelector('.gearSlot.selected .gSelect')?.focus({ preventScroll: true });
  });
  list.addEventListener('pointerdown', (e) => {
    if (drag || !e.isPrimary || e.button !== 0) return;
    const button = e.target.closest('.gSelect');
    if (!button) return;
    const source = button.closest('.gearSlot');
    drag = { source, button, from: rows.indexOf(source), x: e.clientX, y: e.clientY, id: e.pointerId };
    button.setPointerCapture(e.pointerId);
    document.addEventListener('keydown', escape);
    window.addEventListener('blur', cancel);
  });
  function escape(e) {
    if (e.key === 'Escape') cancel();
  }
  function cancel() {
    finish(false);
  }
  function showTarget(target) {
    if (drag.target === target) return;
    drag.target?.classList.remove('gDrop');
    drag.target = target;
    drag.target?.classList.add('gDrop');
  }
  function move(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.ghost) {
      if (Math.hypot(dx, dy) < 6) return;
      const rect = drag.source.getBoundingClientRect();
      const ghost = drag.source.cloneNode(true);
      ghost.setAttribute('aria-hidden', 'true');
      ghost.inert = true;
      ghost.classList.add('gGhost');
      Object.assign(ghost.style, {
        width: rect.width + 'px',
        height: rect.height + 'px',
        left: rect.left + 'px',
        top: rect.top + 'px',
      });
      main.querySelector('.gDesk').append(ghost);
      drag.ghost = ghost;
      drag.source.classList.add('gLifting');
      list.classList.add('gMoving');
    }
    drag.ghost.style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0)';
    const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('.gearSlots > *');
    showTarget(target !== drag.source && rows.includes(target) ? target : null);
  }
  function finish(commit) {
    if (!drag) return;
    const { source, from, button, id, ghost, target } = drag;
    drag = null;
    document.removeEventListener('keydown', escape);
    window.removeEventListener('blur', cancel);
    if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
    if (!ghost) return;
    const rect = ghost.getBoundingClientRect();
    const to = rows.indexOf(target);
    ghost.remove();
    source.classList.remove('gLifting');
    target?.classList.remove('gDrop');
    list.classList.remove('gMoving');
    const ignore = (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    list.addEventListener('click', ignore, true);
    setTimeout(() => list.removeEventListener('click', ignore, true), 0);
    if (!list.isConnected) return;
    if (!commit || to < 0) {
      const base = source.getBoundingClientRect();
      motion(
        source,
        [
          { transform: 'translate(' + (rect.left - base.left) + 'px,' + (rect.top - base.top) + 'px)' },
          { transform: 'none' },
        ],
        210,
      );
    } else {
      const origin = target.getBoundingClientRect();
      moveGear(from, to, { [to]: rect, [from]: origin });
    }
  }
  list.addEventListener('pointermove', move);
  list.addEventListener('pointerup', (e) => {
    if (drag?.id !== e.pointerId) return;
    if (drag.ghost) move(e);
    finish(true);
  });
  list.addEventListener('pointercancel', cancel);
  list.addEventListener('lostpointercapture', cancel);
  return cancel;
}

const openBuilds = [{ gear, undo: [], redo: [] }];
const folded = new Set();
function updateGear(fn, action = {}) {
  const tabState = openBuilds[activeBuild];
  tabState.undo.push({ gear: structuredClone(gear), position, swap: action.swap });
  if (tabState.undo.length > 60) tabState.undo.shift();
  tabState.redo = [];
  fn();
  build(action);
}
function undoGear(back) {
  const w = openBuilds[activeBuild],
    from = back ? w.undo : w.redo;
  if (!from.length) return;
  const previous = from.pop();
  (back ? w.redo : w.undo).push({ gear, position, swap: previous.swap });
  gear = previous.gear;
  position = previous.position;
  build({ swap: previous.swap });
}
function changeTab(i, direction = 0) {
  openBuilds[activeBuild].position = position;
  if (i === openBuilds.length) {
    if (i >= 20) return;
    openBuilds.push({
      gear: { name: 'Сборка ' + (i + 1), slots: [], bag: 'g35n', armor: null, level: 0 },
      undo: [],
      redo: [],
    });
  }
  activeBuild = i;
  gear = openBuilds[i].gear;
  position = openBuilds[i].position || 0;
  lastValues = {};
  build({ direction });
}
function closeBuild() {
  if (openBuilds.length < 2) return;
  popup(
    'Закрыть вкладку?',
    `<div class="stack"><p>Несохранённые изменения в этой вкладке будут потеряны.</p><button class="btn" onclick="modal.close();openBuilds.splice(activeBuild,1);activeBuild=Math.max(0,activeBuild-1);position=openBuilds[activeBuild].position||0;changeTab(activeBuild,-1)">Закрыть вкладку</button></div>`,
  );
}
function gearSlot(s, j) {
  if (!s.id)
    return `<button class="emptyGear" onclick="pick('art',${j})">Пустая ячейка ${icon('plus', 15)}</button>`;
  return `<div class="gearSlot grade-${artGrade(s.q)} ${position === j ? 'selected' : ''} ${s.disabled ? 'inactive' : ''}" data-item="${s.id}">
 <button class="gSelect" title="Перетащи или нажми Alt + ↑ / ↓" onclick="focusArt(${j})" aria-pressed="${position === j}">${pic(s.id)}<span>${esc(db[s.id].name)}</span><small>+${s.l} · ${s.q}%</small></button>
 ${act(s.disabled ? 'off' : 'eye', s.disabled ? 'Учитывать свойства' : 'Отключить свойства', `updateGear(()=>gear.slots[${j}].disabled=!gear.slots[${j}].disabled)`)}
 ${act('refresh', 'Заменить', `pick('art',${j})`)}
 ${act('copy', 'Дублировать', `copyArt(${j})`, false, !buildSlots().some((a) => !a.id))}
 ${act('bin', 'Убрать артефакт', `updateGear(()=>gear.slots[${j}]=emptySlot())`)}
 </div>`;
}
function copyArt(j) {
  const i = buildSlots().findIndex((s) => !s.id);
  if (i >= 0)
    updateGear(
      () => {
        gear.slots[i] = structuredClone(gear.slots[j]);
        position = i;
      },
      { copy: [j, i] },
    );
}
function focusArt(j) {
  position = j;
  build();
  if (innerWidth < 631) document.querySelector('.gDetail').scrollIntoView({ block: 'start' });
}
function gearEquip(type) {
  const bag = type === 'bag',
    obj = db[gear[type]];
  if (!obj)
    return `<button class="gPanel emptyEquip" onclick="pick('armor')">${icon('plus')}Выбрать броню</button>`;
  const change = `pick('${type}')`;
  return `<section class="gPanel gEquip"><button class="gImage" onclick="${change}" aria-label="Заменить · ${esc(obj.name)}">${pic(obj.id)}</button>
 <div><button class="gName" onclick="${change}">${esc(obj.name)}</button>
 ${
   bag
     ? `<div class="gBag">${['Вместимость', 'Внутренняя защита', 'Эффективность'].map((k, i) => `<span title="${k}">${icon(['gear', 'shield', 'bolt'][i], 17)} ${num(obj.s[k], 1)}${i ? '%' : ''}</span>`).join('')}</div>`
     : `<div class="gArmor">Уровень <button onclick="updateGear(()=>gear.level=0)">0</button><input aria-label="Уровень брони" type="number" min="0" max="15" value="${gear.level}" required onchange="this.validity.valid?updateGear(()=>gear.level=+this.value):build()"><button onclick="updateGear(()=>gear.level=15)">15</button></div>`
 }
 <div class="gEquipBtns">${act('refresh', bag ? 'Сменить контейнер' : 'Сменить броню', change)}
 ${bag ? act('gear', 'Выбрать «Берлогу-6»', "selectGear('bag','g35n',0)", false, obj.id === 'g35n') : act('bin', 'Снять броню', 'updateGear(()=>gear.armor=null)')}</div></div></section>`;
}
function changeArt(k, v) {
  const slot = gear.slots[position];
  if (!Number.isInteger(v) || v < (k === 'q' ? 85 : 0) || v > (k === 'q' ? 175 : 15) || v === slot[k])
    return build();
  updateGear(() => {
    slot[k] = v;
    slot.manual = {};
    slot.price = 0;
    if (slot.l < 5) delete slot.extra;
  });
}
function quickArt(s, k) {
  const q = k === 'q',
    choices = q ? [100, 115, 130, 145, 160, 175] : [0, 5, 10, 15],
    label = q ? 'Качество' : 'Уровень';
  return `<div class="gParam"><label>${label}<input type="number" id="${q ? 'gQuality' : 'gLevel'}" min="${q ? 85 : 0}" max="${q ? 175 : 15}" value="${s[k]}" required onchange="this.validity.valid?changeArt('${k}',+this.value):build()"></label><div class="gSteps">${choices.map((v, i) => `<button class="${q ? 'grade-' + i : ''}" aria-pressed="${q ? i === artGrade(s.q) : v === s.l}" onclick="changeArt('${k}',${v})" title="${q ? rarityName(i) : 'Заточка +' + v}">${v}</button>`).join('')}</div></div>`;
}
function editor(s) {
  if (!s?.id)
    return `<section class="gPanel gNone"><h2>Свойства артефакта</h2><button class="emptyGear" onclick="pick('art',0)">${icon('plus')} Добавить артефакт</button></section>`;
  const grade = artGrade(s.q);
  return `<section class="gPanel gDetail">
 <div class="gHeading grade-${grade}">${pic(s.id)}<h2>${esc(db[s.id].name)}</h2>${act('tune', 'Точные свойства и своя цена', 'editSlot(position)')}</div>
 <div class="artProps">${Object.entries(statsArt(s))
   .map(
     ([k, v]) =>
       `<div class="gStat"><span>${esc(k)}</span><b class="${db[s.id].s[k]?.[2] === false ? 'negative' : ''}">${rollStat('art:' + position + ':' + s.id + ':', k, v)}</b></div>`,
   )
   .join('')}</div>
 <div class="gEdit">${quickArt(s, 'l')}${quickArt(s, 'q')}
 <div class="gGrade">Редкость ${badge(grade)}</div>
 <div class="gExtras"><span>Дополнительные свойства</span>
 <button onclick="editExtra()" ${s.l < 5 ? 'disabled' : ''}>${s.l < 5 ? 'Доступны с +5' : Object.keys(currentExtras(s)).map(esc).join(', ') || 'Выбрать свойства'} ${icon('down', 15)}</button></div></div></section>`;
}
function editExtra() {
  const s = gear.slots[position];
  const keys = [
    ...new Set([
      ...Object.keys(currentExtras(s)),
      ...Object.keys(db[s.id].s).filter((k) => db[s.id].s[k][2]),
      'Скорость передвижения',
      'Скорость бега',
      'Выносливость',
      'Восстановление выносливости',
      'Живучесть',
      'Переносимый вес',
      'Эффективность лечения',
      'Стойкость',
      'Регенерация здоровья',
      'Пулестойкость',
    ]),
  ];
  popup(
    'Дополнительные свойства',
    `<form id="extras"><p>Укажи бонусы из игры до усиления контейнером. Ноль убирает бонус.</p>${keys.map((k, i) => `<label class="line">${esc(k)}${units.includes(k) ? ', %' : ''}<input type="number" step="any" min="-10000" max="10000" style="width:92px" value="${s.extra?.[k] || 0}" id="bonus${i}"></label>`).join('')}<button class="primary sp">Применить</button></form>`,
  );
  $('extras').onsubmit = (e) => {
    e.preventDefault();
    const entries = keys.map((k, i) => [k, +$('bonus' + i).value]).filter((a) => a[1]);
    modal.close();
    updateGear(() => (s.extra = Object.fromEntries(entries)));
  };
}
function boostPanel() {
  return `<section class="gPanel"><div class="gHeading"><h2>Усиления</h2>${act('info', 'Свойства усилений', 'boostInfo()')}${act('bin', 'Сбросить усиления', 'updateGear(()=>gear.buffs=[])', false, !gear.buffs?.length)}</div>
 <div class="gBoosts">${Object.entries(boosts)
   .map(
     ([id, [name, group, values]]) =>
       `<button aria-label="${esc(name)}" title="${esc(name)} · ${group}&#10;${Object.entries(values)
         .map(([k, v]) => k + ' ' + format(k, v))
         .join(
           '&#10;',
         )}" aria-pressed="${gear.buffs?.includes(id) || false}" onclick="toggleBoost('${id}')">${pic(id)}</button>`,
   )
   .join('')}</div>
 ${(gear.buffs || []).map((id) => `<button class="gPill" onclick="toggleBoost('${id}')">${esc(boosts[id][0])} ${icon('x', 12)}</button>`).join('')}</section>`;
}
function toggleBoost(id) {
  updateGear(() => {
    const old = gear.buffs || [];
    gear.buffs = old.filter((other) => boosts[id][1] !== boosts[other][1]);
    if (!old.includes(id)) gear.buffs.push(id);
  });
}
function boostInfo() {
  popup(
    'Усиления',
    `<p>Для сравнения можно выбрать по одному предмету из каждой группы. Эффекты из справочника EXBO складываются без учёта времени действия и игровых ограничений.</p>${Object.entries(
      boosts,
    )
      .map(
        ([id, [name, group, values]]) =>
          `<button class="gBoostItem" onclick="modal.close();toggleBoost('${id}')">${pic(id)}<div>${esc(name)} · ${group}<br><small>${Object.entries(
            values,
          )
            .map(([k, v]) => k + ' ' + format(k, v))
            .join(' · ')}</small></div></button>`,
      )
      .join('')}`,
  );
}
function derivedGear(stats) {
  const s = { ...stats.s },
    b = db[gear.bag];
  s['Скорость передвижения'] = (s['Скорость передвижения'] || 0) + 100;
  s['Приведённое здоровье'] = (100 + (s['Пулестойкость'] || 0)) * (1 + (s['Живучесть'] || 0) / 100);
  for (const k of Object.keys(b.limits)) if (b.s[k]) s[k] = (s[k] || 0) + b.s[k];
  for (const [k, v] of Object.entries(stats.raw))
    s[k] = (s[k] || 0) + v * (1 - b.s['Внутренняя защита'] / 100);
  if (gear.bleed) s['Потеря здоровья в секунду'] = -s['Приведённое здоровье'] * gear.bleed * 0.005;
  return s;
}
function gearGroup(k) {
  if (/Потеря здоровья|здоровье|ивучесть|лечен|здоровья|Стойкость/.test(k)) return 0;
  if (/Скорость|вес|ыносливост/.test(k)) return 1;
  if (/защита|Защита|Пулестойкость/.test(k)) return 2;
  return k in db[gear.bag].limits || k === 'Отравление' ? 3 : 4;
}
function gearResult(stats) {
  const result = derivedGear(stats);
  const order = [
    'Приведённое здоровье',
    'Живучесть',
    'Скорость передвижения',
    'Скорость бега',
    'Выносливость',
    'Восстановление выносливости',
    'Переносимый вес',
    'Пулестойкость',
  ];
  const keys = [...new Set([...order, ...Object.keys(result)])].filter((k) => k in result);
  const list = ['Выживаемость', 'Подвижность', 'Защита', 'Накопление заражений', 'Прочие свойства']
    .map((name, i) => {
      const rows = keys.filter((k) => gearGroup(k) === i);
      if (!rows.length) return '';
      return `<details class="gGroup" ${folded.has(i) ? '' : 'open'} ontoggle="if(this.isConnected)this.open?folded.delete(${i}):folded.add(${i})"><summary>${icon('down', 12)}${name}</summary>${rows
        .map((k) => {
          const val = result[k],
            delta = val - (lastValues[k] ?? val),
            bad = i === 3 || k === 'Отдача' || k === 'Покачивание' ? val > 0 : val < 0;
          return `<div class="gStat"><span>${esc(k)}</span><b class="${bad ? 'negative' : k === 'Приведённое здоровье' ? 'gold' : ''}">${Math.abs(delta) >= 0.005 ? `<em class="gDelta">${delta > 0 ? '+' : ''}${num(delta, 2)}</em>` : ''}${rollStat('result:', k, val)}</b></div>`;
        })
        .join('')}</details>`;
    })
    .join('');
  lastValues = result;
  return `<section class="gPanel gResults"><div class="gHeading"><h2>Результат</h2>${act('pulse', 'Анализ сборки', 'analyzeGear()')}${act('info', 'Как считаем', 'buildHelp()')}</div>
 <div class="gSub">Характеристики<button onclick="foldResults()" title="Свернуть или раскрыть все разделы">${icon('down', 15)}</button></div>${list}
 ${stats.danger.length ? `<div class="gWarn">Превышен лимит · ${stats.danger.join(', ')}</div>` : ''}</section>`;
}
function foldResults() {
  const all = [...document.querySelectorAll('.gGroup')],
    close = all.some((d) => d.open);
  for (const d of all) d.open = !close;
}
function analyzeGear() {
  const calc = calculateBuild(),
    s = derivedGear(calc);
  popup(
    'Анализ сборки',
    `<p>Приведённое здоровье рассчитано по пулестойкости и живучести без пластин и пробития.</p>
 ${line('Приведённое здоровье', fmtG('', s['Приведённое здоровье']))}
 ${line('Скорость передвижения', fmtG('Скорость передвижения', s['Скорость передвижения']))}
 <h3 class="sp">Накопления до защиты контейнера</h3>${Object.entries(db[gear.bag].limits)
   .map(([k, v]) =>
     line(k, num(calc.raw[k] || 0, 2) + ' / ' + num(v, 2), calc.danger.includes(k) ? 'down' : ''),
   )
   .join('')}
 <h3 class="sp">Артефакты</h3>${
   buildSlots()
     .filter((s) => s.id)
     .map(
       (a) =>
         `<div class="sp">${esc(db[a.id].name)} +${a.l} · ${a.q}%<p class="note">${
           a.disabled
             ? 'Свойства выключены'
             : Object.entries(statsArt(a))
                 .map(([k, v]) => esc(k) + ' ' + format(k, v))
                 .join(' · ')
         }</p></div>`,
     )
     .join('') || '<p>Слоты свободны</p>'
 }
 <div class="divider"></div>${priceSummary(calc)}`,
  );
}
function gearDebuffs() {
  popup(
    'Дебаффы',
    `<p>Кровотечение · расчёт потери приведённого здоровья без лечения при 0,5% в секунду за уровень.</p><div class="gSteps sp">${[0, 1, 2, 3, 4].map((v) => `<button aria-pressed="${(gear.bleed || 0) === v}" onclick="modal.close();updateGear(()=>gear.bleed=${v})">${v || 'Нет'}</button>`).join('')}</div>`,
  );
}
function shareGear() {
  const p = calculateBuild(),
    s = derivedGear(p);
  const text = [
    gear.name,
    db[gear.bag].name,
    gear.armor ? db[gear.armor].name + ' +' + gear.level : 'Без брони',
    ...p.rows.map(
      (r) =>
        db[r.id].name + ' +' + r.l + ' · ' + r.q + '%' + (gear.slots[r.index].disabled ? ' (выкл.)' : ''),
    ),
    ...(gear.buffs || []).map((id) => boosts[id][0]),
    ...Object.entries(s).map(([k, v]) => k + ' ' + fmtG(k, v)),
    'Оценка · ' + artAmount(p.price, p.missing, p.rows.length, true),
  ].join('\n');
  popup(
    'Поделиться сборкой',
    `<textarea readonly id="gShare">${esc(text)}</textarea><button class="btn sp" onclick="copyGear()">Скопировать текст</button>`,
  );
}
async function copyGear() {
  const field = $('gShare');
  field.select();
  try {
    await navigator.clipboard.writeText(field.value);
    toast('Сборка скопирована');
  } catch {
    toast('Текст выделен · скопируй его вручную');
  }
}
function build(action = {}) {
  cancelGearDrag?.();
  const before = gearAnimation.snapshot();
  if (before && action.swap && !action.from) {
    const [i, j] = action.swap;
    action.from = { [i]: before.slots[j]?.rect, [j]: before.slots[i]?.rect };
  }
  if (before && action.copy) {
    const [i, j] = action.copy;
    action.from = { [j]: before.slots[i]?.rect };
  }

  const b = db[gear.bag],
    a = db[gear.armor],
    n = qtyBag(),
    w = openBuilds[activeBuild];
  w.gear = gear;
  while (gear.slots.length < n) gear.slots.push(emptySlot());
  if (position >= n || !gear.slots[position]?.id)
    position = Math.max(
      0,
      buildSlots().findIndex((s) => s.id),
    );
  const s = gear.slots[position],
    stats = calculateBuild();
  const compatible = a?.[b.t === 'containers' ? 'Совместимые контейнеры' : 'Совместимые рюкзаки'];
  save('gear', gear);
  main.innerHTML = `<div class="gDesk" data-page="${activeBuild}">
 <div class="gTools"><div class="gUpper"><div id="gTabs">${openBuilds.map((t, i) => `<div class="${i === activeBuild ? 'selected' : ''}">${i === activeBuild ? '<i class="gMarker"></i>' : ''}<button onclick="changeTab(${i})">${esc(t.gear.name)}</button>${i === activeBuild && openBuilds.length > 1 ? act('x', 'Закрыть вкладку', 'closeBuild()') : ''}</div>`).join('')}</div>
 <button class="gNew" onclick="changeTab(openBuilds.length)" title="Новая сборка" ${openBuilds.length >= 20 ? 'disabled' : ''}>${icon('plus', 15)} ${openBuilds.length}/20</button>
 ${act('folder', 'Мои сборки', 'loadBuild()')}${act('info', 'Как считаем', 'buildHelp()')}</div>
 <div class="gLower">${act('save', 'Сохранить сборку', 'saveBuild()', true)}
 ${act('undo', 'Отменить', 'undoGear(true)', true, !w.undo.length)}${act('redo', 'Повторить', 'undoGear(false)', true, !w.redo.length)}
 ${act('link', 'Поделиться', 'shareGear()', true)}${act('bin', 'Очистить слоты', 'clearSlots()', true)}
 ${act('pulse', 'Анализ сборки', 'analyzeGear()', true)}${act('drop', 'Дебаффы' + (gear.bleed ? ' · ' + gear.bleed : ''), 'gearDebuffs()', true)}</div></div>
 <button class="gQuick" onclick="document.querySelector('.gResults').scrollIntoView({block:'start'})">${icon('pulse', 15)}<span>Здоровье <b><span>${gearAnimation.number('quick:hp', derivedGear(stats)['Приведённое здоровье'])}</span></b></span><span>Скорость <b><span>${gearAnimation.number('quick:speed', derivedGear(stats)['Скорость передвижения'])}</span>%</b></span>${icon('down', 15)}</button>
 <div class="gLayout">
 <div class="gLeft"><section class="gPanel"><div class="gHeading"><h2>Контейнер</h2>${act('coin', 'Стоимость сборки', 'showArtPrices()', false, !stats.rows.length)}${act('tune', 'Выбрать контейнер', "pick('bag')")}</div>
 <div class="gearSlots">${buildSlots().map(gearSlot).join('')}</div></section>
 ${gearEquip('bag')}${gearEquip('armor')}
 ${compatible && compatible !== 'Любые' && compatible !== b.name ? '<div class="gWarn">Проверь совместимость брони и контейнера.</div>' : ''}
 <section id="buildPrices" class="gPanel" hidden><div class="gHeading"><button onclick="showArtPrices()">${icon('coin')}Стоимость сборки</button><button class="link" id="refreshArts" onclick="requestBuildPrices(true)"></button></div><div id="artTotal" aria-live="polite"></div><button class="link" onclick="showArtPrices()">Разбивка по артефактам →</button></section>
 </div>
 <div class="gMiddle" id="gEditor">${editor(s)}${boostPanel()}</div>
 <div class="gRight">${gearResult(stats)}</div>
 </div></div>`;
  const key = activeBuild + '-' + position + '-' + s.id;
  cancelGearDrag = bindGearDrag();
  requestBuildPrices();
  gearAnimation.transition(before, { ...action, newArt: lastArt !== key });
  lastArt = key;
}

function pick(type, j) {
  let all = equipment.filter((i) =>
    type === 'bag'
      ? i.t === 'backpacks' || i.t === 'containers'
      : i.t === (type === 'art' ? 'artefact' : 'armor'),
  );
  popup(
    type === 'art' ? 'Выбор артефакта' : type === 'bag' ? 'Рюкзаки и контейнеры' : 'Броня',
    `<div class="stack"><div class="search">${icon('search')}<input id="finditem" style="width:100%" placeholder="Название или характеристика" type="search"></div><div class="picker" id="list"></div></div>`,
    true,
  );
  function show() {
    let q = $('finditem').value.trim().toLowerCase().replaceAll('ё', 'е');
    $('list').innerHTML =
      (type === 'armor'
        ? '<button onclick="modal.close();updateGear(()=>gear.armor=null)">Без брони</button>'
        : '') +
        all
          .filter((i) =>
            (i.name + ' ' + Object.keys(i.s).join(' ')).toLowerCase().replaceAll('ё', 'е').includes(q),
          )
          .map(
            (i) =>
              `<button onclick="selectGear('${type}','${i.id}',${j ?? 0})">${pic(i.id)}<div>${esc(i.name)}<br><small>${type === 'bag' ? i.s['Вместимость'] + ' сл. · ' + num(i.s['Эффективность'], 1) + '% эфф.' : type === 'armor' ? 'Пулестойкость ' + num(i.s['Пулестойкость'], 1) : Object.keys(i.s).slice(0, 2).join(' · ')}</small></div></button>`,
          )
          .join('') || '<p>Ничего не найдено</p>';
  }
  $('finditem').oninput = show;
  show();
  $('finditem').focus();
}
function selectGear(type, id, j) {
  if (type === 'art') {
    modal.close();
    updateGear(() => {
      gear.slots[j] = { ...emptySlot(), id };
      position = j;
    });
    if (innerWidth < 631) document.querySelector('.gDetail').scrollIntoView({ block: 'start' });
    return;
  }
  modal.close();
  updateGear(() => (gear[type] = id));
}
function editSlot(j) {
  let slot = structuredClone(gear.slots[j]),
    item = db[slot.id];
  popup(
    esc(item.name),
    `<form id="artForm" class="stack"><div class="flex">${pic(slot.id, 'leadpic')}<button type="button" class="btn" onclick="pick('art',${j})">Заменить</button><button type="button" class="link" onclick="modal.close();updateGear(()=>gear.slots[${j}]=emptySlot())">Убрать</button></div><div class="two">${field('qual', 'Качество, %', slot.q, 85, 175)}${field('level', 'Уровень', slot.l, 0, 15)}</div><div class="tile" id="artPreview" aria-live="polite"></div>${field('artPrice', 'Своя оценка, ₽ · 0 для авторасчёта', slot.price, 0, 1e12)}<p class="note">Значения до контейнера без отдельно заданных бонусов. Введи реальные свойства с учётом заточки. Изменение качества или уровня сбрасывает поправки.</p><div id="artStats"></div><button class="primary">Применить</button></form>`,
  );
  const preview = $('artPreview');
  preview.refreshPrice = () => {
    if (!$('qual').validity.valid || !$('level').validity.valid) {
      preview.textContent = 'Укажи качество от 85 до 175% и уровень от 0 до 15.';
      return;
    }
    const draft = buildSlots().slice(0, j);
    draft.push({ ...slot, price: 0 });
    const r = artPricing(draft).rows.at(-1);
    preview.innerHTML =
      badge(r.grade) +
      line('Оценка рынка', r.estimate ? '≈ ' + rub(r.estimate) : '—') +
      line('Выкуп для слота', r.buy ? rub(r.buy) : '—') +
      '<p class="note">' +
      (priceWaiting(slot.id) ? 'Загрузка цен…' : r.source) +
      '</p>';
  };
  enqueue([slot.id]);
  let keys = Object.keys(item.s);
  function redraw() {
    preview.refreshPrice();
    let s = statsArt({ ...slot, extra: {} });
    $('artStats').innerHTML = keys
      .map(
        (k, i) =>
          `<label class="line">${k}${units.includes(k) ? ', %' : ''}<input aria-label="${k}" id="v${i}" style="width:125px" required type="number" step="any" min="-10000" max="10000" value="${+s[k].toFixed(5)}"></label>`,
      )
      .join('');
  }
  $('qual').oninput = $('level').oninput = () => {
    $('artPrice').value = 0;
    slot.q = +$('qual').value;
    slot.l = +$('level').value;
    if (slot.l < 5) delete slot.extra;
    slot.manual = {};
    redraw();
  };
  redraw();
  $('artForm').onsubmit = (e) => {
    e.preventDefault();
    slot.price = +$('artPrice').value;
    keys.forEach((k, i) => (slot.manual[k] = +$('v' + i).value));
    modal.close();
    updateGear(() => {
      gear.slots[j] = slot;
      position = j;
    });
  };
}
function saveBuild() {
  popup(
    'Сохранить сборку',
    `<form class="stack" id="saveGear"><input maxlength="60" required id="presetName" aria-label="Имя сборки" value="${esc(gear.name)}"><button class="primary">Сохранить копию</button></form>`,
  );
  $('saveGear').onsubmit = (e) => {
    e.preventDefault();
    gear.name = $('presetName').value.trim() || 'Моя сборка';
    presets.unshift(structuredClone(gear));
    save('presets', presets);
    modal.close();
    build();
  };
}
function loadBuild() {
  popup(
    'Мои сборки',
    `<div class="stack"><button class="btn" onclick="modal.close();updateGear(()=>gear=example(),{direction:1})">Пример · Тюк и Пересвет</button>${presets.map((p, j) => `<div class="between"><button class="item" onclick="modal.close();updateGear(()=>gear=structuredClone(presets[${j}]),{direction:1})">${pic(p.bag)}${esc(p.name)}</button><button class="square" title="Удалить" onclick="removePreset(${j})">${icon('x')}</button></div>`).join('')}</div>`,
  );
}
function removePreset(j) {
  popup(
    'Удалить сохранённую сборку?',
    `<button class="btn" onclick="presets.splice(${j},1);save('presets',presets);loadBuild()">Удалить</button>`,
  );
}
function clearSlots() {
  popup(
    'Очистить все слоты?',
    `<button class="btn" onclick="modal.close();updateGear(()=>gear.slots=[])">Очистить</button>`,
  );
}
function buildHelp() {
  popup(
    'Расчёт характеристик',
    `<div class="stack"><p>Базовые значения взяты из базы EXBO. Полезные свойства артефакта умножаются на качество, на 1 + 0,02 × уровень, затем на эффективность контейнера. Штрафы оценены по диапазону внутри редкости. Накопления сравниваются с порогами EXBO для выбранной сумки. В порогах уже учтена внутренняя защита.</p><p>Броня рассчитана по значениям +0 и +15, промежуточные уровни — по шкале улучшения «Пересвета». Бонусы при заточке артефактов вводятся вручную. Усиления прибавляются напрямую. Реакции в бою, совместимость усилений, время действия и пластины не моделируются. Выключенный артефакт остаётся в цене комплекта. Пустая вкладка создаётся с «Берлогой-6». При выходе сохраняется активная сборка. Сохрани остальные вручную. Проверь спорные значения в игре.</p><p>Оценка берётся из SC Tools. Для той же редкости и заточки берём медиану минимум трёх доступных продаж за 24 часа. Если их мало, показываем среднюю по группе уровней той же редкости от трёх сделок. Введённая цена заменяет оценку. При изменении качества или уровня включается авторасчёт.</p><p>Выкуп берёт самые дешёвые доступные поштучные лоты точной заточки и редкости. Каждая копия учитывается один раз. Качество внутри редкости и бонусы проверь в игре. Снимки старше 30 минут и история со сканированием старше двух часов исключаются.</p><p>В меньшей сумке лишние слоты скрыты и не влияют на результат. Они вернутся при выборе большей сумки. Сохрани вариант перед сменой сборки.</p></div>`,
  );
}
