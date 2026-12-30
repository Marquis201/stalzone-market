'use strict';
let radarTab = 0,
  radarId = Radar.watch[0] || '4q7pl',
  radarH = 3,
  radarTimer,
  radarEvent = null,
  radarMode = 0;
const radarDate = (t) =>
    new Date(t)
      .toLocaleDateString('ru-RU', { timeZone: 'UTC', day: '2-digit', month: 'short' })
      .replace('.', ''),
  radarShort = (n) =>
    num(n / (n >= 1e6 ? 1e6 : n >= 1e3 ? 1e3 : 1), 1) + (n >= 1e6 ? ' млн' : n >= 1e3 ? ' тыс.' : ''),
  radarBadge = (s, c = '') => `<span class="rBadge ${c}">${s}</span>`,
  radarPct = (v) => (v == null ? '—' : `<span class="${color(v)}">${pct(v)}</span>`),
  radarName = (id) => esc(get(id)?.name || 'Нет данных'),
  radarMetrics = (items) =>
    `<div class="rMetrics">${items.map(([a, b]) => `<div><small>${a}</small><strong>${b}</strong></div>`).join('')}</div>`;
function radarStart() {
  if (Radar.demo) return;
  Radar.sync();
  setInterval(() => {
    if (!document.hidden) {
      Radar.sync();
      refreshRadar();
    }
  }, 900000);
  setInterval(() => {
    if (tab === 5 && !document.hidden) refreshRadar();
  }, 60000);
}
function refreshRadar() {
  if (tab !== 5) return;
  clearTimeout(radarTimer);
  radarTimer = setTimeout(() => {
    if (tab === 5 && !modal.open) radarPage(false);
  }, 200);
}
function radarGo(n, id) {
  radarTab = n;
  if (id && get(id)) {
    radarId = id;
    enqueue([id]);
  }
  radarPage(true);
  window.scrollTo(0, 0);
}
function radarSet(h) {
  radarH = h;
  radarPage(true);
}
function radarPeriod() {
  return `<div class="rSeg">${Radar.horizons.map((n, j) => `<button aria-pressed="${radarH === n}" onclick="radarSet(${n})">${['24 ч', '3 дня', '7 дней'][j]}</button>`).join('')}</div>`;
}
function radarPage(animate = true) {
  const last = $('rList')?.scrollTop || 0,
    menu = $('rTabs')?.scrollLeft || 0;
  main.innerHTML = `<div class="radar">
<div class="rBar"><h1>Аналитика</h1><div class="rActions"><small>${esc(Radar.status)}</small><button class="square" title="О расчёте" aria-label="О расчёте" onclick="radarHelp()">${icon('info')}</button>
${Radar.demo ? '' : `<button class="btn" onclick="Radar.syncNews(true);enqueue([radarId,...Radar.watch],true);radarPage(false)">${icon('refresh')} Обновить</button>`}</div></div>
<div class="rTabs" id="rTabs">${['Прогнозы', 'Новости', 'Возможности', 'Календарь', 'Статистика'].map((t, n) => `<button aria-pressed="${radarTab === n}" onclick="radarGo(${n})">${t}</button>`).join('')}</div>
<div id="rPane">${[radarOverview, radarFeed, radarTrades, radarCalendar, radarStats][radarTab]()}</div></div>`;
  if ($('rList')) {
    $('rList').scrollTop = last;
    const node = $('rList').querySelector('[aria-pressed=true]');
    if (node && innerWidth <= 980) $('rList').scrollLeft = node.offsetLeft - $('rList').offsetLeft;
  }
  $('rTabs').scrollLeft = menu;
  const active = $('rTabs').children[radarTab];
  if (active.offsetLeft + active.offsetWidth > menu + $('rTabs').clientWidth || active.offsetLeft < menu)
    $('rTabs').scrollLeft = active.offsetLeft - 16;
  if (animate) {
    reveal($('rPane'));
    motion($('future'), [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], 460);
  }
}
function radarPlot(rows, f) {
  const a = rows.slice(-23),
    min = Math.min(...a.map((v) => v[1]), f.low) * 0.98,
    max = Math.max(...a.map((v) => v[1]), f.high) * 1.02,
    x = (t) => 12 + (604 * (t - a[0][0])) / (f.t - a[0][0]),
    y = (p) => 16 + (189 * (max - p)) / (max - min),
    path = a.map(([t, p]) => x(t) + ',' + y(p)).join(' '),
    end = 616 + (168 * (f.h + 1)) / 8;
  const marks = Radar.linked(f.i.id)
    .filter((e) => e.t >= a[0][0] && e.t <= f.t)
    .slice(0, 4);
  return `<div class="rPlot"><svg viewBox="0 0 870 249" role="img" aria-label="Дневные медианы продаж и сценарий цены"><defs>
<linearGradient id="rArea" x2="0" y2="1"><stop stop-color="#ae7cff" stop-opacity=".29"/><stop offset="1" stop-color="#ae7cff" stop-opacity="0"/></linearGradient>
<linearGradient id="rBeam"><stop stop-color="#bf9eff" stop-opacity=".32"/><stop offset="1" stop-color="#bf9eff" stop-opacity=".06"/></linearGradient></defs>
${[0, 1, 2, 3, 4].map((n) => `<path d="M12 ${16 + n * 47.25}h774" stroke="#35303e" stroke-dasharray="4 5"/><text x="862" text-anchor="end" y="${21 + n * 47.25}">${radarShort(max - ((max - min) * n) / 4)}</text>`).join('')}
<polygon points="12,206 ${path} 616,206" fill="url(#rArea)"/><polyline fill="none" stroke="#bb90ff" stroke-width="2.8" stroke-linejoin="round" points="${path}"/>
${[0, 1, 2, 3].map((n) => `<text x="${12 + 193 * n}" text-anchor="${n ? 'middle' : 'start'}" y="235">${radarDate(a[0][0] + ((f.t - a[0][0]) * n) / 3)}</text>`).join('')}
<text x="784" y="235" text-anchor="end" fill="#cab0ff">${radarDate(f.target)}</text>
<path d="M616 8V208" stroke="#9883bc" stroke-dasharray="3 5"/>
<g id="future"><polygon points="616,${y(f.p)} ${end},${y(f.high)} ${end},${y(f.low)}" fill="url(#rBeam)" stroke="#ab7ff477"/>
<path d="M616 ${y(f.p)}L${end} ${y(f.price)}" fill="none" stroke="#e1ceff" stroke-width="2.6" stroke-dasharray="6 5"/><circle cx="${end}" cy="${y(f.price)}" r="5" fill="#efe6ff"/></g>
<circle cx="616" cy="${y(f.p)}" r="10" fill="#bd90ff33"/><circle cx="616" cy="${y(f.p)}" r="5" fill="#b887ff" stroke="white" stroke-width="2"/>
${a.map(([t, p, n]) => `<circle cx="${x(t)}" cy="${y(p)}" r="10" fill="transparent" onpointerenter="radarTip(${t},${p},${n})" onpointerleave="radarTip()"/>`).join('')}
${marks.map((e) => `<g class="rMark" onclick="showEvent(${Radar.news().indexOf(e)})"><title>${esc(e.title)}</title><path d="M${x(e.t)} 28V203" stroke="#ecbe72" stroke-dasharray="3 6"/><circle cx="${x(e.t)}" cy="21" r="10" fill="#eac17f"/><path d="M${x(e.t) - 3} 18h6m-6 3h6m-6 3h4" stroke="#28222e" stroke-width="1.5"/></g>`).join('')}</svg>
<div id="rHint" class="rHint"></div></div>`;
}
function radarTip(t, p, n) {
  $('rHint').textContent = t ? radarDate(t) + ' · ' + rub(p) + ' · ' + num(n) + ' лотов' : '';
}
function radarSpark(a) {
  if (a.length < 3) return '';
  const b = a.slice(-12).map((v) => v[1]),
    min = Math.min(...b),
    max = Math.max(...b);
  return `<svg width="62" height="28" viewBox="0 0 62 28"><polyline points="${b.map((p, j) => 1 + (60 * j) / (b.length - 1) + ',' + (25 - (22 * (p - min)) / (max - min || 1))).join(' ')}" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.65"/></svg>`;
}
function radarOverview() {
  const i = get(radarId),
    a = Radar.rows(i),
    f = Radar.forecast(i, radarH),
    e = Radar.linked(i.id)[0],
    pinned = Radar.watch.includes(i.id);
  const ids = [...new Set([...(pinned ? [] : [i.id]), ...Radar.watch])];
  return `<div class="rLayout">
<aside class="rCard rWatch"><div class="rBar"><h2>Наблюдение</h2><button class="square" title="Поиск по каталогу" aria-label="Поиск по каталогу" onclick="radarPick()">${icon('search')}</button></div><div id="rList">${ids
    .map((id) => {
      if (Season.has(id)) {
        const info = Season.info(id);
        return `<button aria-pressed="${id === i.id}" onclick="radarGo(0,'${id}')">${pic(id)}<div><strong>${radarName(id)}</strong><small>${moneyUnit(info.minimum)} ${radarPct(info.move)}</small></div>${radarSpark(info.points)}</button>`;
      }
      const b = Radar.rows(get(id)),
        v = b.length > 7 ? Radar.delta(b.at(-1)[1], b.at(-8)[1]) : null;
      return `<button aria-pressed="${id === i.id}" onclick="radarGo(0,'${id}')">${pic(id)}<div><strong>${radarName(id)}</strong><small>${b.length ? rub(b.at(-1)[1]) : 'Нет истории'} ${radarPct(v)}</small></div>${radarSpark(b)}</button>`;
    })
    .join('')}</div>
<button class="rAdd" onclick="radarPick()">${icon('plus', 16)} Добавить предмет</button></aside>
<div class="rFlow"><section class="rCard">
${
  Season.has(i.id)
    ? seasonCard(i.id, 'radar')
    : `<div class="rBar"><div class="rIdentity">${pic(i.id)}<div><small>${esc(groups[i.group])} · за штуку</small><h2>${radarName(i.id)}</h2></div><button class="rFav" title="${pinned ? 'Убрать из наблюдения' : 'Наблюдать'}" onclick="Radar.toggle(radarId);radarPage(false)">${icon('star', 18, pinned)}</button></div>${radarPeriod()}</div>
${
  !f
    ? `<div class="rEmpty">Для прогноза нужны минимум 14 дней продаж однородного товара. Для артефактов и снаряжения сравнивайте варианты отдельно.<br><button class="btn" onclick="detail(radarId)">Открыть карточку</button></div>`
    : `<div class="rQuote"><b>${rub(f.price)}</b>${radarBadge(pct(f.move), color(f.move))}<small>Прогноз на ${radarDate(f.target)}</small></div>
<div class="rLegend"><span>Продажи</span><span>Прогноз</span><span>Событие</span></div>
${radarPlot(a, f)}
${radarMetrics([
  [radarDate(f.t) + ' · медиана', rub(f.p)],
  ['Диапазон, ₽', num(f.low) + ' – ' + num(f.high)],
  ['Продано лотов', num(f.n)],
  ['Объём к 3 дням', radarPct((f.flow - 1) * 100)],
])}
<div class="rFoot"><small>${f.old ? 'Архив · обновите цены для сделок' : f.spike ? 'Резкий скачок цены · проверьте объём' : f.fall ? 'Много лотов исчезло · возможны снятия' : f.thin ? 'Низкий объём относительно прошлых дней' : 'По завершённым дням UTC'} · ${dt(i.q.loaded)}</small><button class="link" onclick="detail(radarId)">К лотам ↗︎</button></div>`
}`
}
</section>
<section class="rCard rImpact"><div class="rBar"><h2>Влияние обновлений</h2><button class="link" onclick="radarGo(1)">Все новости →</button></div>
${e ? radarImpact(e, i.id, f) : '<p>Связанных новостей пока нет. Для прогноза нужна история продаж.</p>'}
</section></div></div>`;
}
function radarImpact(e, id, f) {
  const hit = e.hits.find((x) => x.id === id),
    r = Radar.effect(e, id, radarH);
  return `<button class="rEvent" onclick="showEvent(${Radar.news().indexOf(e)})"><span>${radarDate(e.t)}</span><strong>${esc(e.title)}</strong><b>↗︎</b></button>
<p>${esc(hit.why)} · ${hit.sign > 0 ? 'возможен рост' : hit.sign < 0 ? 'возможно снижение' : 'направление неясно'}. ${e.test ? 'Тестовый сервер. ' : ''}${r ? 'За ' + radarH + ' дн. после события цена ' + radarPct(r.move) + ', объём ' + radarPct(r.volume) + '.' : 'Нет двух полных окон для сравнения.'} ${f?.confirmed && !e.test && e.t <= Radar.stamp() && Radar.stamp() - e.t <= 7 * dayMs ? 'Движение цены и объём подтверждают гипотезу.' : f?.d.conflict ? 'Новости противоречат друг другу.' : 'Новостная поправка не применена.'} ${f?.d.cases?.length ? 'Похожих эпизодов · ' + f.d.cases.length + ', медиана ' + pct(f.d.typical) : ''}</p>`;
}
function radarPick() {
  popup(
    'Наблюдение · ' + Radar.watch.length + ' / 16',
    `<input id="rFind" type="search" placeholder="Поиск по всему каталогу" style="width:100%" maxlength="70"><div class="radar" id="rFound"></div>`,
  );
  const show = () => {
    $('rFound').innerHTML =
      market
        .filter((i) => i.keys.includes(fold($('rFind').value)))
        .slice(0, 30)
        .map(
          (i) =>
            `<button class="rChoice" onclick="modal.close();if(!Radar.watch.includes('${i.id}'))Radar.toggle('${i.id}');radarGo(0,'${i.id}')">${pic(i.id)} ${esc(i.name)} ${icon(Radar.watch.includes(i.id) ? 'star' : 'plus', 16)}</button>`,
        )
        .join('') || 'Ничего не найдено';
  };
  $('rFind').oninput = show;
  show();
  $('rFind').focus();
}

