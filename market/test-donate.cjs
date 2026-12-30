{
  const d = Donate;
  assert.equal(Object.keys(d.shop).length, 44);
  assert.equal(Object.keys(d.shop).filter((id) => d.groupFor(id) === 'motif').length, 9);
  assert.equal(Object.keys(d.shop).filter((id) => d.groupFor(id) === 'skin').length, 32);
  for (const [id, [cost, gearName, slug]] of Object.entries(d.shop)) {
    assert(get(id) && gearName && Number.isInteger(cost) && cost > 0, id);
    assert(slug.endsWith('--' + id) && /^[a-z0-9-]+$/.test(slug));
    assert.equal(d.route('shop:' + id), 'event:' + slug);
  }
  assert.equal(d.shop.zzo3m[0], 799);
  assert.equal(d.shop.n4g7w[0], 1699);
  assert(!d.shop.g4wlg);
  assert.deepEqual(
    ['2opw0', '3gv2z', '7l9d3'].map((id) => d.shop[id][0]),
    [599, 1497, 2394],
  );
  for (const id of Object.keys(passSeed)) assert(isPass(id) && get(id).group === 'tokens' && Season.has(id));
  const cart = [
    { n: 2, cost: 599, sale: 2000001 },
    { n: 1, cost: 1497, sale: 4000000 },
  ];
  const stats = d.calculate(cart, 2500, 5, 5);
  assert.equal(stats.spent, 2695);
  assert.equal(stats.left, -195);
  assert.equal(stats.total, 7600000);
  assert.equal(stats.tax, 400002);
  assert.equal(stats.stress, 7220000);
  assert.equal(stats.ratio, 7600000 / 2695);
  assert.equal(d.calculate([...cart, { n: 1, cost: 5 }], 100, 5, 5).total, null);
  assert.equal(d.calculate([...cart, { n: 1, sale: 5 }], 100, 5, 5).spent, null);
  for (const n of [0, -1, 1.1, 1000, Infinity])
    assert.equal(d.calculate([{ n, sale: 1, cost: 1 }], 50, 5, 5).total, null);
  assert.equal(d.select({ min: 100, week: 90 }, 'auto'), 'week');
  assert.equal(d.select({ min: 100, week: 90, weekOld: true }, 'auto'), 'min');
  assert.equal(d.select({ min: 50 }, 'week'), undefined);
  const a = { id: 'a', cost: 6, gain: 10, rate: 10 / 6, q: { count: 1 }, old: true },
    b = { id: 'b', cost: 5, gain: 8, rate: 8 / 5, q: { count: 12 } };
  assert.equal(d.rankShop([b, a], 10, 1, false)[0], a);
  assert.equal(d.rankShop([b, a], 10, 7, false)[0], b);
  assert.equal(d.rankShop([a, b], 5, 1, false)[0], b);
  assert.equal(d.rankShop([a, b], 10, 1, true)[0], b);
  assert.equal(d.byDemand([a, b])[0], b);
  assert.equal(d.optimize([a, b], 10).total, 16);
  assert.equal(d.optimize([a, b], 12).total, 18);
  assert.equal(d.optimize([a, b], 12, false).total, 20);
  assert.equal(d.optimize([a, b], 4), null);
  assert.equal(d.optimize([a, b], 100001), null);
  // Compare every small budget to an independent exhaustive search.
  for (let budget = 1; budget <= 150; budget++) {
    const c = { cost: 13, gain: 25, q: { count: 4 } };
    const opt = d.optimize([a, b, c], budget);
    let total = 0,
      spent = 0;
    for (let i = 0; i <= 1; i++)
      for (let j = 0; j <= 12; j++)
        for (let k = 0; k <= 4; k++) {
          const s = i * 6 + j * 5 + k * 13,
            g = i * 10 + j * 8 + k * 25;
          if (s <= budget && (g > total || (g === total && s < spent))) {
            total = g;
            spent = s;
          }
        }
    assert.equal(opt?.total || 0, total);
    assert.equal(opt?.spent || 0, spent);
    if (opt) {
      assert.equal(
        opt.items.reduce((v, r) => v + r.n * r.gain, 0),
        total,
      );
      assert.equal(
        opt.items.reduce((v, r) => v + r.n * r.cost, 0),
        spent,
      );
      assert(opt.items.every((r) => r.n <= r.q.count));
    }
  }
  const season =
    'Лучшая цена: 2 000 000 ₽ Статистика продаж За 7 дней 2 500 000 ₽ 3 000 000 ₽ 202 За 30 дней 2 600 000 ₽ 3 000 000 ₽ 902 Цены по редкостям Данные на 30.12.2026 19:45.';
  assert(d.accept('shop:2opw0', { season }));
  assert(!d.accept('shop:2opw0', { season: season.replace('30.12.2026', '20.12.2026') }));
  assert(!d.accept('shop:unknown', { season }));
  assert(!d.accept('shop:2opw0', { season: 'Нет доступа' }));
  console.log(
    'PASS 44 transferable prices, demand, net proceeds, filters, 150 exact budget checks, shop feed',
  );
}
