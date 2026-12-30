'use strict';
const Radar = (() => {
  const demo = !!window.marketDemo,
    now = () => (demo ? Math.max(...seed.slice(0, -1).map((q) => q.loaded)) : Date.now()),
    day = (s) => Date.parse(s + 'T00:00:00Z'),
    iso = (t) => new Date(t).toISOString().slice(0, 10),
    delta = (a, b) => 100 * (a / b - 1),
    total = (a) => a.reduce((x, y) => x + y, 0),
    change = (a, b) => Math.log(a / b),
    horizons = [1, 3, 7],
    defaultIds = ['4q7pl', 'y3nmw', 'qjqw9', 'l0og1', '3gq6k', '7l127', '401j', '40vn'],
    stamp = () => midnight(now()),
    baseline = 10000000;
  const builtIn = {
    title: 'Ёлочка и календарь наград',
    source: 'EXBO',
    t: day('2026-12-09'),
    end: day('2027-01-13'),
    url: 'https://forum.exbo.net/d/199165-patchnout-09122026/1',
    body: 'В календаре можно получить стандартные и продвинутые инструменты и запчасти. Дополнительное предложение может давить на цены. Спрос на улучшения способен компенсировать этот эффект.',
    hits: [
      ...defaultIds.slice(0, 4).map((id) => ({ id, sign: -1, why: 'Больше наград' })),
      ...Object.keys(eventSeed)
        .filter((id) => !id.startsWith('xeon'))
        .map((id) => ({ id, sign: 0, why: 'Предмет события' })),
    ],
  };
  const memory = read('radar3', {}),
    db = window.radarArchive,
    store = db?.saved >= (memory.saved || 0) ? db : memory;
  let watch = read('watch3', defaultIds)
      .filter((id) => get(id))
      .slice(0, 16),
    custom = read('patches3', []),
    remote = read('feed3', []),
    records = store.records || [],
    paper = store.paper || [],
    depth = store.depth || {},
    notices = read('notices3', {}),
    enabled = read('alerts3', false),
    lastFetch = read('fetch3', 0),
    fetching = false,
    status = '',
    feedTimer;
  const persist = () => {
    const data = { saved: now(), records, paper, depth };
    save('radar3', data);
    if (window.ipc && !demo) window.ipc.postMessage('radar-save:' + JSON.stringify(data));
  };
  function rows(i, cutoff = now()) {
    const q = i?.q;
    if (
      !q ||
      q.absent ||
      q.kind !== 'general' ||
      q.cell != null ||
      ['weapons', 'armor', 'artefacts', 'storage', 'devices'].includes(i.group) ||
      q.offers.some((o) => o[4] != null || o[5] > 0)
    )
      return [];
    const until = midnight(Math.min(cutoff, q.loaded));
    return q.month.series
      .map(([t, p, n]) => [Date.parse(t), p, n])
      .filter(
        ([t, p, n]) =>
          Number.isFinite(t) && t < until && t >= until - 31 * dayMs && p > 0 && Number.isFinite(p) && n > 0,
      )
      .sort((a, b) => a[0] - b[0]);
  }
  const news = () => [...custom, ...remote, builtIn].sort((a, b) => b.t - a.t);
  function effect(e, id, h) {
    const a = rows(get(id)),
      before = a.filter((r) => r[0] >= e.t - h * dayMs && r[0] < e.t),
      after = a.filter((r) => r[0] > e.t && r[0] <= e.t + h * dayMs);
    if (before.length !== h || after.length !== h) return null;
    const b = median(before.map((r) => r[1])),
      p = median(after.map((r) => r[1]));
    return {
      b,
      p,
      move: delta(p, b),
      volume: delta(total(after.map((r) => r[2])), total(before.map((r) => r[2]))),
    };
  }
  function linked(id) {
    return news().filter((e) => e.hits.some((x) => x.id === id));
  }
  function driver(id, h) {
    const found = linked(id).filter(
      (e) => e.t <= stamp() && stamp() - e.t <= 7 * dayMs && (!e.end || e.end >= stamp()) && !e.test,
    );
    const signs = Array.from(new Set(found.map((e) => e.hits.find((x) => x.id === id).sign).filter(Boolean)));
    if (signs.length !== 1) return { sign: 0, conflict: signs.length > 1 };
    const sign = signs[0],
      cases = [
        ...new Set(
          linked(id)
            .filter(
              (e) =>
                !e.test &&
                e.t + h * dayMs < found.at(-1).t &&
                e.hits.some((x) => x.id === id && x.sign === sign),
            )
            .map((e) => e.t),
        ),
      ]
        .map((t) => effect({ t }, id, h))
        .filter(Boolean);
    return { sign, cases, typical: median(cases.map((c) => c.move)) };
  }
  function model(a, h, d = {}) {
    if (!horizons.includes(h) || a.length < 14) return null;
    const [t, p, n] = a.at(-1),
      recent = a.slice(-8);
    if (recent[0][0] !== t - 7 * dayMs) return null;
    const diffs = a.slice(1).flatMap(([u, v], k) => (u - a[k][0] === dayMs ? [change(v, a[k][1])] : []));
    const historic = a
      .slice(h + 1)
      .flatMap(([u, v], k) => (u - a[k][0] === (h + 1) * dayMs ? [change(v, a[k][1])] : []));
    if (historic.length < 5) return null;
    const vol = median(recent.slice(-4, -1).map((r) => r[2])),
      flow = n / vol,
      drift = median(diffs.slice(-5)),
      jump = change(p, a.at(-2)[1]),
      scale = Math.max(0.006, median(diffs.slice(0, -1).map(Math.abs)) * 1.48),
      spike = Math.abs(jump) > Math.max(0.12, scale * 3),
      thin = flow < 0.5 || n < cfg.min,
      confirmed =
        !!d.sign && Math.sign(drift) === d.sign && Math.sign(jump) === d.sign && flow >= 1 && !spike && !thin,
      amplitude = Math.max(0.012, median(historic.map(Math.abs)), scale * Math.sqrt(h + 1)),
      base = 0.42 * drift * Math.sqrt(h + 1) + 0.14 * median(historic),
      response = confirmed
        ? d.cases?.length >= 3
          ? Math.max(-amplitude, Math.min(amplitude, d.typical / 100)) * 0.2
          : d.sign * scale * 0.22
        : 0,
      center = Math.max(-0.25, Math.min(0.25, (base + response) * (thin || spike ? 0.25 : 1))),
      width = amplitude * (thin || spike ? 1.65 : 1.15),
      price = p * Math.exp(center);
    return {
      p,
      t,
      n,
      h,
      price,
      move: delta(price, p),
      low: price * Math.exp(-width),
      high: price * Math.exp(width),
      spike,
      thin,
      flow,
      confirmed,
      response,
      d,
      target: t + (h + 1) * dayMs,
    };
  }
  function forecast(i, h) {
    const a = rows(i),
      f = model(a, h, a.at(-1)?.[0] === stamp() - dayMs ? driver(i.id, h) : {});
    if (!f) return null;
    const x = analyze(i, now()),
      old = x.stale || failed.has(i.id) || f.t !== stamp() - dayMs,
      z = depth[i.id],
      fall = z && now() - z.at < 2 * hour && z.drop >= 0.5;
    let reason = old
      ? 'Обновите цены'
      : f.spike
        ? 'Скачок цены'
        : fall
          ? 'Исчезли лоты'
          : f.thin
            ? 'Мало продаж'
            : x.risk;
    const sell = x.sum > 0 ? Math.min(x.sum, Math.floor(f.price * x.amount)) : 0,
      worst = sell ? Math.min(x.worst, Math.floor(f.low * x.amount), lossPrice(sell)) : 0,
      cap = sell ? Math.max(0, Math.min(limit(sell, worst), account().max)) : 0,
      gain = sell ? net(sell) - x.buy : null,
      stress = sell ? net(worst) - x.buy : null,
      ok = !!(x.ok && !old && !f.spike && !fall && !f.thin && sell && x.buy <= cap);
    if (x.ok && !ok && reason === x.risk) reason = 'Мал запас';
    return { ...f, i, x, old, fall, reason, ok, sell, worst, cap, gain, stress };
  }
  function score(list) {
    const done = list.filter((r) => r.actual > 0),
      n = done.length,
      dir = (v) => (Math.abs(v) < 0.01 ? 0 : Math.sign(v)),
      wins = done.filter((r) => dir(r.price / r.p - 1) === dir(r.actual / r.p - 1)).length,
      signals = done.filter((r) => r.buy > 0),
      paid = signals.filter((r) => net(Math.floor(r.actual * r.amount), r.fee) > r.buy).length;
    return {
      n,
      wins,
      accuracy: n ? (wins / n) * 100 : null,
      error: n ? total(done.map((r) => Math.abs(delta(r.price, r.actual)))) / n : null,
      signals: signals.length,
      paid,
      miss: signals.length - paid,
      pending: list.filter((r) => !r.actual && r.target >= stamp() - 31 * dayMs).length,
    };
  }
  function backtest(i, h) {
    const a = rows(i),
      out = [];
    for (let k = 14; k < a.length; k++) {
      const f = model(a.slice(0, k), h);
      if (!f) continue;
      const hit = a.find((r) => r[0] === f.target);
      if (hit) out.push({ ...f, id: i.id, actual: hit[1] });
    }
    return out;
  }
  function observe(id) {
    const i = get(id);
    if (!i?.q || i.q.absent || demo) return;
    const a = rows(i),
      t = stamp(),
      last = depth[id],
      count = total(i.q.offers.filter((o) => o[2] > now()).map((o) => o[3] || 1));
    if (!a.length) return;
    let dirty = false;
    for (const r of records)
      if (r.id === id && !r.actual && r.target < t) {
        const hit = a.find((v) => v[0] === r.target);
        if (hit) {
          r.actual = hit[1];
          dirty = true;
        }
      }
    if (watch.includes(id) && fresh(i.q.loaded, 900000, now()) && !failed.has(id)) {
      if (!last || last.at < i.q.loaded) {
        depth[id] = {
          at: i.q.loaded,
          count,
          drop: last?.count >= 6 && i.q.loaded - last.at <= 2 * hour ? 1 - count / last.count : 0,
        };
        dirty = true;
      }
      for (const h of horizons) {
        const f = forecast(i, h);
        if (!f || f.old || records.some((r) => r.id === id && r.target === f.target && r.h === h)) continue;
        records.push({
          id,
          h,
          at: now(),
          p: f.p,
          price: f.price,
          target: f.target,
          fee: cfg.fee,
          ...(f.ok ? { buy: f.x.buy, amount: f.x.amount } : {}),
        });
        dirty = true;
      }
      if (enabled) alertUser(forecast(i, 3));
    }
    if (dirty) {
      records = records.slice(-6000);
      persist();
    }
  }
  function balance() {
    return baseline + total(paper.map((x) => (x.paid || 0) - x.buy));
  }
  function buy(id, h) {
    const f = forecast(get(id), h),
      x = f?.x;
    if (
      !x?.buy ||
      !f.sell ||
      f.old ||
      x.o[2] <= now() ||
      x.buy > balance() ||
      !x.similar ||
      paper.some((r) => r.id === id && (!r.paid || r.open === get(id).q.loaded))
    )
      return false;
    paper.unshift({ id, at: now(), open: get(id).q.loaded, buy: x.buy, amount: x.amount, fee: cfg.fee, h });
    persist();
    return true;
  }
  function exitValue(r) {
    const i = get(r.id),
      a = rows(i),
      last = a.at(-1),
      x = analyze(i, now());
    if (
      !last ||
      last[0] <= midnight(r.at) ||
      last[0] !== stamp() - dayMs ||
      x.stale ||
      failed.has(r.id) ||
      !x.similar ||
      !x.sum ||
      i.q.sales < cfg.min
    )
      return null;
    const comparable = (i.q.recent || []).filter(([n]) => n * 2 >= r.amount && n <= r.amount * 2);
    if (comparable.length < 3) return null;
    const trade = median(comparable.map(([n, v]) => v / n));
    return net(Math.floor(Math.min(last[1], x.sell, trade) * r.amount), r.fee);
  }
  function sell(k) {
    const r = paper[k],
      paid = r && !r.paid && exitValue(r);
    if (!paid) return false;
    Object.assign(r, { paid, closed: now() });
    persist();
    return true;
  }

  const dict = catalog.map(([id, n, , en]) => [id, [n, en].filter((s) => s && s.length >= 5).map(fold)]),
    links = [
      [/продвинут.{0,3}инструмент|advancedtools/, ['4q7pl']],
      [/стандартн.{0,3}инструмент|standardtools/, ['qjqw9']],
      [/продвинут.{0,3}запчаст|advancedspare/, ['y3nmw']],
      [/стандартн.{0,3}запчаст|standardspare/, ['l0og1']],
      [/аномальн.{0,3}пыл|anomalousdust/, ['7l127']],
    ];
  function classify(s) {
    const plus =
        /уменьш.{0,26}(шанс|выпад|добыч)|реже|сни[зж].{0,30}(шанс|выпад|добыч)|требуетсябольше|повышенрасход|усилен|buffed|reduceddrop|lowerdrop|increasedcost/,
      minus =
        /наград|подар|чаще|добавлен.{0,24}(дроп|добыч)|увелич.{0,28}(выпад|шанс|добыч)|ослаблен|требуетсяменьше|reward|nerfed|increaseddrop|moredrops/;
    const hits = new Map();
    for (const sentence of s
      .slice(0, 12000)
      .split(/[.!?;\n]/)
      .slice(0, 90)) {
      const x = fold(sentence);
      if (!x) continue;
      const sign = Number(plus.test(x)) - Number(minus.test(x));
      function put(id, indirect = false) {
        const old = hits.get(id);
        if (old && !old.indirect && (indirect || !sign)) return;
        const v = old && old.sign && old.sign !== sign && !old.indirect ? 0 : sign;
        hits.set(id, {
          id,
          indirect,
          sign: v,
          why: indirect
            ? 'Связь с улучшениями'
            : v > 0
              ? 'Возможен дефицит или рост спроса'
              : v < 0
                ? 'Больше предложения или ниже спрос'
                : 'Упоминание',
        });
      }
      for (const [id, names] of dict) if (names.some((name) => name.length >= 5 && x.includes(name))) put(id);
      for (const [re, ids] of links) if (re.test(x)) ids.forEach((id) => put(id));
      if (/заточк|улучшени.оружия|weaponupgrade/.test(x))
        for (const id of defaultIds.slice(0, 5)) put(id, true);
      if (hits.size >= 24) break;
    }
    return Array.from(hits.values()).slice(0, 24);
  }
  function makeEvent(source, title, raw, t, url = '', end = null, test = false) {
    const body = String(raw || '')
      .replace(/<[^>]{0,800}>|\[[^\]]{0,180}\]/g, ' ')
      .replace(/&nbsp;|&amp;|&quot;|&#39;/g, ' ')
      .replace(/[ \t]+/g, ' ')
      .trim()
      .slice(0, 12000);
    title = String(title || body)
      .trim()
      .slice(0, 125);
    if (!title || !Number.isFinite(t) || t < day('2020-01-01')) return;
    const hits = classify(title + '\n' + body);
    return {
      source,
      title,
      body: body.slice(0, 1600),
      hits,
      t: midnight(t),
      end,
      url,
      test:
        test ||
        /(?:^|[^а-яa-z])(?:отс|pts)(?:[^а-яa-z]|$)|тестов.{0,10}сервер/iu.test(' ' + title + ' ' + body),
    };
  }
  function decode(key, raw) {
    if (!raw) return [];
    const data = key === 'tg' ? null : JSON.parse(raw);
    let list = [];
    if (key === 'steam')
      for (const v of data.appnews.newsitems.slice(0, 10))
        list.push(
          makeEvent(
            'Steam',
            v.title,
            v.contents,
            v.date * 1000,
            'https://store.steampowered.com/news/app/1818450/view/' + v.gid,
          ),
        );
    if (key === 'exbo')
      for (const v of data.data.slice(0, 10)) {
        const post = data.included?.find(
          (p) => p.id === v.relationships?.firstPost?.data?.id && p.type === 'posts',
        );
        list.push(
          makeEvent(
            'EXBO',
            v.attributes.title,
            post?.attributes.contentHtml,
            v.attributes.createdAt ? Date.parse(v.attributes.createdAt) : NaN,
            'https://forum.exbo.net/d/' + v.id,
          ),
        );
      }
    if (key === 'db')
      for (const c of data.slice(0, 3))
        list.push(
          makeEvent(
            'База EXBO',
            c.commit.message,
            'Изменение базы предметов. Проверьте состав обновления в источнике.',
            Date.parse(c.commit.author.date),
            'https://github.com/EXBO-Studio/stalzone-database/commit/' + c.sha,
          ),
        );
    if (key === 'tg')
      for (const block of raw.split('data-post="stalcraft/').slice(-14)) {
        const id = block.match(/^(\d+)"/)?.[1],
          body = block
            .match(/tgme_widget_message_text[^>]*>([\s\S]*?)<\/div>/)?.[1]
            ?.replace(/<br\s*\/?>/g, '\n')
            .replace(/<[^>]+>/g, ''),
          date = block.match(/datetime="([^"]+)"/)?.[1];
        if (id && body && date)
          list.push(
            makeEvent(
              'Telegram',
              body.split('\n')[0],
              body,
              Date.parse(date),
              'https://t.me/stalcraft/' + id,
            ),
          );
      }
    return list.filter((e) => e && e.t <= stamp() + dayMs);
  }
  function ingest(payload) {
    clearTimeout(feedTimer);
    fetching = false;
    let count = 0;
    const items = [];
    for (const key of ['exbo', 'steam', 'tg', 'db'])
      try {
        const list = decode(key, payload[key]);
        if (list.length) {
          count++;
          items.push(...list);
        }
      } catch {}
    if (count) {
      remote = [...new Map([...remote, ...items].map((e) => [e.url, e])).values()]
        .sort((a, b) => b.t - a.t)
        .slice(0, 56);
      save('feed3', remote);
      lastFetch = now();
      save('fetch3', lastFetch);
    }
    status = count ? 'Обновлено источников ' + count + ' из 4' : 'Сеть недоступна · сохранённые новости';
    refreshRadar();
  }
  function syncNews(force = false) {
    if (demo || !window.ipc || fetching || now() - lastFetch < (force ? 60000 : 1800000)) return;
    fetching = true;
    feedTimer = setTimeout(() => ingest({}), 23000);
    window.ipc.postMessage('analysis-feed');
  }
  function add(title, body, t, end, id, sign, test) {
    const e = makeEvent('Моя запись', title, body, t, '', end, test);
    if (!e || (end && end < t)) return false;
    if (get(id)) e.hits = [{ id, sign, why: 'Оценка вручную' }, ...e.hits.filter((x) => x.id !== id)];
    custom.unshift(e);
    custom = custom.slice(0, 40);
    save('patches3', custom);
    return true;
  }
  function remove(k) {
    custom.splice(k, 1);
    save('patches3', custom);
  }
  function toggle(id) {
    if (!get(id)) return;
    if (watch.includes(id)) watch = watch.filter((x) => x !== id);
    else if (watch.length < 16) {
      watch.push(id);
      observe(id);
    } else return toast('До 16 предметов. Уберите один из списка.');
    save('watch3', watch);
  }
  function alertUser(f) {
    if (!f || f.old || (!f.ok && !f.spike && !f.fall)) return;
    const k = f.i.id + f.reason;
    if (now() - (notices[k] || 0) < 6 * hour) return;
    notices[k] = now();
    save('notices3', notices);
    const message = f.i.name + ' · ' + f.reason + (f.ok ? ' · ' + signed(f.gain) : '');
    toast(message);
    try {
      if (window.Notification?.permission === 'granted')
        new Notification('STALZONE Market', { body: message, tag: k });
    } catch {}
  }
  async function alerts() {
    enabled = !enabled;
    save('alerts3', enabled);
    if (enabled && window.Notification?.permission === 'default')
      try {
        await Notification.requestPermission();
      } catch {}
    toast(
      !enabled
        ? 'Уведомления выключены'
        : window.Notification?.permission === 'granted'
          ? 'Уведомления включены, пока рынок открыт'
          : 'Уведомления внутри приложения',
    );
    refreshRadar();
  }
  function sync(force = false) {
    syncNews(force);
    enqueue([...watch, ...paper.filter((x) => !x.paid).map((x) => x.id)], force);
  }
  return {
    demo,
    now,
    day,
    iso,
    stamp,
    delta,
    horizons,
    baseline,
    builtIn,
    rows,
    news,
    effect,
    linked,
    driver,
    model,
    forecast,
    score,
    backtest,
    observe,
    balance,
    buy,
    sell,
    exitValue,
    classify,
    decode,
    ingest,
    add,
    remove,
    toggle,
    alerts,
    sync,
    syncNews,
    get watch() {
      return watch;
    },
    get custom() {
      return custom;
    },
    get records() {
      return records;
    },
    paper,
    get enabled() {
      return enabled;
    },
    get status() {
      return demo
        ? 'Демо · архив 28.12.2026'
        : fetching
          ? 'Загрузка новостей…'
          : status || (lastFetch ? 'Новости · ' + dt(lastFetch) : 'Сохранённые новости');
    },
  };
})();