function radarFeed() {
  const list = Radar.news();
  return `<div class="rBar rSub"><h2>Обновления игры</h2><button class="btn" onclick="addPatch()">${icon('plus', 17)} Добавить новость</button></div><div class="rGrid">${list
    .map(
      (e, j) =>
        `<button class="rCard rNews" onclick="showEvent(${j})"><small>${esc(e.source)} · ${radarDate(e.t)} ${e.test ? radarBadge('ОТС') : ''}</small><h2>${esc(e.title)}</h2><p>${esc(e.body.slice(0, 200))}</p><div class="rActions">${e.hits
          .slice(0, 5)
          .map((x) => pic(x.id))
          .join(
            '',
          )}<small>${e.hits.length ? 'Предметов · ' + e.hits.length : 'Разобрать вручную'}</small><b>↗︎</b></div></button>`,
    )
    .join('')}</div>
<p class="note sp">Windows проверяет форум EXBO, Steam, Telegram и изменения базы EXBO. Тестовые новости отмечены отдельно. Автоматический разбор по словам может ошибаться.</p>`;
}
function showEvent(j, h = radarH) {
  const e = Radar.news()[j];
  if (!e) return;
  radarEvent = e;
  popup(
    esc(e.title),
    `<div class="radar"><small>${esc(e.source)} · ${radarDate(e.t)} ${e.test ? '· ОТС · без влияния на прогноз' : ''}</small><p>${esc(e.body)}</p>
<div class="rBar"><h3>До и после</h3><div class="rSeg">${Radar.horizons.map((n) => `<button aria-pressed="${h === n}" onclick="showEvent(Radar.news().indexOf(radarEvent),${n})">${n} д.</button>`).join('')}</div></div>
${
  e.hits
    .map((hit) => {
      const r = Radar.effect(e, hit.id, h);
      return `<button class="rChoice" onclick="modal.close();radarGo(0,'${hit.id}')">${pic(hit.id)}<div><strong>${radarName(hit.id)}</strong><small>${esc(hit.why)} ${['↘', '•', '↗'][hit.sign + 1]}</small></div><div>${r ? rub(r.b) + ' → ' + rub(r.p) + ' ' + radarPct(r.move) + '<small>Объём ' + radarPct(r.volume) + '</small>' : 'Нет истории'}</div></button>`;
    })
    .join('') || '<p>Совпадений нет. Можно выбрать предмет вручную.</p>'
}
<p>Медиана дневных цен за одинаковые полные периоды без дня события. Совпадение по времени не доказывает связь.</p>
<div class="rBar"><button class="btn" onclick="addPatch(radarEvent)">Уточнить связь</button>${e.source === 'Моя запись' ? `<button class="link" onclick="Radar.remove(${Radar.custom.indexOf(e)});modal.close();radarPage()">Удалить</button>` : ''}</div>
${e.url ? `<input aria-label="Адрес источника" style="width:100%;margin-top:12px" value="${esc(e.url)}" readonly onclick="this.select()">` : ''}</div>`,
    true,
  );
  reveal(modal.querySelector('.radar'));
}
function addPatch(e) {
  popup(
    'Добавить событие',
    `<form id="rForm" class="stack"><label class="field">Заголовок<input id="rTitle" required maxlength="125" value="${esc(e?.title || '')}"></label><label class="field">Текст обновления<textarea rows="5" id="rBody" maxlength="12000" required>${esc(e?.body || '')}</textarea></label><div class="two"><label class="field">Начало<input required type="date" id="rStart" min="2020-01-01" value="${Radar.iso(e?.t || Radar.now())}"></label><label class="field">Окончание<input id="rEnd" type="date" value="${e?.end ? Radar.iso(e.end) : ''}"></label></div>
<label class="field">Уточнить предмет<input id="rItem" list="rOptions" placeholder="Автоматически по тексту" oninput="radarOptions()"><datalist id="rOptions"></datalist></label>
<select id="rSign" aria-label="Направление"><option value="0">Наблюдать</option><option value="1">Ожидаю рост</option><option value="-1">Ожидаю снижение</option></select><label><input id="rTest" type="checkbox" ${e?.test ? 'checked' : ''}> Тестовый сервер</label><small id="rErr" class="down"></small><button class="primary">Сохранить и разобрать</button></form>`,
  );
  radarOptions();
  $('rForm').onsubmit = (evt) => {
    evt.preventDefault();
    const v = $('rItem').value,
      id = market.find((i) => v === i.name + ' · ' + i.id || v === i.id)?.id;
    if (v && !id) {
      $('rErr').textContent = 'Выберите предмет из списка';
      return;
    }
    if (
      !Radar.add(
        $('rTitle').value,
        $('rBody').value,
        Radar.day($('rStart').value),
        $('rEnd').value ? Radar.day($('rEnd').value) : null,
        id,
        +$('rSign').value,
        $('rTest').checked,
      )
    ) {
      $('rErr').textContent = 'Проверьте даты и заголовок';
      return;
    }
    modal.close();
    radarGo(1);
    showEvent(Radar.news().indexOf(Radar.custom[0]));
  };
}
function radarOptions() {
  $('rOptions').innerHTML = market
    .filter((i) => i.keys.includes(fold($('rItem').value)))
    .slice(0, 25)
    .map((i) => `<option value="${esc(i.name)} · ${i.id}"></option>`)
    .join('');
}
function radarCalendar() {
  const events = Radar.news().flatMap((e, j) => [
    { t: e.t, j, e },
    ...(e.end ? [{ t: e.end, j, e, end: true }] : []),
  ]);
  return `<div class="rCard"><div class="rBar rSub"><h2>Календарь событий</h2><button class="btn" onclick="addPatch()">+ Событие</button></div>${[
    true,
    false,
  ]
    .map(
      (future) =>
        `<h3>${future ? 'Сегодня и далее' : 'Прошедшие'}</h3>${
          events
            .filter((e) => e.t >= Radar.stamp() === future)
            .sort((a, b) => (a.t - b.t) * (future ? 1 : -1))
            .map(
              ({ t, j, e, end }) =>
                `<button class="rChoice" onclick="showEvent(${j})"><b>${radarDate(t)} ${Radar.iso(t).slice(0, 4)}</b><div><strong>${esc(e.title)}</strong><small>${end ? 'Завершение' : e.end ? 'Начало' : 'Публикация'} · ${esc(e.source)} ${e.test ? '· ОТС' : ''}</small></div><span>↗</span></button>`,
            )
            .join('') || '<p>Нет известных дат</p>'
        }`,
    )
    .join('')}</div>`;
}
function radarTrades() {
  const all = market
      .filter((i) => i.q)
      .map((i) => Radar.forecast(i, radarH))
      .filter((f) => f && !f.old && f.x.buy && f.sell)
      .sort((a, b) => Number(b.ok) - Number(a.ok) || b.stress - a.stress),
    paper = Radar.paper,
    opened = paper.filter((r) => !r.paid),
    sum = (a) => a.reduce((x, v) => x + v, 0);
  return `<div class="rFlow"><section class="rCard"><div class="rBar"><h2>Виртуальный портфель</h2>${radarBadge('Симуляция')}</div>
${radarMetrics([
  ['Начальный капитал', rub(Radar.baseline)],
  ['Свободно', rub(Radar.balance())],
  ['В лотах', rub(sum(opened.map((r) => r.buy)))],
  ['Итог закрытых сделок', signed(sum(paper.filter((r) => r.paid).map((r) => r.paid - r.buy)))],
])}
${paper
  .slice(0, 25)
  .map((r, k) => {
    const v = !r.paid && Radar.exitValue(r);
    return `<div class="rChoice">${pic(r.id)}<div>${radarName(r.id)} × ${r.amount}<small>${rub(r.buy)} · ${radarDate(r.at)}</small></div>${r.paid ? signed(r.paid - r.buy) : v ? `<button class="btn" onclick="Radar.sell(${k});radarPage()">Закрыть · ${signed(v - r.buy)}</button>` : 'Ожидание данных'}</div>`;
  })
  .join('')}
<p>Пробная покупка целого лота. Закрытие по консервативной оценке после полного дня продаж при наличии сопоставимых сделок, с комиссией на дату входа. Игровой баланс и журнал остаются без изменений.</p></section>
<section class="rCard"><div class="rBar"><h2>Лоты для проверки · ${all.filter((f) => f.ok).length}</h2>${radarPeriod()}</div><p>Комиссия ${num(cfg.fee, 2)}% · цель ${num(cfg.roi, 2)}% · стресс −${num(cfg.stress, 2)}%. Лимит покупки учитывает доступный игровой бюджет. Сверьте лот в игре.</p>
${!all.some((f) => f.ok) ? '<p>Свежих лотов, прошедших все проверки, пока нет.</p>' : ''}
${all
  .slice(0, 12)
  .map(
    (
      f,
    ) => `<div class="rDeal"><button onclick="radarGo(0,'${f.i.id}')">${pic(f.i.id)}<div>${radarName(f.i.id)} × ${num(f.x.amount)}<small class="${f.ok ? 'up' : ''}">${f.reason}</small></div></button>
<div><small>Выкуп / лимит</small>${rub(f.x.buy)} / ${rub(f.cap)}</div><div><small>Чистыми · ROI</small><span class="${color(f.gain)}">${signed(f.gain)} · ${pct((f.gain / f.x.buy) * 100)}</span></div><div><small>При падении</small>${signed(f.stress)}</div>
<button class="btn" onclick="paperBuy('${f.i.id}')" ${!f.x.similar || paper.some((r) => r.id === f.i.id && (!r.paid || r.open === f.i.q.loaded)) ? 'disabled' : ''}>В симуляцию</button></div>`,
  )
  .join('')}</section></div>`;
}
function paperBuy(id) {
  const f = Radar.forecast(get(id), radarH),
    quoteTime = f?.i.q.loaded;
  if (!f || f.old) return toast('Обновите цены');
  popup(
    'Пробная покупка',
    `<p>${radarName(id)} × ${num(f.x.amount)} · ${rub(f.x.buy)}</p>${line('Статус', f.reason)}${line('Цена продажи', rub(f.sell))}${line('Комиссия', rub(fee(f.sell)))}${line('Прибыль по сценарию', signed(f.gain))}${line('При падении', signed(f.stress))}<button id="rBuy" class="primary sp">Купить виртуально</button>`,
  );
  $('rBuy').onclick = () => {
    modal.close();
    if (get(id).q.loaded !== quoteTime || !Radar.buy(id, radarH))
      toast('Проверьте цену, остаток портфеля и доступность лота');
    radarPage();
  };
}
function radarStats() {
  const history = radarMode === 1,
    all = history
      ? market.filter((i) => i.q).flatMap((i) => Radar.backtest(i, radarH))
      : Radar.records.filter((r) => r.h === radarH),
    s = Radar.score(all),
    flat = Radar.score(all.map((r) => ({ ...r, price: r.p }))),
    percent = (n) => (n == null ? '—' : num(n, 1) + '%');
  return `<section class="rCard"><div class="rBar"><div class="rSeg">${['Мои прогнозы', 'На истории'].map((t, j) => `<button aria-pressed="${radarMode === j}" onclick="radarMode=${j};radarPage()">${t}</button>`).join('')}</div>${radarPeriod()}</div>
${radarMetrics([['Проверено', num(s.n)], ['Направление угадано', percent(s.accuracy)], ['Средняя ошибка', percent(s.error)], history ? ['Предметов', new Set(all.map((r) => r.id)).size] : ['Ожидают данных', s.pending]])}
${s.n ? `<p>Если бы цена осталась прежней, средняя ошибка составила бы ${percent(flat.error)}. ${s.error >= flat.error ? 'На этой выборке прогноз не улучшил оценку по последней цене.' : ''}</p>` : ''}<p>${history ? 'Проверка базовой модели на прошлых днях без новостей. Каждый расчёт использует только более ранние цены. Периоды перекрываются.' : `Проверяем первый прогноз за сутки для каждого предмета в наблюдении. Прибыльных сигналов по будущей медиане после комиссии · ${s.paid} из ${s.signals}. Ложных · ${s.miss}. Это оценка без гарантии исполнения. Результаты появятся после обновления цен за целевой день.`}</p>
${!Radar.demo ? `<button class="btn" onclick="Radar.alerts()">Уведомления · ${Radar.enabled ? 'вкл' : 'выкл'}</button>` : ''}
${
  all
    .slice()
    .sort((a, b) => b.target - a.target)
    .slice(0, 30)
    .map(
      (r) =>
        `<button class="rChoice" onclick="radarGo(0,'${r.id}')">${pic(r.id)}<div>${radarName(r.id)}<small>${radarDate(r.target)} · прогноз ${rub(r.price)}</small></div><div>${r.actual ? 'Факт ' + rub(r.actual) + '<small>Ошибка ' + num(Math.abs(Radar.delta(r.price, r.actual)), 1) + '%</small>' : r.target < Radar.stamp() - 31 * dayMs ? 'Нет истории' : 'Ожидание'}</div></button>`,
    )
    .join('') || '<div class="rEmpty">Проверенных прогнозов ещё нет. Посмотрите результат на истории.</div>'
}</section>`;
}
function radarHelp() {
  popup(
    'Как устроен прогноз',
    `<div class="stack"><p>Сравниваем дневные медианы продаж за штуку по завершённым дням UTC. Прогноз на 24 часа, 3 или 7 дней относится к медиане соответствующей календарной даты. Текущий день пропускается. Итог доступен после завершения целевого дня.</p><p>Основа — медиана последних пяти дневных логарифмических изменений и типичный сдвиг на том же горизонте. Диапазон отражает разброс истории, без заданной вероятности. Низкий объём и ценовой скачок расширяют диапазон.</p><p>Разбор русских и английских новостей ищет предметы и признаки изменения спроса и предложения. Учитываем совпадение направления с ценой при достаточном объёме в течение недели. С трёх сопоставимых эпизодов используем их медиану. ОТС и неоднозначные новости остаются для наблюдения.</p><p>Чистая прибыль учитывает текущих конкурентов, комиссию и нижнюю границу при расчёте лимита. Продажа по прогнозу не гарантирована. В статистике изменение менее 1% считается боковым движением. Ошибка — среднее абсолютное отклонение от факта в процентах.</p></div>`,
  );
}
