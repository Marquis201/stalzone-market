'use strict';
paths.dc = 'M12 2 21 7v10l-9 5-9-5V7z M13 6l-5 7h4l-1 5 5-7h-4z';
const Donate = (() => {
  const key = 'donate310',
    demo = !!window.marketDemo,
    maxQty = 999,
    maxCost = 10000000,
    maxPrice = 1e11;
  const int = (v, limit) => (Number.isSafeInteger(v) && v > 0 && v <= limit ? v : null);
  const sc = (n) => (n == null ? '—' : num(n) + ' СК'),
    money = (n) => (n == null ? '—' : rub(n)),
    rate = (x) => (x == null ? '—' : num(x, 2) + ' ₽');
  // Item ID -> [transferable SC price, equipment, STALCASH slug, optional archived quote].
  // Quote -> [Moscow timestamp, minimum, 7d median, 7d sales, 30d median, 30d sales, historical minimum only].
  const shop = {
    '2opw0': [
      599,
      '30 дней',
      'premium-na-30-dney--2opw0',
      ['2026-12-30 12:44', 2299400, 2464999, 5484, 2599999, 24559],
    ],
    '3gv2z': [
      1497,
      '90 дней',
      'premium-na-90-dney--3gv2z',
      ['2026-12-30 13:46', 5740000, 5777776, 169, 6000000, 712],
    ],
    '7l9d3': [
      2394,
      '180 дней',
      'premium-na-180-dney--7l9d3',
      ['2026-12-24 03:58', 8500000, 8789999, 305, 9050000, 1151],
    ],
    '6wl06': [
      1699,
      'Альбатрос-Штурмовик',
      'yeti--6wl06',
      ['2026-12-30 13:46', 6100000, 6990000, 188, 7000000, 1138],
    ],
    qjngk: [1699, 'MG 3', 'morozostoykiy--qjngk', null],
    knzvv: [
      799,
      'Наградной SIX12 SD',
      'snezhnaya-istoriya--knzvv',
      ['2026-12-28 23:07', 12500000, 4780000, 75, 4799990, 385],
    ],
    g4976: [
      799,
      'Тактическая катана',
      'moroznaya-stal--g4976',
      ['2026-12-30 13:40', 3999995, 4289999, 295, 4250000, 883],
    ],
    '2ogqm': [
      1699,
      'Центурион',
      'ravnodenstvie--2ogqm',
      ['2026-12-28 23:05', 7100000, 8000000, 24, 7000000, 66],
    ],
    zzoln: [1699, 'MK47 Mutant', 'rusaya-pryad--zzoln', null],
    wjz6o: [799, 'РШ-12', 'nachertannyy--wjz6o', ['2026-12-28 23:07', 5999000, 4111000, 24, 3999999, 69]],
    '1r1wg': [
      799,
      'Gerber Downrange Tomahawk',
      'kostrovoy--1r1wg',
      ['2026-12-28 22:07', 3700000, 3777776, 13, 3400000, 36],
    ],
    m016r: [
      1699,
      'Миссионер',
      'cca-zephyr--m016r',
      ['2026-12-30 12:44', 7800000, 8000000, 465, 8280000, 999],
    ],
    vjg2d: [1699, 'HK MP7A2', 'mpl-2--vjg2d', ['2026-12-30 13:46', 7333333, 8200000, 9, 8289999, 25]],
    dmpjn: [799, 'Glock 18X', 'glk-1--dmpjn', ['2026-12-30 11:24', 5000000, 4799999, 9, 3600000, 43]],
    '96k7l': [799, 'Jagdkommando', 'jdk-3--96k7l', ['2026-12-30 12:46', 3400000, 4399900, 11, 4200000, 33]],
    wj0dd: [1699, 'Мул', 'kosatka--wj0dd', ['2026-12-28 23:05', 5522222, 10111111, 1, 8333333, 4]],
    m0ym7: [1699, 'TDI KRISS Vector', 'promerzshaya-stal--m0ym7', null],
    oknm0: [799, 'Glock 18X', 'tochka-nulya--oknm0', ['2026-12-30 13:46', 5000000, 3999999, 22, 3850000, 68]],
    p65pw: [
      799,
      'Тактическая катана',
      'zubec--p65pw',
      ['2026-12-30 12:44', 4777777, 4400000, 102, 4200000, 214],
    ],
    '6wlq6': [
      1999,
      'Альбатрос-Штурмовик',
      'pogonschik--6wlq6',
      ['2026-12-26 21:01', 10000000, 8888899, 43, 7799999, 136],
    ],
    j5go6: [
      1699,
      'SA-58 CTC',
      'gordynya--j5go6',
      ['2026-12-30 13:39', 7800000, 8399999, 1140, 8499999, 1821],
    ],
    g4pn5: [899, 'Улей', 'sobiratel-dush--g4pn5', ['2026-12-30 00:51', 3190000, 4333333, 1, 3700000, 8]],
    m02wr: [
      699,
      'Мотив · Альбатрос-Перехватчик',
      'sboy--m02wr',
      ['2026-12-30 12:44', 3500000, 3700000, 188, 3199992, 413],
    ],
    '0r3wr': [699, 'Мотив · КЗ-4', 'izverg--0r3wr', ['2026-12-30 12:44', 5100000, 3500000, 45, 3499000, 121]],
    '4q0nj': [999, 'Мотив · Franchi SPAS-15', 'doghanter--4q0nj', null],
    okvq4: [999, 'Мотив · Скиф-5', 'tronutyy--okvq4', ['2026-12-29 08:21', 3000000, 3850000, 4, 3500000, 10]],
    vj07g: [1299, 'Мотив · Мул', 'zateryannyy-putnik--vj07g', null],
    '9619z': [
      499,
      'Мотив · РШ-12',
      'vozglas-iznanki--9619z',
      ['2026-12-28 13:17', 3000000, 4250000, 7, 3999999, 17],
    ],
    m01ly: [499, 'Мотив · Кукри', 'fantomnoe-lezvie--m01ly', null],
    '5l3n0': [649, 'Мотив · ВСС-М «Винторез»', 'prolom--5l3n0', null],
    dm679: [649, 'Мотив · Сатурн', 'otpechatok-iznanki--dm679', null],
    '2ogym': [1699, 'Гектор', 'belyy-shum--2ogym', null],
    wjz7o: [1999, 'ПКП «Печенег»', 'ryk--wjz7o', ['2026-12-30 13:51', 11999999, 9000000, 11, 8500000, 38]],
    '4q3nn': [799, 'РШ-12', 'infrazvuk--4q3nn', null],
    okzo6: [
      799,
      'Тактическая катана',
      'vzmah--okzo6',
      ['2026-12-30 13:51', 4800000, 4500000, 53, 4300000, 123],
    ],
    y30ww: [1699, 'Мул', 'posrednik--y30ww', ['2026-12-30 13:51', 7999999, null, 0, 7999999, 3, 1]],
    knzlv: [1699, 'TDI KRISS Vector', 'tenevoy-vektor--knzlv', null],
    qjnvk: [799, 'Большой Билл', 'delovoy-podhod--qjnvk', null],
    j5zy0: [
      799,
      'Кукри',
      'chestnaya-konkurenciya--j5zy0',
      ['2026-12-30 13:52', 5500000, 5600000, 24, 5334434, 55, 0],
    ],
    ly9dq: [
      1699,
      'КЗ-4',
      'bronekostyum-burav--ly9dq',
      ['2026-12-30 13:51', 9888888, 7777777, 4, 5000000, 34],
    ],
    n4np3: [1699, 'ППК-20', 'anticiklon--n4np3', ['2026-12-28 23:09', 7899999, null, 0, null, 0, 1]],
    '7l3n7': [
      1699,
      'ВСС-М «Винторез»',
      'vint--7l3n7',
      ['2026-12-30 13:51', 6999999, 6998999, 7, 4988888, 28],
    ],
    n4g7w: [1699, 'Долгожитель', 'likvidator--n4g7w', ['2026-12-30 13:51', 7988888, null, 0, 7999999, 1, 1]],
    zzo3m: [
      799,
      'Берлога-6',
      'larec-pandory--zzo3m',
      ['2026-12-30 00:51', 4800000, 4500000, 12, 3333333, 45, 0],
    ],
  };
  const cache = read('dcQuotes310', {});
  const shopKey = (id) => (shop[id]?.[2] ? 'shop:' + id : id);
  const route = (key) =>
    key.startsWith('shop:') && shop[key.slice(5)]?.[2] ? 'event:' + shop[key.slice(5)][2] : Season.route(key);
  const requested = (key) => (key.startsWith('shop:') ? cache[key.slice(5)]?.at : undefined);
  function accept(key, p) {
    const id = key.slice(5),
      v = typeof p?.season === 'string' && p.season.length <= 2000000 && Season.parseQuote(p.season);
    if (
      !key.startsWith('shop:') ||
      !v ||
      !shop[id] ||
      !Number.isFinite(Date.parse(v[0].replace(' ', 'T') + ':00+03:00')) ||
      !v.slice(1).every((n) => n == null || (Number.isSafeInteger(n) && n >= 0 && n <= 1e12))
    )
      return false;
    if (/по истории/i.test(p.season)) v[6] = 1;
    if (v[0] < (cache[id]?.row || shop[id][3])?.[0]) return false;
    cache[id] = { at: Date.now(), row: v };
    save('dcQuotes310', cache);
    return true;
  }
  const defaults = {
    budget: demo ? 5000 : null,
    mode: 'auto',
    prices: {},
    rows: [
      { id: '2opw0', n: 1 },
      { id: '3gv2z', n: 1 },
      { id: '7l9d3', n: 1 },
    ],
  };
  const data = read(key, defaults);
  let mode = ['auto', 'min', 'week'].includes(data.mode) ? data.mode : 'auto',
    budget = data.budget === 0 ? 0 : int(data.budget, 1e9),
    prices = { ...Object.fromEntries(Object.entries(shop).map(([id, v]) => [id, v[0]])), ...data.prices },
    rows = Array.isArray(data.rows)
      ? data.rows.filter((r) => r && (get(r.id) || (!r.id && typeof r.name === 'string'))).slice(0, 20)
      : defaults.rows;
  let category = 'top',
    filterText = '',
    pickerPage = 0;
  function savePlan() {
    save(key, { budget, mode, prices, rows });
  }
  function marketPrice(id, now = Date.now()) {
    const i = get(id);
    if (!i) return {};
    const archived = cache[id]?.row || shop[id]?.[3];
    const time = (t) => Date.parse(t.replace(' ', 'T') + ':00+03:00');
    if (
      archived &&
      (!i.idx ||
        time(archived[0]) >= indexTime ||
        (!archived[6] && fresh(time(archived[0]), 7200000, now) && cache[id])) &&
      (!fresh(i.q?.loaded, 1800000, now) || time(archived[0]) >= i.q.loaded)
    ) {
      const old =
        demo ||
        !cache[id] ||
        failed.has(shopKey(id)) ||
        !fresh(time(archived[0]), 7200000, now) ||
        !fresh(cache[id]?.at, 1800000, now);
      const stamp = dt(time(archived[0]));
      return {
        min: archived[6] ? null : archived[1],
        week: archived[2],
        count: archived[3],
        src: 'STALCASH',
        minDate: stamp,
        weekDate: stamp,
        minOld: old,
        weekOld: old,
      };
    }
    if (Season.has(id)) {
      const s = Season.info(id),
        stamp = (t) => (t ? t.slice(8, 10) + '.' + t.slice(5, 7) + ' ' + t.slice(11) : '');
      const recent = (t) => !!t && fresh(Date.parse(t.replace(' ', 'T') + ':00+03:00'), 7200000, now);
      const old = demo || !s.item.updated || failed.has(id);
      return {
        min: s.minimum,
        week: s.weekly,
        count: s.count,
        src: 'STALCASH',
        minDate: stamp(s.last?.[0]),
        weekDate: stamp(s.stats?.[0]),
        minOld: old || !recent(s.last?.[0]),
        weekOld: old || !recent(s.stats?.[0]),
      };
    }
    const q = i.q,
      active = (q?.offers || []).filter((o) => o[2] > now && o[0] > 0 && o[1] > 0);
    const min = active.length ? Math.floor(Math.min(...active.map((o) => o[0] / o[1]))) : null;
    const scan = Date.parse(q?.scan),
      fromCard = q?.weekPrice > 0 && (!i.idx?.weekly || q.loaded >= indexTime),
      stamp = fromCard ? scan || q.loaded : indexTime;
    const week = fromCard ? q.weekPrice : i.idx?.weekly;
    const old = demo || failed.has(id);
    return {
      min,
      week: week > 0 ? Math.floor(week) : null,
      count: i.idx?.count,
      countOld: old || !fresh(indexTime, 1800000, now) || failed.has('summary'),
      countDate: indexTime ? dt(indexTime) : '',
      src: 'SCTools',
      minDate: scan ? dt(scan) : '',
      weekDate: stamp ? dt(stamp) : '',
      minOld: old || !fresh(q?.loaded, 1800000, now) || !fresh(scan, 7200000, now),
      weekOld:
        old || !fresh(stamp, fromCard ? 7200000 : 1800000, now) || (!fromCard && failed.has('summary')),
    };
  }
  function select(q, strategy) {
    const choices = ['min', 'week'].filter(
      (k) => int(q[k], maxPrice) && (strategy === 'auto' || strategy === k),
    );
    return choices.sort((a, b) => Number(!!q[a + 'Old']) - Number(!!q[b + 'Old']) || q[a] - q[b])[0];
  }
  function calculate(list, limit, commission, drop) {
    let spent = 0,
      gross = 0,
      tax = 0,
      stress = 0,
      units = 0,
      noCost = 0,
      noSale = 0;
    const lines = list.map((r) => {
      const n = int(r.n, maxQty),
        cost = int(r.cost, maxCost),
        sale = int(r.sale, maxPrice);
      const paid = n && cost ? n * cost : null,
        amount = n && sale ? n * sale : null,
        cut = amount != null ? n * fee(sale, commission) : null,
        received = amount != null ? amount - cut : null;
      if (!paid) noCost++;
      else spent += paid;
      if (amount == null) noSale++;
      else {
        gross += amount;
        tax += cut;
        stress += n * net(lossPrice(sale, drop), commission);
      }
      units += n || 0;
      return { ...r, paid, received, cut, ratio: paid && received != null ? received / paid : null };
    });
    const total = noSale ? null : gross - tax;
    return {
      lines,
      units,
      noCost,
      noSale,
      spent: noCost ? null : spent,
      gross: noSale ? null : gross,
      tax: noSale ? null : tax,
      total,
      stress: noSale ? null : stress,
      ratio: !noCost && spent && total != null ? total / spent : null,
      left: limit != null && !noCost ? limit - spent : null,
    };
  }
  const name = (r) => (r.id ? get(r.id).name : r.name);
  function plan() {
    return calculate(
      rows.map((r) => {
        const q = marketPrice(r.id),
          choice = select(q, mode),
          custom = r.sale != null;
        return {
          ...r,
          q,
          choice,
          custom,
          sale: custom ? r.sale : q[choice],
          cost: r.id ? prices[r.id] : r.cost,
          old: !custom && q[choice + 'Old'],
        };
      }),
      budget,
      cfg.fee,
      cfg.stress,
    );
  }
  const modes = { auto: 'Осторожно', min: 'Мин. выкуп', week: 'За 7 дней' };
  const fieldBox = (id, label, v, cap, handler, ph = 'Введите', min = 1) =>
    `<label class="dcField"><span>${label}</span><input id="${id}" type="number" step="1" min="${min}" max="${cap}" value="${v ?? ''}" inputmode="numeric" placeholder="${ph}" oninput="${handler}" onkeydown="if(event.key==='Enter')this.blur()"></label>`;
  function render() {
    main.innerHTML =
      title(
        'Донат',
        `<div class="dcActions"><button class="btn" onclick="settings()">${icon('settings', 16)}Комиссия ${num(cfg.fee, 2)}%</button><button id="dcSync" class="btn" onclick="Donate.sync(true)">${icon('refresh', 16)}Обновить цены</button></div>`,
      ) +
      `${board()}<div class="dcLayout"><section class="dcLeft">
 <div class="card dcBasket"><div class="dcBar"><h2>План покупки</h2><button class="primary" onclick="Donate.pick()">${icon('plus', 17)}Добавить</button></div>
 <p class="dcIntro">${demo ? 'Демо · цены магазина на 30.12.2026, аукцион по архивным снимкам.' : 'Цены передаваемых товаров в сталкоинах (СК) на 30.12.2026. Можно ввести свою цену.'}</p>

 <div id="dcRows"></div>
 <div class="dcQuick"><button onclick="Donate.pick('premium')">${icon('plus', 14)}Премиум</button><button onclick="Donate.pick('pass')">${icon('plus', 14)}Пропуск</button><button onclick="Donate.pick('skin')">${icon('plus', 14)}Облик</button><button onclick="Donate.pick('custom')">${icon('plus', 14)}Свой товар</button></div></div>
 <div class="card dcCompare"><div class="dcBar"><h2>Курс обмена</h2><small>За 1 СК после комиссии</small></div><div id="dcRank"></div></div></section>
 <aside class="dcRight"><section class="card dcSummary"><div class="dcHero"><span>На руки после продажи</span><strong id="dcTotal">—</strong><small id="dcUnit"></small>
 <svg viewBox="0 0 120 90" aria-hidden="true">${[0, 1, 2].map((j) => `<g transform="translate(0 ${24 - j * 10})"><path d="M12 36v9a35 14 0 0 0 70 0v-9" fill="#463261" stroke="#a27bcf"/><ellipse cx="47" cy="36" rx="35" ry="14" fill="#63418c" stroke="#c49dfb"/></g>`).join('')}<g transform="translate(81 42) rotate(19)"><ellipse cx="-5" rx="24" ry="34" fill="#654393" stroke="#b48ae8"/><ellipse rx="25" ry="34" fill="#9a71d5" stroke="#dac2ff"/><ellipse rx="20" ry="28" fill="#60408f" stroke="#d7bbff"/><path d="M4 -18L-12 3H-2L-5 19 12 -3H2Z" fill="#eedfff"/></g></svg></div>
 <div class="dcBody">
 <div id="dcSpend"></div><div id="dcBar"><i></i></div><div id="dcTotals" aria-live="polite"></div><div id="dcNotes"></div></div></section>
 <details class="card dcHelp"><summary>Как считается выручка</summary><p>«Осторожно» выбирает меньшую из доступных цен, отдавая приоритет свежим данным. «Мин. выкуп» использует минимум предложений за штуку. «За 7 дней» берёт недельную цену SCTools или медиану сделок STALCASH. Прочерк означает, что цены нет.</p><p>Введённая вручную цена имеет приоритет. Очисти её для возврата к данным аукциона. Для каждого предмета комиссия округляется вверх до целого рубля. Предполагается продажа всех предметов по одному. Стоимость в СК указывай за одну продаваемую единицу.</p><p>Проверь, что товар можно передать. Личный премиум и активированные предметы не подходят. Расчёт не совершает покупок.</p></details></aside></div>`;
    draw();
    sync();
    syncShop(false);
  }
  function draw() {
    $('dcRows').innerHTML =
      rows
        .map(
          (r, j) => `<article class="dcRow" id="dcRow${j}">
 <div class="dcBar"><div class="dcProduct">${r.id ? pic(r.id) : `<span class="itempic winterIcon">${icon('dc', 24)}</span>`}<div><h3>${esc(name(r))}</h3><small id="dcMeta${j}"></small></div></div><button class="square" aria-label="Убрать ${esc(name(r))}" onclick="Donate.remove(${j})">${icon('x', 17)}</button></div>
 <div class="dcInputs">${fieldBox('dcCost' + j, 'Магазин, СК / шт.', r.id ? prices[r.id] : r.cost, maxCost, `Donate.change(${j},'cost',this)`, 'Цена в СК')}
 <div class="dcField"><span>Количество</span><div class="dcStep"><button aria-label="Уменьшить" onclick="Donate.step(${j},-1)">−</button><input id="dcQty${j}" aria-label="Количество" min="1" max="999" type="number" inputmode="numeric" value="${r.n ?? ''}" oninput="Donate.change(${j},'n',this)"><button aria-label="Увеличить" onclick="Donate.step(${j},1)">+</button></div></div>
 ${fieldBox('dcSale' + j, 'Продажа, ₽ / шт.', r.sale, maxPrice, `Donate.change(${j},'sale',this)`, 'Авто')}
 <div class="dcGet"><small>На руки</small><b id="dcOut${j}"></b><small id="dcPaid${j}"></small></div></div>
 <div class="dcSource" id="dcSource${j}"></div></article>`,
        )
        .join('') || '<p class="dcIntro">Добавь премиум, пропуск или другой предмет для расчёта.</p>';
    refresh();
  }
  function metric(k, v, c = '') {
    return `<div class="dcBar"><span>${k}</span><b class="${c}">${v}</b></div>`;
  }
  function refresh() {
    if (tab !== 6 || !$('dcTotal')) return;
    shelf();
    const x = plan(),
      pendingPrice = [...pending, ...batch].some(
        (id) => id === 'summary' || rows.some((r) => shopKey(r.id) === id),
      );
    $('dcSync').disabled = pendingPrice;
    $('dcSync').innerHTML = icon('refresh', 16) + (pendingPrice ? 'Обновление…' : 'Обновить план');
    x.lines.forEach((r, j) => {
      const { q, choice, custom } = r;
      $('dcOut' + j).textContent = money(r.received);
      $('dcPaid' + j).textContent = sc(r.paid);
      $('dcSale' + j).placeholder = choice ? num(q[choice]) : 'Укажи цену';
      $('dcQty' + j).parentElement.firstElementChild.disabled = r.n === 1;
      $('dcQty' + j).parentElement.lastElementChild.disabled = r.n === maxQty;
      $('dcMeta' + j).textContent = r.id
        ? (shop[r.id] && get(r.id).group !== 'tokens' ? sub(r.id) + ' · ' : '') +
          (q.count != null ? 'Сделок за 7 д. · ' + num(q.count) : 'Нет объёма за неделю') +
          (failed.has(shopKey(r.id)) ? ' · сбой обновления' : '')
        : 'Свой товар';
      const source = choice
        ? (q[choice + 'Old'] ? 'Архив · ' : '') +
          q.src +
          ' · ' +
          (choice === 'min' ? 'минимум' : '7 д.') +
          ' · ' +
          q[choice + 'Date']
        : 'Нет цены для режима';
      $('dcSource' + j).innerHTML = custom
        ? `<span>Своя цена</span>${r.id ? `<button class="link" onclick="Donate.reset(${j})">Вернуть авто</button>` : ''}`
        : r.id
          ? `<span>${esc(source)}</span>`
          : 'Укажи цену продажи';
      if (r.id) $('dcSource' + j).innerHTML += `<span>Мин. ${money(q.min)} · 7 д. ${money(q.week)}</span>`;
    });
    $('dcTotal').textContent = money(x.total);
    $('dcUnit').textContent =
      x.ratio != null
        ? rate(x.ratio) + ' за 1 СК'
        : x.noSale
          ? 'Укажи цены продажи'
          : x.noCost
            ? 'Введи цены в СК для расчёта курса'
            : 'Добавь товары';
    $('dcSpend').innerHTML =
      metric('Расход', sc(x.spent)) +
      (budget != null
        ? metric(
            x.left < 0 ? 'Не хватает' : 'Остаток',
            sc(x.left == null ? null : Math.abs(x.left)),
            x.left < 0 ? 'down' : '',
          )
        : '');
    $('dcBar').hidden = budget == null || x.spent == null;
    $('dcBar').firstElementChild.style.width =
      Math.min(100, budget ? (x.spent / budget) * 100 : x.spent ? 100 : 0) + '%';
    $('dcBar').classList.toggle('over', x.left < 0);
    $('dcTotals').innerHTML =
      metric('Выручка', money(x.gross)) +
      metric('Комиссия · ' + num(cfg.fee, 2) + '%', x.tax != null ? '−' + rub(x.tax) : '—') +
      metric('При снижении на ' + num(cfg.stress, 2) + '%', money(x.stress), 'dcStress');
    const notes = [];
    if (x.noCost) notes.push('Заполни цены в СК и количество для всех строк.');
    if (x.noSale) notes.push('Не хватает цены продажи или количества. Общая выручка пока не рассчитана.');
    if (x.lines.some((r) => r.old)) notes.push('В расчёте есть архивные цены. Сверь их с аукционом.');
    if (x.lines.some((r) => r.q.count != null && r.n * 7 > r.q.count))
      notes.push('Количество превышает среднее число сделок за день. Продажа может занять время.');
    $('dcNotes').innerHTML = notes.map((s) => `<p>${s}</p>`).join('');
    const rank = x.lines.filter((r) => r.ratio != null).sort((a, b) => b.ratio - a.ratio);
    $('dcRank').innerHTML =
      rank
        .map(
          (r) =>
            `<div class="dcRate">${metric(esc(name(r)), rate(r.ratio))}<div><i style="width:${rank[0].ratio ? (r.ratio / rank[0].ratio) * 100 : 0}%"></i></div></div>`,
        )
        .join('') || '<p class="dcIntro">Укажи цены в СК и ₽, чтобы сравнить предметы.</p>';
  }

  const kinds = { skins: 'Облики и мотивы', skin: 'Облики', motif: 'Мотивы', all: 'Все товары' };
  let sortBy = 'rate',
    capSales = true;
  let kind = 'skins',
    threshold = 1,
    freshOnly = false,
    expanded = false,
    lastBest;
  const groupFor = (id) =>
    isPass(id) || ['2opw0', '3gv2z', '7l9d3'].includes(id)
      ? 'other'
      : shop[id]?.[1].startsWith('Мотив · ')
        ? 'motif'
        : 'skin';
  const sub = (id) => (groupFor(id) === 'skin' ? 'Облик · ' + shop[id][1] : shop[id]?.[1] || 'Пропуск');
  function board() {
    return `<section class="card dcBoard">
<div class="dcBar"><h2>Что выгоднее продать</h2><button class="btn" id="dcUpdate" onclick="Donate.syncShop()">Обновить витрину</button></div>
<div class="dcBar dcChoices">
<div class="dcFilter">${Object.entries(kinds)
      .map(
        ([v, s]) =>
          `<button data-kind="${v}" aria-pressed="${kind === v}" onclick="Donate.narrow('${v}')">${s}</button>`,
      )
      .join('')}</div>
<label>Сделок за 7 дней <select id="dcDemand" onchange="Donate.narrow()">${[0, 1, 7, 35, 100].map((n) => `<option value="${n}" ${threshold === n ? 'selected' : ''}>${n ? n + '+' : 'Любое число'}</option>`).join('')}</select></label>
<label><input id="dcLive" type="checkbox" ${freshOnly ? 'checked' : ''} onchange="Donate.narrow()"> Только свежие</label></div>
 <div class="dcControls"><small>Цена продажи для рейтинга и плана</small><div class="rSeg">${Object.entries(
   modes,
 )
   .map(
     ([v, t]) =>
       `<button data-mode="${v}" aria-pressed="${mode === v}" onclick="Donate.choose('${v}')">${t}</button>`,
   )
   .join('')}</div></div>
<div id="dcLeads"></div><div id="dcShelf"></div>
<button id="dcMore" class="link" onclick="Donate.more()"></button>
<div id="dcStatus"></div>
<div class="dcBudgetLine">${fieldBox('dcBudget', 'Бюджет в сталкоинах', budget, 1e9, "Donate.change(-1,'budget',this)", 'Без лимита', 0)}<div><div id="dcCombo"></div><label class="dcCap"><input type="checkbox" id="dcCap" ${capSales ? 'checked' : ''} onchange="Donate.narrow()"> Ограничить количество каждого товара числом сделок за неделю</label></div></div>
</section>`;
  }
  function narrow(next) {
    if (kinds[next]) kind = next;
    capSales = $('dcCap').checked;
    threshold = +$('dcDemand').value;
    freshOnly = $('dcLive').checked;
    expanded = false;
    for (const el of document.querySelectorAll('[data-kind]'))
      el.setAttribute('aria-pressed', el.dataset.kind === kind);
    shelf();
  }
  function more() {
    expanded = !expanded;
    shelf();
  }
  function rankShop(list, limit, minimum, live) {
    return list
      .filter(
        (x) =>
          x.cost &&
          x.gain > 0 &&
          (limit == null || x.cost <= limit) &&
          (!minimum || x.q.count >= minimum) &&
          (!live || (!x.old && !x.custom && (!minimum || !(x.q.countOld ?? x.q.weekOld)))),
      )
      .sort((a, b) => b.rate - a.rate || (b.q.count ?? 0) - (a.q.count ?? 0) || a.cost - b.cost);
  }
  // Binary grouping reduces the bounded knapsack to a sequence of 0/1 choices.
  // Storing the selected spends per group avoids reusing a predecessor after it changes.
  function optimize(list, limit, capSales = true) {
    if (!int(limit, 100000)) return null;
    const dp = new Float64Array(limit + 1),
      history = [];
    let best = 0;
    for (const x of list) {
      if (!int(x.cost, limit) || !int(x.gain, maxPrice)) continue;
      let left = Math.min(maxQty, Math.floor(limit / x.cost), capSales ? x.q?.count || 0 : maxQty);
      for (let size = 1; left > 0; size *= 2) {
        const n = Math.min(left, size),
          cost = n * x.cost,
          gain = n * x.gain,
          taken = new Uint8Array((limit >> 3) + 1);
        left -= n;
        for (let s = limit; s >= cost; s--) {
          if (s !== cost && !dp[s - cost]) continue;
          const val = dp[s - cost] + gain;
          if (val > dp[s]) {
            dp[s] = val;
            taken[s >> 3] |= 1 << (s & 7);
            if (val > dp[best] || (val === dp[best] && s < best)) best = s;
          }
        }
        history.push({ x, n, cost, taken });
      }
    }
    if (!best) return null;
    const counts = new Map();
    let spent = best;
    for (let j = history.length - 1; spent && j >= 0; j--) {
      const { x, n, cost, taken } = history[j];
      if (taken[spent >> 3] & (1 << (spent & 7))) {
        counts.set(x, (counts.get(x) || 0) + n);
        spent -= cost;
      }
    }
    if (spent || counts.size > 20) return null;
    return {
      spent: best,
      total: dp[best],
      left: limit - best,
      items: [...counts].map(([x, n]) => ({ ...x, n })),
    };
  }
  function sort(v) {
    sortBy = v;
    expanded = false;
    shelf();
  }
  function byDemand(list) {
    return list
      .filter((x) => x.q.count > 0)
      .sort((a, b) => b.q.count - a.q.count || (b.rate || 0) - (a.rate || 0));
  }
  function shelf() {
    const ranked = top
      .filter((id) => kind === 'all' || (kind === 'skins' ? groupFor(id) !== 'other' : groupFor(id) === kind))
      .map((id) => {
        const q = marketPrice(id),
          k = select(q, mode),
          cost = int(prices[id], maxCost);
        const manual = rows.find((r) => r.id === id)?.sale,
          custom = manual != null,
          sale = int(custom ? manual : q[k], maxPrice),
          gain = sale ? net(sale) : null;
        return {
          id,
          q,
          k,
          cost,
          sale,
          gain,
          custom,
          old: !custom && q[k + 'Old'],
          rate: cost && gain ? gain / cost : null,
        };
      });
    const eligible = rankShop(ranked, budget, threshold, freshOnly);
    const popular = byDemand(
      ranked.filter(
        (x) =>
          (budget == null || (x.cost && x.cost <= budget)) &&
          x.q.count >= threshold &&
          (!freshOnly || !(x.q.countOld ?? x.q.weekOld)),
      ),
    );
    const list = sortBy === 'rate' ? eligible : popular;
    $('dcLeads').innerHTML = [
      ['rate', 'Лучший курс', eligible[0]],
      ['demand', 'Чаще покупают', popular[0]],
    ]
      .map(
        ([key, title, x]) =>
          `<button aria-pressed="${sortBy === key}" data-sort="${key}" onclick="Donate.sort('${key}')"><span>${title} · ${key === 'rate' ? 'после комиссии' : 'за 7 дней'}</span><b>${x ? esc(get(x.id).name) : 'Нет данных'}</b><strong>${x ? (key === 'rate' ? rate(x.rate) + ' / СК' : 'Сделок · ' + num(x.q.count)) : '—'}</strong><small>${x ? (key === 'rate' ? (x.custom ? 'Своя цена' : (x.old ? 'Архив · ' : '') + x.q.src + ' · ' + (x.q[x.k + 'Date'] || '')) : ((x.q.countOld ?? x.q.weekOld) ? 'Архив · ' : '') + x.q.src + ' · ' + (x.q.countDate || x.q.weekDate || '')) : 'Измени фильтры'}</small></button>`,
      )
      .join('');

    const remaining = top.filter((id) => batch.includes(shopKey(id)) || pending.includes(shopKey(id))).length;
    $('dcUpdate').textContent = remaining ? 'В очереди · ' + remaining : 'Обновить витрину';
    $('dcUpdate').disabled = remaining > 0;
    $('dcShelf').innerHTML =
      list
        .slice(0, expanded ? list.length : 3)
        .map(
          (x, j) => `<button class="dcWinner" onclick="Donate.add('${x.id}')" title="Добавить в план">
 <span class="dcPos">${j + 1}</span>${pic(x.id)}<span><b>${esc(get(x.id).name)}</b><small>${esc(sub(x.id))}</small></span>
 <span><b>${x.cost ? sc(x.cost) : 'Укажи СК'}</b><small>${x.q.count == null ? 'Нет данных о спросе' : 'Сделок за 7 д. · ' + num(x.q.count)}</small></span>
 <span><b>${money(x.gain)} на руки</b><small>${sortBy === 'demand' ? ((x.q.countOld ?? x.q.weekOld) ? 'Архив · ' : '') + esc(x.q.countDate || x.q.weekDate || '') : x.custom ? 'Своя цена' : (x.old ? 'Архив · ' : '') + (x.k === 'week' ? '7 д.' : 'Мин.') + ' · ' + esc(x.q[x.k + 'Date'] || '')}</small></span>
 <span><b>${rate(x.rate)}</b><small>за 1 СК</small></span>${icon('plus', 17)}</button>`,
        )
        .join('') || '<p class="dcIntro">Нет подходящих цен. Проверь бюджет, фильтры и дату обновления.</p>';
    $('dcMore').hidden = list.length <= 3;
    $('dcMore').textContent = expanded ? 'Свернуть рейтинг' : 'Показать весь рейтинг · ' + list.length;
    $('dcStatus').textContent =
      `${demo ? 'Демо · ' : ''}Сравнение · ${list.length} из ${ranked.length} · ${modes[mode]}. ${list.some((x) => x.old || x.q.weekOld || x.q.countOld) ? 'Есть архивные цены. ' : ''}${list.some((x) => x.custom) ? 'Учтена своя цена из плана. ' : ''}Цена и спрос могут измениться. Выбери сортировку сверху. Нажми на строку, чтобы добавить товар в план.`;
    lastBest = optimize(eligible, budget, capSales);
    const res = lastBest;
    $('dcCombo').innerHTML = res
      ? `<div><b>Максимум на бюджет · ${money(res.total)}</b><small>${res.items.map((x) => esc(get(x.id).name) + ' × ' + x.n).join(' + ')} · остаток ${sc(res.left)}</small><small>При продаже всех копий по выбранной цене.${res.items.some((x) => x.n * 7 > (x.q.count || 0)) ? ' Объём выше среднего за день.' : ''}</small></div><button class="btn" onclick="Donate.review()">В план</button>`
      : budget == null
        ? 'Введи бюджет для подбора самой выгодной комбинации.'
        : budget > 100000
          ? 'Автоподбор доступен до 100 000 СК.'
          : !list.length
            ? 'Нет подходящих товаров в пределах бюджета.'
            : capSales && !eligible.some((x) => x.q.count > 0)
              ? 'Нет подтверждённых сделок за неделю.'
              : 'Комбинация превышает лимит плана.';
  }
  function review() {
    const proposal = lastBest;
    if (!proposal) return;
    popup(
      'Заменить план покупки?',
      `<div class="stack">${proposal.items.map((x) => metric(esc(get(x.id).name) + ' × ' + x.n, sc(x.n * x.cost))).join('')}${metric('На руки', money(proposal.total))}<p>Текущий список будет заменён. Цены аукциона могут обновиться после добавления.</p><button class="primary" id="dcApply">Заменить план</button></div>`,
    );
    $('dcApply').onclick = () => {
      rows = proposal.items.map((x) => ({ id: x.id, n: x.n, sale: x.custom ? x.sale : null }));
      modal.close();
      savePlan();
      draw();
      sync();
      $('dcRows').scrollIntoView({ block: 'center' });
    };
  }
  function syncShop(force = true) {
    enqueue([...top.map(shopKey), 'summary'], force);
    refresh();
  }

  function change(j, k, input) {
    let v =
      input.value === '' && !input.validity.badInput ? null : input.validity.valid ? input.valueAsNumber : 0;
    if (k === 'budget') {
      budget = v == null ? null : Math.max(0, v);
    } else if (k === 'cost' && rows[j].id) prices[rows[j].id] = v;
    else rows[j][k] = v;
    savePlan();
    refresh();
  }
  function choose(next) {
    mode = next;
    for (const el of document.querySelectorAll('.dcControls button'))
      el.setAttribute('aria-pressed', el.dataset.mode === mode);
    savePlan();
    refresh();
    reveal($('dcShelf'));
  }
  function step(j, d) {
    const v = Math.max(1, Math.min(maxQty, (rows[j].n || 0) + d));
    rows[j].n = v;
    $('dcQty' + j).value = v;
    savePlan();
    refresh();
  }
  function reset(j) {
    rows[j].sale = null;
    $('dcSale' + j).value = '';
    savePlan();
    refresh();
  }
  function remove(j) {
    rows.splice(j, 1);
    savePlan();
    draw();
  }
  function sync(force = false) {
    const ids = rows.map((r) => shopKey(r.id)).filter(Boolean);
    if (ids.length) enqueue([...ids, 'summary'], force);
    refresh();
  }
  const filters = {
    top: 'Магазин',
    premium: 'Премиум',
    pass: 'Пропуски',
    skin: 'Облики и мотивы',
    all: 'Каталог',
    custom: 'Свой товар',
  };
  const top = [...new Set(['2opw0', '3gv2z', '7l9d3', ...Object.keys(passSeed), ...Object.keys(shop)])];
  function pick(kind = 'top') {
    category = kind;
    filterText = '';
    pickerPage = 0;
    popup(
      'Добавить в план',
      `<div class="dcFilter">${Object.entries(filters)
        .map(
          ([k, t]) => `<button aria-pressed="${category === k}" onclick="Donate.pick('${k}')">${t}</button>`,
        )
        .join('')}</div>
 ${kind === 'custom' ? `<form id="dcNew" class="stack"><label class="field">Название товара<input id="dcName" required maxlength="70" placeholder="Например, набор сезона"></label><button class="primary">Добавить товар</button></form>` : `<input id="dcFind" type="search" aria-label="Поиск товара" placeholder="Название или ID" oninput="Donate.find(this.value)"><div id="dcOptions"></div>`}<p class="dcIntro">Проверь в магазине, что выбрана передаваемая версия. В общем каталоге есть и другие предметы.</p>`,
    );
    if (kind === 'custom') {
      $('dcNew').onsubmit = (e) => {
        e.preventDefault();
        const title = $('dcName').value.trim();
        if (title) add('', title);
      };
      $('dcName').focus();
    } else {
      find('');
      $('dcFind').focus();
    }
  }
  function find(value, page = 0) {
    filterText = value;
    pickerPage = page;
    const q = fold(value);
    const list = (
      category === 'top'
        ? top.map(get)
        : category === 'skin'
          ? [...new Set([...Object.keys(shop).map(get), ...market])]
          : market
    ).filter(
      (i) =>
        (!q || i.keys.includes(q) || fold(shop[i.id]?.[1] || '').includes(q)) &&
        (category === 'premium'
          ? i.name.startsWith('Премиум на')
          : category === 'pass'
            ? isPass(i.id)
            : category === 'skin'
              ? i.group === 'cosmetics' || i.id === '6wl06'
              : true),
    );
    $('dcOptions').innerHTML =
      list
        .slice(page * 18, page * 18 + 18)
        .map((i) => {
          const q = marketPrice(i.id),
            k = select(q, mode),
            inPlan = rows.some((r) => r.id === i.id);
          return `<button class="dcOption" onclick="Donate.add('${i.id}')">${pic(i.id)}<span><b>${esc(i.name)}</b><small>${esc(shop[i.id] ? sub(i.id) : groups[i.group])} · ${i.id}${prices[i.id] ? ' · ' + sc(prices[i.id]) : ''}</small></span><span>${money(q[k])}<small>${inPlan ? 'Добавить ещё' : k ? (q[k + 'Old'] ? 'Архив · ' : '') + (k === 'min' ? 'Мин.' : '7 д.') : 'Вручную'}</small></span>${icon('plus', 15)}</button>`;
        })
        .join('') || '<p class="dcIntro">Нет совпадений. Проверь «Каталог» или выбери «Свой товар».</p>';
    if (list.length > 18)
      $('dcOptions').innerHTML +=
        `<div class="dcBar"><button class="btn" onclick="Donate.turn(-1)" ${!page ? 'disabled' : ''}>Назад</button><small>${page + 1} / ${Math.ceil(list.length / 18)}</small><button class="btn" onclick="Donate.turn(1)" ${(page + 1) * 18 >= list.length ? 'disabled' : ''}>Ещё</button></div>`;
    $('dcOptions').scrollTop = 0;
  }
  function turn(d) {
    find(filterText, pickerPage + d);
  }
  function add(id, title) {
    if (id && !get(id)) return;
    let j = id ? rows.findIndex((r) => r.id === id) : -1;
    if (j >= 0) {
      if (rows[j].n >= maxQty) {
        toast('Уже добавлено 999 шт.');
        return;
      }
      step(j, 1);
    } else {
      if (rows.length >= 20) {
        popup('План заполнен', 'В плане уже 20 разных товаров. Удали один, чтобы добавить новый.');
        return;
      }
      j = rows.push({ id, name: title, n: 1 }) - 1;
      savePlan();
      draw();
    }
    modal.close();
    if (id) enqueue([shopKey(id)]);
    const node = $('dcRow' + j);
    node.scrollIntoView({ block: 'nearest' });
    reveal(node);
    if (!prices[id]) $('dcCost' + j).focus({ preventScroll: true });
  }
  return {
    sort,
    narrow,
    more,
    review,
    groupFor,
    rankShop,
    byDemand,
    optimize,
    syncShop,
    shop,
    route,
    requested,
    accept,
    render,
    sync,
    refresh,
    calculate,
    marketPrice,
    select,
    plan,
    change,
    choose,
    reset,
    remove,
    step,
    pick,
    find,
    turn,
    add,
  };
})();
