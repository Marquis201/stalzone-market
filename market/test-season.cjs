{
  assert.equal(Object.keys(boosts).length, 109);
  assert.deepEqual(
    boostTypes.map((k) => Object.values(boosts).filter((v) => v[1] === k).length),
    [14, 75, 5, 15],
  );
  for (const [id, [name, kind, s, duration, rank]] of Object.entries(boosts)) {
    assert(
      name && boostTypes.includes(kind) && duration > 0 && rank > 0 && fs.existsSync(root + id + '.webp'),
    );
    assert(Object.values(s).every(Number.isFinite));
    assert.deepEqual(activeBuffs({ buffs: [id], buffTime: duration }), []);
    assert.deepEqual(activeBuffs({ buffs: [id], buffTime: duration - 1 }), [id]);
  }
  assert.deepEqual(uniqueBuffs(['964ow', '9m7w', 'bad']), ['964ow']);
  assert.deepEqual(uniqueBuffs(['9m7w', '964ow']), ['964ow']);
  const b = { buffs: ['964ow', 'g4lp0', 'g4lz0', 'p62q6'], pausedBuffs: ['g4lz0'], buffTime: 270, melee: 3 };
  assert.deepEqual(activeBuffs(b), ['964ow', 'g4lp0']);
  const change = calcBoosts(b);
  assert(Math.abs(change['Скорость передвижения'] - 5.55) < 1e-8);
  assert.equal(change['Отравление'], 35);
  assert.equal(change['Пулестойкость'], undefined);
  assert.equal(calcBoosts({ ...b, buffTime: 269 })['Пулестойкость'], 21);
  assert.equal(boostTone('Отравление', 20), 'down');
  assert.equal(calcBoosts({ ...b, pausedBuffs: [] })['Кровотечение'], -21);
  assert.deepEqual(activeBuffs({ buffs: ['964ow', 'ly6y1'], buffTime: 1800 }), ['ly6y1']);
  assert.equal(bonusSpeed({ melee: -1 }), 0);
  assert.equal(bonusSpeed({ melee: Infinity }), 0);
  console.log('PASS 109 buffs, expiry, priority, pauses, melee and combined stats');
}
{
  const id = 'j0gv7',
    v = Season.info(id);
  assert.equal(v.minimum, 9500);
  assert.equal(v.count, 44356);
  assert.equal(v.points.length, 12);
  assert(Math.abs(v.move + 9.5238095) < 1e-6);
  assert(Season.info(id, 30).points.length > v.points.length);
  assert(Season.info(id, 1).points.length < v.points.length);
  assert(!analyze(get(id)).ok);
  assert(get(id).keys.includes(fold('огромных подарков')));
  assert.equal(Object.values(Season.items).filter((i) => i.name.startsWith('Новогодний кейс')).length, 7);
  const html =
    '<p>Лучшая цена: 74&nbsp;900 ₽</p> Статистика продаж <table><tr><td>За 7 дней</td><td>145 000 ₽</td><td>300 000 ₽</td><td>28</td></tr><tr><td>За 30 дней</td><td>95 000 ₽</td><td>300 000 ₽</td><td>1 695</td></tr></table> Цены по редкостям Данные на 29.12.2026 04:17.';
  assert.deepEqual(Season.parseQuote(html), ['2026-12-29 04:17', 74900, 145000, 28, 95000, 1695]);
  assert.equal(Season.parseQuote(html.slice(0, -20)), undefined);
  assert.equal(Season.parseQuote(html.replace('За 7 дней', '')), undefined);
  assert.equal(Season.parseQuote(html.replace('Лучшая цена: 74&nbsp;900 ₽', 'Активных лотов нет'))[1], null);
  for (const slug of [
    '../item--abc',
    'https://bad/item--abc',
    'item--abc?x',
    'item--abc#x',
    'item--a',
    'x--summary',
    'x--eventlist',
    'x--constructor',
    'other--j0gv7',
    'x--7l127',
  ])
    assert.equal(Season.install({ slug, name: 'Test' }), false);
  assert.equal(
    Season.receive('eventlist', { season: '<a href="/item/new-case--gfty1">Новый кейс 22 900 ₽</a>' }),
    'eventlist',
  );
  assert.equal(get('gfty1').name, 'Новый кейс');
  assert.equal(Season.info('gfty1').move, null);
  assert.equal(Season.receive('event:other--gfty1', { season: html }), undefined);
  const key = Season.route('gfty1');
  for (let i = 0; i < 2; i++) assert.equal(Season.receive(key, { season: html }), 'gfty1');
  assert.equal(Season.info('gfty1').points.length, 1);
  assert.equal(
    Season.receive(key, {
      season:
        html.replace('04:17', '05:19').replace('74&nbsp;900', '37 450') +
        '<a href="/item/ogromnyy-podarok--j0gv7">Огромный подарок 9 200 ₽</a>',
    }),
    'gfty1',
  );
  assert.equal(Season.info('gfty1').move, -50);
  assert.equal(Season.info(id).minimum, 9200);
  assert.equal(Season.info(id).weekly, v.weekly);
  assert.equal(
    Season.receive(key, {
      season: html.replace('04:17', '05:20').replace('Лучшая цена: 74&nbsp;900 ₽', 'Активных лотов нет'),
    }),
    'gfty1',
  );
  assert.equal(Season.info('gfty1').move, null);
  console.log('PASS gifts, cases, filters, source parsing, snapshots, empty prices and trends');
}
