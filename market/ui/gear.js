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
  return stats;
}
function calculateBuild() {
  let bag = db[gear.bag],
    armor = db[gear.armor],
    s = {},
    raw = {},
    danger = [],
    eff = bag.s['Эффективность'] / 100;
  const add = (o, k, v) => (o[k] = (o[k] || 0) + v);
  let slots = gear.slots.slice(0, qtyBag());
  for (let a of slots)
    for (let [k, v] of Object.entries(statsArt(a))) {
      if (k in bag.limits) add(raw, k, v);
      else add(s, k, db[a.id].s[k][2] ? v * eff : v);
    }
  for (let [k, v] of Object.entries(bag.s))
    if (!['Вместимость', 'Эффективность', 'Внутренняя защита'].includes(k) && !(k in bag.limits))
      add(s, k, v);
  if (armor) {
    for (let [k, v] of Object.entries(armor.s)) add(s, k, v);
    let progress = [0, 1, 2, 3, 4, 7, 8.5, 10, 11.5, 13, 17.4, 19.6, 21.8, 24, 26.2, 32.8];
    add(s, 'Пулестойкость', ((armor.max - armor.s['Пулестойкость']) * progress[gear.level]) / 32.8);
  }
  for (let [k, max] of Object.entries(bag.limits)) if ((raw[k] || 0) > max + 0.0001) danger.push(k);
  return {
    s,
    raw,
    danger,
    price: slots.reduce((p, a) => p + (a.id ? a.price : 0), 0),
    missing: slots.filter((a) => a.id && !a.price).length,
  };
}
function build() {
  const b = db[gear.bag],
    a = db[gear.armor],
    n = qtyBag(),
    stats = calculateBuild(),
    s = stats.s,
    lim = b.limits;
  while (gear.slots.length < n) gear.slots.push(emptySlot());
  save('gear', gear);
  const equipButton = (obj, type) =>
    `<button class="item grow" onclick="pick('${type}')">${obj ? pic(obj.id, 'leadpic') : icon('plus', 24)}<div><small>${type === 'bag' ? 'Контейнер или рюкзак' : 'Броня'}</small><b>${obj ? esc(obj.name) : 'Без брони'}</b></div>${icon('down', 16)}</button>`;
  let warn =
    a &&
    b.t === 'containers' &&
    a['Совместимые контейнеры'] !== 'Любые' &&
    a['Совместимые контейнеры'] !== b.name;
  main.innerHTML =
    title(
      'Калькулятор сборки',
      `<div class="pair"><button class="btn" onclick="loadBuild()">Мои сборки · ${presets.length}</button><button class="primary" onclick="saveBuild()">Сохранить</button></div>`,
    ) +
    `<div class="grid build" style="grid-template-columns:repeat(auto-fit,minmax(min(465px,100%),1fr))">
 <div><section class="card pad"><div class="between"><h2>${esc(gear.name)}</h2><button class="link" onclick="buildHelp()">Как считаем</button></div>
 <div class="tile sp between">${equipButton(a, 'armor')}${a ? `<select aria-label="Уровень брони" style="width:91px" onchange="gear.level=+this.value;build()">${Array.from({ length: 16 }, (_, j) => `<option value="${j}" ${gear.level === j ? 'selected' : ''}>+${j}</option>`).join('')}</select>` : ''}</div>
 <div class="tile sp">${equipButton(b, 'bag')}<div class="between sp">${['Вместимость', 'Внутренняя защита', 'Эффективность'].map((k, j) => `<div><small>${k}</small><h3>${num(b.s[k], 2)}${j ? '%' : ''}</h3></div>`).join('')}</div></div>
 ${warn ? '<p class="down sp">Броня несовместима с этим контейнером.</p>' : ''}
 <div class="between sp"><h3>Артефакты</h3><button class="link" onclick="clearSlots()">Очистить слоты</button></div>
 <div class="slots sp">${gear.slots
   .slice(0, n)
   .map(
     (slot, j) =>
       `<button class="slot" onclick="${slot.id ? 'editSlot(' + j + ')' : "pick('art'," + j + ')'}">${slot.id ? `<img src="${slot.id}.webp" alt=""><b>${esc(db[slot.id].name)}</b><small>${slot.q}% · +${slot.l}</small>` : icon('plus', 23) + 'Добавить'}</button>`,
   )
   .join('')}</div>
 <div class="divider"></div>${line('Стоимость артефактов', stats.price ? rub(stats.price) : '—')}<p class="note">${stats.missing ? 'Без цены · ' + stats.missing + '. ' : ''}Можно задать цену и точные свойства в каждом слоте. Цены артефактов вводятся вручную.</p>
 </section><div class="card pad sp"><div class="between"><h3>Накопления</h3><span class="chip ${stats.danger.length ? 'down' : 'up'}">${stats.danger.length ? 'Превышен лимит' : 'В пределах лимитов'}</span></div>
 <p class="note sp">Сумма от артефактов и доступный предел по данным контейнера</p>${Object.entries(lim)
   .map(([k, v]) =>
     line(k, num(stats.raw[k] || 0, 2) + ' / ' + num(v, 2), stats.danger.includes(k) ? 'down' : ''),
   )
   .join('')}</div></div>
 <section class="card pad mist"><h2>Показатели сборки</h2><div class="summary sp">${box('Живучесть', format('Живучесть', s['Живучесть'] || 0))}${box('Скорость бега', format('Скорость бега', s['Скорость бега'] || 0), 'accent')}${box('Пулестойкость', num(s['Пулестойкость'] || 0, 2))}</div>
 ${['Мобильность', 'Выживаемость', 'Защита', 'Другие свойства']
   .map((g, j) => {
     let l = Object.keys(s).filter(
       (k) =>
         (/Скорость|вес|ыносливост/.test(k)
           ? 0
           : /Живуч|лечен|здоровья|Стойкость|Кровотеч/.test(k)
             ? 1
             : /защита|Защита|Пулестойкость/.test(k)
               ? 2
               : 3) === j,
     );
     return l.length
       ? `<div class="divider"></div><h3>${g}</h3>${l.map((k) => line(k, format(k, s[k]))).join('')}`
       : '';
   })
   .join('')}
 <p class="note sp">Показаны бонусы снаряжения без базовых параметров персонажа, баффов и пластин. Роллы оцениваются по качеству. Для своей сборки сверь значения с игрой.</p></section></div>`;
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
        ? '<button onclick="gear.armor=null;modal.close();build()">Без брони</button>'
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
    editSlot(j, id);
    return;
  }
  gear[type] = id;
  modal.close();
  build();
}
function editSlot(j, id) {
  let slot = id ? { ...emptySlot(), id } : structuredClone(gear.slots[j]),
    item = db[slot.id];
  popup(
    esc(item.name),
    `<form id="artForm" class="stack"><div class="flex">${pic(slot.id, 'leadpic')}<button type="button" class="btn" onclick="pick('art',${j})">Заменить</button><button type="button" class="link" onclick="gear.slots[${j}]=emptySlot();modal.close();build()">Убрать</button></div><div class="two">${field('qual', 'Качество, %', slot.q, 85, 175)}${field('level', 'Уровень', slot.l, 0, 15)}</div>${field('artPrice', 'Стоимость, ₽ (0 — неизвестна)', slot.price)}<p class="note">Значения до контейнера. Введи реальные свойства с учётом заточки и дополнительных бонусов. Изменение качества или уровня сбрасывает поправки.</p><div id="artStats"></div><button class="primary">Применить</button></form>`,
  );
  let keys = Object.keys(item.s);
  function redraw() {
    let s = statsArt(slot);
    $('artStats').innerHTML = keys
      .map(
        (k, i) =>
          `<label class="line">${k}${units.includes(k) ? ', %' : ''}<input aria-label="${k}" id="v${i}" style="width:125px" required type="number" step="any" min="-10000" max="10000" value="${+s[k].toFixed(5)}"></label>`,
      )
      .join('');
  }
  $('qual').oninput = $('level').oninput = () => {
    slot.q = +$('qual').value;
    slot.l = +$('level').value;
    slot.manual = {};
    redraw();
  };
  redraw();
  $('artForm').onsubmit = (e) => {
    e.preventDefault();
    slot.price = +$('artPrice').value;
    keys.forEach((k, i) => (slot.manual[k] = +$('v' + i).value));
    gear.slots[j] = slot;
    modal.close();
    build();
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
    `<div class="stack"><button class="btn" onclick="gear=example();modal.close();build()">Пример · Тюк и Пересвет</button>${presets.map((p, j) => `<div class="between"><button class="item" onclick="gear=structuredClone(presets[${j}]);modal.close();build()">${pic(p.bag)}${esc(p.name)}</button><button class="square" title="Удалить" onclick="removePreset(${j})">${icon('x')}</button></div>`).join('')}</div>`,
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
    `<button class="btn" onclick="gear.slots=[];modal.close();build()">Очистить</button>`,
  );
}
function buildHelp() {
  popup(
    'Расчёт характеристик',
    `<div class="stack"><p>Базовые значения взяты из базы EXBO. Полезные свойства артефакта умножаются на качество, на 1 + 0,02 × уровень, затем на эффективность контейнера. Штрафы оценены по диапазону внутри редкости. Накопления сравниваются с порогами EXBO для выбранной сумки. В порогах уже учтена внутренняя защита.</p><p>Броня рассчитана по значениям +0 и +15, промежуточные уровни — по шкале улучшения «Пересвета». Бонусы при заточке артефактов вводятся вручную. Сложные эффекты, реакции в бою, пластины, баффы и дополнительные свойства не моделируются автоматически. Проверь спорные значения в игре.</p><p>В меньшей сумке лишние слоты скрыты и не влияют на результат. Они вернутся при выборе большей сумки. Сохрани вариант перед сменой сборки.</p></div>`,
  );
}
