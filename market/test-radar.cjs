{
  const arts = equipment.filter((i) => i.t === 'artefact');
  assert.equal(arts.length, 102);
  for (const i of arts) {
    const s = { ...emptySlot(), id: i.id };
    const keys = Object.keys(bonusPool(s));
    assert.equal(keys.length, 3, i.id);
    for (const q of [85, 100, 101, 115, 130, 131, 145, 160, 175])
      for (const l of [0, 4, 5, 9, 10, 14, 15]) {
        Object.assign(s, { q, l, picked: keys });
        assert.equal(Object.keys(currentExtras(s)).length, Math.floor(l / 5));
        assert(Object.values(statsArt(s)).every(Number.isFinite));
      }
  }
  const slot = {
    ...emptySlot(),
    id: 'kqgy',
    l: 10,
    q: 130,
    picked: ['Скорость передвижения', 'Выносливость'],
  };
  assert(Math.abs(statsArt(slot)['Скорость передвижения'] - 2.496) < 1e-8);
  assert(Math.abs(statsArt(slot)['Выносливость'] - 25.272) < 1e-8);
  assert.equal(statsArt(slot)['Пси-излучение'], 50);
  slot.q = 131;
  assert.equal(statsArt(slot)['Пси-излучение'], 42.5);
  slot.l = 5;
  trimBonus(slot);
  assert.equal(slot.picked.length, 1);
  slot.l = 0;
  trimBonus(slot);
  assert.equal(slot.picked.length, 0);
  console.log('PASS 102 artifact pools, 6426 rolls, upgrade thresholds, tier resets and scaling');
}
{
  const previous = Date.now;
  let clock = 1798418708973;
  Date.now = () => clock;
  const before = journal;
  journal = [];
  for (const q of seed.slice(0, -1)) {
    get(q.id).q = q;
    failed.delete(q.id);
  }
  const id = '4q7pl',
    i = get(id),
    initial = i.q;
  assert.equal(Radar.rows(get('kqgy')).length, 0);
  assert(Radar.rows(i).every((v) => v[0] < midnight(clock)));
  assert.equal(Radar.effect(Radar.builtIn, 'l0og1', 7).p, 7532.5);
  assert.equal(Radar.effect(Radar.builtIn, 'y3nmw', 7).b, 42000);
  assert.equal(Radar.effect(Radar.builtIn, '4q7pl', 7).p, 43000);
  assert.equal(
    Radar.classify('Продвинутые инструменты добавлены в награды.').find((r) => r.id === id).sign,
    -1,
  );
  assert.equal(
    Radar.classify('Снижен шанс выпадения стандартных запчастей.').find((r) => r.id === 'l0og1').sign,
    1,
  );
  assert(Radar.classify('Требуется больше ресурсов для заточки оружия.').some((x) => x.indirect));
  assert.equal(
    Radar.decode(
      'tg',
      '<div data-post="stalcraft/42"><div class="tgme_widget_message_text">ОТС<br>Награды</div><time datetime="2026-12-27T15:22:23Z"></time></div>',
    )[0].test,
    true,
  );
  assert.equal(
    Radar.decode(
      'db',
      JSON.stringify([{ sha: 'abc', commit: { author: { date: '2026-12-01' }, message: 'update' } }]),
    )[0].source,
    'База EXBO',
  );
  assert.equal(
    Radar.decode(
      'steam',
      JSON.stringify({
        appnews: {
          newsitems: [{ gid: 1, title: 'Patch', date: clock / 1000, contents: 'Advanced tools reward' }],
        },
      }),
    )[0].hits[0].id,
    id,
  );
  assert.equal(
    Radar.decode(
      'exbo',
      JSON.stringify({
        data: [
          {
            id: '100',
            attributes: { title: 'Патч', createdAt: '2026-12-27' },
            relationships: { firstPost: { data: { id: '23' } } },
          },
        ],
        included: [{ type: 'posts', id: '23', attributes: { contentHtml: '<p>Аномальная пыль</p>' } }],
      }),
    )[0].hits[0].id,
    '7l127',
  );
  const seq = Radar.rows(i);
  for (const h of Radar.horizons) {
    const f = Radar.forecast(i, h);
    assert.equal(f.target, midnight(clock) + h * dayMs);
    assert(f.low < f.price && f.price < f.high);
    assert.equal(f.old, false);
    assert.equal(Radar.model(seq.slice(-6), h), null);
    const r = Radar.backtest(i, h)[0];
    assert(r && r.target > r.t && r.actual > 0);
    i.q = {
      ...initial,
      month: {
        series: initial.month.series.map((a) =>
          Date.parse(a[0]) === r.target ? [a[0], a[1] * 10, a[2]] : a,
        ),
      },
    };
    const changed = Radar.backtest(i, h)[0];
    assert.equal(changed.price, r.price);
    assert.notEqual(changed.actual, r.actual);
    i.q = initial;
  }
  const up = Array.from({ length: 24 }, (_, j) => [j * dayMs, 100 + j, 200 + j]);
  assert(Radar.model(up, 3, { sign: 1 }).confirmed);
  assert(!Radar.model(up, 3, { sign: -1 }).confirmed);
  up.at(-1)[1] = 500;
  assert(Radar.model(up, 3).spike);
  Radar.observe(id);
  Radar.observe(id);
  assert.equal(Radar.records.length, 3);
  const frozen = Radar.records[0].price;
  const target = Radar.records[0].target;
  clock = target + dayMs + hour;
  assert(Radar.forecast(i, 1).old);
  i.q = {
    ...initial,
    loaded: clock,
    month: { series: [...initial.month.series, [new Date(target).toISOString(), 48760, 6000]] },
  };
  Radar.observe(id);
  assert.equal(Radar.records[0].actual, 48760);
  assert.equal(Radar.records[0].price, frozen);
  assert.equal(Radar.score(Radar.records).n, 1);
  i.q = initial;
  clock = 1798418708973;
  const p = '5lo3o',
    f = Radar.forecast(get(p), 3);
  assert(f.ok && f.gain > 0 && f.stress > 0 && f.x.buy <= f.cap);
  assert.equal(Radar.balance(), 1e7);
  assert(Radar.buy(p, 3));
  assert(!Radar.buy(p, 3));
  assert(!Radar.sell(0));
  assert.equal(Radar.balance(), 1e7 - f.x.buy);
  const q = get(p).q;
  clock += 2 * dayMs;
  get(p).q = {
    ...q,
    loaded: clock,
    scan: new Date(clock).toISOString(),
    offers: q.offers.map((o) => [o[0], o[1], clock + hour, ...o.slice(3)]),
    month: {
      series: q.month.series.map((v) => [
        new Date(Date.parse(v[0]) + 2 * dayMs).toISOString(),
        ...v.slice(1),
      ]),
    },
    week: {
      series: q.week.series.map((v) => [new Date(Date.parse(v[0]) + 2 * dayMs).toISOString(), ...v.slice(1)]),
    },
  };
  assert(Radar.sell(0));
  assert(!Radar.sell(0));
  assert.equal(Radar.balance(), 1e7 - f.x.buy + Radar.paper[0].paid);
  get(p).q = q;
  assert.equal(journal.length, 0);
  journal = before;
  Date.now = previous;
  console.log(
    'PASS 4 news parsers, price reaction, no lookahead, snapshots, fees, virtual trades and anomaly filter',
  );
}
